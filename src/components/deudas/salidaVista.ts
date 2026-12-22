// Cómo se dice el plan para salir y "¿Me falta plata?". Funciones puras: fechas, montos y orden
// vienen del servidor (P5); acá solo se escriben.

import type { CaminoPlan, ModoPlan, PasoPlan, PlanSalida, SalidaPlata } from '@/types/deudas'
import { formatMonto } from '@/utils/format'
import { numeroDe } from '@/utils/deudasTexto'

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

export const PLAZOS = [
  { value: '0', label: 'Al cobrar' },
  { value: '3', label: '3 meses' },
  { value: '12', label: '1 año' },
] as const
export type PlazoPlata = (typeof PLAZOS)[number]['value']

/** "2027-04-01" → "abr 2027". */
export function mesCorto(fecha: string): string {
  const [anio, mes] = fecha.split('-').map(Number)
  return `${MESES[mes - 1]} ${anio}`
}

/** Cuándo se termina una deuda del plan; vacío si todavía no se sabe. */
export function terminaEn(paso: PasoPlan): string {
  return paso.termina ? `Termina en ${mesCorto(paso.termina)}` : ''
}

/** El camino elegido; si no está (los dos órdenes son iguales), el único que hay. */
export function caminoElegido(plan: PlanSalida, modo: ModoPlan): CaminoPlan | null {
  return plan.caminos.find((c) => c.modo === modo) ?? plan.caminos[0] ?? null
}

/** De dónde sale el monto que se propone. */
export function ayudaExtra(plan: PlanSalida): string {
  if (plan.extra_sugerido === null) return 'Aunque sea poco, terminás antes.'
  const queda = formatMonto(Math.round(numeroDe(plan.te_queda)), plan.moneda)
  return `Suelen quedarte unos ${queda} por mes: arrancamos con la mitad.`
}

/** Lo que cuesta una salida; null si no hay un número para mostrar. */
export function costoDeSalida(s: SalidaPlata): string | null {
  if (!s.alcanza || s.costo === null) return null
  const costo = numeroDe(s.costo)
  return costo > 0 ? formatMonto(Math.round(costo), 'ARS') : 'Sin interés'
}
