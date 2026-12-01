import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC_DIR = path.resolve(__dirname, '..');

function leerCss(rel: string): string {
  return fs.readFileSync(path.join(SRC_DIR, rel), 'utf-8');
}

function bloquesDeSelector(css: string, selector: string): string[] {
  const limpio = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(?:^|[}\\s])${esc}\\s*\\{([^{}]*)\\}`, 'g');
  const res: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(limpio)) !== null) {
    res.push(m[1]);
  }
  return res;
}

describe('Letra y renglones (fase_k2_correccion1 — Parte L)', () => {
  it('RE.1: pickerCardTitle, chartSubtitle, topBarUserEmail y mobileWalletName en 11px', () => {
    const casos: ReadonlyArray<readonly [string, string]> = [
      ['components/suscripciones/SuscripcionModal.module.css', '.pickerCardTitle'],
      ['pages/app/presupuestos/BudgetBarChart.module.css', '.chartSubtitle'],
      ['components/layout/AppLayout/AppLayout.module.css', '.topBarUserEmail'],
      ['components/transacciones/TransaccionRow.module.css', '.mobileWalletName'],
    ];

    for (const [archivo, selector] of casos) {
      const bloques = bloquesDeSelector(leerCss(archivo), selector);
      const tiene11 = bloques.some((b) => /font-size\s*:\s*11px\b/.test(b));
      expect(tiene11, `${archivo} ${selector} debe tener font-size: 11px`).toBe(true);
    }
  });

  it('RE.2: AppLayout oculta nombre y email en pastilla entre 1024 y 1199.98px', () => {
    const css = leerCss('components/layout/AppLayout/AppLayout.module.css');
    const limpio = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const re = new RegExp(
      '@media\\s*\\(\\s*min-width\\s*:\\s*1024px\\s*\\)\\s*and\\s*' +
        '\\(\\s*max-width\\s*:\\s*1199\\.98px\\s*\\)\\s*\\{',
    );
    const m = re.exec(limpio);
    expect(m, 'AppLayout.module.css debe tener @media de 1024 a 1199.98px').not.toBeNull();
    let depth = 1;
    let i = m!.index + m![0].length;
    while (i < limpio.length && depth > 0) {
      if (limpio[i] === '{') depth++;
      else if (limpio[i] === '}') depth--;
      i++;
    }
    const cuerpo = limpio.slice(m!.index + m![0].length, i - 1);
    const ocultaInfo =
      /\.topBarUserInfo[\s\S]*?\{[^{}]*display\s*:\s*none/.test(cuerpo) ||
      (/\.topBarUserName[\s\S]*?\{[^{}]*display\s*:\s*none/.test(cuerpo) &&
        /\.topBarUserEmail[\s\S]*?\{[^{}]*display\s*:\s*none/.test(cuerpo));
    expect(ocultaInfo, 'El bloque 1024-1199.98px debe ocultar nombre y email').toBe(true);
  });

  it('RE.3: descripción de Últimos movimientos del Inicio en un solo renglón con ellipsis', () => {
    const css = leerCss('pages/app/dashboard/DashboardPage.parte2.css');
    const bloques = bloquesDeSelector(css, '.itemName');
    expect(bloques.length).toBeGreaterThan(0);

    const base = bloques[0];
    expect(base).toMatch(/white-space\s*:\s*nowrap/);
    expect(base).toMatch(/overflow\s*:\s*hidden/);
    expect(base).toMatch(/text-overflow\s*:\s*ellipsis/);

    const pisaEnNormal = bloques.some((b) => /white-space\s*:\s*normal/.test(b));
    expect(pisaEnNormal).toBe(false);
  });

  it('RE.4: BudgetBarChart y GoalsBarChart apilan título nowrap + chip en celular', () => {
    const archivos = [
      'pages/app/presupuestos/BudgetBarChart.module.css',
      'pages/app/metas/GoalsBarChart.module.css',
    ];
    for (const rel of archivos) {
      const css = leerCss(rel).replace(/\/\*[\s\S]*?\*\//g, '');
      const m = /@media\s*\(\s*max-width\s*:\s*767\.98px\s*\)\s*\{/.exec(css);
      expect(m, `${rel} debe tener @media de celular`).not.toBeNull();
      let depth = 1;
      let i = m!.index + m![0].length;
      while (i < css.length && depth > 0) {
        if (css[i] === '{') depth++;
        else if (css[i] === '}') depth--;
        i++;
      }
      const cuerpo = css.slice(m!.index + m![0].length, i - 1);
      const header = bloquesDeSelector(cuerpo, '.chartHeader');
      const titulo = bloquesDeSelector(cuerpo, '.chartTitle');
      expect(
        header.some((b) => /flex-direction\s*:\s*column/.test(b)),
        `${rel} .chartHeader en celular debe tener flex-direction: column`,
      ).toBe(true);
      expect(
        titulo.some((b) => /white-space\s*:\s*nowrap/.test(b)),
        `${rel} .chartTitle en celular debe tener white-space: nowrap`,
      ).toBe(true);
    }
  });

  it('RE.5: Últimos movimientos usa cardTitleUnaLinea con nowrap y sin line-clamp', () => {
    const tsx = leerCss('pages/app/dashboard/DashboardPage.tsx');
    expect(tsx).toMatch(
      /<h3\s+className=\{styles\.cardTitleUnaLinea\}>Últimos movimientos<\/h3>/,
    );

    const css = leerCss('pages/app/dashboard/DashboardPage.parte1.css');
    const bloques = bloquesDeSelector(css, '.cardTitleUnaLinea');
    expect(bloques.length).toBeGreaterThan(0);
    expect(
      bloques.some((b) => /white-space\s*:\s*nowrap/.test(b)),
      '.cardTitleUnaLinea debe tener white-space: nowrap',
    ).toBe(true);
    expect(
      bloques.some((b) => /line-clamp/.test(b)),
      '.cardTitleUnaLinea no debe tener line-clamp',
    ).toBe(false);
  });

  it('RE.6: .itemSub de Últimos movimientos protege fecha y trunca cuenta en 1 línea', () => {
    const css = leerCss('pages/app/dashboard/DashboardPage.parte2.css');
    const cuenta = bloquesDeSelector(css, '.itemSubCuenta');
    const fecha = bloquesDeSelector(css, '.itemSubFecha');
    expect(cuenta.length).toBeGreaterThan(0);
    expect(fecha.length).toBeGreaterThan(0);

    expect(cuenta[0]).toMatch(/white-space\s*:\s*nowrap/);
    expect(cuenta[0]).toMatch(/overflow\s*:\s*hidden/);
    expect(cuenta[0]).toMatch(/text-overflow\s*:\s*ellipsis/);
    expect(fecha[0]).toMatch(/flex-shrink\s*:\s*0/);
  });

  it('RE.8: Perfil (ProfileHero y TabSeguridad) apilan nombre/etiqueta y chip en celular', () => {
    const casos: ReadonlyArray<readonly [string, string]> = [
      ['pages/app/perfil/PerfilPage.parte1.css', '.heroTopRow'],
      ['pages/app/perfil/components/TabSeguridad.module.css', '.rowLabelGroup'],
    ];
    for (const [rel, selector] of casos) {
      const css = leerCss(rel).replace(/\/\*[\s\S]*?\*\//g, '');
      const m = /@media\s*\(\s*max-width\s*:\s*767\.98px\s*\)\s*\{/.exec(css);
      expect(m, `${rel} debe tener @media de celular`).not.toBeNull();
      let depth = 1;
      let i = m!.index + m![0].length;
      while (i < css.length && depth > 0) {
        if (css[i] === '{') depth++;
        else if (css[i] === '}') depth--;
        i++;
      }
      const cuerpo = css.slice(m!.index + m![0].length, i - 1);
      const bloques = bloquesDeSelector(cuerpo, selector);
      expect(
        bloques.some((b) => /flex-direction\s*:\s*column/.test(b)),
        `${rel} ${selector} en celular debe tener flex-direction: column`,
      ).toBe(true);
    }
  });
});
