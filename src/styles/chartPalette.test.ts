import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ESTILOS_SERIES_DALTONISMO,
  PALETA_BARRAS_COMPARATIVAS,
  PALETA_SERIES_EVOLUCION,
  obtenerColorBarraComparativa,
  obtenerColorSerieEvolucion,
  obtenerEstiloSerieDaltonismo,
} from './chartPalette';
import { ratioContraste } from './contraste';

const SRC_DIR = path.resolve(__dirname, '..');
const TOKENS_CSS = path.join(SRC_DIR, 'styles', 'tokens.css');

const SUPERFICIE_LIGHT = '#FFFFFF';
const SUPERFICIE_DARK = '#12151E';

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

describe('Paletas centralizadas de gráficos, popovers y daltonismo (Tanda 4)', () => {
  const tokensCss = fs.readFileSync(TOKENS_CSS, 'utf-8');
  const { claro, oscuro } = extraerTokensTema(tokensCss);

  it('CH.1: 100% de la paleta centralizada de barras (GoalsBarChart/BudgetBarChart) cumple WCAG AA >= 3.0:1 en Light y Dark y sincroniza con tokens.css', () => {
    expect(PALETA_BARRAS_COMPARATIVAS.length).toBeGreaterThanOrEqual(7);

    for (const item of PALETA_BARRAS_COMPARATIVAS) {
      // Contraste gráfico >= 3.0:1 contra --surface en Light (#FFFFFF) y Dark (#12151E)
      expect(
        ratioContraste(item.light.bg, SUPERFICIE_LIGHT),
        `Light bg ${item.id} (${item.light.bg}) vs ${SUPERFICIE_LIGHT}`,
      ).toBeGreaterThanOrEqual(3.0);
      expect(
        ratioContraste(item.dark.bg, SUPERFICIE_DARK),
        `Dark bg ${item.id} (${item.dark.bg}) vs ${SUPERFICIE_DARK}`,
      ).toBeGreaterThanOrEqual(3.0);

      // Contraste de borde >= 3.0:1 contra --surface en Light y Dark
      expect(
        ratioContraste(item.light.border, SUPERFICIE_LIGHT),
        `Light border ${item.id} vs ${SUPERFICIE_LIGHT}`,
      ).toBeGreaterThanOrEqual(3.0);
      expect(
        ratioContraste(item.dark.border, SUPERFICIE_DARK),
        `Dark border ${item.id} vs ${SUPERFICIE_DARK}`,
      ).toBeGreaterThanOrEqual(3.0);

      // Contraste de texto sobre barra >= 4.5:1 en Light y Dark
      expect(
        ratioContraste(item.light.text, item.light.bg),
        `Light text ${item.id} sobre bg`,
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        ratioContraste(item.dark.text, item.dark.bg),
        `Dark text ${item.id} sobre bg`,
      ).toBeGreaterThanOrEqual(4.5);

      // Sincronización 1:1 con tokens.css
      expect(claro[item.tokenBg]).toBe(item.light.bg);
      expect(claro[item.tokenBorder]).toBe(item.light.border);
      expect(claro[item.tokenText]).toBe(item.light.text);
      expect(oscuro[item.tokenBg]).toBe(item.dark.bg);
      expect(oscuro[item.tokenBorder]).toBe(item.dark.border);
      expect(oscuro[item.tokenText]).toBe(item.dark.text);
    }

    expect(obtenerColorBarraComparativa(0).id).toBe(PALETA_BARRAS_COMPARATIVAS[0].id);
    expect(obtenerColorBarraComparativa(PALETA_BARRAS_COMPARATIVAS.length).id).toBe(
      PALETA_BARRAS_COMPARATIVAS[0].id,
    );
  });

  it('CH.2: 10/10 series de PALETA_SERIES_EVOLUCION cumplen WCAG AA >= 3.0:1 en Light y Dark y sincronizan con tokens.css', () => {
    expect(PALETA_SERIES_EVOLUCION).toHaveLength(10);

    for (const serie of PALETA_SERIES_EVOLUCION) {
      expect(
        ratioContraste(serie.light, SUPERFICIE_LIGHT),
        `Light ${serie.id} (${serie.light}) vs ${SUPERFICIE_LIGHT}`,
      ).toBeGreaterThanOrEqual(3.0);
      expect(
        ratioContraste(serie.dark, SUPERFICIE_DARK),
        `Dark ${serie.id} (${serie.dark}) vs ${SUPERFICIE_DARK}`,
      ).toBeGreaterThanOrEqual(3.0);

      expect(claro[serie.token]).toBe(serie.light);
      expect(oscuro[serie.token]).toBe(serie.dark);
    }

    expect(obtenerColorSerieEvolucion(0).cssVar).toBe('var(--chart-series-1)');
    expect(obtenerColorSerieEvolucion(10).cssVar).toBe('var(--chart-series-1)');
  });

  it('CH.3: cero arrays de paletas duplicados localmente en GoalsBarChart, BudgetBarChart y EditorSeriesEvolucionModal', () => {
    const goalsTsx = fs.readFileSync(
      path.join(SRC_DIR, 'pages/app/metas/GoalsBarChart.tsx'),
      'utf-8',
    );
    const budgetTsx = fs.readFileSync(
      path.join(SRC_DIR, 'pages/app/presupuestos/BudgetBarChart.tsx'),
      'utf-8',
    );
    const editorTsx = fs.readFileSync(
      path.join(SRC_DIR, 'pages/app/analisis/EditorSeriesEvolucionModal.tsx'),
      'utf-8',
    );

    expect(goalsTsx).not.toContain('PASTEL_PALETTE');
    expect(budgetTsx).not.toContain('PASTEL_PALETTE');
    expect(goalsTsx).toContain('chartPalette');
    expect(budgetTsx).toContain('chartPalette');
    expect(goalsTsx).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(budgetTsx).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);

    expect(editorTsx).toContain('chartPalette');
    expect(editorTsx).not.toMatch(/const\s+PALETA_SERIES_EVOLUCION\s*=/);
    expect(editorTsx).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it('CH.4: cero usos de var(--surface-3) en popovers, menús flotantes y tooltips migrados a --surface-elevated', () => {
    const archivosFlotantes = [
      'components/layout/AppLayout/AppLayout.module.css',
      'components/ui/ColorPicker/ColorPicker.module.css',
      'components/ui/DateInput/DateInput.module.css',
      'components/ui/SelectInput/SelectInput.module.css',
      'components/ui/TimeInput/TimeInput.module.css',
      'styles/sileo.css',
      'pages/app/analisis/ComparativaCiclosCard.module.css',
      'pages/app/analisis/DesgloseCategoriasCard.module.css',
      'pages/app/analisis/EvolucionCiclosCard.module.css',
      'pages/app/analisis/ProyeccionCuotasCard.module.css',
      'components/notificaciones/NotificacionesDrawer.module.css',
      'components/tools/ToolsComponents.parte3.css',
    ];

    for (const rel of archivosFlotantes) {
      const css = fs.readFileSync(path.join(SRC_DIR, rel), 'utf-8');
      expect(css, `${rel} no debe usar var(--surface-3)`).not.toContain('var(--surface-3)');
      expect(css, `${rel} debe usar var(--surface-elevated)`).toContain('var(--surface-elevated)');
    }
  });

  it('CH.5: doble codificación accesible para daltonismo en EvolucionCiclosCard y DetalleCuotasChart', () => {
    // 1. Estilos deterministas con patrones de trazo y formas de marcador diferenciadas
    const formasUnicas = new Set(ESTILOS_SERIES_DALTONISMO.map((e) => e.forma));
    const trazosUnicos = new Set(ESTILOS_SERIES_DALTONISMO.map((e) => e.strokeDasharray ?? 'solid'));
    expect(formasUnicas.size).toBeGreaterThanOrEqual(4);
    expect(trazosUnicos.size).toBeGreaterThanOrEqual(6);
    expect(obtenerEstiloSerieDaltonismo(0).forma).toBe('circle');
    expect(obtenerEstiloSerieDaltonismo(1).forma).toBe('square');
    expect(obtenerEstiloSerieDaltonismo(1).strokeDasharray).toBeTruthy();

    // 2. EvolucionCiclosCard + EvolucionLeyenda + EvolucionMarcador
    const evolucionTsx = fs.readFileSync(
      path.join(SRC_DIR, 'pages/app/analisis/EvolucionCiclosCard.tsx'),
      'utf-8',
    );
    const leyendaTsx = fs.readFileSync(
      path.join(SRC_DIR, 'pages/app/analisis/EvolucionLeyenda.tsx'),
      'utf-8',
    );
    const marcadorTsx = fs.readFileSync(
      path.join(SRC_DIR, 'pages/app/analisis/EvolucionMarcador.tsx'),
      'utf-8',
    );

    const tooltipTsx = fs.readFileSync(
      path.join(SRC_DIR, 'pages/app/analisis/EvolucionTooltip.tsx'),
      'utf-8',
    );

    expect(evolucionTsx).toContain('useId');
    expect(evolucionTsx).toContain('EvolucionPatronesDefs');
    expect(evolucionTsx).toContain('strokeDasharray');
    expect(evolucionTsx).toContain('DotSerieSvg');
    expect(evolucionTsx).toContain('EvolucionTooltip');
    expect(leyendaTsx).toContain('SerieIndicadorSvg');
    expect(tooltipTsx).toContain('SerieIndicadorSvg');
    expect(marcadorTsx).toContain('<pattern');
    expect(marcadorTsx).toContain('overflow="visible"');

    // 3. DetalleCuotasChart: <pattern> con useId(), muestra en leyenda y tooltip explícito
    const cuotasTsx = fs.readFileSync(
      path.join(SRC_DIR, 'components/tools/DetalleCuotasChart.tsx'),
      'utf-8',
    );
    expect(cuotasTsx).toContain('useId');
    expect(cuotasTsx).toContain('<pattern');
    expect(cuotasTsx).toContain('url(#${realPatternId})');
    expect(cuotasTsx).toContain('etiquetaEstadoValorReal');
    expect(cuotasTsx).toContain('MuestraSerieBarra');
  });
});
