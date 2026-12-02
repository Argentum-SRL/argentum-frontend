import type { Billetera } from '@/types'

/**
 * Utilidades puras para textos y filtros de avisos de confianza en el dashboard.
 */

export function textoDatosViejos(dias: number): string {
  return `Hace ${dias} días que no cargás nada: estos números pueden no estar al día.`
}

export function textoPreguntaSaldo(nombre: string): string {
  return `¿Cuánto tenés hoy en ${nombre}?`
}

/**
 * Las billeteras de efectivo nunca se preguntan en el aviso de saldo del dashboard.
 */
export function esBilleteraElegiblePreguntaSaldo(
  billetera: Pick<Billetera, 'es_efectivo'> | null | undefined,
): boolean {
  if (!billetera) return false
  return !billetera.es_efectivo
}

