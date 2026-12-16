import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import type { TarjetaCredito } from '@/types'
import {
  SUBTITULO_COMPRA_ANTERIOR_APAGADO,
  SUBTITULO_YA_VENIAS_PAGANDO_APAGADO,
  esCompraAnteriorActiva,
  formatearFechaDDMM,
  obtenerVencimientosCompra,
  subtituloCompraAnterior,
} from './compraAnterior'

// 3.3b (16/12/2026): el interruptor "¿Es una compra anterior?" de CalculoCuotasResumen
// (commit cbf1a3a de Manuel) quedó sin tests propios.
const leer = (rel: string) =>
  readFileSync(path.resolve(__dirname, rel), 'utf-8').replace(/\r\n/g, '\n')

const tarjeta = (id: string, proximo?: string) =>
  ({ id, proximo_vencimiento: proximo }) as unknown as TarjetaCredito

describe('¿Es una compra anterior? (3.3b)', () => {
  it('CA.1 se prende solo con más de 1 cuota y la cuota inicial después de la 1', () => {
    expect(esCompraAnteriorActiva(6, 1)).toBe(false)
    expect(esCompraAnteriorActiva(6, 2)).toBe(true)
    expect(esCompraAnteriorActiva(12, 12)).toBe(true)
    expect(esCompraAnteriorActiva(1, 1)).toBe(false)
    expect(esCompraAnteriorActiva(1, 2)).toBe(false)
  })

  it('CA.2 subtítulo exacto con tarjeta y sin tarjeta, prendido y apagado', () => {
    expect(subtituloCompraAnterior(true, false, 3, 6)).toBe('En el resumen actual entra la cuota 3 de 6')
    expect(subtituloCompraAnterior(true, true, 3, 6)).toBe('La próxima es la cuota 3 de 6')
    expect(subtituloCompraAnterior(false, false, 1, 6)).toBe(SUBTITULO_COMPRA_ANTERIOR_APAGADO)
    expect(subtituloCompraAnterior(false, true, 1, 6)).toBe(SUBTITULO_YA_VENIAS_PAGANDO_APAGADO)
    expect(SUBTITULO_YA_VENIAS_PAGANDO_APAGADO).toBe('Marcalo si ya pagaste algunas de estas cuotas.')
  })

  it('CA.3 vencimiento del resumen actual: el de la tarjeta; si no tiene, el de la compra', () => {
    const resumen = { fecha_cierre: '2026-12-20', fecha_vencimiento: '2027-01-05' }
    expect(obtenerVencimientosCompra(resumen, [tarjeta('t1', '2026-12-10T00:00:00')], 't1')).toEqual({
      vencimientoDDMM: '05/01',
      vencimientoResumenActualDDMM: '10/12',
    })
    expect(obtenerVencimientosCompra(resumen, [tarjeta('t1')], 't1')).toEqual({
      vencimientoDDMM: '05/01',
      vencimientoResumenActualDDMM: '05/01',
    })
    expect(obtenerVencimientosCompra(null, [tarjeta('t1', '2026-12-10')], 'otra')).toEqual({
      vencimientoDDMM: '',
      vencimientoResumenActualDDMM: '',
    })
    expect(formatearFechaDDMM('2026-03-07')).toBe('07/03')
    expect(formatearFechaDDMM(null)).toBe('')
  })

  it('CA.4 estático: el interruptor usa estas funciones y aparece solo con más de 1 cuota', () => {
    const tsx = leer('CalculoCuotasResumen.tsx')
    expect(tsx).toContain('const esCompraAnterior = esCompraAnteriorActiva(cantidadCuotas, cuotaInicial)')
    expect(tsx).toContain(
      '{subtituloCompraAnterior(esCompraAnterior, sinTarjeta, cuotaInicial, cantidadCuotas)}',
    )
    expect(tsx).toMatch(
      /\{cantidadCuotas > 1 && \([\s\S]{0,120}role="switch"\s+aria-checked=\{esCompraAnterior\}\s+aria-label="¿Es una compra anterior\?"/,
    )
    expect(tsx).toContain('disabled={cuotaInicial <= 2}')
    expect(tsx).toContain('disabled={cuotaInicial >= cantidadCuotas}')
  })
})
