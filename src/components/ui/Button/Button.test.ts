import fs from 'node:fs'
import path from 'node:path'
import React, { type MouseEvent, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { Button, type ButtonProps, type ButtonSize, type ButtonVariant } from './Button'
import { ButtonLink } from './ButtonLink'
import styles from './Button.module.css'

const BUTTON_CSS_PATH = path.resolve(__dirname, 'Button.module.css')
const TOKENS_CSS_PATH = path.resolve(__dirname, '../../../styles/tokens.css')

// Extrae el elemento React devuelto por el render interno de memo(forwardRef(Button))
function renderButtonElement(props: ButtonProps): ReactElement<Record<string, unknown>> {
  const forwardComp = (Button as unknown as {
    type: { render: (p: ButtonProps, ref: null) => ReactElement<Record<string, unknown>> }
  }).type
  return forwardComp.render(props, null)
}

function crearEventoClickMock() {
  return {
    preventDefault: vi.fn(),
    stopPropagation: vi.fn(),
  } as unknown as MouseEvent<HTMLButtonElement>
}

describe('Button — comportamiento, accesibilidad y geometría', () => {
  it('renderiza <button> con type="button" por defecto y respeta type="submit"', () => {
    const htmlDefault = renderToStaticMarkup(React.createElement(Button, null, 'Guardar'))
    expect(htmlDefault).toMatch(/^<button\b/)
    expect(htmlDefault).toContain('type="button"')
    expect(htmlDefault).toContain('Guardar')

    const htmlSubmit = renderToStaticMarkup(
      React.createElement(Button, { type: 'submit' }, 'Enviar')
    )
    expect(htmlSubmit).toContain('type="submit"')
  })

  it('aplica shape="pill" por defecto sin requerir prop explícita', () => {
    const el = renderButtonElement({ children: 'Continuar' })
    const cls = String(el.props.className ?? '')
    expect(cls.split(/\s+/)).toContain(styles.btn)
    expect(cls.split(/\s+/)).toContain(styles.shapePill)
    expect(cls.split(/\s+/)).not.toContain(styles.shapeRounded)
  })

  it('aplica todas las variantes semánticas, tamaños y fullWidth', () => {
    const variantes: ReadonlyArray<readonly [ButtonVariant, string]> = [
      ['primary', styles.primary],
      ['secondary', styles.secondary],
      ['ghost', styles.ghost],
      ['danger', styles.danger],
      ['danger-ghost', styles.dangerGhost],
    ]

    for (const [variant, expectedClass] of variantes) {
      const el = renderButtonElement({ variant, children: variant })
      expect(String(el.props.className ?? '').split(/\s+/)).toContain(expectedClass)
    }

    const tamanos: ReadonlyArray<readonly [ButtonSize, string]> = [
      ['sm', styles.sizeSm],
      ['md', styles.sizeMd],
      ['lg', styles.sizeLg],
    ]

    for (const [size, expectedClass] of tamanos) {
      const el = renderButtonElement({ size, children: size })
      expect(String(el.props.className ?? '').split(/\s+/)).toContain(expectedClass)
    }

    const elFull = renderButtonElement({ fullWidth: true, children: 'Ancho total' })
    expect(String(elFull.props.className ?? '').split(/\s+/)).toContain(styles.fullWidth)
  })

  it('en loading={true} expone aria-busy/aria-disabled/data-loading sin disabled nativo, bloquea doble clic y preserva .content + .loaderOverlay', () => {
    const onClick = vi.fn()
    const el = renderButtonElement({ loading: true, onClick, children: 'Guardando' })

    expect(el.props['aria-busy']).toBe('true')
    expect(el.props['aria-disabled']).toBe('true')
    expect(el.props['data-loading']).toBe('true')
    expect(el.props.disabled).toBe(false)

    const evt = crearEventoClickMock()
    const handleClick = el.props.onClick as (e: MouseEvent<HTMLButtonElement>) => void
    handleClick(evt)
    expect(onClick).not.toHaveBeenCalled()
    expect(evt.preventDefault).toHaveBeenCalledTimes(1)
    expect(evt.stopPropagation).toHaveBeenCalledTimes(1)

    const html = renderToStaticMarkup(
      React.createElement(Button, { loading: true }, 'Guardando')
    )
    expect(html).toContain('aria-busy="true"')
    expect(html).toContain('aria-disabled="true"')
    expect(html).toContain('data-loading="true"')
    expect(html).not.toMatch(/\sdisabled(?:=|>|\s)/)
    expect(html).toContain(styles.content)
    expect(html).toContain(styles.loaderOverlay)
    expect(html).toContain('Guardando')
  })

  it('en disabled={true} expone disabled nativo y bloquea onClick; habilitado invoca onClick', () => {
    const onClickDisabled = vi.fn()
    const elDisabled = renderButtonElement({
      disabled: true,
      onClick: onClickDisabled,
      children: 'Inactivo',
    })
    expect(elDisabled.props.disabled).toBe(true)
    expect(elDisabled.props['aria-disabled']).toBe('true')

    const evtDisabled = crearEventoClickMock()
    ;(elDisabled.props.onClick as (e: MouseEvent<HTMLButtonElement>) => void)(evtDisabled)
    expect(onClickDisabled).not.toHaveBeenCalled()

    const htmlDisabled = renderToStaticMarkup(
      React.createElement(Button, { disabled: true }, 'Inactivo')
    )
    expect(htmlDisabled).toMatch(/\bdisabled=""/)

    const onClickEnabled = vi.fn()
    const elEnabled = renderButtonElement({
      onClick: onClickEnabled,
      children: 'Activo',
    })
    const evtEnabled = crearEventoClickMock()
    ;(elEnabled.props.onClick as (e: MouseEvent<HTMLButtonElement>) => void)(evtEnabled)
    expect(onClickEnabled).toHaveBeenCalledTimes(1)
  })
})

describe('ButtonLink — enlaces internos y externos con geometría Button', () => {
  it('renderiza enlace interno (to) y externo (href) aplicando Button.module.css y shape="pill" por defecto', () => {
    const htmlInterno = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(ButtonLink, { to: '/app/billeteras', variant: 'secondary', size: 'sm' }, 'Ver cuentas')
      )
    )
    expect(htmlInterno).toMatch(/^<a\b/)
    expect(htmlInterno).toContain('href="/app/billeteras"')
    expect(htmlInterno).toContain(styles.btn)
    expect(htmlInterno).toContain(styles.secondary)
    expect(htmlInterno).toContain(styles.sizeSm)
    expect(htmlInterno).toContain(styles.shapePill)
    expect(htmlInterno).not.toContain(styles.shapeRounded)

    const htmlExterno = renderToStaticMarkup(
      React.createElement(
        ButtonLink,
        { href: 'https://argentum.ar', target: '_blank', rel: 'noreferrer' },
        'Abrir sitio'
      )
    )
    expect(htmlExterno).toMatch(/^<a\b/)
    expect(htmlExterno).toContain('href="https://argentum.ar"')
    expect(htmlExterno).toContain(styles.btn)
    expect(htmlExterno).toContain(styles.primary)
    expect(htmlExterno).toContain(styles.shapePill)
    expect(htmlExterno).toContain('Abrir sitio')
  })
})

describe('Button.module.css y tokens.css — blindaje estructural', () => {
  const tokensCss = fs.readFileSync(TOKENS_CSS_PATH, 'utf-8').replace(/\/\*[\s\S]*?\*\//g, '')
  const buttonCss = fs.readFileSync(BUTTON_CSS_PATH, 'utf-8').replace(/\/\*[\s\S]*?\*\//g, '')

  it('tokens.css declara --btn-radius: 9999px y los tokens simétricos --btn-pad-x-* y --btn-gap-*', () => {
    expect(tokensCss).toMatch(/--btn-radius\s*:\s*9999px\s*;/)
    const requeridos = [
      '--btn-pad-x-sm',
      '--btn-pad-x-md',
      '--btn-pad-x-lg',
      '--btn-gap-sm',
      '--btn-gap-md',
      '--btn-gap-lg',
    ]
    for (const token of requeridos) {
      expect(tokensCss, `Falta token ${token} en tokens.css`).toMatch(
        new RegExp(`${token}\\s*:\\s*\\d+(?:\\.\\d+)?px\\s*;`)
      )
    }
  })

  it('Button.module.css usa var(--btn-radius) y tokens simétricos sin .hasLeftIcon/.hasRightIcon', () => {
    expect(buttonCss).toContain('border-radius: var(--btn-radius)')
    expect(buttonCss).toContain('var(--btn-pad-x-sm)')
    expect(buttonCss).toContain('var(--btn-pad-x-md)')
    expect(buttonCss).toContain('var(--btn-pad-x-lg)')
    expect(buttonCss).toContain('var(--btn-gap-sm)')
    expect(buttonCss).toContain('var(--btn-gap-md)')
    expect(buttonCss).toContain('var(--btn-gap-lg)')
    expect(buttonCss).not.toMatch(/\.hasLeftIcon\b/)
    expect(buttonCss).not.toMatch(/\.hasRightIcon\b/)
  })

  it('Button.module.css garantiza área táctil >= 44×44px en .sizeSm::before, :focus-visible, :hover confinado y reduced-motion', () => {
    const sizeSmBefore = buttonCss.match(/\.sizeSm::before\s*\{([^}]*)\}/)
    expect(sizeSmBefore).not.toBeNull()
    expect(sizeSmBefore![1]).toMatch(/min-width\s*:\s*max\(\s*100%\s*,\s*44px\s*\)/)
    expect(sizeSmBefore![1]).toMatch(/min-height\s*:\s*max\(\s*100%\s*,\s*44px\s*\)/)

    expect(buttonCss).toMatch(/\.btn:focus-visible\s*\{[^}]*outline\s*:\s*2px\s+solid\s+var\(--primary\)/)
    expect(buttonCss).toMatch(/@media\s*\(\s*hover\s*:\s*hover\s*\)\s*and\s*\(\s*pointer\s*:\s*fine\s*\)/)
    expect(buttonCss).toMatch(/@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/)

    // Ninguna regla :hover fuera de bloques @media (hover: hover)
    const sinMediaHover = buttonCss.replace(
      /@media\s*\(\s*hover\s*:\s*hover\s*\)[^{]*\{[\s\S]*?\n\}/g,
      ''
    )
    expect(sinMediaHover).not.toMatch(/:hover\b/)
  })
})
