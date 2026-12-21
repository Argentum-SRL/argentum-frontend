import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { parsearHex, type RgbColor } from './contraste';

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
      ['components/presupuestos/AlertasPorcentajeCampo.module.css', '.porcentajeField'],
      ['components/tarjetas/TarjetaModal.module.css', '.cardDigitsInput'],
      ['components/tarjetas/TarjetaModal.module.css', '.percepcionInputNumber'],
      ['components/transacciones/FilterBar.parte1.css', '.popoverSearchInput'],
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
      ['components/presupuestos/AlertasPorcentajeCampo.module.css', '.inputBox'],
      ['components/tarjetas/TarjetaModal.module.css', '.cardDigitsHero'],
      ['components/tarjetas/TarjetaModal.module.css', '.percepcionCard'],
      ['components/transacciones/FilterBar.parte1.css', '.popoverSearchBox'],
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

  it('AC.11: todos los tokens Light y Dark cumplen WCAG 2.2 AA (>= 4.5:1 texto, >= 3.0:1 controles/foco)', () => {
    const extraerTokens = (css: string) => {
      const limpio = css.replace(/\/\*[\s\S]*?\*\//g, '');
      const light: Record<string, string> = {};
      const dark: Record<string, string> = {};
      const bloqueRe = /([^{}@]+)\{([^{}]+)\}/g;
      let m: RegExpExecArray | null;
      while ((m = bloqueRe.exec(limpio)) !== null) {
        const sel = m[1].trim();
        const cuerpo = m[2];
        const esDark = /dark/i.test(sel);
        const esLight = /:root/.test(sel) && !esDark;
        if (!esLight && !esDark) continue;
        const destino = esDark ? dark : light;
        const declRe = /(--[a-zA-Z0-9_-]+)\s*:\s*([^;]+);/g;
        let dm: RegExpExecArray | null;
        while ((dm = declRe.exec(cuerpo)) !== null) {
          destino[dm[1].trim()] = dm[2].trim();
        }
      }
      return { light, dark };
    };

    const indexCss = fs.readFileSync(path.join(SRC_DIR, 'index.css'), 'utf-8');
    const tokensCss = fs.readFileSync(path.join(SRC_DIR, 'styles/tokens.css'), 'utf-8');
    const elevationCss = fs.readFileSync(path.join(SRC_DIR, 'styles/elevation.css'), 'utf-8');
    const idxToks = extraerTokens(indexCss);
    const baseToks = extraerTokens(tokensCss);
    const elevToks = extraerTokens(elevationCss);

    const light: Record<string, string> = {
      ...baseToks.light,
      ...elevToks.light,
      ...idxToks.light,
    };
    const dark: Record<string, string> = {
      ...light,
      ...baseToks.dark,
      ...elevToks.dark,
      ...idxToks.dark,
    };

    const rgbALum = ({ r, g, b }: RgbColor): number => {
      const canal = (v: number): number => {
        const s = v / 255;
        return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
    };

    const contrasteRgb = (a: RgbColor, b: RgbColor): number => {
      const l1 = rgbALum(a);
      const l2 = rgbALum(b);
      const hi = Math.max(l1, l2);
      const lo = Math.min(l1, l2);
      return Number(((hi + 0.05) / (lo + 0.05)).toFixed(2));
    };

    const componerSobre = (fg: RgbColor, alpha: number, bg: RgbColor): RgbColor => ({
      r: Math.round(fg.r * alpha + bg.r * (1 - alpha)),
      g: Math.round(fg.g * alpha + bg.g * (1 - alpha)),
      b: Math.round(fg.b * alpha + bg.b * (1 - alpha)),
    });

    const resolverColor = (
      expr: string,
      toks: Record<string, string>,
      fondoBase: RgbColor,
      depth = 0,
    ): RgbColor => {
      if (depth > 8) throw new Error(`Recursión infinita resolviendo color: ${expr}`);
      let val = expr.trim();

      // Si es box-shadow (ej. --focus-ring: 0 0 0 3px color-mix(...)), extraer la parte de color
      const shadowPrefix = val.match(/^(?:0(?:px)?\s+){3}\d+(?:\.\d+)?px\s+(.+)$/i);
      if (shadowPrefix) {
        val = shadowPrefix[1].trim();
      }

      const varMatch = val.match(/^var\(\s*(--[a-zA-Z0-9_-]+)\s*\)$/);
      if (varMatch) {
        const target = toks[varMatch[1]];
        if (!target) throw new Error(`Token indefinido: ${varMatch[1]}`);
        return resolverColor(target, toks, fondoBase, depth + 1);
      }

      if (val.startsWith('#')) {
        return parsearHex(val);
      }

      const rgbaMatch = val.match(
        /^rgba\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*\)$/i,
      );
      if (rgbaMatch) {
        const fg: RgbColor = {
          r: Number(rgbaMatch[1]),
          g: Number(rgbaMatch[2]),
          b: Number(rgbaMatch[3]),
        };
        return componerSobre(fg, Number(rgbaMatch[4]), fondoBase);
      }

      const mixMatch = val.match(
        /^color-mix\(\s*in\s+srgb\s*,\s*([^,]+?)\s+(\d+(?:\.\d+)?)%\s*,\s*(.+)\)$/i,
      );
      if (mixMatch) {
        const fg = resolverColor(mixMatch[1].trim(), toks, fondoBase, depth + 1);
        const pct = Number(mixMatch[2]) / 100;
        const segundo = mixMatch[3].trim();
        const bg =
          segundo === 'transparent'
            ? fondoBase
            : resolverColor(segundo, toks, fondoBase, depth + 1);
        return componerSobre(fg, pct, bg);
      }

      throw new Error(`Formato de color no soportado en AC.11: "${val}"`);
    };

    const paresTexto: ReadonlyArray<readonly [string, string, string]> = [
      ['--text', '--page', 'Texto principal sobre --page'],
      ['--text-2', '--page', 'Texto-2 sobre --page'],
      ['--text-3', '--page', 'Texto-3 sobre --page'],
      ['--text', '--surface', 'Texto principal sobre --surface'],
      ['--text-2', '--surface', 'Texto-2 sobre --surface'],
      ['--text-3', '--surface', 'Texto-3 sobre --surface'],
      ['--silver', '--surface', 'Silver sobre --surface'],
      ['--text-3', '--surface-2', 'Texto-3 sobre --surface-2'],
      ['--text', '--surface-alt', 'Texto sobre --surface-alt'],
      ['--text-2', '--surface-alt', 'Texto-2 sobre --surface-alt'],
      ['--text-3', '--surface-alt', 'Texto-3 sobre --surface-alt'],
      ['--text-3', '--surface-3', 'Texto-3 sobre --surface-3'],
      ['--primary', '--page', 'Primary sobre --page'],
      ['--primary', '--surface', 'Primary sobre --surface'],
      ['--primary', '--surface-alt', 'Primary sobre --surface-alt'],
      ['--primary-light', '--surface', 'Primary-light sobre --surface'],
      ['--secondary', '--page', 'Secondary sobre --page'],
      ['--secondary', '--surface', 'Secondary sobre --surface'],
      ['--secondary', '--surface-alt', 'Secondary sobre --surface-alt'],
      ['--success', '--surface', 'Success sobre --surface'],
      ['--success', '--success-bg', 'Success sobre --success-bg'],
      ['--error', '--surface', 'Error sobre --surface'],
      ['--error', '--error-bg', 'Error sobre --error-bg (y danger-ghost:hover)'],
      ['--warning', '--surface', 'Warning sobre --surface'],
      ['--warning', '--surface-alt', 'Warning sobre --surface-alt'],
      ['--warning-text', '--surface', 'Warning-text sobre --surface'],
      ['--warning-text', '--surface-alt', 'Warning-text sobre --surface-alt'],
      ['--primary-contrast', '--primary-solid', 'Button primary (#FFF sobre --primary-solid)'],
      ['--primary-contrast', '--primary-solid-hover', 'Button primary:hover (#FFF sobre --primary-solid-hover)'],
      ['#FFFFFF', '--error-solid', 'Button danger (#FFF sobre --error-solid)'],
      ['#FFFFFF', '--error-solid-hover', 'Button danger:hover (#FFF sobre --error-solid-hover)'],
    ];

    const paresControles: ReadonlyArray<readonly [string, string, string]> = [
      ['--border-control', '--surface', 'Borde de control sobre --surface'],
      ['--border-control', '--page', 'Borde de control sobre --page'],
      ['--focus-ring', '--surface', 'Anillo --focus-ring sobre --surface'],
      ['--focus-ring', '--page', 'Anillo --focus-ring sobre --page'],
      ['--elevation-focus-error', '--surface', 'Anillo --elevation-focus-error sobre --surface'],
      ['--elevation-focus-error', '--surface-2', 'Anillo --elevation-focus-error sobre --surface-2'],
      ['--switch-track', '--surface', 'Pista --switch-track sobre --surface'],
      ['--switch-track', '--surface-2', 'Pista --switch-track sobre --surface-2'],
      ['--search-border-focus', '--surface', 'Borde --search-border-focus sobre --surface'],
      ['--search-focus-outline', '--surface', 'Outline --search-focus-outline sobre --surface'],
    ];

    const fallos: string[] = [];

    for (const [modo, toks] of [
      ['LIGHT', light],
      ['DARK', dark],
    ] as const) {
      const surfaceRgb = resolverColor(toks['--surface'], toks, { r: 0, g: 0, b: 0 });

      for (const [fgExpr, bgExpr, desc] of paresTexto) {
        const bgRgb = bgExpr.startsWith('--')
          ? resolverColor(toks[bgExpr], toks, surfaceRgb)
          : resolverColor(bgExpr, toks, surfaceRgb);
        const fgRgb = fgExpr.startsWith('--')
          ? resolverColor(toks[fgExpr], toks, bgRgb)
          : resolverColor(fgExpr, toks, bgRgb);
        const cr = contrasteRgb(fgRgb, bgRgb);
        if (cr < 4.5) {
          fallos.push(`[${modo}] ${desc}: ${cr}:1 (< 4.5:1)`);
        }
      }

      for (const [fgExpr, bgExpr, desc] of paresControles) {
        const bgRgb = resolverColor(toks[bgExpr], toks, surfaceRgb);
        const fgRgb = resolverColor(toks[fgExpr], toks, bgRgb);
        const cr = contrasteRgb(fgRgb, bgRgb);
        if (cr < 3.0) {
          fallos.push(`[${modo}] ${desc}: ${cr}:1 (< 3.0:1)`);
        }
      }
    }

    expect(fallos).toEqual([]);
  });

  it('AC.11b: pares sobre superficies elevadas, on-light/on-dark, gráficos (--chart-*) y series de evolución cumplen WCAG 2.2 AA', () => {
    const extraerTokens = (css: string) => {
      const limpio = css.replace(/\/\*[\s\S]*?\*\//g, '');
      const light: Record<string, string> = {};
      const dark: Record<string, string> = {};
      const bloqueRe = /([^{}@]+)\{([^{}]+)\}/g;
      let m: RegExpExecArray | null;
      while ((m = bloqueRe.exec(limpio)) !== null) {
        const sel = m[1].trim();
        const cuerpo = m[2];
        const esDark = /dark/i.test(sel);
        const esLight = /:root/.test(sel) && !esDark;
        if (!esLight && !esDark) continue;
        const destino = esDark ? dark : light;
        const declRe = /(--[a-zA-Z0-9_-]+)\s*:\s*([^;]+);/g;
        let dm: RegExpExecArray | null;
        while ((dm = declRe.exec(cuerpo)) !== null) {
          destino[dm[1].trim()] = dm[2].trim();
        }
      }
      return { light, dark };
    };

    const indexCss = fs.readFileSync(path.join(SRC_DIR, 'index.css'), 'utf-8');
    const tokensCss = fs.readFileSync(path.join(SRC_DIR, 'styles/tokens.css'), 'utf-8');
    const idxToks = extraerTokens(indexCss);
    const baseToks = extraerTokens(tokensCss);

    const light: Record<string, string> = { ...baseToks.light, ...idxToks.light };
    const dark: Record<string, string> = { ...light, ...baseToks.dark, ...idxToks.dark };

    const rgbALum = ({ r, g, b }: RgbColor): number => {
      const canal = (v: number): number => {
        const s = v / 255;
        return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
    };

    const contrasteRgb = (a: RgbColor, b: RgbColor): number => {
      const l1 = rgbALum(a);
      const l2 = rgbALum(b);
      const hi = Math.max(l1, l2);
      const lo = Math.min(l1, l2);
      return Number(((hi + 0.05) / (lo + 0.05)).toFixed(2));
    };

    const componerSobre = (fg: RgbColor, alpha: number, bg: RgbColor): RgbColor => ({
      r: Math.round(fg.r * alpha + bg.r * (1 - alpha)),
      g: Math.round(fg.g * alpha + bg.g * (1 - alpha)),
      b: Math.round(fg.b * alpha + bg.b * (1 - alpha)),
    });

    const resolverColor = (
      expr: string,
      toks: Record<string, string>,
      fondoBase: RgbColor,
      depth = 0,
    ): RgbColor => {
      if (depth > 8) throw new Error(`Recursión infinita resolviendo color: ${expr}`);
      const val = expr.trim();
      const varMatch = val.match(/^var\(\s*(--[a-zA-Z0-9_-]+)\s*\)$/);
      if (varMatch) {
        const target = toks[varMatch[1]];
        if (!target) throw new Error(`Token indefinido: ${varMatch[1]}`);
        return resolverColor(target, toks, fondoBase, depth + 1);
      }
      if (val.startsWith('#')) return parsearHex(val);
      const rgbaMatch = val.match(
        /^rgba\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*\)$/i,
      );
      if (rgbaMatch) {
        return componerSobre(
          { r: Number(rgbaMatch[1]), g: Number(rgbaMatch[2]), b: Number(rgbaMatch[3]) },
          Number(rgbaMatch[4]),
          fondoBase,
        );
      }
      throw new Error(`Formato de color no soportado en AC.11b: "${val}"`);
    };

    const paresTextoElevados: ReadonlyArray<readonly [string, string, string]> = [
      ['--primary', '--surface-modal', 'Primary sobre --surface-modal'],
      ['--primary', '--surface-elevated', 'Primary sobre --surface-elevated'],
      ['--primary', '--surface-3', 'Primary sobre --surface-3'],
      ['--warning-text', '--page', 'Warning-text sobre --page'],
      ['--warning-text', '--surface-modal', 'Warning-text sobre --surface-modal'],
      ['--warning-text', '--surface-elevated', 'Warning-text sobre --surface-elevated'],
      ['--warning-text', '--surface-3', 'Warning-text sobre --surface-3'],
      ['--warning-text', '--warning-bg', 'Warning-text sobre --warning-bg'],
      ['--silver', '--surface-alt', 'Silver sobre --surface-alt'],
      ['--info', '--info-bg', 'Info sobre --info-bg'],
      ['--info', '--surface-elevated', 'Info sobre --surface-elevated'],
      ['--purple', '--surface', 'Purple sobre --surface'],
      ['--text', '--surface-elevated', 'Text sobre --surface-elevated'],
      ['--text-2', '--surface-elevated', 'Text-2 sobre --surface-elevated'],
      ['--text-3', '--surface-elevated', 'Text-3 sobre --surface-elevated'],
      ['--on-light-text', '#FFFFFF', 'on-light-text sobre #FFFFFF'],
      ['--on-light-success', '#FFFFFF', 'on-light-success sobre #FFFFFF'],
      ['--on-light-warning', '#FFFFFF', 'on-light-warning sobre #FFFFFF'],
      ['--on-dark-text', '--dashboard-hero-bg', 'on-dark-text sobre --dashboard-hero-bg'],
      ['--on-dark-muted', '--dashboard-hero-bg', 'on-dark-muted sobre --dashboard-hero-bg'],
      ['--on-dark-subtle', '--auth-hero-bg', 'on-dark-subtle sobre --auth-hero-bg'],
      ['--on-dark-success', '--dashboard-hero-bg', 'on-dark-success sobre --dashboard-hero-bg'],
      ['--on-dark-warning', '--dashboard-hero-bg', 'on-dark-warning sobre --dashboard-hero-bg'],
      ['--on-dark-error', '--dashboard-hero-bg', 'on-dark-error sobre --dashboard-hero-bg'],
    ];

    const paresGraficos: ReadonlyArray<readonly [string, string, string]> = [
      ['--chart-income', '--surface', 'Chart income sobre --surface'],
      ['--chart-expense', '--surface', 'Chart expense sobre --surface'],
      ['--chart-balance', '--surface', 'Chart balance sobre --surface'],
      ['--chart-avg', '--surface', 'Chart avg sobre --surface'],
      ['--chart-nominal', '--surface', 'Chart nominal sobre --surface'],
      ['--chart-muted-bar', '--surface', 'Chart muted-bar sobre --surface'],
      ['--chart-accent-a-start', '--surface', 'Chart accent-a-start sobre --surface'],
      ['--chart-accent-a-end', '--surface', 'Chart accent-a-end sobre --surface'],
      ['--chart-accent-b-end', '--surface', 'Chart accent-b-end sobre --surface'],
      ['--chart-subs', '--surface', 'Chart subs sobre --surface'],
      ...Array.from({ length: 7 }, (_, i) => [
        `--chart-bar-${i + 1}-bg`,
        '--surface',
        `Chart bar ${i + 1} sobre --surface`,
      ] as const),
      ...Array.from({ length: 10 }, (_, i) => [
        `--chart-series-${i + 1}`,
        '--surface',
        `Chart series ${i + 1} (PALETA_SERIES_EVOLUCION) sobre --surface`,
      ] as const),
    ];

    const fallos: string[] = [];

    for (const [modo, toks] of [
      ['LIGHT', light],
      ['DARK', dark],
    ] as const) {
      const surfaceRgb = resolverColor(toks['--surface'], toks, { r: 0, g: 0, b: 0 });

      for (const [fgExpr, bgExpr, desc] of paresTextoElevados) {
        const bgRgb = bgExpr.startsWith('--')
          ? resolverColor(toks[bgExpr], toks, surfaceRgb)
          : resolverColor(bgExpr, toks, surfaceRgb);
        const fgRgb = fgExpr.startsWith('--')
          ? resolverColor(toks[fgExpr], toks, bgRgb)
          : resolverColor(fgExpr, toks, bgRgb);
        const cr = contrasteRgb(fgRgb, bgRgb);
        if (cr < 4.5) {
          fallos.push(`[${modo}] ${desc}: ${cr}:1 (< 4.5:1)`);
        }
      }

      for (const [fgExpr, bgExpr, desc] of paresGraficos) {
        const bgRgb = resolverColor(toks[bgExpr], toks, surfaceRgb);
        const fgRgb = resolverColor(toks[fgExpr], toks, bgRgb);
        const cr = contrasteRgb(fgRgb, bgRgb);
        if (cr < 3.0) {
          fallos.push(`[${modo}] ${desc}: ${cr}:1 (< 3.0:1)`);
        }
      }

      // Texto dentro de barras de GoalsBarChart / BudgetBarChart >= 4.5:1
      for (let i = 1; i <= 7; i++) {
        const bgRgb = resolverColor(toks[`--chart-bar-${i}-bg`], toks, surfaceRgb);
        const fgRgb = resolverColor(toks[`--chart-bar-${i}-text`], toks, bgRgb);
        const cr = contrasteRgb(fgRgb, bgRgb);
        if (cr < 4.5) {
          fallos.push(`[${modo}] --chart-bar-${i}-text sobre --chart-bar-${i}-bg: ${cr}:1 (< 4.5:1)`);
        }
      }
    }

    expect(fallos).toEqual([]);
  });

  it('AC.12: escala escalonada Midnight Slate en Dark Mode, limpieza de transición wildcard y View Transitions radiales', () => {
    const indexCss = fs.readFileSync(path.join(SRC_DIR, 'index.css'), 'utf-8');
    const themeProviderTsx = fs.readFileSync(
      path.join(SRC_DIR, 'context/ThemeProvider.tsx'),
      'utf-8',
    );

    // 1. Cero transición wildcard global en * { transition: background-color ... }
    expect(indexCss).not.toMatch(/\*\s*,\s*\*::before\s*,\s*\*::after\s*\{[^}]*transition\s*:/s);

    // 2. Pseudo-elementos de View Transitions configurados sin fundido doble
    expect(indexCss).toContain('::view-transition-old(root)');
    expect(indexCss).toContain('::view-transition-new(root)');
    expect(indexCss).toContain('mix-blend-mode: normal;');

    // 3. Escala Dark "Tinta Nocturna y Plata" escalonada sin negro puro ni azul grisáceo anterior
    expect(indexCss).toContain('--page: #0B0D13;');
    expect(indexCss).toContain('--surface: #12151E;');
    expect(indexCss).toContain('--surface-alt: #151923;');
    expect(indexCss).toContain('--surface-modal: #161A24;');
    expect(indexCss).toContain('--surface-2: #1B202D;');
    expect(indexCss).toContain('--surface-elevated: #1D2230;');
    expect(indexCss).toContain('--surface-3: #1D2230;');

    // 4. ThemeProvider usa startViewTransition, flushSync, respeta prefers-reduced-motion y sincroniza document.body
    expect(themeProviderTsx).toContain('startViewTransition');
    expect(themeProviderTsx).toContain('flushSync');
    expect(themeProviderTsx).toContain('prefers-reduced-motion: reduce');
    expect(themeProviderTsx).toContain('document.body');
    expect(themeProviderTsx).toContain('::view-transition-new(root)');
  });

  it('AC.13: cumple R42 = 0 (selectores dark sincronizados y cero colores/clases UI hardcodeados) con línea base 0', async () => {
    const auditUrl = pathToFileURL(path.join(FRONT_ROOT, 'scripts', 'audit-design-rules.mjs')).href;
    const mod = (await import(auditUrl)) as {
      runAudit: (options?: { root?: string }) => {
        totalViolations: Record<string, number>;
        auditResults: Record<string, Record<string, number>>;
      };
    };

    const res = mod.runAudit({ root: SRC_DIR });
    expect(res.totalViolations.R42).toBe(0);

    const baselinePath = path.join(FRONT_ROOT, 'scripts', 'design-rules-baseline.json');
    const baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf-8')) as {
      totalViolations: Record<string, number>;
    };
    expect(baseline.totalViolations.R42).toBe(0);
  }, 30_000);
});
