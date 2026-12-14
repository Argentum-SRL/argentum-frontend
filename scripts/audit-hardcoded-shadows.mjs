#!/usr/bin/env node

/**
 * ============================================================================
 * Argentum Elevation Guardrail: Auditoría Estricta de Sombras y Profundidad
 * ============================================================================
 *
 * Escanea `src/` (.css, .scss, .tsx, .ts, .jsx, .js; excluyendo tests y
 * `styles/elevation.css`) para detectar y bloquear:
 *  1. `box-shadow` / `boxShadow` literales fuera de `var(--elevation-*)`,
 *     `var(--focus-ring)`, `none`, `inherit`, `unset` (salvo `-webkit-box-shadow`
 *     de autofill en `src/index.css`).
 *  2. `text-shadow` / `textShadow` literal distinto de `none`.
 *  3. `filter: drop-shadow(...)` literal fuera de `var(--drop-shadow-*)` y `none`.
 *  4. Clases Tailwind de sombra no tokenizadas (`shadow`, `shadow-inner`,
 *     `shadow-2xl`, `shadow-[...]`, `drop-shadow-*`, `shadow-primary/*`, etc.)
 *     en `.tsx` / `.jsx`.
 *
 * Falla automáticamente (`process.exit(1)`) ante cualquier incidencia > 0.
 *
 * Uso:
 *   npm run audit:elevation
 *   node scripts/audit-hardcoded-shadows.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SRC_DIR = path.resolve(__dirname, '../src');

// Archivos excluidos (definición canónica de tokens)
const EXEMPT_FILES = new Set([
  'styles/elevation.css',
]);

// Clases Tailwind de box-shadow explícitamente mapeadas a var(--elevation-*) en tailwind.config.js
const ALLOWED_TAILWIND_SHADOWS = new Set([
  'shadow-none',
  'shadow-xs',
  'shadow-sm',
  'shadow-md',
  'shadow-lg',
  'shadow-xl',
  'shadow-sheet',
  'shadow-selection',
  'shadow-selection-modal',
]);

let totalFilesScanned = 0;
let totalTokenizedShadows = 0;
const findings = [];

// Elimina comentarios de bloque preservando los saltos de línea para mantener el número de línea exacto
function stripBlockCommentsPreserveLines(content) {
  return content.replace(/\/\*[\s\S]*?\*\//g, (match) => match.replace(/[^\n]/g, ' '));
}

// Obtiene número de línea 1-based a partir del índice de carácter
function getLineNumber(content, index) {
  let line = 1;
  for (let i = 0; i < index; i++) {
    if (content.charCodeAt(i) === 10) line++;
  }
  return line;
}

// Divide una lista de valores CSS separados por coma respetando paréntesis anidados
function splitTopLevelCommas(value) {
  const parts = [];
  let current = '';
  let depth = 0;
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch === '(') depth++;
    else if (ch === ')' && depth > 0) depth--;
    if (ch === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

// Valida que una capa de box-shadow sea exclusivamente un token canónico (o alias con respaldo canónico)
function isValidShadowTokenLayer(layer) {
  if (/^var\(\s*(?:--elevation-[a-zA-Z0-9_-]+|--focus-ring)\s*\)$/.test(layer)) {
    return true;
  }
  if (/^var\(\s*--[a-zA-Z0-9_-]+\s*,\s*var\(\s*(?:--elevation-[a-zA-Z0-9_-]+|--focus-ring)\s*\)\s*\)$/.test(layer)) {
    return true;
  }
  return false;
}

// Valida un valor de box-shadow contra los tokens y palabras clave permitidos
function classifyBoxShadowValue(rawValue, relPath, isWebkitPrefixed) {
  const normalized = rawValue
    .replace(/!important/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized) return 'ignore';

  // Excepción técnica de navegador: reset de autofill en src/index.css
  if (
    isWebkitPrefixed &&
    relPath === 'index.css' &&
    normalized.includes('1000px') &&
    normalized.includes('inset')
  ) {
    return 'allowed';
  }

  if (/^(?:none|inherit|unset|initial)$/i.test(normalized)) {
    return 'allowed';
  }

  const layers = splitTopLevelCommas(normalized);
  if (layers.length === 0) return 'ignore';

  const allValidTokens = layers.every(isValidShadowTokenLayer);

  if (allValidTokens) {
    return 'tokenized';
  }

  return 'violation';
}

function scanCssFile(relPath, content) {
  const clean = stripBlockCommentsPreserveLines(content);

  // 1. Declaraciones box-shadow (incluye multilínea)
  const boxShadowRegex = /(?<![a-zA-Z0-9_-])(-webkit-)?box-shadow\s*:\s*([^;{}]+)/gi;
  let m;
  while ((m = boxShadowRegex.exec(clean)) !== null) {
    const isWebkit = Boolean(m[1]);
    const val = m[2].trim();
    const status = classifyBoxShadowValue(val, relPath, isWebkit);
    if (status === 'tokenized') {
      totalTokenizedShadows++;
    } else if (status === 'violation') {
      findings.push({
        file: relPath,
        line: getLineNumber(clean, m.index),
        category: 'box-shadow',
        val: val.replace(/\s+/g, ' '),
      });
    }
  }

  // 2. Declaraciones text-shadow (solo permitido `none` / `inherit` / `unset`)
  const textShadowRegex = /(?<![a-zA-Z0-9_-])text-shadow\s*:\s*([^;{}]+)/gi;
  while ((m = textShadowRegex.exec(clean)) !== null) {
    const val = m[1].replace(/!important/gi, '').replace(/\s+/g, ' ').trim();
    if (!/^(?:none|inherit|unset|initial)$/i.test(val)) {
      findings.push({
        file: relPath,
        line: getLineNumber(clean, m.index),
        category: 'text-shadow',
        val,
      });
    }
  }

  // 3. Declaraciones filter / -webkit-filter con drop-shadow(...) literal fuera de var(--drop-shadow-*)
  const filterRegex = /(?<![a-zA-Z0-9_-])(?:-webkit-)?filter\s*:\s*([^;{}]+)/gi;
  while ((m = filterRegex.exec(clean)) !== null) {
    const val = m[1].replace(/!important/gi, '').replace(/\s+/g, ' ').trim();
    if (/drop-shadow\s*\(/i.test(val)) {
      findings.push({
        file: relPath,
        line: getLineNumber(clean, m.index),
        category: 'drop-shadow',
        val,
      });
    }
  }
}

function scanScriptFile(relPath, content, isJsx) {
  const clean = stripBlockCommentsPreserveLines(content);
  const lines = clean.split('\n');

  lines.forEach((rawLine, idx) => {
    const lineNo = idx + 1;
    // Eliminar comentarios de línea // fuera de URLs simples
    const line = rawLine.replace(/(^|[^:])\/\/.*$/, '$1');
    const trimmed = line.trim();
    if (!trimmed) return;

    // 1. boxShadow inline en objetos de estilo TSX/TS
    const boxShadowMatch = trimmed.match(/\bboxShadow\s*:\s*([^,}]+)/);
    if (boxShadowMatch) {
      const rawVal = boxShadowMatch[1].trim();
      // Ignorar definiciones de tipos TypeScript (ej. boxShadow?: string)
      if (!/^(?:string|undefined|null|\|)+$/.test(rawVal.replace(/\s+/g, ''))) {
        const unquoted = rawVal.replace(/^['"`]|['"`]$/g, '').trim();
        // Si es expresión ternaria o dinámica con cadenas literales, revisar cada literal de sombra
        const stringLiterals = [...rawVal.matchAll(/['"`]([^'"`]+)['"`]/g)].map((x) => x[1]);
        const valuesToCheck = stringLiterals.length > 0 ? stringLiterals : [unquoted];
        for (const v of valuesToCheck) {
          const status = classifyBoxShadowValue(v, relPath, false);
          if (status === 'tokenized') {
            totalTokenizedShadows++;
          } else if (status === 'violation') {
            findings.push({
              file: relPath,
              line: lineNo,
              category: 'boxShadow-inline',
              val: v,
            });
          }
        }
      }
    }

    // 2. textShadow inline en TSX/TS
    const textShadowMatch = trimmed.match(/\btextShadow\s*:\s*([^,}]+)/);
    if (textShadowMatch) {
      const rawVal = textShadowMatch[1].trim();
      if (!/^(?:string|undefined|null|\|)+$/.test(rawVal.replace(/\s+/g, ''))) {
        const unquoted = rawVal.replace(/^['"`]|['"`]$/g, '').trim();
        if (!/^(?:none|inherit|unset|initial)$/i.test(unquoted)) {
          findings.push({
            file: relPath,
            line: lineNo,
            category: 'textShadow-inline',
            val: unquoted,
          });
        }
      }
    }

    // 3. filter: drop-shadow(...) literal en TSX/TS
    if (/drop-shadow\s*\(/i.test(trimmed)) {
      findings.push({
        file: relPath,
        line: lineNo,
        category: 'drop-shadow-inline',
        val: trimmed,
      });
    }

    // 4. Clases Tailwind de sombra no tokenizadas dentro de className en .tsx / .jsx
    if (isJsx) {
      const classChunks = [];
      // Capturar literales en className="..." y expresiones de cadena/template en className={...}
      const attrMatches = [...trimmed.matchAll(/className\s*=\s*(?:"([^"]*)"|'([^']*)'|\{([^}]*)\})/g)];
      for (const am of attrMatches) {
        if (am[1]) classChunks.push(am[1]);
        else if (am[2]) classChunks.push(am[2]);
        else if (am[3]) {
          for (const lit of am[3].matchAll(/['"`]([^'"`]*)['"`]/g)) {
            classChunks.push(lit[1]);
          }
        }
      }

      // Capturar también cadenas ternarias en líneas multilínea dentro de bloques className={...}
      if (attrMatches.length === 0 && /^\s*[?:]\s*['"`]/.test(trimmed)) {
        for (const lit of trimmed.matchAll(/['"`]([^'"`]*)['"`]/g)) {
          classChunks.push(lit[1]);
        }
      }

      for (const chunk of classChunks) {
        // Quitar interpolaciones ${...} antes de dividir por espacios
        const staticChunk = chunk.replace(/\$\{[^}]*\}/g, ' ');
        const tokens = staticChunk.split(/\s+/).filter(Boolean);
        for (const token of tokens) {
          // Quitar variantes Tailwind (hover:, focus:, dark:, md:, lg:, etc.)
          const base = token.split(':').pop() || '';
          const isDropShadowTw = /^drop-shadow(?:-[a-zA-Z0-9_.\[\]/%-]+)?$/.test(base);
          const isRawShadowTw =
            base === 'shadow' ||
            (/^shadow-[a-zA-Z0-9_.\[\]/%-]+$/.test(base) && !ALLOWED_TAILWIND_SHADOWS.has(base));

          if (isDropShadowTw || isRawShadowTw) {
            findings.push({
              file: relPath,
              line: lineNo,
              category: 'tailwind-shadow',
              val: token,
            });
          }
        }
      }
    }
  });
}

function scanDirectory(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const relPath = path.relative(SRC_DIR, fullPath).replace(/\\/g, '/');

    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && entry.name !== 'dist') {
        scanDirectory(fullPath);
      }
    } else if (entry.isFile() && /\.(css|scss|tsx|ts|jsx|js)$/.test(entry.name)) {
      if (EXEMPT_FILES.has(relPath)) continue;
      if (/\.(?:test|spec)\.(?:tsx?|jsx?)$/.test(entry.name)) continue;

      totalFilesScanned++;
      const content = fs.readFileSync(fullPath, 'utf8');

      if (/\.(css|scss)$/.test(entry.name)) {
        scanCssFile(relPath, content);
      } else {
        scanScriptFile(relPath, content, /\.(tsx|jsx)$/.test(entry.name));
      }
    }
  }
}

scanDirectory(SRC_DIR);

const filesWithIssues = new Set(findings.map((f) => f.file)).size;

console.log('\n============================================================');
console.log('🛡️  ARGENTUM ELEVATION GUARDRAIL AUDIT REPORT');
console.log('============================================================');
console.log(`Files scanned:              ${totalFilesScanned}`);
console.log(`Tokenized shadows:          ${totalTokenizedShadows}`);
console.log(`Elevation violations:       ${findings.length} in ${filesWithIssues} files`);
console.log('------------------------------------------------------------\n');

if (findings.length > 0) {
  console.log('Detected violations:');
  for (const f of findings) {
    console.log(`  - ${f.file}:${f.line} [${f.category}] -> ${f.val}`);
  }

  console.log('\nRule for all components and styles:');
  console.log('  ❌ DO NOT USE: literal box-shadow, text-shadow, drop-shadow(...) or untokenized Tailwind shadow classes.');
  console.log('  ✅ ALWAYS USE: var(--elevation-*), var(--focus-ring), var(--drop-shadow-*) or none.');
  console.log('============================================================\n');

  process.exit(1);
} else {
  console.log('🎉 Clean! 0 elevation violations detected.\n');
}
