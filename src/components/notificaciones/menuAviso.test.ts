import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { abrirMenuHaciaArriba, posicionMenuAviso } from './menuAviso'

function extraerBloqueCss(css: string, selector: string): string {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp(`${esc}\\s*\\{([^}]*)\\}`)
  const match = css.match(re)
  return match ? match[1] : ''
}

describe('abrirMenuHaciaArriba (fase_j4d)', () => {
  it('MA.1: decide abrir hacia arriba solo si no entra abajo y arriba hay más lugar', () => {
    expect(abrirMenuHaciaArriba(300, 100, 240)).toBe(false)
    expect(abrirMenuHaciaArriba(100, 400, 240)).toBe(true)
    expect(abrirMenuHaciaArriba(100, 50, 240)).toBe(false)
    expect(abrirMenuHaciaArriba(240, 400, 240)).toBe(false)
    expect(abrirMenuHaciaArriba(239, 400, 240)).toBe(true)
  })
})

describe('posicionMenuAviso y portal de menús (fase_j4d corrección 1)', () => {
  it('MP.1: abre hacia arriba si no entra abajo y alinea al borde derecho del botón', () => {
    expect(
      posicionMenuAviso({ top: 600, bottom: 630, right: 360 }, 187, 200, 375, 667),
    ).toEqual({ top: 409, left: 160, arriba: true })
  })

  it('MP.2: abre hacia abajo cuando alcanza el espacio inferior', () => {
    expect(
      posicionMenuAviso({ top: 100, bottom: 130, right: 360 }, 187, 200, 375, 667),
    ).toEqual({ top: 134, left: 160, arriba: false })
  })

  it('MP.3: acota left al margen izquierdo cuando el botón está cerca del borde', () => {
    const res = posicionMenuAviso({ top: 200, bottom: 230, right: 150 }, 187, 200, 320, 568)
    expect(res.left).toBe(8)
    expect(res.arriba).toBe(false)
  })

  it('MP.4: acota top al margen superior o inferior cuando el menú es muy alto', () => {
    const masAlto = posicionMenuAviso({ top: 60, bottom: 90, right: 300 }, 700, 200, 375, 667)
    expect(masAlto.top).toBe(8)
    expect(masAlto.arriba).toBe(false)

    const justoAbajo = posicionMenuAviso({ top: 60, bottom: 90, right: 300 }, 600, 200, 375, 667)
    expect(justoAbajo.top).toBe(59)
  })

  it('MP.5: NotificacionesDrawer usa portal y posicionMenuAviso sin estado duplicado', () => {
    const drawerTsx = fs.readFileSync(
      path.join(__dirname, 'NotificacionesDrawer.tsx'),
      'utf-8',
    )
    expect(drawerTsx).toContain('createPortal(')
    expect(drawerTsx).toContain('posicionMenuAviso(')
    expect(drawerTsx).not.toContain('ALTO_MENU_ESTIMADO')
    expect(drawerTsx).not.toContain('classList.toggle')
  })

  it('MP.6: .mobileMenu y .silenceMenu usan position fixed y z-index --z-popover-top', () => {
    const drawerCss = fs.readFileSync(
      path.join(__dirname, 'NotificacionesDrawer.module.css'),
      'utf-8',
    )
    const bloqueMobile = extraerBloqueCss(drawerCss, '.mobileMenu')
    const bloqueSilence = extraerBloqueCss(drawerCss, '.silenceMenu')

    expect(bloqueMobile).toContain('position: fixed')
    expect(bloqueMobile).toContain('var(--z-popover-top)')
    expect(bloqueSilence).toContain('position: fixed')
    expect(bloqueSilence).toContain('var(--z-popover-top)')
  })
})
