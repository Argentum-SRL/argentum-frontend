import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { partirUltimaPalabra } from './partirUltimaPalabra';

const SRC_DIR = path.resolve(__dirname, '../../..');
const CSS_PATH = path.join(__dirname, 'AyudaBoton.module.css');

const PADRES_TEXTO = new Set([
  'p',
  'span',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'label',
]);

function listarTsx(dir: string, acc: string[] = []): string[] {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    const norm = full.replace(/\\/g, '/');
    if (norm.includes('/pages/admin/diseno/')) continue;
    if (ent.isDirectory()) {
      listarTsx(full, acc);
    } else if (ent.name.endsWith('.tsx') && !ent.name.includes('.test.')) {
      acc.push(full);
    }
  }
  return acc;
}

describe('Ubicación de AyudaBoton (Partes Y2 e Y3)', () => {
  it(
    'UA.1: todo TextoConAyuda (salvo FiltrosVistaAnalisis) va en texto, nunca en div/header flex',
    () => {
      const archivos = listarTsx(SRC_DIR);
      const fallos: string[] = [];
      let totalRevisados = 0;

      for (const file of archivos) {
        const rel = path.relative(SRC_DIR, file).replace(/\\/g, '/');
        if (
          rel.endsWith('FiltrosVistaAnalisis.tsx') ||
          rel.endsWith('TextoConAyuda.tsx') ||
          rel.endsWith('AyudaBoton.tsx')
        ) {
          continue;
        }

        const code = fs.readFileSync(file, 'utf-8');
        if (!code.includes('<TextoConAyuda') && !code.includes('<AyudaBoton')) {
          continue;
        }

        const sf = ts.createSourceFile(
          file,
          code,
          ts.ScriptTarget.Latest,
          true,
          ts.ScriptKind.TSX,
        );

        const visitar = (node: ts.Node) => {
          if (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) {
            const nombre = node.tagName.getText(sf);
            if (nombre === 'TextoConAyuda' || nombre === 'AyudaBoton') {
              totalRevisados++;
              const linea =
                sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
              let parent: ts.Node | undefined = node.parent;
              if (
                parent &&
                ts.isJsxElement(parent) &&
                parent.openingElement === node
              ) {
                parent = parent.parent;
              }
              while (parent && !ts.isJsxElement(parent)) {
                parent = parent.parent;
              }
              if (!parent) {
                fallos.push(`${rel}:${linea} sin elemento padre JSX`);
                return;
              }
              const tag = parent.openingElement.tagName.getText(sf);
              if (!PADRES_TEXTO.has(tag)) {
                fallos.push(
                  `${rel}:${linea} padre <${tag}> no es elemento de texto`,
                );
                return;
              }
              const attrsTxt = parent.openingElement.attributes.getText(sf);
              const tieneFlexGapStyle =
                /display\s*:\s*['"](?:inline-)?flex['"]/.test(attrsTxt) &&
                /\bgap\s*:/.test(attrsTxt);
              const tieneFlexGapClass =
                /\b(?:inline-)?flex\b/.test(attrsTxt) && /\bgap-/.test(attrsTxt);
              if (tieneFlexGapStyle || tieneFlexGapClass) {
                fallos.push(`${rel}:${linea} padre <${tag}> usa flex con gap`);
              }
            }
          }
          ts.forEachChild(node, visitar);
        };
        visitar(sf);
      }

      expect(totalRevisados).toBeGreaterThanOrEqual(20);
      expect(fallos).toEqual([]);
    },
  );

  it('UA.2: AyudaBoton.module.css tiene vertical-align: middle y margin vertical negativo', () => {
    const css = fs.readFileSync(CSS_PATH, 'utf-8');
    const bloqueInfo = css.match(/\.infoBtn\s*\{([^}]+)\}/);
    expect(bloqueInfo).not.toBeNull();
    const cuerpo = bloqueInfo![1];
    expect(cuerpo).toMatch(/vertical-align\s*:\s*middle\s*;/);
    expect(cuerpo).toMatch(/margin(?:-(?:top|bottom|block))?\s*:\s*-\d+(?:\.\d+)?px/);
  });

  it('UA.3: el ::before de AyudaBoton.module.css conserva inset: -10px', () => {
    const css = fs.readFileSync(CSS_PATH, 'utf-8');
    expect(css).toMatch(/\.infoBtn::before\s*\{[^}]*inset\s*:\s*-10px\s*;/);
  });

  it('UA.4: ningún archivo de src usa <AyudaBoton directo fuera de excepciones', () => {
      const archivos = listarTsx(SRC_DIR);
      const permitidos = new Set([
        'components/ui/AyudaBoton/TextoConAyuda.tsx',
        'components/ui/AyudaBoton/AyudaBoton.tsx',
        'pages/app/analisis/FiltrosVistaAnalisis.tsx',
      ]);
      const directos: string[] = [];
      let totalTextoConAyuda = 0;

      for (const file of archivos) {
        const rel = path.relative(SRC_DIR, file).replace(/\\/g, '/');
        const code = fs.readFileSync(file, 'utf-8');
        const usosTexto = code.match(/<TextoConAyuda\b/g);
        if (usosTexto) totalTextoConAyuda += usosTexto.length;
        if (permitidos.has(rel)) continue;
        if (/<AyudaBoton\b/.test(code)) {
          directos.push(rel);
        }
      }

      expect(directos).toEqual([]);
      expect(totalTextoConAyuda).toBeGreaterThanOrEqual(26);
    },
  );

  it('UA.5: partirUltimaPalabra separa la última palabra y limpia espacios', () => {
    expect(
      partirUltimaPalabra('Poné lo que pagarías hoy en un solo pago.'),
    ).toEqual(['Poné lo que pagarías hoy en un solo ', 'pago.']);
    expect(partirUltimaPalabra('Presupuestos')).toEqual(['', 'Presupuestos']);
    expect(partirUltimaPalabra('Hola   mundo   ')).toEqual(['Hola ', 'mundo']);
    expect(partirUltimaPalabra('  Suscripciones  ')).toEqual([
      '',
      'Suscripciones',
    ]);
    expect(partirUltimaPalabra('   ')).toEqual(['', '']);
  });

  it('UA.6: PresupuestosPage y SuscripcionesPage tienen TextoConAyuda en h1', () => {
    const paginas = [
      path.join(SRC_DIR, 'pages/app/presupuestos/PresupuestosPage.tsx'),
      path.join(SRC_DIR, 'pages/app/suscripciones/SuscripcionesPage.tsx'),
    ];

    for (const file of paginas) {
      const code = fs.readFileSync(file, 'utf-8');
      const sf = ts.createSourceFile(
        file,
        code,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX,
      );
      let enH1 = 0;
      let enSubtitle = 0;

      const visitar = (node: ts.Node) => {
        if (
          (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) &&
          node.tagName.getText(sf) === 'TextoConAyuda'
        ) {
          let cur: ts.Node | undefined = node.parent;
          while (cur) {
            if (ts.isJsxElement(cur)) {
              const tag = cur.openingElement.tagName.getText(sf);
              const attrs = cur.openingElement.attributes.getText(sf);
              if (tag === 'h1') enH1++;
              if (/\bsubtitle\b/.test(attrs)) enSubtitle++;
            }
            cur = cur.parent;
          }
        }
        ts.forEachChild(node, visitar);
      };
      visitar(sf);

      const nombre = path.basename(file);
      expect(enH1, `${nombre} debe tener TextoConAyuda en h1`).toBeGreaterThanOrEqual(1);
      expect(enSubtitle, `${path.basename(file)} no debe tener TextoConAyuda en subtitle`).toBe(0);
    }
  });
});
