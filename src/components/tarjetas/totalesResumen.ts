// Selección de totales y monedas a mostrar o pagar en un resumen de tarjeta.
import type { CuotaResumen } from '@/types'

export type MonedaResumen = 'ARS' | 'USD'

export interface ResumenConTotales {
  cuotas: Array<Pick<CuotaResumen, 'moneda' | 'pagada'>>
  isPast?: boolean
  pagado?: boolean
  totalARS?: number
  totalUSD?: number
  totalAPagarARS?: number
  totalAPagarUSD?: number
  totalVencidoAnteriorARS?: number
  totalVencidoAnteriorUSD?: number
  saldoArrastradoARS?: number
  saldoArrastradoUSD?: number
  pagoMinimoARS?: number
  pagoMinimoUSD?: number
}

export interface TotalesDeMoneda {
  aPagar: number
  periodo: number
  vencidoAnterior: number
  saldoArrastrado: number
  pagoMinimo: number
}

const MONEDAS: readonly MonedaResumen[] = ['ARS', 'USD']

/** Devuelve los montos del resumen para la moneda pedida. */
export function totalesDeMoneda(
  resumen: ResumenConTotales,
  moneda: MonedaResumen,
): TotalesDeMoneda {
  if (moneda === 'USD') {
    return {
      aPagar: resumen.totalAPagarUSD ?? resumen.totalUSD ?? 0,
      periodo: resumen.totalUSD ?? 0,
      vencidoAnterior: resumen.totalVencidoAnteriorUSD ?? 0,
      saldoArrastrado: resumen.saldoArrastradoUSD ?? 0,
      pagoMinimo: resumen.pagoMinimoUSD ?? 0,
    }
  }
  return {
    aPagar: resumen.totalAPagarARS ?? resumen.totalARS ?? 0,
    periodo: resumen.totalARS ?? 0,
    vencidoAnterior: resumen.totalVencidoAnteriorARS ?? 0,
    saldoArrastrado: resumen.saldoArrastradoARS ?? 0,
    pagoMinimo: resumen.pagoMinimoARS ?? 0,
  }
}

/** Indica si el resumen ya quedó totalmente pagado. */
export function resumenPagado(resumen: ResumenConTotales): boolean {
  if (resumen.pagado) return true
  if (resumen.isPast) return false
  return (
    resumen.cuotas.length > 0 &&
    resumen.cuotas.every((c) => c.pagada) &&
    totalesDeMoneda(resumen, 'ARS').aPagar <= 0 &&
    totalesDeMoneda(resumen, 'USD').aPagar <= 0
  )
}

/** Monedas con saldo pendiente de pago (siempre en orden ARS, USD). */
export function monedasParaPagar(resumen: ResumenConTotales): MonedaResumen[] {
  if (resumenPagado(resumen)) return []
  if (resumen.isPast) {
    const tieneCuotas = resumen.cuotas.length > 0
    return MONEDAS.filter((m) => {
      if (totalesDeMoneda(resumen, m).periodo <= 0) return false
      if (!tieneCuotas) return true
      return resumen.cuotas.some((c) => c.moneda === m && !c.pagada)
    })
  }
  return MONEDAS.filter((m) => totalesDeMoneda(resumen, m).aPagar > 0)
}

/** Monedas a mostrar en la tarjeta del resumen (siempre en orden ARS, USD). */
export function monedasParaMostrar(resumen: ResumenConTotales): MonedaResumen[] {
  if (resumen.isPast && !resumen.pagado) {
    const pendientes = monedasParaPagar(resumen)
    if (pendientes.length > 0) return pendientes
    return MONEDAS.filter((m) => totalesDeMoneda(resumen, m).periodo > 0)
  }
  return MONEDAS.filter((m) => {
    const tot = totalesDeMoneda(resumen, m)
    return tot.periodo > 0 || tot.aPagar > 0
  })
}
