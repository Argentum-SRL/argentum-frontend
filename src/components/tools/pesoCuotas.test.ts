import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CanAffordResult } from './CanAffordResult'

describe('Peso de las cuotas en ¿me lo puedo permitir? (PC, 7.1 T7b)', () => {
  it('PC.1 dice cuánto pesan las cuotas, solo si el servidor lo manda', () => {
    const base = {
      modo: 'cuotas' as const, resultado: 'justo' as const, titulo: 'Justo', linea_principal: 'Te alcanza.',
      libre: 1, precio_total: 1,
    }
    const pintar = (linea: string | null) => renderToStaticMarkup(
      React.createElement(CanAffordResult, {
        resultado: { ...base, linea_peso_cuotas: linea }, onReset: () => {},
      })
    )
    expect(pintar('Las cuotas serían el 41%.')).toContain('Las cuotas serían el 41%.')
    expect(pintar(null)).not.toContain('Las cuotas serían')
  })
})
