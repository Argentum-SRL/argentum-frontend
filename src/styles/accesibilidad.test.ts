import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const FRONT_ROOT = path.resolve(__dirname, '../..');
const SRC_DIR = path.resolve(__dirname, '..');

function listarArchivos(
  dir: string,
  ext: string,
  excluirDiseno = true,
  acc: string[] = [],
): string[] {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    const norm = full.replace(/\\/g, '/');
    if (excluirDiseno && norm.includes('/pages/admin/diseno/')) continue;
    if (ent.isDirectory()) {
      listarArchivos(full, ext, excluirDiseno, acc);
    } else if (ent.name.endsWith(ext) && !ent.name.includes('.test.')) {
      acc.push(full);
    }
  }
  return acc;
}

describe('Accesibilidad (fase_k2_noche — Parte A)', () => {
  it('AC.1: index.html tiene lang="es-AR"', () => {
    const html = fs.readFileSync(path.join(FRONT_ROOT, 'index.html'), 'utf-8');
    expect(html).toMatch(/<html[^>]*\blang=["']es-AR["']/i);
  });

  it('AC.2: cada página del router importa y llama a useTituloPagina', () => {
    const routerCode = fs.readFileSync(
      path.join(SRC_DIR, 'router/index.tsx'),
      'utf-8',
    );
    const lazyRe = /lazy\(\s*\(\)\s*=>\s*import\(['"]@\/([^'"]+)['"]\)\s*\)/g;
    const paginas: string[] = [];
    let m: RegExpExecArray | null;
    while ((m = lazyRe.exec(routerCode)) !== null) {
      if (m[1].endsWith('DisenoPage')) continue;
      paginas.push(m[1]);
    }
    expect(paginas.length).toBeGreaterThanOrEqual(20);

    const faltan: string[] = [];
    for (const rel of paginas) {
      const full = path.join(SRC_DIR, `${rel}.tsx`);
      if (!fs.existsSync(full)) continue;
      const code = fs.readFileSync(full, 'utf-8');
      const tieneImport = /import\s+\{[^}]*useTituloPagina[^}]*\}\s+from/.test(code);
      const tieneLlamada = /\buseTituloPagina\s*\(/.test(code);
      if (!tieneImport || !tieneLlamada) {
        faltan.push(rel);
      }
    }
    expect(faltan).toEqual([]);
  });

  it('AC.3: ningún div/span con onClick interactivo carece de role y tabIndex', () => {
    const archivos = listarArchivos(SRC_DIR, '.tsx');
    const fallos: string[] = [];
    const soloStopPropRe =
      /^\{\s*\(?[a-zA-Z_]*\)?\s*=>\s*[a-zA-Z_]+\.stopPropagation\(\)\s*\}$/;

    for (const file of archivos) {
      const code = fs.readFileSync(file, 'utf-8');
      if (!code.includes('onClick')) continue;
      const sf = ts.createSourceFile(
        file,
        code,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX,
      );
      const rel = path.relative(SRC_DIR, file).replace(/\\/g, '/');

      const visitar = (node: ts.Node) => {
        if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
          const tag = node.tagName.getText(sf);
          if (tag === 'div' || tag === 'span') {
            const attrs: Record<string, string> = {};
            for (const a of node.attributes.properties) {
              if (ts.isJsxAttribute(a)) {
                attrs[a.name.getText(sf)] = a.initializer
                  ? a.initializer.getText(sf)
                  : 'true';
              }
            }
            if (attrs.onClick) {
              const rawClick = attrs.onClick.replace(/\s+/g, ' ').trim();
              if (!soloStopPropRe.test(rawClick)) {
                if (!attrs.role || !attrs.tabIndex) {
                  const ln =
                    sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
                  fallos.push(`${rel}:${ln} <${tag}> sin role o tabIndex`);
                }
              }
            }
          }
        }
        ts.forEachChild(node, visitar);
      };
      visitar(sf);
    }
    expect(fallos).toEqual([]);
  });

  it('AC.4: todo outline: none / 0 en .css tiene :focus-visible en el archivo', () => {
    const archivos = listarArchivos(SRC_DIR, '.css');
    const fallos: string[] = [];

    for (const file of archivos) {
      const rel = path.relative(SRC_DIR, file).replace(/\\/g, '/');
      if (rel === 'components/dashboard/BalanceCard/BalanceCard.module.css') {
        continue;
      }
      const clean = fs
        .readFileSync(file, 'utf-8')
        .replace(/\/\*[\s\S]*?\*\//g, '');
      if (/\boutline\s*:\s*(?:none|0)\b/i.test(clean)) {
        if (!/:focus-visible\b/.test(clean) && !/:focus-within\b/.test(clean)) {
          fallos.push(`${rel}: usa outline: none/0 sin :focus-visible`);
        }
      }
    }
    expect(fallos).toEqual([]);
  });

  it('AC.5: todo @keyframes de src tiene @media (prefers-reduced-motion: reduce)', () => {
    const archivos = listarArchivos(SRC_DIR, '.css');
    const indexCss = fs.readFileSync(path.join(SRC_DIR, 'index.css'), 'utf-8');
    const indexCubreGlobal =
      /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)[\s\S]*animation-duration/i.test(
        indexCss,
      );

    const fallos: string[] = [];
    for (const file of archivos) {
      const rel = path.relative(SRC_DIR, file).replace(/\\/g, '/');
      if (rel === 'components/dashboard/BalanceCard/BalanceCard.module.css') {
        continue;
      }
      const clean = fs
        .readFileSync(file, 'utf-8')
        .replace(/\/\*[\s\S]*?\*\//g, '');
      if (/@keyframes\s+[a-zA-Z0-9_-]+/.test(clean)) {
        const tieneLocal = /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/i.test(
          clean,
        );
        if (!tieneLocal && !indexCubreGlobal) {
          fallos.push(`${rel}: @keyframes sin prefers-reduced-motion`);
        }
      }
    }
    expect(fallos).toEqual([]);
  });

  it('AC.6: FinancialContextBanner.tsx no usa conSigno con saldo_disponible', () => {
    const code = fs.readFileSync(
      path.join(SRC_DIR, 'components/tools/FinancialContextBanner.tsx'),
      'utf-8',
    );
    expect(code).not.toMatch(/conSigno\s*\(\s*saldo_disponible\b/);
    expect(code).toMatch(/formatMonto\s*\(\s*saldo_disponible\b/);
  });
});
