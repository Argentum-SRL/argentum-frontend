/**
 * Funciones puras de cálculo de contraste WCAG 2.2 para tokens de Argentum.
 */

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

/**
 * Parsea un color hexadecimal (#RGB o #RRGGBB) a RGB (0..255).
 */
export function parsearHex(hex: string): RgbColor {
  const limpio = hex.trim().replace(/^#/, '');
  if (limpio.length === 3) {
    return {
      r: parseInt(limpio[0] + limpio[0], 16),
      g: parseInt(limpio[1] + limpio[1], 16),
      b: parseInt(limpio[2] + limpio[2], 16),
    };
  }
  if (limpio.length === 6) {
    return {
      r: parseInt(limpio.slice(0, 2), 16),
      g: parseInt(limpio.slice(2, 4), 16),
      b: parseInt(limpio.slice(4, 6), 16),
    };
  }
  throw new Error(`Color hexadecimal no soportado: ${hex}`);
}

/**
 * Luminancia relativa según WCAG 2.2 (criterio 1.4.3).
 */
export function luminanciaRelativa(hex: string): number {
  const { r, g, b } = parsearHex(hex);
  const canal = (v: number): number => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
}

/**
 * Ratio de contraste WCAG 2.2 entre dos colores hexadecimales (entre 1 y 21).
 */
export function ratioContraste(hexA: string, hexB: string): number {
  const lumA = luminanciaRelativa(hexA);
  const lumB = luminanciaRelativa(hexB);
  const mayor = Math.max(lumA, lumB);
  const menor = Math.min(lumA, lumB);
  return Number(((mayor + 0.05) / (menor + 0.05)).toFixed(2));
}

const HEX_VALIDO_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

/**
 * Determina si un color hexadecimal es claro (luminancia > 0.179, umbral WCAG
 * donde el contraste con tinta oscura supera al contraste con tinta blanca).
 */
export function esColorClaro(hex: string | null | undefined): boolean {
  if (!hex || !HEX_VALIDO_RE.test(hex.trim())) return false;
  return luminanciaRelativa(hex) > 0.179;
}

const SUPERFICIE_TEMA = {
  light: '#FFFFFF',
  dark: '#131924',
} as const;

const TRACK_TEMA = {
  light: '#ECEAE4',
  dark: '#20293A',
} as const;

/**
 * Evalúa si un color hexadecimal elegido por el usuario alcanza contraste mínimo
 * WCAG 1.4.11 (>= 3:1) contra las superficies de la tarjeta de meta en el tema activo.
 */
export function tieneContrasteMetaSuficiente(
  hex: string | null | undefined,
  esOscuro: boolean,
  minRatio = 3
): boolean {
  if (!hex || !HEX_VALIDO_RE.test(hex.trim())) return false;
  const fondoSuperficie = esOscuro ? SUPERFICIE_TEMA.dark : SUPERFICIE_TEMA.light;
  const fondoTrack = esOscuro ? TRACK_TEMA.dark : TRACK_TEMA.light;
  return (
    ratioContraste(hex, fondoSuperficie) >= minRatio &&
    ratioContraste(hex, fondoTrack) >= minRatio
  );
}

/**
 * Devuelve el color hexadecimal original si cumple contraste mínimo en el tema activo;
 * en caso contrario devuelve el token semántico seguro `var(--primary)`.
 */
export function colorMetaSeguro(
  hex: string | null | undefined,
  esOscuro: boolean,
  fallback = 'var(--primary)',
  minRatio = 3
): string {
  if (!hex || !HEX_VALIDO_RE.test(hex.trim())) return fallback;
  return tieneContrasteMetaSuficiente(hex, esOscuro, minRatio) ? hex.trim() : fallback;
}
