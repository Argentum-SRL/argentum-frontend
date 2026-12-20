#!/usr/bin/env node

/**
 * ============================================================================
 * Argentum Elevation Guardrail: Auditoría Estricta de Sombras y Profundidad
 * ============================================================================
 *
 * Escanea `src/` (.css, .scss, .tsx, .ts, .jsx, .js; excluyendo tests) para
 * detectar y bloquear:
 *  1. `box-shadow` / `boxShadow` literales o tokens fantasma fuera de los
 *     tokens reales definidos en `src/styles/elevation.css` y `src/styles/tokens.css`
 *     (B-03 y B-05 con AST TypeScript multilínea).
 *  2. `text-shadow` / `textShadow` literal distinto de `none`.
 *  3. `filter: drop-shadow(...)` literal o `var(--drop-shadow-*)` inexistente.
 *  4. Clases Tailwind de sombra (`shadow`, `shadow-*`, `drop-shadow-*`) en
 *     `.tsx` / `.jsx` (B-02 / P2-10: lista blanca vacía tras retiro de Tailwind).
 *  5. Filtros SVG `<feDropShadow>` con `floodColor` o `floodOpacity` literales
 *     en `.tsx` / `.jsx` fuera del helper canónico `ChartShadowFilter.tsx` (B-01).
 *  6. Invariantes estructurales y de monotonicidad de `src/styles/elevation.css`
 *     (B-04: paridad 4 selectores dark, paridad 1:1 de claves, uso de
 *     `var(--shadow-color-rgb)` sin `#000000`/`#171F2E`/`rgba(0,0,0,...)` y
 *     progresión monotónica Light y Dark).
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
import ts from 'typescript';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SRC_DIR = path.resolve(__dirname, '../src');

// Archivos excluidos del escaneo de componentes (definición canónica de tokens, auditada por B-04)
const EXEMPT_FILES = new Set([
  'styles/elevation.css',
]);

// Helper canónico de sombras SVG para gráficos (Tanda 2)
const CANONICAL_SVG_SHADOW_HELPER = 'components/ui/ChartShadowFilter/ChartShadowFilter.tsx';

// B-02 (+ P2-10): Tailwind CSS fue eliminado del proyecto; se bloquea TODA clase shadow-* y drop-shadow-*
export const ALLOWED_TAILWIND_SHADOWS = new Set();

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
export function splitTopLevelCommas(value) {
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

// B-03: Extrae los Sets reales de tokens --elevation-*, --drop-shadow-* y --focus-ring desde disco
export function extractDefinedElevationTokens(elevationCssContent, tokensCssContent = '') {
  const cleanElevation = stripBlockCommentsPreserveLines(elevationCssContent);
  const cleanTokens = stripBlockCommentsPreserveLines(tokensCssContent);

  const elevationTokens = new Set();
  const dropShadowTokens = new Set();
  const focusRingTokens = new Set();

  const declRe = /(?<![a-zA-Z0-9_-])(--(?:elevation|drop-shadow)-[a-zA-Z0-9_-]+)\s*:/g;
  let m;
  while ((m = declRe.exec(cleanElevation)) !== null) {
    const name = m[1];
    if (name.startsWith('--elevation-')) elevationTokens.add(name);
    else if (name.startsWith('--drop-shadow-')) dropShadowTokens.add(name);
  }

  if (/(?<![a-zA-Z0-9_-])--focus-ring\s*:/.test(cleanTokens)) {
    focusRingTokens.add('--focus-ring');
  }

  return { elevationTokens, dropShadowTokens, focusRingTokens };
}

export function loadTokenRegistry(srcDir = SRC_DIR) {
  const elevationPath = path.join(srcDir, 'styles/elevation.css');
  const tokensPath = path.join(srcDir, 'styles/tokens.css');
  const elevationCss = fs.existsSync(elevationPath) ? fs.readFileSync(elevationPath, 'utf8') : '';
  const tokensCss = fs.existsSync(tokensPath) ? fs.readFileSync(tokensPath, 'utf8') : '';
  return extractDefinedElevationTokens(elevationCss, tokensCss);
}

// B-03: Valida que una capa de box-shadow sea un token canónico EXISTENTE (o variable local con respaldo canónico existente)
export function isValidShadowTokenLayer(layer, tokenRegistry) {
  const reg = tokenRegistry || loadTokenRegistry();

  const directMatch = layer.match(/^var\(\s*(--(?:elevation-[a-zA-Z0-9_-]+|focus-ring))\s*\)$/);
  if (directMatch) {
    const tok = directMatch[1];
    if (tok === '--focus-ring') return reg.focusRingTokens.has(tok);
    return reg.elevationTokens.has(tok);
  }

  const fallbackMatch = layer.match(
    /^var\(\s*(--[a-zA-Z0-9_-]+)\s*,\s*var\(\s*(--(?:elevation-[a-zA-Z0-9_-]+|focus-ring))\s*\)\s*\)$/,
  );
  if (fallbackMatch) {
    const localVar = fallbackMatch[1];
    const fallbackTok = fallbackMatch[2];
    // Si la variable principal también usa prefijo --elevation-*, debe existir
    if (localVar.startsWith('--elevation-') && !reg.elevationTokens.has(localVar)) {
      return false;
    }
    if (fallbackTok === '--focus-ring') return reg.focusRingTokens.has(fallbackTok);
    return reg.elevationTokens.has(fallbackTok);
  }

  return false;
}

// Valida un valor de box-shadow contra los tokens reales y palabras clave permitidas
export function classifyBoxShadowValue(rawValue, relPath, isWebkitPrefixed, tokenRegistry) {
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

  const allValidTokens = layers.every((layer) => isValidShadowTokenLayer(layer, tokenRegistry));

  if (allValidTokens) {
    return 'tokenized';
  }

  return 'violation';
}

// Parsea blur (px) y opacidad de la sombra principal (primera capa) de un token --elevation-*
function parsePrimaryShadowMetrics(value) {
  const layers = splitTopLevelCommas(value);
  if (layers.length === 0) return null;
  const first = layers[0];
  const blurMatch = first.match(
    /^\s*-?\d+(?:\.\d+)?(?:px)?\s+-?\d+(?:\.\d+)?(?:px)?\s+(\d+(?:\.\d+)?)px/,
  );
  const alphaMatch = first.match(/rgba\(\s*var\(\s*--shadow-color-rgb\s*\)\s*,\s*(\d*\.?\d+)\s*\)/i);
  if (!blurMatch || !alphaMatch) return null;
  return {
    blur: parseFloat(blurMatch[1]),
    alpha: parseFloat(alphaMatch[1]),
  };
}

// Parsea blur (px) y opacidad de un token --drop-shadow-*
function parseDropShadowMetrics(value) {
  const m = value.match(
    /drop-shadow\(\s*-?\d+(?:\.\d+)?(?:px)?\s+-?\d+(?:\.\d+)?(?:px)?\s+(\d+(?:\.\d+)?)px\s+rgba\(\s*var\(\s*--shadow-color-rgb\s*\)\s*,\s*(\d*\.?\d+)\s*\)\s*\)/i,
  );
  if (!m) return null;
  return {
    blur: parseFloat(m[1]),
    alpha: parseFloat(m[2]),
  };
}

// B-04: Auditoría estructural y de monotonicidad de src/styles/elevation.css (Tinta Nocturna y Plata)
export function auditElevationTokenFile(content) {
  const fileFindings = [];
  const clean = stripBlockCommentsPreserveLines(content);
  const relPath = 'styles/elevation.css';

  const pushViolation = (line, val) => {
    fileFindings.push({
      file: relPath,
      line,
      category: 'elevation-tokens',
      val,
    });
  };

  // Extraer bloques top-level selector { cuerpo }
  const blockRe = /([^{}]+)\{([^{}]+)\}/g;
  let lightBlock = null;
  let darkBlock = null;
  let bm;

  while ((bm = blockRe.exec(clean)) !== null) {
    const rawSel = bm[1].trim();
    const body = bm[2];
    const line = getLineNumber(clean, bm.index);
    const selectors = rawSel
      .split(',')
      .map((s) => s.trim().replace(/'/g, '"').replace(/\s+/g, ' '))
      .filter(Boolean);

    if (selectors.length === 1 && selectors[0] === ':root') {
      lightBlock = { rawSel, selectors, body, line };
    } else if (selectors.some((s) => s.includes('dark'))) {
      darkBlock = { rawSel, selectors, body, line };
    }
  }

  if (!lightBlock) {
    pushViolation(1, 'Falta bloque :root (Light Mode) en src/styles/elevation.css');
    return fileFindings;
  }

  if (!darkBlock) {
    pushViolation(1, 'Falta bloque Dark Mode en src/styles/elevation.css');
    return fileFindings;
  }

  // 1. Paridad obligatoria de los 4 selectores Dark Mode
  const requiredDarkSelectors = [
    ':root.dark',
    ':root[data-theme="dark"]',
    '.dark',
    '[data-theme="dark"]',
  ];
  const darkSelSet = new Set(darkBlock.selectors);
  for (const reqSel of requiredDarkSelectors) {
    if (!darkSelSet.has(reqSel)) {
      pushViolation(
        darkBlock.line,
        `Falta selector obligatorio de paridad Dark Mode: ${reqSel}`,
      );
    }
  }

  // Parsear custom properties de cada bloque
  const parseProps = (block) => {
    const map = new Map();
    const propRe = /(--[a-zA-Z0-9_-]+)\s*:\s*([^;]+);/g;
    let pm;
    while ((pm = propRe.exec(block.body)) !== null) {
      map.set(pm[1].trim(), {
        val: pm[2].replace(/\s+/g, ' ').trim(),
        line: block.line + getLineNumber(block.body, pm.index) - 1,
      });
    }
    return map;
  };

  const lightProps = parseProps(lightBlock);
  const darkProps = parseProps(darkBlock);

  // 2. Paridad 1:1 de claves --elevation-* y --drop-shadow-* entre Light y Dark
  const filterTrackedKeys = (propsMap) =>
    [...propsMap.keys()].filter(
      (k) =>
        k.startsWith('--elevation-') ||
        k.startsWith('--drop-shadow-') ||
        k === '--shadow-color-rgb' ||
        k === '--svg-shadow-color' ||
        k === '--svg-shadow-opacity',
    );

  const lightKeys = new Set(filterTrackedKeys(lightProps));
  const darkKeys = new Set(filterTrackedKeys(darkProps));

  for (const k of lightKeys) {
    if (!darkKeys.has(k)) {
      pushViolation(darkBlock.line, `Falta token ${k} en el bloque Dark Mode (paridad 1:1 rota)`);
    }
  }
  for (const k of darkKeys) {
    if (!lightKeys.has(k)) {
      pushViolation(lightBlock.line, `Falta token ${k} en el bloque :root Light Mode (paridad 1:1 rota)`);
    }
  }

  // 3. Consumo de var(--shadow-color-rgb) y prohibición de rgba(0, 0, 0, ...), #000000 y #171F2E
  const checkColorPurity = (propsMap, modeName) => {
    if (!propsMap.has('--shadow-color-rgb')) {
      pushViolation(1, `Falta --shadow-color-rgb en ${modeName}`);
    }

    for (const [key, { val, line }] of propsMap.entries()) {
      if (/#000000\b|#000\b/i.test(val)) {
        pushViolation(line, `${modeName} ${key} contiene #000000/#000 prohibido`);
      }
      if (/#171f2e\b/i.test(val)) {
        pushViolation(line, `${modeName} ${key} contiene #171F2E prohibido`);
      }
      if (/rgba?\(\s*0\s*,\s*0\s*,\s*0(?:\s*,|\s*\))/i.test(val)) {
        pushViolation(line, `${modeName} ${key} contiene rgba(0, 0, 0, ...) literal prohibido`);
      }

      const isStandardShadowToken =
        (key.startsWith('--elevation-') &&
          key !== '--elevation-none' &&
          key !== '--elevation-focus-error' &&
          !(modeName === 'Light' && key === '--elevation-atmospheric')) ||
        key.startsWith('--drop-shadow-');

      if (isStandardShadowToken && !val.includes('var(--shadow-color-rgb)')) {
        pushViolation(
          line,
          `${modeName} ${key} debe consumir var(--shadow-color-rgb) en lugar de color literal`,
        );
      }

      // En Dark Mode (Tinta Nocturna y Plata) se prohíben manchas densas >= 0.70
      if (modeName === 'Dark' && (key.startsWith('--elevation-') || key.startsWith('--drop-shadow-'))) {
        const alphaMatches = [...val.matchAll(/rgba\(\s*var\(\s*--shadow-color-rgb\s*\)\s*,\s*(\d*\.?\d+)\s*\)/gi)];
        for (const am of alphaMatches) {
          if (parseFloat(am[1]) >= 0.7) {
            pushViolation(
              line,
              `Dark ${key} usa opacidad dura ${am[1]} (>= 0.70) incompatible con Tinta Nocturna y Plata`,
            );
          }
        }
      }
    }
  };

  checkColorPurity(lightProps, 'Light');
  checkColorPurity(darkProps, 'Dark');

  // 4. Progresión monotónica verificada numéricamente en Light y en Dark
  const elevationScale = [
    '--elevation-xs',
    '--elevation-sm',
    '--elevation-md',
    '--elevation-lg',
    '--elevation-xl',
  ];
  const dropShadowScale = [
    '--drop-shadow-xs',
    '--drop-shadow-sm',
    '--drop-shadow-md',
  ];

  const checkMonotonicScale = (propsMap, modeName, scale, parser, label) => {
    let prev = null;
    let prevKey = null;
    for (const key of scale) {
      const entry = propsMap.get(key);
      if (!entry) {
        pushViolation(1, `${modeName}: falta token ${key} para validar monotonicidad ${label}`);
        continue;
      }
      const metrics = parser(entry.val);
      if (!metrics) {
        pushViolation(
          entry.line,
          `${modeName} ${key}: no se pudo parsear blur/opacidad canónica (${entry.val})`,
        );
        continue;
      }
      if (prev) {
        if (!(metrics.blur > prev.blur)) {
          pushViolation(
            entry.line,
            `${modeName} ${label}: blur no monotónico (${prevKey}=${prev.blur}px >= ${key}=${metrics.blur}px)`,
          );
        }
        if (!(metrics.alpha > prev.alpha)) {
          pushViolation(
            entry.line,
            `${modeName} ${label}: opacidad no monotónica (${prevKey}=${prev.alpha} >= ${key}=${metrics.alpha})`,
          );
        }
      }
      prev = metrics;
      prevKey = key;
    }
  };

  checkMonotonicScale(lightProps, 'Light', elevationScale, parsePrimaryShadowMetrics, 'elevation');
  checkMonotonicScale(darkProps, 'Dark', elevationScale, parsePrimaryShadowMetrics, 'elevation');
  checkMonotonicScale(lightProps, 'Light', dropShadowScale, parseDropShadowMetrics, 'drop-shadow');
  checkMonotonicScale(darkProps, 'Dark', dropShadowScale, parseDropShadowMetrics, 'drop-shadow');

  return fileFindings;
}

// Escaneo puro de un archivo CSS (exportable para pruebas unitarias y CLI)
export function scanCssContent(relPath, content, tokenRegistry) {
  const reg = tokenRegistry || loadTokenRegistry();
  const clean = stripBlockCommentsPreserveLines(content);
  const fileFindings = [];
  let tokenizedCount = 0;

  // 1. Declaraciones box-shadow (incluye multilínea)
  const boxShadowRegex = /(?<![a-zA-Z0-9_-])(-webkit-)?box-shadow\s*:\s*([^;{}]+)/gi;
  let m;
  while ((m = boxShadowRegex.exec(clean)) !== null) {
    const isWebkit = Boolean(m[1]);
    const val = m[2].trim();
    const status = classifyBoxShadowValue(val, relPath, isWebkit, reg);
    if (status === 'tokenized') {
      tokenizedCount++;
    } else if (status === 'violation') {
      fileFindings.push({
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
      fileFindings.push({
        file: relPath,
        line: getLineNumber(clean, m.index),
        category: 'text-shadow',
        val,
      });
    }
  }

  // 3. Declaraciones filter / -webkit-filter con drop-shadow(...) literal o var(--drop-shadow-*) inexistente
  const filterRegex = /(?<![a-zA-Z0-9_-])(?:-webkit-)?filter\s*:\s*([^;{}]+)/gi;
  while ((m = filterRegex.exec(clean)) !== null) {
    const val = m[1].replace(/!important/gi, '').replace(/\s+/g, ' ').trim();
    if (/drop-shadow\s*\(/i.test(val)) {
      fileFindings.push({
        file: relPath,
        line: getLineNumber(clean, m.index),
        category: 'drop-shadow',
        val,
      });
      continue;
    }

    const dropVarRe = /var\(\s*(--drop-shadow-[a-zA-Z0-9_-]+)\s*(?:,|\))/g;
    let dm;
    while ((dm = dropVarRe.exec(val)) !== null) {
      if (!reg.dropShadowTokens.has(dm[1])) {
        fileFindings.push({
          file: relPath,
          line: getLineNumber(clean, m.index),
          category: 'drop-shadow-token',
          val: `Token inexistente: ${dm[1]}`,
        });
      }
    }
  }

  // 4. B-03: Validar cualquier referencia var(--elevation-*) o var(--drop-shadow-*) en custom properties locales
  const customPropShadowRe = /(?<![a-zA-Z0-9_-])--[a-zA-Z0-9_-]+\s*:\s*([^;{}]+)/g;
  while ((m = customPropShadowRe.exec(clean)) !== null) {
    const val = m[1].trim();
    const elevRefRe = /var\(\s*(--elevation-[a-zA-Z0-9_-]+)\s*(?:,|\))/g;
    let em;
    while ((em = elevRefRe.exec(val)) !== null) {
      if (!reg.elevationTokens.has(em[1])) {
        fileFindings.push({
          file: relPath,
          line: getLineNumber(clean, m.index),
          category: 'elevation-token',
          val: `Token inexistente: ${em[1]}`,
        });
      }
    }
    const dropRefRe = /var\(\s*(--drop-shadow-[a-zA-Z0-9_-]+)\s*(?:,|\))/g;
    let dm;
    while ((dm = dropRefRe.exec(val)) !== null) {
      if (!reg.dropShadowTokens.has(dm[1])) {
        fileFindings.push({
          file: relPath,
          line: getLineNumber(clean, m.index),
          category: 'drop-shadow-token',
          val: `Token inexistente: ${dm[1]}`,
        });
      }
    }
  }

  return { findings: fileFindings, tokenizedCount };
}

// Extrae todos los literales de cadena y tramos estáticos de template literals dentro de una expresión AST
function collectStringValuesFromExpr(node, out = []) {
  if (!node) return out;
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    out.push({ text: node.text, isTemplate: false, node });
    return out;
  }
  if (ts.isTemplateExpression(node)) {
    // Reconstruir representación con marcador para detectar valores literales aunque haya interpolaciones
    let combined = node.head.text;
    for (const span of node.templateSpans) {
      combined += '${expr}' + span.literal.text;
    }
    out.push({ text: combined, isTemplate: true, node });
    return out;
  }
  if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) {
    collectStringValuesFromExpr(node.expression, out);
    return out;
  }
  if (ts.isConditionalExpression(node)) {
    collectStringValuesFromExpr(node.whenTrue, out);
    collectStringValuesFromExpr(node.whenFalse, out);
    return out;
  }
  if (ts.isBinaryExpression(node)) {
    collectStringValuesFromExpr(node.left, out);
    collectStringValuesFromExpr(node.right, out);
    return out;
  }
  return out;
}

// Verifica si una expresión JSX/TSX de floodColor o floodOpacity contiene literales hardcodeados (B-01)
function hasHardcodedSvgShadowLiteral(node, propKind) {
  if (!node) return false;
  let found = false;

  const isAllowedSvgToken = (txt) => {
    const trimmed = txt.trim();
    if (propKind === 'color') return /^var\(\s*--svg-shadow-color\s*\)$/.test(trimmed);
    if (propKind === 'opacity') return /^var\(\s*--svg-shadow-opacity\s*\)$/.test(trimmed);
    return false;
  };

  const walk = (n) => {
    if (found) return;
    if (ts.isNumericLiteral(n)) {
      found = true;
      return;
    }
    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) {
      if (!isAllowedSvgToken(n.text)) {
        found = true;
      }
      return;
    }
    if (ts.isTemplateExpression(n)) {
      found = true;
      return;
    }
    ts.forEachChild(n, walk);
  };

  walk(node);
  return found;
}

// B-01, B-02 y B-05: Escaneo AST TypeScript multilínea de archivos .tsx / .ts / .jsx / .js
export function scanScriptContent(relPath, content, isJsx, tokenRegistry) {
  const reg = tokenRegistry || loadTokenRegistry();
  const fileFindings = [];
  let tokenizedCount = 0;

  const scriptKind = isJsx ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(relPath, content, ts.ScriptTarget.Latest, true, scriptKind);

  const getLine = (node) => sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;

  const checkTailwindClasses = (chunks, lineNo) => {
    for (const chunk of chunks) {
      const staticChunk = chunk.text.replace(/\$\{expr\}/g, ' ').replace(/\$\{[^}]*\}/g, ' ');
      const tokens = staticChunk.split(/\s+/).filter(Boolean);
      for (const token of tokens) {
        const base = token.split(':').pop() || '';
        const isDropShadowTw = /^drop-shadow(?:-[a-zA-Z0-9_.\[\]/%-]+)?$/.test(base);
        const isRawShadowTw =
          base === 'shadow' ||
          (/^shadow-[a-zA-Z0-9_.\[\]/%-]+$/.test(base) && !ALLOWED_TAILWIND_SHADOWS.has(base));

        if (isDropShadowTw || isRawShadowTw) {
          fileFindings.push({
            file: relPath,
            line: lineNo,
            category: 'tailwind-shadow',
            val: token,
          });
        }
      }
    }
  };

  const checkFeDropShadowElement = (openElem) => {
    const isCanonicalHelper = relPath === CANONICAL_SVG_SHADOW_HELPER;
    if (isCanonicalHelper) return;

    for (const attr of openElem.attributes.properties) {
      if (!ts.isJsxAttribute(attr) || !attr.name || !attr.initializer) continue;
      const attrName = attr.name.getText(sf);

      if (attrName === 'floodColor' || attrName === 'flood-color') {
        if (hasHardcodedSvgShadowLiteral(attr.initializer, 'color')) {
          fileFindings.push({
            file: relPath,
            line: getLine(attr),
            category: 'svg-feDropShadow',
            val: attr.getText(sf).replace(/\s+/g, ' '),
          });
        }
      } else if (attrName === 'floodOpacity' || attrName === 'flood-opacity') {
        if (hasHardcodedSvgShadowLiteral(attr.initializer, 'opacity')) {
          fileFindings.push({
            file: relPath,
            line: getLine(attr),
            category: 'svg-feDropShadow',
            val: attr.getText(sf).replace(/\s+/g, ' '),
          });
        }
      } else if (
        attrName === 'style' &&
        ts.isJsxExpression(attr.initializer) &&
        attr.initializer.expression &&
        ts.isObjectLiteralExpression(attr.initializer.expression)
      ) {
        for (const prop of attr.initializer.expression.properties) {
          if (!ts.isPropertyAssignment(prop)) continue;
          const propName = prop.name.getText(sf).replace(/^['"]|['"]$/g, '');
          if (propName === 'floodColor' && hasHardcodedSvgShadowLiteral(prop.initializer, 'color')) {
            fileFindings.push({
              file: relPath,
              line: getLine(prop),
              category: 'svg-feDropShadow',
              val: prop.getText(sf).replace(/\s+/g, ' '),
            });
          } else if (propName === 'floodOpacity' && hasHardcodedSvgShadowLiteral(prop.initializer, 'opacity')) {
            fileFindings.push({
              file: relPath,
              line: getLine(prop),
              category: 'svg-feDropShadow',
              val: prop.getText(sf).replace(/\s+/g, ' '),
            });
          }
        }
      }
    }
  };

  const visit = (node) => {
    // B-05: Propiedades inline boxShadow, textShadow y filter en objetos JS/TS (soporta multilínea, template literals y ternarios)
    if (ts.isPropertyAssignment(node)) {
      const propName = node.name.getText(sf).replace(/^['"]|['"]$/g, '');

      if (propName === 'boxShadow' || propName === 'WebkitBoxShadow') {
        const values = collectStringValuesFromExpr(node.initializer);
        for (const item of values) {
          const status = classifyBoxShadowValue(item.text, relPath, false, reg);
          if (status === 'tokenized') {
            tokenizedCount++;
          } else if (status === 'violation') {
            fileFindings.push({
              file: relPath,
              line: getLine(item.node),
              category: 'boxShadow-inline',
              val: item.text.replace(/\s+/g, ' '),
            });
          }
        }
      } else if (propName === 'textShadow') {
        const values = collectStringValuesFromExpr(node.initializer);
        for (const item of values) {
          const normalized = item.text.replace(/!important/gi, '').replace(/\s+/g, ' ').trim();
          if (normalized && !/^(?:none|inherit|unset|initial)$/i.test(normalized)) {
            fileFindings.push({
              file: relPath,
              line: getLine(item.node),
              category: 'textShadow-inline',
              val: normalized,
            });
          }
        }
      } else if (propName === 'filter' || propName === 'WebkitFilter') {
        const values = collectStringValuesFromExpr(node.initializer);
        for (const item of values) {
          const normalized = item.text.replace(/\s+/g, ' ').trim();
          if (/drop-shadow\s*\(/i.test(normalized)) {
            fileFindings.push({
              file: relPath,
              line: getLine(item.node),
              category: 'drop-shadow-inline',
              val: normalized,
            });
            continue;
          }
          const dropVarRe = /var\(\s*(--drop-shadow-[a-zA-Z0-9_-]+)\s*(?:,|\))/g;
          let dm;
          while ((dm = dropVarRe.exec(normalized)) !== null) {
            if (!reg.dropShadowTokens.has(dm[1])) {
              fileFindings.push({
                file: relPath,
                line: getLine(item.node),
                category: 'drop-shadow-token',
                val: `Token inexistente: ${dm[1]}`,
              });
            }
          }
        }
      }
    }

    // B-01 y B-02: Elementos JSX (<feDropShadow> y className)
    if (isJsx && (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node))) {
      const tag = node.tagName.getText(sf);
      if (tag === 'feDropShadow') {
        checkFeDropShadowElement(node);
      }

      for (const attr of node.attributes.properties) {
        if (!ts.isJsxAttribute(attr) || !attr.name || !attr.initializer) continue;
        if (attr.name.getText(sf) !== 'className') continue;

        const chunks = [];
        if (ts.isStringLiteral(attr.initializer)) {
          chunks.push({ text: attr.initializer.text, node: attr.initializer });
        } else if (ts.isJsxExpression(attr.initializer) && attr.initializer.expression) {
          const collectAnyStrings = (n) => {
            if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) {
              chunks.push({ text: n.text, node: n });
              return;
            }
            if (ts.isTemplateExpression(n)) {
              chunks.push({ text: n.head.text, node: n.head });
              for (const span of n.templateSpans) {
                collectAnyStrings(span.expression);
                chunks.push({ text: span.literal.text, node: span.literal });
              }
              return;
            }
            ts.forEachChild(n, collectAnyStrings);
          };
          collectAnyStrings(attr.initializer.expression);
        }

        for (const ch of chunks) {
          checkTailwindClasses([ch], getLine(ch.node));
        }
      }
    }

    // Detectar cualquier drop-shadow(...) literal suelto en cadenas TSX/TS (fuera de propiedades filter ya reportadas)
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      if (/drop-shadow\s*\(/i.test(node.text)) {
        const lineNo = getLine(node);
        const alreadyReported = fileFindings.some(
          (f) => f.line === lineNo && f.category === 'drop-shadow-inline',
        );
        if (!alreadyReported) {
          fileFindings.push({
            file: relPath,
            line: lineNo,
            category: 'drop-shadow-inline',
            val: node.text.replace(/\s+/g, ' '),
          });
        }
      }
    }

    ts.forEachChild(node, visit);
  };

  visit(sf);

  return { findings: fileFindings, tokenizedCount };
}

export function runElevationAudit(srcDir = SRC_DIR) {
  let totalFilesScanned = 0;
  let totalTokenizedShadows = 0;
  const findings = [];
  const tokenRegistry = loadTokenRegistry(srcDir);

  // B-04: Auditar estructural y numéricamente src/styles/elevation.css
  const elevationFilePath = path.join(srcDir, 'styles/elevation.css');
  if (fs.existsSync(elevationFilePath)) {
    totalFilesScanned++;
    const elevationContent = fs.readFileSync(elevationFilePath, 'utf8');
    findings.push(...auditElevationTokenFile(elevationContent));
  }

  function scanDirectory(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      const relPath = path.relative(srcDir, fullPath).replace(/\\/g, '/');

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
          const res = scanCssContent(relPath, content, tokenRegistry);
          totalTokenizedShadows += res.tokenizedCount;
          findings.push(...res.findings);
        } else {
          const res = scanScriptContent(
            relPath,
            content,
            /\.(tsx|jsx)$/.test(entry.name),
            tokenRegistry,
          );
          totalTokenizedShadows += res.tokenizedCount;
          findings.push(...res.findings);
        }
      }
    }
  }

  scanDirectory(srcDir);

  return { totalFilesScanned, totalTokenizedShadows, findings };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const { totalFilesScanned, totalTokenizedShadows, findings } = runElevationAudit(SRC_DIR);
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
    console.log('  ❌ DO NOT USE: literal box-shadow, text-shadow, drop-shadow(...), <feDropShadow> literals, phantom tokens or Tailwind shadow classes.');
    console.log('  ✅ ALWAYS USE: real tokens from src/styles/elevation.css (var(--elevation-*), var(--drop-shadow-*), ChartBarShadowFilter), var(--focus-ring) or none.');
    console.log('============================================================\n');

    process.exit(1);
  } else {
    console.log('🎉 Clean! 0 elevation violations detected.\n');
  }
}
