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

  it('AC.7: inputs embebidos en cards no dibujan recuadro interno en :focus-visible', () => {
    // Decisión permanente de Sebastián (01/12/2026): el foco lo marca el contenedor externo
    // (:focus-within), nunca un outline o box-shadow interno en el <input> dentro del card.
    const inputsEmbebidos: ReadonlyArray<readonly [string, string]> = [
      ['components/ui/MontoInput/MontoInput.module.css', '.montoHeroField'],
      ['components/transacciones/TransaccionModal.parte1.css', '.montoHeroField'],
      ['components/billeteras/BankPickerModal.parte2.css', '.saldoInput'],
      ['components/presupuestos/AlertasPorcentajeCampo.module.css', '.porcentajeField'],
      ['components/tarjetas/TarjetaModal.module.css', '.cardDigitsInput'],
      ['components/tarjetas/TarjetaModal.module.css', '.cycleValueInput'],
      ['components/tarjetas/TarjetaModal.module.css', '.percepcionInputNumber'],
      ['components/tools/ToolsComponents.parte4.css', '.fwNumInput'],
      ['components/tools/ToolsComponents.parte5.css', '.wbCustomInput'],
      ['components/transacciones/FilterBar.parte1.css', '.popoverSearchInput'],
      ['pages/auth/phone-login/PhoneLoginPage.module.css', '.phoneInput'],
    ];

    const fallos: string[] = [];
    for (const [rel, selector] of inputsEmbebidos) {
      const clean = fs
        .readFileSync(path.join(SRC_DIR, rel), 'utf-8')
        .replace(/\/\*[\s\S]*?\*\//g, '');
      const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const blockRe = new RegExp(
        `${escaped}:focus-visible\\b[^{]*\\{([^}]*)\\}`,
        'g',
      );
      let m: RegExpExecArray | null;
      while ((m = blockRe.exec(clean)) !== null) {
        const decls = m[1]
          .split(';')
          .map((d) => d.trim())
          .filter(Boolean);
        let tieneRecuadroInterno = false;
        for (const decl of decls) {
          const idx = decl.indexOf(':');
          if (idx === -1) continue;
          const prop = decl.slice(0, idx).trim().toLowerCase();
          const val = decl.slice(idx + 1).trim().toLowerCase();
          if (prop === 'outline' && val !== 'none' && val !== '0') {
            tieneRecuadroInterno = true;
          }
          if (prop === 'box-shadow' && val !== 'none') {
            tieneRecuadroInterno = true;
          }
        }
        if (tieneRecuadroInterno) {
          fallos.push(`${rel} ${selector}:focus-visible dibuja recuadro interno`);
        }
      }
    }
    expect(fallos).toEqual([]);
  });

  it('AC.8: cada contenedor de input embebido marca el foco visible con :focus-within', () => {
    // Tabla fija (archivo + clase del contenedor) armada con el listado de la Parte A.
    const contenedores: ReadonlyArray<readonly [string, string]> = [
      ['components/ui/MontoInput/MontoInput.module.css', '.montoHero'],
      ['components/transacciones/TransaccionModal.parte1.css', '.montoHero'],
      ['components/billeteras/BankPickerModal.parte2.css', '.saldoWrap'],
      ['components/presupuestos/AlertasPorcentajeCampo.module.css', '.inputBox'],
      ['components/tarjetas/TarjetaModal.module.css', '.cardDigitsHero'],
      ['components/tarjetas/TarjetaModal.module.css', '.cycleDualCard'],
      ['components/tarjetas/TarjetaModal.module.css', '.percepcionCard'],
      ['components/tools/ToolsComponents.parte4.css', '.fwInlineInput'],
      ['components/tools/ToolsComponents.parte5.css', '.wbCustomCuotasWrap'],
      ['components/transacciones/FilterBar.parte1.css', '.popoverSearchBox'],
      ['pages/auth/phone-login/PhoneLoginPage.module.css', '.phoneInputWrap'],
      ['components/layout/AppLayout/SearchModal.module.css', '.formHeader'],
      ['components/suscripciones/SuscripcionModal.module.css', '.inlineNameWrap'],
      ['components/billeteras/BankPickerModal.parte1.css', '.inlineNameWrap'],
      ['components/billeteras/BankPickerModal.parte1.css', '.bankPreviewInputWrapper'],
    ];

    const fallos: string[] = [];
    for (const [rel, selector] of contenedores) {
      const clean = fs
        .readFileSync(path.join(SRC_DIR, rel), 'utf-8')
        .replace(/\/\*[\s\S]*?\*\//g, '');
      const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const blockRe = new RegExp(
        `${escaped}:focus-within\\b[^{]*\\{([^}]*)\\}`,
        'g',
      );
      let tieneFocoVisible = false;
      let m: RegExpExecArray | null;
      while ((m = blockRe.exec(clean)) !== null) {
        const decls = m[1]
          .split(';')
          .map((d) => d.trim())
          .filter(Boolean);
        for (const decl of decls) {
          const idx = decl.indexOf(':');
          if (idx === -1) continue;
          const prop = decl.slice(0, idx).trim().toLowerCase();
          const val = decl.slice(idx + 1).trim().toLowerCase();
          if (
            (prop === 'border-color' || prop === 'border-bottom-color') &&
            val !== 'none' &&
            val !== 'transparent' &&
            val !== '0'
          ) {
            tieneFocoVisible = true;
          }
          if (prop === 'outline' && val !== 'none' && val !== '0') {
            tieneFocoVisible = true;
          }
          if (
            prop === 'box-shadow' &&
            val !== 'none' &&
            val !== '0' &&
            val !== 'var(--elevation-none)'
          ) {
            tieneFocoVisible = true;
          }
        }
      }
      if (!tieneFocoVisible) {
        fallos.push(`${rel} ${selector}:focus-within sin foco visible`);
      }
    }
    expect(fallos).toEqual([]);
  });

  it('AC.9: ningún .css usa var(--focus-ring) en outline ni duplica :focus-visible:focus-visible', () => {
    // --focus-ring es un valor de box-shadow (0 0 0 3px ...), inválido como color en outline.
    const archivos = listarArchivos(SRC_DIR, '.css', false);
    const fallos: string[] = [];

    for (const file of archivos) {
      const rel = path.relative(SRC_DIR, file).replace(/\\/g, '/');
      const clean = fs
        .readFileSync(file, 'utf-8')
        .replace(/\/\*[\s\S]*?\*\//g, '');
      const lines = clean.split(/\r?\n/);
      lines.forEach((line, idx) => {
        if (/outline\s*:[^;]*var\(\s*--focus-ring\b/i.test(line)) {
          fallos.push(`${rel}:${idx + 1} usa var(--focus-ring) dentro de outline`);
        }
        if (/:focus-visible:focus-visible\b/i.test(line)) {
          fallos.push(`${rel}:${idx + 1} contiene selector duplicado :focus-visible:focus-visible`);
        }
      });
    }

    expect(fallos).toEqual([]);
  });

  it('AC.10: todo <button> nativo o <IconButton> sin texto visible directo declara aria-label o aria-labelledby', () => {
    const archivos = listarArchivos(SRC_DIR, '.tsx');
    const fallos: string[] = [];

    const COMPONENTES_TEXTO = new Set(['MontoFit', 'TextoConAyuda']);

    const tieneAriaLabel = (attrs: ts.JsxAttributes, sf: ts.SourceFile): boolean => {
      for (const prop of attrs.properties) {
        if (ts.isJsxAttribute(prop)) {
          const name = prop.name.getText(sf);
          if ((name === 'aria-label' || name === 'aria-labelledby') && prop.initializer) {
            return true;
          }
        }
      }
      return false;
    };

    const exprPuedeTenerTexto = (expr: ts.Expression, sf: ts.SourceFile): boolean => {
      if (ts.isParenthesizedExpression(expr)) {
        return exprPuedeTenerTexto(expr.expression, sf);
      }
      if (ts.isJsxElement(expr)) {
        return elementoTieneTextoVisible(expr, sf);
      }
      if (ts.isJsxSelfClosingElement(expr)) {
        const tag = expr.tagName.getText(sf);
        return COMPONENTES_TEXTO.has(tag);
      }
      if (ts.isJsxFragment(expr)) {
        return hijosTienenTextoVisible(expr.children, sf);
      }
      if (ts.isConditionalExpression(expr)) {
        return (
          exprPuedeTenerTexto(expr.whenTrue, sf) ||
          exprPuedeTenerTexto(expr.whenFalse, sf)
        );
      }
      if (ts.isBinaryExpression(expr)) {
        return exprPuedeTenerTexto(expr.right, sf);
      }
      if (
        expr.kind === ts.SyntaxKind.NullKeyword ||
        expr.kind === ts.SyntaxKind.FalseKeyword ||
        expr.kind === ts.SyntaxKind.TrueKeyword ||
        expr.kind === ts.SyntaxKind.UndefinedKeyword
      ) {
        return false;
      }
      return true;
    };

    const elementoTieneTextoVisible = (el: ts.JsxElement, sf: ts.SourceFile): boolean => {
      const tag = el.openingElement.tagName.getText(sf);
      if (tag === 'svg') return false;
      if (COMPONENTES_TEXTO.has(tag)) return true;
      return hijosTienenTextoVisible(el.children, sf);
    };

    const hijosTienenTextoVisible = (
      children: ts.NodeArray<ts.JsxChild>,
      sf: ts.SourceFile,
    ): boolean => {
      for (const ch of children) {
        if (ts.isJsxText(ch)) {
          if (ch.getText(sf).trim().length > 0) return true;
        } else if (ts.isJsxElement(ch)) {
          if (elementoTieneTextoVisible(ch, sf)) return true;
        } else if (ts.isJsxSelfClosingElement(ch)) {
          const tag = ch.tagName.getText(sf);
          if (COMPONENTES_TEXTO.has(tag)) return true;
        } else if (ts.isJsxFragment(ch)) {
          if (hijosTienenTextoVisible(ch.children, sf)) return true;
        } else if (ts.isJsxExpression(ch) && ch.expression) {
          if (exprPuedeTenerTexto(ch.expression, sf)) return true;
        }
      }
      return false;
    };

    for (const file of archivos) {
      const rel = path.relative(SRC_DIR, file).replace(/\\/g, '/');
      if (
        rel === 'components/ui/Button/Button.tsx' ||
        rel === 'components/ui/IconButton/IconButton.tsx'
      ) {
        continue;
      }
      const code = fs.readFileSync(file, 'utf-8');
      if (!code.includes('<button') && !code.includes('<IconButton')) continue;
      const sf = ts.createSourceFile(
        file,
        code,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX,
      );

      const visitar = (node: ts.Node) => {
        if (ts.isJsxSelfClosingElement(node)) {
          const tag = node.tagName.getText(sf);
          if (tag === 'IconButton' || tag === 'button') {
            if (!tieneAriaLabel(node.attributes, sf)) {
              const ln = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
              fallos.push(`${rel}:${ln} <${tag} /> sin aria-label ni aria-labelledby`);
            }
          }
        } else if (ts.isJsxElement(node)) {
          const tag = node.openingElement.tagName.getText(sf);
          if (tag === 'IconButton') {
            if (!tieneAriaLabel(node.openingElement.attributes, sf)) {
              const ln = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
              fallos.push(`${rel}:${ln} <IconButton> sin aria-label ni aria-labelledby`);
            }
          } else if (tag === 'button') {
            if (
              !tieneAriaLabel(node.openingElement.attributes, sf) &&
              !hijosTienenTextoVisible(node.children, sf)
            ) {
              const ln = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
              fallos.push(`${rel}:${ln} <button> icon-only sin aria-label ni aria-labelledby`);
            }
          }
        }
        ts.forEachChild(node, visitar);
      };

      visitar(sf);
    }

    expect(fallos).toEqual([]);
  });
});
