import { describe, expect, it } from 'vitest'
import {
  monedasParaMostrar, monedasParaPagar, resumenPagado, totalesDeMoneda,
  type MonedaResumen, type ResumenConTotales,
} from './totalesResumen'

const cuota = (moneda: MonedaResumen, pagada = false) => ({ moneda, pagada })

/** Resumen actual como lo manda el servidor: lo pagado sale del período y lo que falta queda como saldo. */
function actual(pesos: [falta: number, saldo?: number] | null, dolares: [falta: number, saldo?: number] | null): ResumenConTotales {
  const lado = (dato: typeof pesos) => ({ falta: dato?.[0] ?? 0, saldo: dato?.[1] ?? 0 })
  const a = lado(pesos)
  const u = lado(dolares)
  return {
    cuotas: [
      ...(pesos ? [cuota('ARS', a.falta === 0)] : []),
      ...(dolares ? [cuota('USD', u.falta === 0)] : []),
    ],
    totalARS: a.falta, totalUSD: u.falta,
    saldoArrastradoARS: a.saldo, saldoArrastradoUSD: u.saldo,
    totalVencidoAnteriorARS: 0, totalVencidoAnteriorUSD: 0,
    totalAPagarARS: a.falta || a.saldo, totalAPagarUSD: u.falta || u.saldo,
    pagoMinimoARS: 0, pagoMinimoUSD: 0,
  }
}

const mira = (r: ResumenConTotales) => ({
  muestra: monedasParaMostrar(r).map((m) => [m, totalesDeMoneda(r, m).aPagar]),
  paga: monedasParaPagar(r),
  pagado: resumenPagado(r),
})

describe('resumen actual', () => {
  it('solo pesos: entero, en parte y pagado', () => {
    expect(mira(actual([50000], null))).toEqual({ muestra: [['ARS', 50000]], paga: ['ARS'], pagado: false })
    expect(mira(actual([0, 20000], null))).toEqual({ muestra: [['ARS', 20000]], paga: ['ARS'], pagado: false })
    expect(mira(actual([0], null))).toEqual({ muestra: [], paga: [], pagado: true })
  })

  it('solo dólares: entero, en parte y pagado', () => {
    expect(mira(actual(null, [70]))).toEqual({ muestra: [['USD', 70]], paga: ['USD'], pagado: false })
    expect(mira(actual(null, [0, 50]))).toEqual({ muestra: [['USD', 50]], paga: ['USD'], pagado: false })
    expect(mira(actual(null, [0]))).toEqual({ muestra: [], paga: [], pagado: true })
  })

  it('las dos monedas, primero los pesos: faltan US$ 70, después US$ 50, después nada', () => {
    expect(mira(actual([50000], [70]))).toEqual({ muestra: [['ARS', 50000], ['USD', 70]], paga: ['ARS', 'USD'], pagado: false })
    expect(mira(actual([0], [70]))).toEqual({ muestra: [['USD', 70]], paga: ['USD'], pagado: false })
    expect(mira(actual([0], [0, 50]))).toEqual({ muestra: [['USD', 50]], paga: ['USD'], pagado: false })
    expect(mira(actual([0], [0]))).toEqual({ muestra: [], paga: [], pagado: true })
  })

  it('las dos monedas, primero los dólares', () => {
    expect(mira(actual([50000], [0]))).toEqual({ muestra: [['ARS', 50000]], paga: ['ARS'], pagado: false })
    expect(mira(actual([0, 30000], [0]))).toEqual({ muestra: [['ARS', 30000]], paga: ['ARS'], pagado: false })
  })

  it('una parte de cada una: siguen las dos', () => {
    expect(mira(actual([0, 20000], [0, 50]))).toEqual({ muestra: [['ARS', 20000], ['USD', 50]], paga: ['ARS', 'USD'], pagado: false })
    expect(mira(actual([0, 20000], [70]))).toEqual({ muestra: [['ARS', 20000], ['USD', 70]], paga: ['ARS', 'USD'], pagado: false })
  })

  it('con todo lo del mes pagado pero deuda anterior, no está pagado', () => {
    const r = { ...actual([0], null), totalVencidoAnteriorARS: 110000, totalAPagarARS: 110000 }
    expect(mira(r)).toEqual({ muestra: [['ARS', 110000]], paga: ['ARS'], pagado: false })
  })

  it('sin compras no está pagado ni hay nada para pagar', () => {
    expect(mira(actual(null, null))).toEqual({ muestra: [], paga: [], pagado: false })
  })

  it('una devolución que tapa las compras no se paga', () => {
    const r: ResumenConTotales = { cuotas: [cuota('USD'), cuota('USD')], totalUSD: -5, totalAPagarUSD: -5 }
    expect(mira(r)).toEqual({ muestra: [], paga: [], pagado: false })
  })

  it('cada número es de su moneda', () => {
    const r: ResumenConTotales = {
      cuotas: [], totalARS: 1, totalAPagarARS: 2, totalVencidoAnteriorARS: 3, saldoArrastradoARS: 4, pagoMinimoARS: 5,
      totalUSD: 10, totalAPagarUSD: 20, totalVencidoAnteriorUSD: 30, saldoArrastradoUSD: 40, pagoMinimoUSD: 50,
    }
    expect(totalesDeMoneda(r, 'ARS')).toEqual({ periodo: 1, aPagar: 2, vencidoAnterior: 3, saldoArrastrado: 4, pagoMinimo: 5 })
    expect(totalesDeMoneda(r, 'USD')).toEqual({ periodo: 10, aPagar: 20, vencidoAnterior: 30, saldoArrastrado: 40, pagoMinimo: 50 })
    expect(totalesDeMoneda({ cuotas: [] }, 'USD')).toEqual({ periodo: 0, aPagar: 0, vencidoAnterior: 0, saldoArrastrado: 0, pagoMinimo: 0 })
  })
})

describe('resúmenes anteriores y el próximo (solo traen el total de cada moneda)', () => {
  const anterior = (cuotas: ResumenConTotales['cuotas'], pagado = false): ResumenConTotales =>
    ({ isPast: true, pagado, cuotas, totalARS: 50000, totalUSD: 70 })

  it('sin pagar: muestra y deja pagar solo lo que falta', () => {
    expect(mira(anterior([cuota('ARS'), cuota('USD')]))).toEqual({ muestra: [['ARS', 50000], ['USD', 70]], paga: ['ARS', 'USD'], pagado: false })
    expect(mira(anterior([cuota('ARS', true), cuota('USD')]))).toEqual({ muestra: [['USD', 70]], paga: ['USD'], pagado: false })
    expect(mira(anterior([cuota('ARS'), cuota('USD', true)]))).toEqual({ muestra: [['ARS', 50000]], paga: ['ARS'], pagado: false })
  })

  it('pagado: muestra lo que fue y no deja pagar', () => {
    expect(mira(anterior([cuota('ARS', true), cuota('USD', true)], true))).toEqual({ muestra: [['ARS', 50000], ['USD', 70]], paga: [], pagado: true })
  })

  it('el del aviso, armado sin compras, se puede pagar', () => {
    expect(mira({ isPast: true, cuotas: [], totalARS: 0, totalUSD: 70 })).toEqual({ muestra: [['USD', 70]], paga: ['USD'], pagado: false })
  })

  it('el próximo muestra el total de cada moneda', () => {
    expect(mira({ cuotas: [cuota('ARS'), cuota('USD')], totalARS: 100000, totalUSD: 15 }).muestra).toEqual([['ARS', 100000], ['USD', 15]])
    expect(mira({ cuotas: [cuota('USD')], totalARS: 0, totalUSD: 15 }).muestra).toEqual([['USD', 15]])
  })
})
