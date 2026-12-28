import { describe, expect, it } from 'vitest'
import type { SimularPesificacionResponse } from '@/types'
import { formatMonto } from '@/utils/format'
import { hayEstimado, hoyLocal, modoInicial, textoEstimado } from './dolaresConPesos'

function simulacion(cambios: Partial<SimularPesificacionResponse> = {}): SimularPesificacionResponse {
  return {
    fecha_cierre: '2026-10-25',
    monto_usd: 20,
    cotizacion_oficial: 1000,
    cotizacion_disponible: true,
    porcentaje_percepcion: 30,
    monto_convertido_ars: 20000,
    monto_percepcion_ars: 6000,
    total_estimado_ars: 26000,
    ...cambios,
  }
}

describe('dólares de la tarjeta pagados con pesos', () => {
  it('hoyLocal usa el día de la persona', () => {
    expect(hoyLocal(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    expect(hoyLocal(new Date(2026, 11, 31, 0, 0))).toBe('2026-12-31')
  })

  it.each([
    // última vez, hay pesos, hay dólares, queda marcado
    ['pesos', true, true, 'pesificar'],
    ['dolares', true, true, 'dolares'],
    ['dolares', true, false, 'pesificar'],
    ['pesos', false, true, 'dolares'],
    [null, true, true, 'pesificar'],
    [undefined, true, false, 'pesificar'],
    [null, false, true, 'dolares'],
    [null, false, false, 'dolares'],
  ] as const)('modoInicial(%s, %s, %s) = %s', (ultima, pesos, dolares, esperado) => {
    expect(modoInicial(ultima, pesos, dolares)).toBe(esperado)
  })

  it('hayEstimado solo con un total calculado', () => {
    expect(hayEstimado(simulacion())).toBe(true)
    expect(hayEstimado(simulacion({ total_estimado_ars: null }))).toBe(false)
    expect(hayEstimado(simulacion({ cotizacion_disponible: false }))).toBe(false)
    expect(hayEstimado(simulacion(), new Error('red'))).toBe(false)
    expect(hayEstimado(null)).toBe(false)
  })

  it('textoEstimado acompaña lo que falta', () => {
    const base = { totalPesos: null, simulacion: simulacion(), cargando: false }
    expect(textoEstimado(base)).toBe(
      `Si no lo sabés, dejalo vacío: queda estimado en ${formatMonto(26000, 'ARS')}. Después lo podés corregir.`,
    )
    expect(textoEstimado({ ...base, totalPesos: 27000 })).toBe('Contá todo lo que salió de tu cuenta, con los impuestos.')
    expect(textoEstimado({ ...base, simulacion: null, cargando: true })).toBe('Calculando el estimado…')
    expect(textoEstimado({ ...base, simulacion: null })).toBe('Poné cuánto te salió: no tenemos el dólar de ese día.')
    expect(textoEstimado({ ...base, error: new Error('red') })).toBe('Poné cuánto te salió: no tenemos el dólar de ese día.')
  })
})
