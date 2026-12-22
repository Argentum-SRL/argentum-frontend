// Textos de deudas en Análisis y en la proyección (7.1 T7b). Funciones puras, sin cuentas de plata.
import type { AnalisisDeudas, ProyeccionPlanActivo } from '@/services/analisis.service'

export function cantidadMovimientos(n: number): string {
  return n === 1 ? '1 movimiento' : `${n} movimientos`
}

/** El total solo dice algo nuevo si hay más de una línea. */
export function netoVisible(deudas: AnalisisDeudas): boolean {
  return deudas.lineas.length > 1
}

/** "3 compras en cuotas"; si hay algún préstamo, "3 planes en cuotas". */
export function textoPlanesEnCurso(cantidad: number, conPrestamos: boolean): string {
  if (conPrestamos) return `${cantidad === 1 ? '1 plan' : `${cantidad} planes`} en cuotas`
  return `${cantidad} compras en cuotas`
}

/** Qué se termina en el mes en que más se libera. */
export function textoPlanesQueTerminan(cantidad: number, conPrestamos: boolean): string {
  if (conPrestamos) return cantidad === 1 ? '1 plan' : `${cantidad} planes`
  return cantidad === 1 ? '1 compra' : `${cantidad} compras`
}

/** Renglón de un plan: de dónde sale, cuánto falta y si la cuota es estimada. */
export function origenDelPlan(plan: ProyeccionPlanActivo): string {
  if (!plan.es_deuda) return plan.tarjeta_nombre
  return plan.es_estimado ? `Préstamo, ${plan.tarjeta_nombre}, estimado` : `Préstamo, ${plan.tarjeta_nombre}`
}
