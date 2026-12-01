import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const ROOT_DIR = path.resolve(__dirname, '..', '..');
const SRC_DIR = path.join(ROOT_DIR, 'src');

const PROPS_VISIBLES = new Set([
  'placeholder',
  'title',
  'aria-label',
  'ariaLabel',
  'label',
  'subtitle',
  'description',
  'helperText',
]);

const REGLAS_PROHIBIDAS: Array<{ clave: string; patron: RegExp }> = [
  { clave: 'Dashboard', patron: /\bdashboard\b/i },
  { clave: 'TNA', patron: /\bTNA\b/i },
  { clave: 'recurrente', patron: /\brecurrentes?\b|\brecurrencia\b/i },
  { clave: 'desvíos', patron: /\bdesv[ií]os?\b/i },
  { clave: 'Gestionar', patron: /\bgestionar\b/i },
  { clave: 'operación', patron: /\boperaci[oó]n(?:es)?\b/i },
  { clave: 'No pudimos', patron: /\bno\s+pudimos\b/i },
  { clave: 'Por favor', patron: /\bpor\s+favor\b/i },
  { clave: 'con éxito', patron: /\bcon\s+[eé]xito\b/i },
  { clave: 'exitosamente', patron: /\bexitosamente\b/i },
  { clave: 'correctamente', patron: /\bcorrectamente\b/i },
  { clave: 'Error al', patron: /\berror\s+al\b/i },
  { clave: 'inválido', patron: /\binv[aá]lid[oa]s?\b/i },
  { clave: 'Intenta ', patron: /\bintenta\s/i },
  { clave: 'Ir al Login', patron: /ir\s+al\s+login/i },
  { clave: '—', patron: /—/ },
  { clave: '–', patron: /–/ },
];

export interface ExcepcionTextoPantalla {
  archivo: string;
  texto: string;
  motivo: string;
}

/**
 * Falsos positivos verificados: guiones sueltos de celda vacía o rango corto.
 */
const EXCEPCIONES: ExcepcionTextoPantalla[] = [
  {
    archivo: 'src/components/presupuestos/PresupuestoDetailModal.tsx',
    texto: '–',
    motivo: 'Separador corto de rango de fechas',
  },
  {
    archivo: 'src/components/tools/ConvenienciaSidebar.tsx',
    texto: '—',
    motivo: 'Celda vacía sin dato en tabla comparativa',
  },
  {
    archivo: 'src/pages/admin/registro/RegistroPanel.tsx',
    texto: '—',
    motivo: 'Celda vacía sin dato en tabla de registro',
  },
  {
    archivo: 'src/pages/admin/whatsapp/ConversacionesCard.tsx',
    texto: '—',
    motivo: 'Celda vacía sin dato en tabla de conversaciones',
  },
  {
    archivo: 'src/pages/app/analisis/EvolucionCiclosCard.tsx',
    texto: '—',
    motivo: 'Celda vacía sin dato en evolución de ciclos',
  },
  {
    archivo: 'src/pages/app/transacciones/TransaccionesPage.tsx',
    texto: '—',
    motivo: 'Celda vacía sin dato en tabla de transacciones',
  },
];

function recolectarArchivos(dir: string, salida: string[] = []): string[] {
  for (const entrada of fs.readdirSync(dir, { withFileTypes: true })) {
    const completo = path.join(dir, entrada.name);
    const norm = completo.replace(/\\/g, '/');
    if (entrada.isDirectory()) {
      if (
        norm.includes('/pages/admin/diseno') ||
        norm.includes('/pages/app/sandbox') ||
        norm.includes('/__tests__')
      ) {
        continue;
      }
      recolectarArchivos(completo, salida);
    } else if (entrada.name.endsWith('.tsx') || entrada.name.endsWith('.ts')) {
      if (entrada.name.includes('.test.') || entrada.name.includes('.spec.')) {
        continue;
      }
      if (norm.endsWith('/pages/TermsPage.tsx')) continue;
      if (norm.endsWith('/services/disenoService.ts')) continue;
      if (
        entrada.name.includes('AnimacionPreviewPage') ||
        entrada.name.includes('IconPlayground')
      ) {
        continue;
      }
      if (norm.endsWith('/utils/reglasTextoWeb.ts')) continue;
      salida.push(completo);
    }
  }
  return salida;
}

function extraerStringsNodo(
  nodo: ts.Node | undefined,
): Array<{ pos: number; texto: string }> {
  if (!nodo) return [];
  if (ts.isStringLiteral(nodo) || ts.isNoSubstitutionTemplateLiteral(nodo)) {
    return [{ pos: nodo.getStart(), texto: nodo.text }];
  }
  if (ts.isTemplateExpression(nodo)) {
    let acumulado = nodo.head.text;
    for (const tramo of nodo.templateSpans) {
      acumulado += `{...}${tramo.literal.text}`;
    }
    return [{ pos: nodo.getStart(), texto: acumulado }];
  }
  if (ts.isConditionalExpression(nodo)) {
    return [
      ...extraerStringsNodo(nodo.whenTrue),
      ...extraerStringsNodo(nodo.whenFalse),
    ];
  }
  if (ts.isBinaryExpression(nodo)) {
    return [
      ...extraerStringsNodo(nodo.left),
      ...extraerStringsNodo(nodo.right),
    ];
  }
  if (ts.isParenthesizedExpression(nodo)) {
    return extraerStringsNodo(nodo.expression);
  }
  return [];
}

interface HallazgoTexto {
  archivo: string;
  linea: number;
  origen: string;
  reglas: string[];
  texto: string;
}

function escanearTextosPantalla(): HallazgoTexto[] {
  const hallazgos: HallazgoTexto[] = [];
  for (const archivo of recolectarArchivos(SRC_DIR)) {
    const rel = path.relative(ROOT_DIR, archivo).replace(/\\/g, '/');
    const codigo = fs.readFileSync(archivo, 'utf-8');
    const sf = ts.createSourceFile(
      archivo,
      codigo,
      ts.ScriptTarget.Latest,
      true,
      archivo.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    );

    const evaluar = (pos: number, bruto: string, origen: string) => {
      const limpio = bruto.replace(/\s+/g, ' ').trim();
      if (!limpio) return;
      const reglas = REGLAS_PROHIBIDAS.filter((r) => r.patron.test(limpio)).map(
        (r) => r.clave,
      );
      if (reglas.length > 0) {
        const linea = sf.getLineAndCharacterOfPosition(pos).line + 1;
        hallazgos.push({ archivo: rel, linea, origen, reglas, texto: limpio });
      }
    };

    const visitar = (nodo: ts.Node) => {
      if (ts.isJsxText(nodo)) {
        evaluar(nodo.getStart(sf), nodo.getText(sf), 'jsx_text');
      } else if (
        ts.isJsxExpression(nodo) &&
        nodo.expression &&
        !ts.isJsxAttribute(nodo.parent)
      ) {
        for (const s of extraerStringsNodo(nodo.expression)) {
          evaluar(s.pos, s.texto, 'jsx_expr');
        }
      } else if (
        ts.isJsxAttribute(nodo) &&
        PROPS_VISIBLES.has(nodo.name.getText(sf)) &&
        nodo.initializer
      ) {
        const prop = nodo.name.getText(sf);
        if (ts.isStringLiteral(nodo.initializer)) {
          evaluar(
            nodo.initializer.getStart(sf),
            nodo.initializer.text,
            `prop:${prop}`,
          );
        } else if (
          ts.isJsxExpression(nodo.initializer) &&
          nodo.initializer.expression
        ) {
          for (const s of extraerStringsNodo(nodo.initializer.expression)) {
            evaluar(s.pos, s.texto, `prop:${prop}`);
          }
        }
      } else if (ts.isPropertyAssignment(nodo)) {
        const clave = nodo.name.getText(sf).replace(/^['"]|['"]$/g, '');
        if (PROPS_VISIBLES.has(clave)) {
          for (const s of extraerStringsNodo(nodo.initializer)) {
            evaluar(s.pos, s.texto, `obj:${clave}`);
          }
        }
      }
      ts.forEachChild(nodo, visitar);
    };

    visitar(sf);
  }
  return hallazgos;
}

describe('textosPantalla (control global de textos visibles — fase_k1)', () => {
  const hallazgos = escanearTextosPantalla();

  it(
    'TX.1: ningún texto visible en src contiene jerga ni términos prohibidos fuera de EXCEPCIONES',
    () => {
      const excepcionesSet = new Set(
        EXCEPCIONES.map((e) => `${e.archivo}::${e.texto}`),
      );
      const infracciones = hallazgos.filter(
        (h) => !excepcionesSet.has(`${h.archivo}::${h.texto}`),
      );
      expect(
        infracciones.map(
          (h) =>
            `${h.archivo}:${h.linea} [${h.origen}] ` +
            `(${h.reglas.join(', ')}) -> ${JSON.stringify(h.texto)}`,
        ),
      ).toEqual([]);
    },
  );

  it('TX.2: ninguna entrada en EXCEPCIONES quedó obsoleta', () => {
    const hallazgosSet = new Set(
      hallazgos.map((h) => `${h.archivo}::${h.texto}`),
    );
    const obsoletas = EXCEPCIONES.filter(
      (e) => !hallazgosSet.has(`${e.archivo}::${e.texto}`),
    );
    expect(
      obsoletas.map((e) => `${e.archivo} -> ${JSON.stringify(e.texto)}`),
    ).toEqual([]);
  });
});
