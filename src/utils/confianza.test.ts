import { describe, it, expect } from 'vitest'
import {
  esBilleteraElegiblePreguntaSaldo,
  textoDatosViejos,
  textoPreguntaSaldo,
} from './confianza'

describe('Utilidades de confianza (textos exactos)', () => {
  it('genera texto para datos viejos con cantidad de días', () => {
    expect(textoDatosViejos(13)).toBe('Hace 13 días que no cargás nada: estos números pueden no estar al día.')
  })

  it('genera texto para pregunta de saldo con nombre de billetera', () => {
    expect(textoPreguntaSaldo('Mercado Pago')).toBe('¿Cuánto tenés hoy en Mercado Pago?')
  })

  it('excluye billeteras de efectivo de la pregunta de saldo del dashboard', () => {
    expect(esBilleteraElegiblePreguntaSaldo({ es_efectivo: true })).toBe(false)
    expect(esBilleteraElegiblePreguntaSaldo({ es_efectivo: false })).toBe(true)
    expect(esBilleteraElegiblePreguntaSaldo(null)).toBe(false)
    expect(esBilleteraElegiblePreguntaSaldo(undefined)).toBe(false)
  })
})

