import { describe, expect, it } from 'vitest'
import { textoCuandoCuenta } from './cuentaTarjeta'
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
