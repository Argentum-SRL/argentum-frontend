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

function listarCss(dir: string, acc: string[] = []): string[] {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    const norm = full.replace(/\\/g, '/');
    if (norm.includes('/pages/admin/diseno/')) continue;
    if (ent.isDirectory()) {
      listarCss(full, acc);
    } else if (ent.name.endsWith('.css')) {
      acc.push(full);
    }
  }
  return acc;
}

describe('Contraste WCAG 2.2 (fase_k2_noche — Parte C)', () => {
  const indexCss = fs.readFileSync(INDEX_CSS, 'utf-8');
  const { claro, oscuro } = extraerTokensTema(indexCss);

  it(
    'CO.1: --text-1, --text-2 y --text-3 sobre --surface >= 4.5:1 y jerarquía en ambos modos',
    () => {
    for (const [modo, toks] of [
      ['claro', claro],
      ['oscuro', oscuro],
    ] as const) {
      const r1 = ratioContraste(toks['--text-1'], toks['--surface']);
      const r2 = ratioContraste(toks['--text-2'], toks['--surface']);
      const r3 = ratioContraste(toks['--text-3'], toks['--surface']);
      expect(r1, `${modo} --text-1`).toBeGreaterThanOrEqual(4.5);
      expect(r2, `${modo} --text-2`).toBeGreaterThanOrEqual(4.5);
      expect(r3, `${modo} --text-3`).toBeGreaterThanOrEqual(4.5);
      expect(r1, `${modo} --text-1 > --text-2`).toBeGreaterThan(r2);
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
    const archivos = listarCss(SRC_DIR);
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

  it('CO.4: paleta 2026 cumple WCAG AA en --primary Dark sobre --surface-3 y --silver Light sobre --surface-alt', () => {
    expect(ratioContraste(oscuro['--primary'], oscuro['--surface-3'])).toBeGreaterThanOrEqual(4.5);
    expect(ratioContraste(claro['--silver'], claro['--surface-alt'])).toBeGreaterThanOrEqual(4.5);
    expect(ratioContraste(claro['--on-light-success'], '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(ratioContraste(claro['--on-light-warning'], '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });

  it('CO.5: guardas de contraste para ColorPicker y metas protegen colores extremos', () => {
    expect(esColorClaro('#EAB308')).toBe(true);
    expect(esColorClaro('#0D2045')).toBe(false);
    expect(tieneContrasteMetaSuficiente('#FFFFFF', false)).toBe(false);
    expect(tieneContrasteMetaSuficiente('#0B0D13', true)).toBe(false);
    expect(colorMetaSeguro('#FFFFFF', false)).toBe('var(--primary)');
    expect(colorMetaSeguro('#0B0D13', true)).toBe('var(--primary)');
    expect(colorMetaSeguro('#3B82F6', false)).toBe('#3B82F6');
    expect(colorMetaSeguro('#3B82F6', true)).toBe('#3B82F6');
  });

  it('CO.6: sistema Dark Mode "Tinta Nocturna y Plata" cumple WCAG 2.2 AA en todas las superficies', () => {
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
      expect(ratioContraste(oscuro['--text-muted'], bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratioContraste(oscuro['--primary'], bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratioContraste(oscuro['--success'], bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratioContraste(oscuro['--error'], bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratioContraste(oscuro['--warning'], bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratioContraste(oscuro['--info'], bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratioContraste(tokensDark['--border-control'], bg)).toBeGreaterThanOrEqual(3.0);
    }

    expect(ratioContraste(oscuro['--primary-contrast'], oscuro['--primary-solid'])).toBeGreaterThanOrEqual(4.5);
    expect(ratioContraste(oscuro['--primary-contrast'], oscuro['--primary-solid-hover'])).toBeGreaterThanOrEqual(4.5);
    expect(ratioContraste(oscuro['--primary-solid'], oscuro['--surface-elevated'])).toBeGreaterThanOrEqual(3.0);
  });
});
