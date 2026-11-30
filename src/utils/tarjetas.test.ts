import { describe, expect, it } from 'vitest'
import { nombreTarjetaAGuardar, ultimos4DesdeNombre } from './tarjetas'

describe('ultimos4DesdeNombre', () => {
  it('extrae los 4 dígitos finales y devuelve vacío cuando no los hay', () => {
    expect(ultimos4DesdeNombre('•••• 1506')).toBe('1506')
    expect(ultimos4DesdeNombre('Visa Galicia')).toBe('')
    expect(ultimos4DesdeNombre('Visa 1234')).toBe('1234')
    expect(ultimos4DesdeNombre('•••• 12')).toBe('')
    expect(ultimos4DesdeNombre('')).toBe('')
    expect(ultimos4DesdeNombre('•••• 2745 ')).toBe('2745')
  })
})

describe('nombreTarjetaAGuardar', () => {
  it('arma el nombre a guardar o devuelve null según corresponda', () => {
    expect(nombreTarjetaAGuardar('1506', 'Visa Galicia')).toBe('•••• 1506')
    expect(nombreTarjetaAGuardar('', 'Visa Galicia')).toBe('Visa Galicia')
    expect(nombreTarjetaAGuardar('', '•••• 1506')).toBeNull()
    expect(nombreTarjetaAGuardar('', undefined)).toBeNull()
    expect(nombreTarjetaAGuardar('12', 'Visa Galicia')).toBeNull()
    expect(nombreTarjetaAGuardar('1234', undefined)).toBe('•••• 1234')
  })
})
