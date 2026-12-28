import { describe, expect, it } from 'vitest'
import { etiquetaCompraTarjeta, textoCuandoCuenta, textoPagadoEnPesos } from './cuentaTarjeta'
import { formatMonto } from './format'
import { problemasTextoWeb } from './reglasTextoWeb'

describe('textoCuandoCuenta', () => {
  it('avisa cuándo va a contar la compra que todavía no suma', () => {
    expect(textoCuandoCuenta({ cuenta_el: '2026-12-29', fecha_compra: '2026-12-01' })).toBe('Cuenta el 29/12')
    expect(textoCuandoCuenta({ cuenta_el: '2027-01-10', fecha_compra: '2026-12-24' })).toBe('Cuenta el 10/01')
  })

  it('cuando ya cuenta dice de qué día es la compra', () => {
    expect(textoCuandoCuenta({ cuenta_el: null, fecha_compra: '2026-11-04' })).toBe('Compra del 4/11')
  })

  it('no dice nada en el resto ni en una compra sin confirmar', () => {
    expect(textoCuandoCuenta({})).toBeNull()
    expect(textoCuandoCuenta({ cuenta_el: null, fecha_compra: null })).toBeNull()
    expect(textoCuandoCuenta({ cuenta_el: '2026-12-29', etiqueta: 'Por confirmar' })).toBeNull()
  })

  it('cumple las reglas de textos de la web', () => {
    expect(problemasTextoWeb('Cuenta el 29/12.')).toEqual([])
    expect(problemasTextoWeb('Compra del 24/11.')).toEqual([])
  })
})

describe('compra en dólares pagada con pesos', () => {
  const usd = formatMonto(60, 'USD')

  it.each([
    [{ monto_dolares: 60, fecha_compra: '2026-12-10' }, `Compra del 10/12 ·\u00a0${usd}`],
    [{ monto_dolares: 60 }, usd],
    [{ monto_dolares: null, fecha_compra: '2026-12-10' }, 'Compra del 10/12'],
    [{ cuenta_el: '2027-01-10' }, 'Cuenta el 10/01'],
    [{}, null],
  ])('en la lista: %j', (mov, esperado) => {
    expect(etiquetaCompraTarjeta(mov)).toBe(esperado)
  })

  it('en el detalle dice los pesos', () => {
    const pesos = formatMonto(111000, 'ARS')
    expect(textoPagadoEnPesos({ pagado_en_pesos: 111000 })).toBe(`Pagado con pesos: ${pesos}`)
    expect(textoPagadoEnPesos({ pagado_en_pesos: 111000, pesos_estimados: true })).toBe(`Pagado con pesos: ${pesos} (estimado)`)
    expect(textoPagadoEnPesos({ pagado_en_pesos: null })).toBeNull()
    expect(textoPagadoEnPesos({})).toBeNull()
  })
})
