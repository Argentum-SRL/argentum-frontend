import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { etiquetaCampanita, mostrarPuntito } from './avisosInicio'

const DASH_DIR = __dirname
const FRONT_ROOT = path.resolve(__dirname, '../../../..')

function leer(relDesdeFront: string): string {
  return fs.readFileSync(path.join(FRONT_ROOT, relDesdeFront), 'utf-8')
}

function extraerBloqueCss(css: string, selector: string): string {
  const escapado = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const regex = new RegExp(`(?:^|[\\r\\n])${escapado}\\s*\\{([^}]*)\\}`, 's')
  const match = css.match(regex)
  return match ? match[1] : ''
}

describe('Campanita de avisos en el saludo del Inicio (fase_j4c)', () => {
  it('CA.1 etiquetaCampanita devuelve el texto exacto según sin leer', () => {
    expect(etiquetaCampanita(0)).toBe('Notificaciones')
    expect(etiquetaCampanita(-3)).toBe('Notificaciones')
    expect(etiquetaCampanita(Number.NaN)).toBe('Notificaciones')
    expect(etiquetaCampanita(1)).toBe('Notificaciones, 1 sin leer')
    expect(etiquetaCampanita(7)).toBe('Notificaciones, 7 sin leer')
    expect(etiquetaCampanita(120)).toBe('Notificaciones, 120 sin leer')
  })

  it('CA.2 mostrarPuntito muestra el punto solo con finitos mayores que 0', () => {
    expect(mostrarPuntito(0)).toBe(false)
    expect(mostrarPuntito(-1)).toBe(false)
    expect(mostrarPuntito(Number.NaN)).toBe(false)
    expect(mostrarPuntito(1)).toBe(true)
    expect(mostrarPuntito(15)).toBe(true)
  })

  it('CA.3 MobileGreeting incluye la campanita antes del avatar y sin foco forzado', () => {
    const tsx = fs.readFileSync(path.join(DASH_DIR, 'MobileGreeting.tsx'), 'utf-8')
    expect(tsx).toContain('useAbrirPanelNotificaciones()')
    expect(tsx).toContain('useNotificaciones()')
    expect(tsx).toContain('aria-label={etiquetaCampanita(unreadCount)}')
    expect(tsx).toContain('mostrarPuntito(unreadCount)')
    expect(tsx).toContain('className={styles.mobileBellBtn}')
    expect(tsx).toContain('className={styles.mobileGreetingActions}')

    const idxBell = tsx.indexOf('styles.mobileBellBtn')
    const idxAvatar = tsx.indexOf('styles.mobileAvatarBtn')
    expect(idxBell).toBeGreaterThan(-1)
    expect(idxAvatar).toBeGreaterThan(-1)
    expect(idxBell).toBeLessThan(idxAvatar)

    expect(tsx).not.toContain('autoFocus')
    expect(tsx).not.toContain('.focus(')

    const inicioBell = tsx.indexOf('className={styles.mobileBellBtn}')
    const finBell = tsx.indexOf('</button>', inicioBell)
    expect(inicioBell).toBeGreaterThan(-1)
    expect(finBell).toBeGreaterThan(inicioBell)
    const botonBell = tsx.slice(inicioBell, finBell)
    expect(botonBell).not.toContain('title=')
  })

  it('CA.4 DashboardPage importa MobileGreeting desde archivo propio', () => {
    const tsx = leer('src/pages/app/dashboard/DashboardPage.tsx')
    expect(tsx).toContain("from './MobileGreeting'")
    expect(tsx).not.toContain('const MobileGreeting')
  })

  it('CA.5 AppLayout provee PanelNotificacionesContext y elimina el header móvil', () => {
    const tsx = leer('src/components/layout/AppLayout/AppLayout.tsx')
    expect(tsx).toContain(
      '<PanelNotificacionesContext.Provider value={abrirPanelNotificaciones}>',
    )
    expect(tsx).toContain('setIsDrawerOpen(true)')
    expect(tsx).not.toContain('styles.mobileHeader')
    expect(tsx).not.toContain('styles.mobileIconBtn')
  })

  it('CA.6 DashboardPage.parte1.css define campanita 46x46 redonda, punto y reduced-motion', () => {
    const css = leer('src/pages/app/dashboard/DashboardPage.parte1.css')

    const bloqueBell = extraerBloqueCss(css, '.mobileBellBtn')
    expect(bloqueBell).toContain('width: 46px')
    expect(bloqueBell).toContain('height: 46px')
    expect(bloqueBell).toContain('border-radius: 50%')

    const bloqueDot = extraerBloqueCss(css, '.mobileBellDot')
    expect(bloqueDot).toContain('var(--error)')

    const reReduced = /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?\}\s*\}/
    const reducedMatch = css.match(reReduced)
    expect(reducedMatch?.[0] ?? '').toContain('.mobileBellBtn')
  })

  it('CA.7 AppLayout.module.css elimina reglas del header móvil y preserva despeje', () => {
    const css = leer('src/components/layout/AppLayout/AppLayout.module.css')
    expect(css).not.toContain('.mobileHeader')
    expect(css).not.toContain('.mobileIconBtn')
    expect(css).toContain('.notifDot')
    expect(css).toContain(
      'calc(var(--mobile-top-clearance, 48px) + env(safe-area-inset-top, 0px))',
    )
  })
})
