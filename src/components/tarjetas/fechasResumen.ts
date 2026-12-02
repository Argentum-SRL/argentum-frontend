// Funciones puras para el cambio de fechas de un solo resumen de tarjeta (Parte T).

export interface ResumenParaFechas {
  cierre?: string | null
  vencimiento?: string | null
  pagado?: boolean
}

export interface PedidoFechasResumen {
  vencimiento_actual: string
  fecha_cierre: string
  fecha_vencimiento: string
}

/**
 * Devuelve la fecha local de hoy en formato AAAA-MM-DD.
 */
export function fechaHoyIsoLocal(ahora: Date = new Date()): string {
  const anio = ahora.getFullYear()
  const mes = String(ahora.getMonth() + 1).padStart(2, '0')
  const dia = String(ahora.getDate()).padStart(2, '0')
  return `${anio}-${mes}-${dia}`
}

/**
 * Normaliza una fecha ISO o fecha-hora ISO al formato AAAA-MM-DD.
 */
export function normalizarFechaIso(valor?: string | null): string {
  if (!valor) return ''
  const limpio = valor.trim()
  const base = limpio.includes('T') ? limpio.split('T')[0] : limpio
  return /^\d{4}-\d{2}-\d{2}$/.test(base) ? base : ''
}

/**
 * Indica si un resumen admite cambiar sus fechas: tiene cierre y vencimiento,
 * el vencimiento es hoy o posterior y no figura pagado.
 */
export function puedeCambiarFechasResumen(
  resumen: ResumenParaFechas,
  hoyIso: string = fechaHoyIsoLocal(),
): boolean {
  const cierre = normalizarFechaIso(resumen.cierre)
  const vencimiento = normalizarFechaIso(resumen.vencimiento)
  if (!cierre || !vencimiento) return false
  if (resumen.pagado === true) return false
  return vencimiento >= hoyIso
}

/**
 * Arma el cuerpo del pedido POST /tarjetas/{id}/fechas-resumen en AAAA-MM-DD.
 */
export function armarPedidoFechasResumen(
  vencimientoActual: string,
  fechaCierre: string,
  fechaVencimiento: string,
): PedidoFechasResumen {
  return {
    vencimiento_actual: normalizarFechaIso(vencimientoActual),
    fecha_cierre: normalizarFechaIso(fechaCierre),
    fecha_vencimiento: normalizarFechaIso(fechaVencimiento),
  }
}
