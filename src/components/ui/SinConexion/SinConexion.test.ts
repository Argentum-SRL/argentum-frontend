import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { textoConexion } from './textoConexion'
import { getErrorMessage } from '@/utils/errorMessages'

const FRONT_ROOT = path.resolve(__dirname, '../../../..')

// Archivos del relevamiento O2 que suman var(--alto-sin-conexion, 0px)
const ARCHIVOS_CON_ALTO_SIN_CONEXION = [
  'src/components/layout/AppLayout/AppLayout.module.css',
  'src/components/ui/Modal/Modal.module.css',
  'src/pages/TermsPage.module.css',
  'src/components/auth/AuthLayout/AuthLayout.module.css',
  'src/components/ui/ThemeToggle/ThemeToggle.module.css',
  'src/pages/onboarding/OnboardingPage.module.css',
  'src/styles/sileo.css',
] as const

function extraerBloqueBanner(css: string): string {
  const limpio = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const m = limpio.match(/\.banner\s*\{([^{}]*)\}/)
  return m ? m[1] : ''
}

describe('SinConexion (Parte O y O2)', () => {
  it('SC.1 textoConexion devuelve los textos exactos y null si online estable', () => {
    expect(textoConexion(false, false)).toBe(
      'Sin conexión. Lo que guardes ahora no se va a enviar.'
    )
    expect(textoConexion(false, true)).toBe(
      'Sin conexión. Lo que guardes ahora no se va a enviar.'
    )
    expect(textoConexion(true, true)).toBe('Volvió la conexión.')
    expect(textoConexion(true, false)).toBeNull()
  })

  it('SC.2 un error de red o timeout devuelve el mensaje exacto de sin conexión', () => {
    const esperado = 'No hay conexión. Probá de nuevo cuando vuelva internet.'
    expect(getErrorMessage({ message: 'Network Error' })).toBe(esperado)
    expect(getErrorMessage({ code: 'ERR_NETWORK' })).toBe(esperado)
    expect(
      getErrorMessage({ code: 'ECONNABORTED', message: 'timeout of 10000ms exceeded' })
    ).toBe(esperado)
  })

  it('SC.3 el layout raíz monta SinConexion exactamente una vez', () => {
    const rootLayout = fs.readFileSync(
      path.join(FRONT_ROOT, 'src/router/RootLayout.tsx'),
      'utf8'
    )
    const usos = rootLayout.match(/<SinConexion\b/g) ?? []
    expect(usos).toHaveLength(1)
  })

  it('SC.4 SinConexion mantiene textoConexion y escribe --alto-sin-conexion en :root', () => {
    expect(textoConexion(false, false)).toBe(
      'Sin conexión. Lo que guardes ahora no se va a enviar.'
    )
    expect(textoConexion(true, true)).toBe('Volvió la conexión.')
    expect(textoConexion(true, false)).toBeNull()

    const tsx = fs.readFileSync(
      path.join(FRONT_ROOT, 'src/components/ui/SinConexion/SinConexion.tsx'),
      'utf8'
    )
    expect(tsx).toContain('--alto-sin-conexion')
    expect(tsx).toContain('document.documentElement.style.setProperty')
  })

  it('SC.5 SinConexion.module.css es barra de ancho completo (sin tarjeta flotante)', () => {
    const css = fs.readFileSync(
      path.join(FRONT_ROOT, 'src/components/ui/SinConexion/SinConexion.module.css'),
      'utf8'
    )
    const banner = extraerBloqueBanner(css)
    expect(banner.length).toBeGreaterThan(0)

    const valores = (prop: string): string[] => {
      const re = new RegExp(`(?:^|[;\\s])${prop}\\s*:\\s*([^;]+)`, 'g')
      return [...banner.matchAll(re)].map((m) => m[1].trim())
    }

    const tops = valores('top')
    const lefts = valores('left')
    const rights = valores('right')
    expect(tops.length).toBeGreaterThan(0)
    expect(lefts.length).toBeGreaterThan(0)
    expect(rights.length).toBeGreaterThan(0)
    for (const v of [...tops, ...lefts, ...rights]) {
      expect(['0', '0px']).toContain(v)
    }
    expect(valores('border-radius')).toEqual([])
    expect(banner).not.toMatch(/translateX/)
  })

  it('SC.6 cada archivo de layout/header/modal/hoja de O2 suma --alto-sin-conexion', () => {
    for (const rel of ARCHIVOS_CON_ALTO_SIN_CONEXION) {
      const css = fs.readFileSync(path.join(FRONT_ROOT, rel), 'utf8')
      expect(css, `${rel} debe usar var(--alto-sin-conexion`).toContain(
        'var(--alto-sin-conexion'
      )
    }
  })
})
