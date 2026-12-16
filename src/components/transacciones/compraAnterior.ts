import type { ResumenDeCompraResponse, TarjetaCredito } from '@/types'

export const SUBTITULO_COMPRA_ANTERIOR_APAGADO =
  'Marcalo si ya pagaste cuotas en resúmenes anteriores.'

/** VG2: el mismo interruptor en una compra en cuotas sin tarjeta. */
export const SUBTITULO_YA_VENIAS_PAGANDO_APAGADO =
  'Marcalo si ya pagaste algunas de estas cuotas.'

/** Formatea una fecha ISO (YYYY-MM-DD) como DD/MM. */
export function formatearFechaDDMM(iso?: string | null): string {
  if (!iso) return ''
  const parts = iso.split('T')[0].split('-')
  return parts.length >= 3 ? `${parts[2]}/${parts[1]}` : ''
}

/** Obtiene DD/MM del resumen de compra y del próximo vencimiento de la tarjeta. */
export function obtenerVencimientosCompra(
  resumenCompra: ResumenDeCompraResponse | null,
  tarjetas: TarjetaCredito[],
  tarjetaId: string,
): { vencimientoDDMM: string; vencimientoResumenActualDDMM: string } {
  const vencimientoDDMM = resumenCompra?.fecha_vencimiento
    ? formatearFechaDDMM(resumenCompra.fecha_vencimiento)
    : ''
  const tarjeta = tarjetas.find((t) => t.id === tarjetaId)
  const vencimientoResumenActualDDMM = tarjeta?.proximo_vencimiento
    ? formatearFechaDDMM(tarjeta.proximo_vencimiento)
    : vencimientoDDMM
  return { vencimientoDDMM, vencimientoResumenActualDDMM }
}

/** "¿Es una compra anterior?" está prendido con más de 1 cuota y la cuota inicial después de la 1. */
export function esCompraAnteriorActiva(cantidad: number, cuotaInicial: number): boolean {
  return cantidad > 1 && cuotaInicial > 1
}

/** Subtítulo del interruptor "¿Es una compra anterior?" (con o sin tarjeta, prendido o apagado). */
export function subtituloCompraAnterior(
  prendido: boolean,
  sinTarjeta: boolean,
  cuotaInicial: number,
  cantidad: number,
): string {
  if (prendido) {
    return sinTarjeta
      ? `La próxima es la cuota ${cuotaInicial} de ${cantidad}`
      : `En el resumen actual entra la cuota ${cuotaInicial} de ${cantidad}`
  }
  return sinTarjeta ? SUBTITULO_YA_VENIAS_PAGANDO_APAGADO : SUBTITULO_COMPRA_ANTERIOR_APAGADO
}

/** Al prender o apagar "¿Es una compra anterior?", devuelve la cuota inicial. */
export function calcularCuotaAlAlternarCompraAnterior(
  estaPrendido: boolean,
  cantidad: number,
): number {
  if (estaPrendido) {
    return 1
  }
  return Math.min(cantidad, 2)
}

/** Mueve el selector de cuota actual respetando el rango [2, cantidad]. */
export function calcularCuotaAlMover(
  indiceActual: number,
  delta: number,
  cantidad: number,
): number {
  return Math.max(2, Math.min(cantidad, indiceActual + delta))
}

/** Filtra dígitos al escribir y valida si cae dentro de [2, cantidad]. */
export function parsearBorradorCuotaActual(
  raw: string,
  cantidad: number,
): { digits: string; valida: number | null } {
  const digits = raw.replace(/\D/g, '')
  if (digits === '') {
    return { digits, valida: null }
  }
  const parsed = parseInt(digits, 10)
  if (!Number.isNaN(parsed) && parsed >= 2 && parsed <= cantidad) {
    return { digits, valida: parsed }
  }
  return { digits, valida: null }
}

/** Al salir del campo, fija el valor dentro de [2, cantidad]. */
export function normalizarCuotaAlSalir(
  draft: string,
  cantidad: number,
): number {
  const parsed = parseInt(draft, 10)
  if (Number.isNaN(parsed) || parsed < 2) {
    return 2
  }
  if (parsed > cantidad) {
    return cantidad
  }
  return parsed
}

/** Ajusta la cuota inicial cuando cambia la cantidad total de cuotas. */
export function ajustarCuotaPorCantidad(
  nuevaCantidad: number,
  actual: number,
): number {
  if (nuevaCantidad <= 1) {
    return 1
  }
  if (actual > nuevaCantidad) {
    return nuevaCantidad
  }
  return actual
}

/** Texto del aviso sobre las cuotas que quedan marcadas como pagadas. */
export function textoCuotasPagadas(indiceActual: number): string {
  if (indiceActual === 2) {
    return 'La cuota 1 queda marcada como pagada.'
  }
  const ultimaPagada = indiceActual - 1
  return `Las cuotas 1 a ${ultimaPagada} quedan marcadas como pagadas.`
}
