/**
 * Fuente única de verdad tipada para paletas de gráficos y codificación accesible
 * para daltonismo (WCAG 2.2 AA — criterios 1.4.1 y 1.4.11).
 *
 * Sincronizada 1:1 con los tokens `--chart-bar-*` y `--chart-series-*`
 * definidos en `src/styles/tokens.css` (Light Mode y Dark Mode "Tinta Nocturna y Plata").
 */

export interface ColorBarraComparativa {
  id: string;
  nombre: string;
  tokenBg: string;
  tokenBorder: string;
  tokenText: string;
  cssBg: string;
  cssBorder: string;
  cssText: string;
  light: {
    bg: string;
    border: string;
    text: string;
  };
  dark: {
    bg: string;
    border: string;
    text: string;
  };
}

/**
 * Paleta compartida para barras comparativas (GoalsBarChart y BudgetBarChart).
 * - Light Mode: cada relleno supera >= 3.0:1 contra --surface (#FFFFFF) y el texto supera >= 4.5:1.
 * - Dark Mode: cada relleno supera >= 4.5:1 contra --surface (#12151E) con saturación controlada
 *   y el texto oscuro sobre relleno supera >= 4.5:1.
 * - Ordenada para evitar adyacencia rojo-verde y maximizar separación perceptual.
 */
export const PALETA_BARRAS_COMPARATIVAS: readonly ColorBarraComparativa[] = [
  {
    id: 'terracota',
    nombre: 'Terracota',
    tokenBg: '--chart-bar-1-bg',
    tokenBorder: '--chart-bar-1-border',
    tokenText: '--chart-bar-1-text',
    cssBg: 'var(--chart-bar-1-bg)',
    cssBorder: 'var(--chart-bar-1-border)',
    cssText: 'var(--chart-bar-1-text)',
    light: { bg: '#D46F3A', border: '#B45309', text: '#1A0A03' },
    dark: { bg: '#E08E5A', border: '#E8A579', text: '#0B0D13' },
  },
  {
    id: 'ceruleo',
    nombre: 'Cerúleo',
    tokenBg: '--chart-bar-2-bg',
    tokenBorder: '--chart-bar-2-border',
    tokenText: '--chart-bar-2-text',
    cssBg: 'var(--chart-bar-2-bg)',
    cssBorder: 'var(--chart-bar-2-border)',
    cssText: 'var(--chart-bar-2-text)',
    light: { bg: '#3B8CC4', border: '#1D6FA8', text: '#071926' },
    dark: { bg: '#6FB4E6', border: '#8EC5EC', text: '#0B0D13' },
  },
  {
    id: 'lavanda',
    nombre: 'Lavanda',
    tokenBg: '--chart-bar-3-bg',
    tokenBorder: '--chart-bar-3-border',
    tokenText: '--chart-bar-3-text',
    cssBg: 'var(--chart-bar-3-bg)',
    cssBorder: 'var(--chart-bar-3-border)',
    cssText: 'var(--chart-bar-3-text)',
    light: { bg: '#8B6CE0', border: '#6D48C7', text: '#160933' },
    dark: { bg: '#A78BFA', border: '#BDA6FC', text: '#0B0D13' },
  },
  {
    id: 'salvia',
    nombre: 'Salvia',
    tokenBg: '--chart-bar-4-bg',
    tokenBorder: '--chart-bar-4-border',
    tokenText: '--chart-bar-4-text',
    cssBg: 'var(--chart-bar-4-bg)',
    cssBorder: 'var(--chart-bar-4-border)',
    cssText: 'var(--chart-bar-4-text)',
    light: { bg: '#2D9B78', border: '#1E7A5D', text: '#051F16' },
    dark: { bg: '#5AC4A0', border: '#7DD3B6', text: '#0B0D13' },
  },
  {
    id: 'frambuesa',
    nombre: 'Frambuesa',
    tokenBg: '--chart-bar-5-bg',
    tokenBorder: '--chart-bar-5-border',
    tokenText: '--chart-bar-5-text',
    cssBg: 'var(--chart-bar-5-bg)',
    cssBorder: 'var(--chart-bar-5-border)',
    cssText: 'var(--chart-bar-5-text)',
    light: { bg: '#D15B88', border: '#AD3B67', text: '#290614' },
    dark: { bg: '#E584A8', border: '#EEA0BD', text: '#0B0D13' },
  },
  {
    id: 'ocre',
    nombre: 'Ocre',
    tokenBg: '--chart-bar-6-bg',
    tokenBorder: '--chart-bar-6-border',
    tokenText: '--chart-bar-6-text',
    cssBg: 'var(--chart-bar-6-bg)',
    cssBorder: 'var(--chart-bar-6-border)',
    cssText: 'var(--chart-bar-6-text)',
    light: { bg: '#B58118', border: '#8F640E', text: '#1F1403' },
    dark: { bg: '#DFB354', border: '#E8C578', text: '#0B0D13' },
  },
  {
    id: 'acero',
    nombre: 'Azul acero',
    tokenBg: '--chart-bar-7-bg',
    tokenBorder: '--chart-bar-7-border',
    tokenText: '--chart-bar-7-text',
    cssBg: 'var(--chart-bar-7-bg)',
    cssBorder: 'var(--chart-bar-7-border)',
    cssText: 'var(--chart-bar-7-text)',
    light: { bg: '#4E86BF', border: '#3268A0', text: '#071321' },
    dark: { bg: '#7AA8D9', border: '#97BCE3', text: '#0B0D13' },
  },
] as const;

export function obtenerColorBarraComparativa(idx: number): ColorBarraComparativa {
  const len = PALETA_BARRAS_COMPARATIVAS.length;
  const safeIdx = ((idx % len) + len) % len;
  return PALETA_BARRAS_COMPARATIVAS[safeIdx];
}

export interface ColorSerieEvolucion {
  id: string;
  nombre: string;
  token: string;
  cssVar: string;
  light: string;
  dark: string;
}

/**
 * Paleta categórica de 10 series para Evolución por Ciclos (`EditorSeriesEvolucionModal`
 * y `EvolucionCiclosCard`).
 * - 10/10 superan >= 4.5:1 contra #FFFFFF en Light Mode.
 * - 10/10 superan >= 4.5:1 contra #12151E en Dark Mode.
 */
export const PALETA_SERIES_EVOLUCION: readonly ColorSerieEvolucion[] = [
  { id: 'azul', nombre: 'Azul institucional', token: '--chart-series-1', cssVar: 'var(--chart-series-1)', light: '#2563EB', dark: '#60A5FA' },
  { id: 'esmeralda', nombre: 'Esmeralda', token: '--chart-series-2', cssVar: 'var(--chart-series-2)', light: '#0F766E', dark: '#34D399' },
  { id: 'ambar', nombre: 'Ámbar ocre', token: '--chart-series-3', cssVar: 'var(--chart-series-3)', light: '#B45309', dark: '#FBBF24' },
  { id: 'violeta', nombre: 'Violeta', token: '--chart-series-4', cssVar: 'var(--chart-series-4)', light: '#7C3AED', dark: '#A78BFA' },
  { id: 'rosa', nombre: 'Rosa frambuesa', token: '--chart-series-5', cssVar: 'var(--chart-series-5)', light: '#BE185D', dark: '#F472B6' },
  { id: 'cian', nombre: 'Cian profundo', token: '--chart-series-6', cssVar: 'var(--chart-series-6)', light: '#0E7490', dark: '#38BDF8' },
  { id: 'terracota', nombre: 'Terracota', token: '--chart-series-7', cssVar: 'var(--chart-series-7)', light: '#C2410C', dark: '#FB923C' },
  { id: 'bosque', nombre: 'Verde bosque', token: '--chart-series-8', cssVar: 'var(--chart-series-8)', light: '#15803D', dark: '#4ADE80' },
  { id: 'indigo', nombre: 'Índigo', token: '--chart-series-9', cssVar: 'var(--chart-series-9)', light: '#4338CA', dark: '#818CF8' },
  { id: 'oliva', nombre: 'Oliva', token: '--chart-series-10', cssVar: 'var(--chart-series-10)', light: '#4D7C0F', dark: '#A3E635' },
] as const;

export function obtenerColorSerieEvolucion(idx: number): ColorSerieEvolucion {
  const len = PALETA_SERIES_EVOLUCION.length;
  const safeIdx = ((idx % len) + len) % len;
  return PALETA_SERIES_EVOLUCION[safeIdx];
}

export type FormaMarcadorSerie = 'circle' | 'square' | 'diamond' | 'triangle';

export interface EstiloSerieDaltonismo {
  strokeDasharray?: string;
  forma: FormaMarcadorSerie;
  patronBarra: 'solido' | 'diagonal' | 'puntos' | 'diagonal-inversa';
}

/**
 * Codificación visual redundante (WCAG 1.4.1) para distinguir series
 * independientemente de la percepción cromática.
 */
export const ESTILOS_SERIES_DALTONISMO: readonly EstiloSerieDaltonismo[] = [
  { strokeDasharray: undefined, forma: 'circle', patronBarra: 'solido' },
  { strokeDasharray: '8 4', forma: 'square', patronBarra: 'diagonal' },
  { strokeDasharray: '6 3 2 3', forma: 'diamond', patronBarra: 'puntos' },
  { strokeDasharray: '2 3', forma: 'triangle', patronBarra: 'diagonal-inversa' },
  { strokeDasharray: '4 3', forma: 'circle', patronBarra: 'solido' },
  { strokeDasharray: '8 3 2 3 2 3', forma: 'square', patronBarra: 'diagonal' },
  { strokeDasharray: '10 4', forma: 'diamond', patronBarra: 'puntos' },
  { strokeDasharray: '3 4', forma: 'triangle', patronBarra: 'diagonal-inversa' },
  { strokeDasharray: '6 2 6 2 2 2', forma: 'circle', patronBarra: 'solido' },
  { strokeDasharray: '5 3', forma: 'square', patronBarra: 'diagonal' },
] as const;

export function obtenerEstiloSerieDaltonismo(idx: number): EstiloSerieDaltonismo {
  const len = ESTILOS_SERIES_DALTONISMO.length;
  const safeIdx = ((idx % len) + len) % len;
  return ESTILOS_SERIES_DALTONISMO[safeIdx];
}
