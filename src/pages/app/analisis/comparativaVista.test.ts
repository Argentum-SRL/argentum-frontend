import { describe, expect, it } from 'vitest'
import { etiquetaOpcionCiclo, mostrarNotaInflacion } from './comparativaVista'

describe('mostrarNotaInflacion', () => {
  it('oculta la nota cuando pesos_de_hoy está aplicado o no hay nota', () => {
    expect(
      mostrarNotaInflacion({
        inflacion: { nota: 'N' },
        pesos_de_hoy: { aplicado: true },
      })
    ).toBe(false)
    expect(
      mostrarNotaInflacion({
        inflacion: { nota: 'N' },
        pesos_de_hoy: { aplicado: false },
      })
    ).toBe(true)
    expect(mostrarNotaInflacion({ inflacion: { nota: 'N' } })).toBe(true)
    expect(mostrarNotaInflacion({ inflacion: null })).toBe(false)
  })
})

describe('etiquetaOpcionCiclo', () => {
  it('en celular devuelve solo la etiqueta y en pantallas grandes conserva el detalle', () => {
    const cicloActual = {
      etiqueta: 'Nov 26',
      rango_texto: 'r',
      es_actual: true,
      dias_transcurridos: 5,
      dias_totales: 30,
    }
    expect(etiquetaOpcionCiclo(cicloActual, true)).toBe('Nov 26')
    expect(etiquetaOpcionCiclo(cicloActual, false)).toBe(
      'Nov 26 (r) (en curso, día 5 de 30)'
    )
    expect(
      etiquetaOpcionCiclo(
        { etiqueta: 'Nov 26', rango_texto: 'r', es_actual: false },
        false
      )
    ).toBe('Nov 26 (r)')
  })
})
