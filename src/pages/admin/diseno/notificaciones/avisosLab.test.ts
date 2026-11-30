import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { opcionesPartidas, seCorta, textoDeMuestra } from './avisosLab'

describe('avisosLab (AL.1 a AL.3)', () => {
  it('AL.1 textoDeMuestra reemplaza variables con ejemplos de peor caso', () => {
    expect(
      textoDeMuestra(
        'Se mandó un mail a {emailLimpio}. Tocá el link para terminar el cambio.'
      )
    ).toBe(
      'Se mandó un mail a lucia.fernandez@gmail.com. ' +
        'Tocá el link para terminar el cambio.'
    )

    expect(textoDeMuestra('Billetera {b.nombre} archivada.')).toBe(
      'Billetera Mercado Pago Ahorro archivada.'
    )

    expect(
      textoDeMuestra(
        'Pago del resumen guardado: {difFmt} quedaron como {tipoLabel}.'
      )
    ).toBe(
      'Pago del resumen guardado: $ 5.393.731,05 quedaron como dato de ejemplo.'
    )

    expect(textoDeMuestra('Sin datos')).toBe('Sin datos')
  })

  it('AL.2 seCorta evalúa desborde horizontal con 1 px de tolerancia', () => {
    expect(seCorta({ left: -3, right: 300 }, 320)).toBe(true)
    expect(seCorta({ left: 10, right: 321 }, 320)).toBe(false)
    expect(seCorta({ left: 10, right: 322 }, 320)).toBe(true)
    expect(seCorta({ left: 0, right: 320 }, 320)).toBe(false)
  })

  it('AL.3 opcionesPartidas separa título y descripción sobre 30 caracteres', () => {
    expect(opcionesPartidas('success', 'Ya cambiaste tu email.')).toEqual({
      title: 'Ya cambiaste tu email.',
    })

    const textoError =
      'No se pudo cargar el detalle de subcategorías. Probá de nuevo.'
    expect(opcionesPartidas('error', textoError)).toEqual({
      title: 'No se pudo.',
      description: textoError,
    })

    const texto31 = '1234567890123456789012345678901'
    expect(texto31).toHaveLength(31)
    expect(opcionesPartidas('info', texto31)).toEqual({
      title: 'Para tener en cuenta.',
      description: texto31,
    })
  })

  it('AL.4 seCorta detecta texto que sale de su propio card aunque entre en ventana', () => {
    const card = { left: 80, right: 210, top: 60, bottom: 104 }
    expect(
      seCorta({ left: 112, right: 245, top: 72, bottom: 90 }, 320, card)
    ).toBe(true)
    expect(
      seCorta({ left: 94, right: 196, top: 72, bottom: 90 }, 320, card)
    ).toBe(false)
    expect(
      seCorta({ left: 94, right: 196, top: 72, bottom: 110 }, 320, card)
    ).toBe(true)
  })

  it('AL.5 sileo.css adapta la cápsula al contenido y protege safe-areas en notch/cutout', () => {
    const sileoCss = fs.readFileSync(
      path.resolve(__dirname, '../../../../styles/sileo.css'),
      'utf-8'
    )
    expect(sileoCss).toContain('[data-sileo-canvas]')
    expect(sileoCss).toContain('display: none;')
    expect(sileoCss).toContain('width: fit-content;')
    expect(sileoCss).toContain('height: auto;')
    expect(sileoCss).toContain('white-space: normal;')
    expect(sileoCss).toContain('white-space: pre-line;')
    expect(sileoCss).toContain('text-wrap: balance;')
    expect(sileoCss).toContain('overflow-wrap: anywhere;')
    expect(sileoCss).not.toContain('white-space: nowrap')
    expect(sileoCss).toContain('var(--z-toast)')
    expect(sileoCss).toContain('env(safe-area-inset-top')
    expect(sileoCss).toContain('env(safe-area-inset-left')
    expect(sileoCss).toContain('env(safe-area-inset-right')
    expect(sileoCss).toContain('env(safe-area-inset-bottom')
    expect(sileoCss).toContain('display-mode: standalone')
  })
})
