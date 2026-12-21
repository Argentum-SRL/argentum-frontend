import fs from 'node:fs'
import path from 'node:path'
import React, { type MouseEvent, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import {
  IconButton,
  type IconButtonProps,
  type IconButtonSize,
  type IconButtonVariant,
} from './IconButton'
import styles from './IconButton.module.css'

const ICON_BUTTON_CSS_PATH = path.resolve(__dirname, 'IconButton.module.css')

// Extrae el elemento React devuelto por el render interno de memo(forwardRef(IconButton))
function renderIconButtonElement(props: IconButtonProps): ReactElement<Record<string, unknown>> {
  const forwardComp = (IconButton as unknown as {
    type: { render: (p: IconButtonProps, ref: null) => ReactElement<Record<string, unknown>> }
  }).type
  return forwardComp.render(props, null)
}

function crearEventoClickMock() {
  return {
    preventDefault: vi.fn(),
    stopPropagation: vi.fn(),
  } as unknown as MouseEvent<HTMLButtonElement>
}

describe('IconButton — comportamiento, variantes y accesibilidad', () => {
  it('renderiza <button> con type="button" por defecto y aria-label presente en DOM', () => {
    const html = renderToStaticMarkup(
      React.createElement(IconButton, { 'aria-label': 'Editar elemento' }, React.createElement('span', null, 'E'))
    )
    expect(html).toMatch(/^<button\b/)
    expect(html).toContain('type="button"')
    expect(html).toContain('aria-label="Editar elemento"')
  })

  it('variante close renderiza automáticamente el ícono SVG de cierre cuando children se omite', () => {
    const html = renderToStaticMarkup(
      React.createElement(IconButton, { variant: 'close', 'aria-label': 'Cerrar modal' })
    )
    expect(html).toContain(styles.close)
    expect(html).toContain('<svg')
    expect(html).toContain('aria-label="Cerrar modal"')
  })

  it('aplica correctamente las variantes (ghost, subtle, danger-ghost, close) y tamaños (sm, md, lg)', () => {
    const variantes: ReadonlyArray<readonly [IconButtonVariant, string]> = [
      ['ghost', styles.ghost],
      ['subtle', styles.subtle],
      ['danger-ghost', styles.dangerGhost],
      ['close', styles.close],
    ]
    for (const [variant, expectedClass] of variantes) {
      const el = renderIconButtonElement({ variant, 'aria-label': variant })
      expect(String(el.props.className ?? '').split(/\s+/)).toContain(expectedClass)
    }

    const tamanos: ReadonlyArray<readonly [IconButtonSize, string]> = [
      ['sm', styles.sizeSm],
      ['md', styles.sizeMd],
      ['lg', styles.sizeLg],
    ]
    for (const [size, expectedClass] of tamanos) {
      const el = renderIconButtonElement({ size, 'aria-label': size })
      expect(String(el.props.className ?? '').split(/\s+/)).toContain(expectedClass)
    }
  })

  it('en loading={true} expone aria-busy y aria-disabled sin disabled nativo y bloquea doble clic', () => {
    const onClick = vi.fn()
    const el = renderIconButtonElement({
      'aria-label': 'Actualizar',
      loading: true,
      onClick,
    })

    expect(el.props['aria-busy']).toBe('true')
    expect(el.props['aria-disabled']).toBe('true')
    expect(el.props['data-loading']).toBe('true')
    expect(el.props.disabled).toBe(false)

    const evt = crearEventoClickMock()
    ;(el.props.onClick as (e: MouseEvent<HTMLButtonElement>) => void)(evt)
    expect(onClick).not.toHaveBeenCalled()
    expect(evt.preventDefault).toHaveBeenCalledTimes(1)
    expect(evt.stopPropagation).toHaveBeenCalledTimes(1)

    const html = renderToStaticMarkup(
      React.createElement(IconButton, { 'aria-label': 'Actualizar', loading: true })
    )
    expect(html).toContain('aria-busy="true"')
    expect(html).toContain('aria-disabled="true"')
    expect(html).not.toMatch(/\sdisabled(?:=|>|\s)/)
  })
})

describe('IconButton.module.css — blindaje estructural', () => {
  const css = fs.readFileSync(ICON_BUTTON_CSS_PATH, 'utf-8').replace(/\/\*[\s\S]*?\*\//g, '')

  it('declara border: none, border-radius: 50% y expansión táctil ::before >= 44×44px en sm, md y lg', () => {
    const baseBlock = css.match(/\.iconBtn\s*\{([^}]*)\}/)
    expect(baseBlock).not.toBeNull()
    expect(baseBlock![1]).toMatch(/border\s*:\s*none\s*;/)
    expect(baseBlock![1]).toMatch(/border-radius\s*:\s*50%\s*;/)

    // sm: 28 + 2*8 = 44px; md: 32 + 2*6 = 44px; lg: 40 + 2*2 = 44px
    const checks: ReadonlyArray<readonly [string, number, number]> = [
      ['sizeSm', 28, 8],
      ['sizeMd', 32, 6],
      ['sizeLg', 40, 2],
    ]
    for (const [cls, visualPx, insetPx] of checks) {
      const sizeMatch = css.match(new RegExp(`\\.${cls}\\s*\\{([^}]*)\\}`))
      expect(sizeMatch, `Falta .${cls}`).not.toBeNull()
      const w = Number(sizeMatch![1].match(/width\s*:\s*(\d+)px/)?.[1] ?? 0)
      const h = Number(sizeMatch![1].match(/height\s*:\s*(\d+)px/)?.[1] ?? 0)
      expect(w).toBe(visualPx)
      expect(h).toBe(visualPx)

      const beforeMatch = css.match(new RegExp(`\\.${cls}::before\\s*\\{([^}]*)\\}`))
      expect(beforeMatch, `Falta .${cls}::before`).not.toBeNull()
      const inset = Number(beforeMatch![1].match(/inset\s*:\s*-(\d+)px/)?.[1] ?? 0)
      expect(inset).toBeGreaterThanOrEqual(insetPx)
      expect(w + inset * 2).toBeGreaterThanOrEqual(44)
      expect(h + inset * 2).toBeGreaterThanOrEqual(44)
    }
  })

  it('declara :focus-visible, confina :hover a @media (hover: hover) and (pointer: fine) y respeta prefers-reduced-motion', () => {
    expect(css).toMatch(/\.iconBtn:focus-visible\s*\{[^}]*outline\s*:\s*2px\s+solid\s+var\(--primary\)/)
    expect(css).toMatch(/@media\s*\(\s*hover\s*:\s*hover\s*\)\s*and\s*\(\s*pointer\s*:\s*fine\s*\)/)
    expect(css).toMatch(/@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/)

    const sinMediaHover = css.replace(
      /@media\s*\(\s*hover\s*:\s*hover\s*\)[^{]*\{[\s\S]*?\n\}/g,
      ''
    )
    expect(sinMediaHover).not.toMatch(/:hover\b/)
  })
})
