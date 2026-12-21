import React from 'react'
import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import RealCardPreview from './RealCardPreview'

describe('RealCardPreview — IDs únicos con useId, contactless overflow y title (B4-05 / B4-06)', () => {
  it('renderiza dos tarjetas simultáneas con IDs de linearGradient distintos y sin colisiones', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        'div',
        null,
        React.createElement(RealCardPreview, {
          ultimos4: '1234',
          red: 'visa',
          titular: 'Titular Uno',
          color: '#1a1a1b',
          billeteraNombre: 'Mi Billetera Personal Muy Larga',
        }),
        React.createElement(RealCardPreview, {
          ultimos4: '5678',
          red: 'mastercard',
          titular: 'Titular Dos',
          color: '#d4af37',
          billeteraNombre: 'Otra Billetera Exclusiva',
        })
      )
    )

    const gradientMatches = [...html.matchAll(/<linearGradient[^>]*\bid="([^"]+)"/g)].map((m) => m[1])
    expect(gradientMatches).toHaveLength(2)
    expect(gradientMatches[0]).not.toBe(gradientMatches[1])
    expect(gradientMatches[0]).not.toBe('chipGoldGradient')
    expect(gradientMatches[0]).not.toBe('chipSilverGradient')
    expect(gradientMatches[1]).not.toBe('chipGoldGradient')
    expect(gradientMatches[1]).not.toBe('chipSilverGradient')

    // Cada fill url(#...) apunta a su propio linearGradient
    expect(html).toContain(`fill="url(#${gradientMatches[0]})"`)
    expect(html).toContain(`fill="url(#${gradientMatches[1]})"`)
  })

  it('incluye overflow="visible" en el SVG contactless', () => {
    const html = renderToStaticMarkup(
      React.createElement(RealCardPreview, {
        ultimos4: '4242',
        red: 'visa',
        titular: 'Juan Pérez',
        color: '#1e3a8a',
        billeteraNombre: 'Billetera Sin Logo',
      })
    )

    const contactlessSvgMatch = html.match(/<svg[^>]*viewBox="0 0 24 24"[^>]*>/)
    expect(contactlessSvgMatch).not.toBeNull()
    expect(contactlessSvgMatch![0]).toContain('overflow="visible"')
  })

  it('expone title con el nombre completo de la billetera en walletNamePreview', () => {
    const nombreLargo = 'Billetera Corporativa Internacional Premium'
    const html = renderToStaticMarkup(
      React.createElement(RealCardPreview, {
        ultimos4: '9999',
        red: 'visa',
        titular: 'María Gómez',
        color: '#0f172a',
        billeteraNombre: nombreLargo,
      })
    )

    expect(html).toContain(`title="${nombreLargo}"`)
    expect(html).toContain(nombreLargo.toUpperCase())
  })
})
