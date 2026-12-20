import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  colorMetaSeguro,
  esColorClaro,
  ratioContraste,
  tieneContrasteMetaSuficiente,
} from './contraste';

const SRC_DIR = path.resolve(__dirname, '..');
const INDEX_CSS = path.join(SRC_DIR, 'index.css');

function extraerTokensTema(css: string): {
  claro: Record<string, string>;
  oscuro: Record<string, string>;
} {
  const sinComentarios = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const claro: Record<string, string> = {};
  const oscuro: Record<string, string> = {};
  const bloqueRe = /([^{}@]+)\{([^{}]+)\}/g;
  let m: RegExpExecArray | null;
  while ((m = bloqueRe.exec(sinComentarios)) !== null) {
    const sel = m[1].trim();
    const cuerpo = m[2];
    const esOscuro = /dark/i.test(sel);
    const esClaro = /:root/.test(sel) && !esOscuro;
    if (!esClaro && !esOscuro) continue;
    const destino = esOscuro ? oscuro : claro;
    const declRe = /(--[a-zA-Z0-9_-]+)\s*:\s*([^;]+);/g;
    let dm: RegExpExecArray | null;
    while ((dm = declRe.exec(cuerpo)) !== null) {
      destino[dm[1].trim()] = dm[2].trim();
    }
  }
  return { claro, oscuro };
}

function listarArchivos(
  dir: string,
  exts: string[],
  incluirAdminDiseno = false,
  acc: string[] = [],
): string[] {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    const norm = full.replace(/\\/g, '/');
    if (!incluirAdminDiseno && norm.includes('/pages/admin/diseno/')) continue;
    if (ent.isDirectory()) {
      listarArchivos(full, exts, incluirAdminDiseno, acc);
    } else if (exts.some((ext) => ent.name.endsWith(ext)) && !ent.name.includes('.test.')) {
      acc.push(full);
    }
  }
  return acc;
}

describe('Contraste WCAG 2.2 (fase_k2_noche — Parte C)', () => {
  const indexCss = fs.readFileSync(INDEX_CSS, 'utf-8');
  const { claro, oscuro } = extraerTokensTema(indexCss);

  it(
    'CO.1: --text, --text-2 y --text-3 sobre --surface >= 4.5:1 y jerarquía en ambos modos',
    () => {
    for (const [modo, toks] of [
      ['claro', claro],
      ['oscuro', oscuro],
    ] as const) {
      const r1 = ratioContraste(toks['--text'], toks['--surface']);
      const r2 = ratioContraste(toks['--text-2'], toks['--surface']);
      const r3 = ratioContraste(toks['--text-3'], toks['--surface']);
      expect(r1, `${modo} --text`).toBeGreaterThanOrEqual(4.5);
      expect(r2, `${modo} --text-2`).toBeGreaterThanOrEqual(4.5);
      expect(r3, `${modo} --text-3`).toBeGreaterThanOrEqual(4.5);
      expect(r1, `${modo} --text > --text-2`).toBeGreaterThan(r2);
      expect(r2, `${modo} --text-2 > --text-3`).toBeGreaterThan(r3);
    }
  });

  it('CO.2: --warning-text sobre --surface >= 4.5:1 en claro y oscuro', () => {
    const rClaro = ratioContraste(claro['--warning-text'], claro['--surface']);
    const rOscuro = ratioContraste(oscuro['--warning-text'], oscuro['--surface']);
    expect(rClaro).toBeGreaterThanOrEqual(4.5);
    expect(rOscuro).toBeGreaterThanOrEqual(4.5);
  });

  it('CO.3: ningún .css de src (sin admin/diseno) usa var(--warning|--gold) en color:', () => {
    const archivos = listarArchivos(SRC_DIR, ['.css'], false);
    const fallos: string[] = [];
    const re =
      /(?:^|[;\s{])color\s*:\s*[^;}]*var\(\s*--(?:warning|gold)(?:\s*[,)])/i;

    for (const file of archivos) {
      const rel = path.relative(SRC_DIR, file).replace(/\\/g, '/');
      const sinCom = fs
        .readFileSync(file, 'utf-8')
        .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
      sinCom.split(/\r?\n/).forEach((ln, idx) => {
        if (re.test(ln)) {
          fallos.push(`${rel}:${idx + 1} -> ${ln.trim()}`);
        }
      });
    }

    expect(fallos).toEqual([]);
  });

  it('CO.3b: ningún .css ni .tsx de src (incluyendo admin/diseno) usa var(--warning|--gold) como color de texto', () => {
    const archivos = listarArchivos(SRC_DIR, ['.css', '.tsx'], true);
    const fallos: string[] = [];
    const cssRe = /(?:^|[;\s{])color\s*:\s*[^;}]*var\(\s*--(?:warning|gold)(?:\s*[,)])/i;
    const tsxColorRe = /\bcolor\s*:\s*['"`][^'"`]*var\(\s*--(?:warning|gold)\s*[,)]/i;

    for (const file of archivos) {
      const rel = path.relative(SRC_DIR, file).replace(/\\/g, '/');
      const raw = fs.readFileSync(file, 'utf-8');
      const sinCom = raw
        .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
        .replace(/(^|[^:])\/\/.*$/gm, '$1');
      const isCss = file.endsWith('.css');

      sinCom.split(/\r?\n/).forEach((ln, idx) => {
        if (isCss ? cssRe.test(ln) : tsxColorRe.test(ln)) {
          fallos.push(`${rel}:${idx + 1} -> ${ln.trim()}`);
        }
      });
    }

    expect(fallos).toEqual([]);
  });

  it('CO.4: fuente única de colores bancarios (cero [data-bank=] duplicados en CSS) y paleta AA en --primary/--silver/--on-light', () => {
    expect(ratioContraste(oscuro['--primary'], oscuro['--surface-3'])).toBeGreaterThanOrEqual(4.5);
    expect(ratioContraste(claro['--silver'], claro['--surface-alt'])).toBeGreaterThanOrEqual(4.5);
    expect(ratioContraste(claro['--on-light-success'], '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(ratioContraste(claro['--on-light-warning'], '#FFFFFF')).toBeGreaterThanOrEqual(4.5);

    const cssFiles = listarArchivos(SRC_DIR, ['.css'], true);
    const duplicadosBanco: string[] = [];
    for (const file of cssFiles) {
      const rel = path.relative(SRC_DIR, file).replace(/\\/g, '/');
      const sinCom = fs.readFileSync(file, 'utf-8').replace(/\/\*[\s\S]*?\*\//g, '');
      if (/\[data-bank\s*=/.test(sinCom)) {
        duplicadosBanco.push(rel);
      }
    }
    expect(duplicadosBanco).toEqual([]);
    expect(fs.existsSync(path.join(SRC_DIR, 'lib/constants/banks.ts'))).toBe(true);
  });

  it('CO.5: placeholders cumplen WCAG (sin var(--border) ni opacity < 0.75) y guardas de ColorPicker/metas activas', () => {
    expect(esColorClaro('#EAB308')).toBe(true);
    expect(esColorClaro('#0D2045')).toBe(false);
    expect(tieneContrasteMetaSuficiente('#FFFFFF', false)).toBe(false);
    expect(tieneContrasteMetaSuficiente('#0B0D13', true)).toBe(false);
    expect(colorMetaSeguro('#FFFFFF', false)).toBe('var(--primary)');
    expect(colorMetaSeguro('#0B0D13', true)).toBe('var(--primary)');
    expect(colorMetaSeguro('#3B82F6', false)).toBe('#3B82F6');
    expect(colorMetaSeguro('#3B82F6', true)).toBe('#3B82F6');

    const cssFiles = listarArchivos(SRC_DIR, ['.css'], true);
    const fallosPlaceholder: string[] = [];
    const phRe = /([^{}]*::placeholder[^{}]*)\{([^{}]*)\}/gi;

    for (const file of cssFiles) {
      const rel = path.relative(SRC_DIR, file).replace(/\\/g, '/');
      if (rel === 'components/dashboard/BalanceCard/BalanceCard.module.css') continue;
      const sinCom = fs.readFileSync(file, 'utf-8').replace(/\/\*[\s\S]*?\*\//g, '');
      let m: RegExpExecArray | null;
      while ((m = phRe.exec(sinCom)) !== null) {
        const body = m[2];
        if (/color\s*:\s*var\(\s*--border\b/i.test(body)) {
          fallosPlaceholder.push(`${rel}: ::placeholder usa var(--border)`);
        }
        const opMatch = body.match(/\bopacity\s*:\s*([0-9]*\.?[0-9]+)/i);
        if (opMatch && Number(opMatch[1]) < 0.75) {
          fallosPlaceholder.push(`${rel}: ::placeholder usa opacity ${opMatch[1]} (< 0.75)`);
        }
      }
    }
    expect(fallosPlaceholder).toEqual([]);
  });

  it('CO.6: placas de logos (--logo-plate-bg + --logo-plate-border), cero filter:invert, cero #171F2E/#000000 en superficies y contraste Tinta Nocturna y Plata', () => {
    const tokensCss = fs.readFileSync(path.join(SRC_DIR, 'styles/tokens.css'), 'utf-8');
    const tokensDark = extraerTokensTema(tokensCss).oscuro;
    const superficies = [
      oscuro['--page'],
      oscuro['--surface'],
      oscuro['--surface-modal'],
      oscuro['--surface-2'],
      oscuro['--surface-elevated'],
    ];

    for (const bg of superficies) {
      expect(ratioContraste(oscuro['--text'], bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratioContraste(oscuro['--text-2'], bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratioContraste(oscuro['--text-3'], bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratioContraste(oscuro['--primary'], bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratioContraste(oscuro['--success'], bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratioContraste(oscuro['--error'], bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratioContraste(oscuro['--warning'], bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratioContraste(oscuro['--warning-text'], bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratioContraste(oscuro['--info'], bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratioContraste(tokensDark['--border-control'], bg)).toBeGreaterThanOrEqual(3.0);
    }

    expect(ratioContraste(oscuro['--primary-contrast'], oscuro['--primary-solid'])).toBeGreaterThanOrEqual(4.5);
    expect(ratioContraste(oscuro['--primary-contrast'], oscuro['--primary-solid-hover'])).toBeGreaterThanOrEqual(4.5);
    expect(ratioContraste(oscuro['--primary-solid'], oscuro['--surface-elevated'])).toBeGreaterThanOrEqual(3.0);

    // Cero negro puro (#000000 / #000) en superficies Dark Mode
    const clavesSuperficie = [
      '--html-bg',
      '--page',
      '--surface',
      '--surface-alt',
      '--surface-modal',
      '--surface-2',
      '--surface-elevated',
      '--surface-3',
      '--loading-bg',
    ];
    for (const k of clavesSuperficie) {
      expect(oscuro[k]?.toLowerCase(), `Dark ${k}`).not.toMatch(/^#0{3,6}$/);
    }

    // Cero #171F2E y cero filter: invert(...) en código productivo de src/
    const todosArchivos = listarArchivos(SRC_DIR, ['.css', '.ts', '.tsx'], true);
    const fallosRegresion: string[] = [];
    for (const file of todosArchivos) {
      const rel = path.relative(SRC_DIR, file).replace(/\\/g, '/');
      const sinCom = fs
        .readFileSync(file, 'utf-8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/(^|[^:])\/\/.*$/gm, '$1');
      if (/#171f2e/i.test(sinCom)) {
        fallosRegresion.push(`${rel}: reintroduce #171F2E`);
      }
      if (/filter\s*:\s*[^;}\n]*invert\s*\(/i.test(sinCom) || /['"]invert\s*\(/i.test(sinCom)) {
        fallosRegresion.push(`${rel}: usa filter: invert(...)`);
      }
    }
    expect(fallosRegresion).toEqual([]);

    // Consumidores de logos bancarios/servicios deben usar --logo-plate-bg + --logo-plate-border
    const hojasConPlaca: ReadonlyArray<string> = [
      'components/billeteras/AgregarCuentaModal.module.css',
      'components/billeteras/BankPickerModal.parte1.css',
      'components/billeteras/BilleteraCard.module.css',
      'components/billeteras/EditBilleteraModal.module.css',
      'components/suscripciones/SuscripcionCard.module.css',
      'components/suscripciones/SuscripcionModal.module.css',
      'components/transacciones/FilterBar.parte2.css',
      'components/transacciones/TransaccionRow.module.css',
      'components/transferencias/TransferenciasFilterBar.module.css',
      'pages/app/billeteras/BilleteraDetallePage.module.css',
    ];
    for (const rel of hojasConPlaca) {
      const css = fs.readFileSync(path.join(SRC_DIR, rel), 'utf-8');
      expect(css, `${rel} debe usar --logo-plate-bg`).toContain('var(--logo-plate-bg)');
      expect(css, `${rel} debe usar --logo-plate-border`).toContain('var(--logo-plate-border)');
    }
  });

  it('CO.7: cero tokens muertos en src/index.css y cero reintroducción de los 7 aliases y 11 tokens retirados', () => {
    // 1. Paridad exacta entre :root y dark block en src/index.css
    const clavesLight = Object.keys(claro).sort();
    const clavesDark = Object.keys(oscuro).sort();
    expect(clavesDark).toEqual(clavesLight);

    // 2. Todo token definido en src/index.css debe tener >= 1 consumidor vivo en src/
    const archivos = listarArchivos(SRC_DIR, ['.css', '.ts', '.tsx'], true);
    const corpusCompleto = archivos.map((f) => fs.readFileSync(f, 'utf-8')).join('\n');
    const tokensMuertos: string[] = [];
    for (const tok of clavesLight) {
      const usoRe = new RegExp(`var\\(\\s*${tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\s*[,)])`);
      if (!usoRe.test(corpusCompleto)) {
        tokensMuertos.push(tok);
      }
    }
    expect(tokensMuertos).toEqual([]);

    // 3. Prohibir reintroducción de los 7 aliases residuales y 11 tokens muertos retirados
    const retirados = [
      '--text-1',
      '--text-secondary',
      '--text-muted',
      '--danger',
      '--border-color',
      '--silver-dark',
      '--selector-pill-bg-active',
      '--selector-pill-text-active',
      '--bg',
      '--surface-card',
      '--bg-card',
      '--amber',
      '--info-border',
      '--chart-real',
      '--chart-track',
      '--indigo',
      '--purple-bg',
      '--purple-border',
      '--loading-text',
    ];
    const reintroducidos: string[] = [];
    for (const file of archivos) {
      const rel = path.relative(SRC_DIR, file).replace(/\\/g, '/');
      const sinCom = fs
        .readFileSync(file, 'utf-8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/(^|[^:])\/\/.*$/gm, '$1');
      for (const tok of retirados) {
        const re = new RegExp(`${tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-zA-Z0-9_-])`);
        if (re.test(sinCom)) {
          reintroducidos.push(`${rel} -> ${tok}`);
        }
      }
    }
    expect(reintroducidos).toEqual([]);
  });

  it('CO.8: política única de superficies elevadas (Modal en --surface-modal; popovers, tooltips y Sileo en --surface-elevated)', () => {
    const modalCss = fs.readFileSync(
      path.join(SRC_DIR, 'components/ui/Modal/Modal.module.css'),
      'utf-8',
    );
    expect(modalCss).toContain('background: var(--surface-modal);');

    const sileoCss = fs.readFileSync(path.join(SRC_DIR, 'styles/sileo.css'), 'utf-8');
    expect(sileoCss).toContain('var(--surface-elevated)');
    expect(sileoCss).not.toContain('var(--surface-3)');

    const flotantes: ReadonlyArray<string> = [
      'components/layout/AppLayout/AppLayout.module.css',
      'components/ui/ColorPicker/ColorPicker.module.css',
      'components/ui/DateInput/DateInput.module.css',
      'components/ui/SelectInput/SelectInput.module.css',
      'components/ui/TimeInput/TimeInput.module.css',
      'components/ciclo/CicloFinancieroSelector.module.css',
      'components/transacciones/FilterBar.parte1.css',
      'components/transferencias/TransferenciasFilterBar.module.css',
      'components/ui/PhoneCountrySelect/PhoneCountrySelect.module.css',
      'pages/app/analisis/ComparativaCiclosCard.module.css',
      'pages/app/analisis/DesgloseCategoriasCard.module.css',
      'pages/app/analisis/EvolucionCiclosCard.module.css',
      'pages/app/analisis/ProyeccionCuotasCard.module.css',
    ];

    const desviosFlotantes: string[] = [];
    for (const rel of flotantes) {
      const css = fs.readFileSync(path.join(SRC_DIR, rel), 'utf-8');
      if (!css.includes('var(--surface-elevated)')) {
        desviosFlotantes.push(`${rel}: no usa var(--surface-elevated)`);
      }
      if (css.includes('var(--surface-3)')) {
        desviosFlotantes.push(`${rel}: mezcla var(--surface-3) en superficie flotante`);
      }
    }
    expect(desviosFlotantes).toEqual([]);
  });
});
