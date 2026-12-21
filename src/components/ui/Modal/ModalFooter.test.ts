import fs from 'node:fs'
import path from 'node:path'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Button } from '../Button/Button'
import { ModalFooter } from './ModalFooter'
import styles from './Modal.module.css'

const MODAL_CSS_PATH = path.resolve(__dirname, 'Modal.module.css')

describe('ModalFooter — composición y proporción 1:2', () => {
  it('con secondary y primary renderiza acción secundaria a la izquierda (.footerSecondary) y primaria a la derecha (.footerPrimary)', () => {
    const html = renderToStaticMarkup(
      React.createElement(ModalFooter, {
        secondary: React.createElement(Button, { variant: 'secondary' }, 'Cancelar'),
        primary: React.createElement(Button, { variant: 'primary' }, 'Guardar'),
      })
    )

    const idxSec = html.indexOf(styles.footerSecondary)
    const idxPri = html.indexOf(styles.footerPrimary)
    expect(idxSec).toBeGreaterThan(-1)
    expect(idxPri).toBeGreaterThan(idxSec)
    expect(html).not.toContain(styles.footerPrimaryOnly)
    expect(html).toContain('Cancelar')
    expect(html).toContain('Guardar')
  })

  it('con solo primary aplica .footerPrimaryOnly (100% ancho)', () => {
    const html = renderToStaticMarkup(
      React.createElement(ModalFooter, {
        primary: React.createElement(Button, { variant: 'primary' }, 'Entendido'),
      })
    )

    expect(html).toContain(styles.footerPrimaryOnly)
    expect(html).not.toContain(styles.footerSecondary)
    expect(html).not.toContain(styles.footerPrimary)
    expect(html).toContain('Entendido')
  })
})

describe('Modal.module.css — blindaje estructural del pie de modal', () => {
  const css = fs.readFileSync(MODAL_CSS_PATH, 'utf-8').replace(/\/\*[\s\S]*?\*\//g, '')

  it('declara proporción 1:2 (.footerSecondary flex: 1, .footerPrimary flex: 2), .footerPrimaryOnly flex: 1 y gap: var(--modal-footer-btn-gap)', () => {
    const secBlock = css.match(/\.footerSecondary\s*\{([^}]*)\}/)
    expect(secBlock).not.toBeNull()
    expect(secBlock![1]).toMatch(/flex\s*:\s*1\s*;/)

    const priBlock = css.match(/\.footerPrimary\s*\{([^}]*)\}/)
    expect(priBlock).not.toBeNull()
    expect(priBlock![1]).toMatch(/flex\s*:\s*2\s*;/)

    const onlyBlock = css.match(/\.footerPrimaryOnly\s*\{([^}]*)\}/)
    expect(onlyBlock).not.toBeNull()
    expect(onlyBlock![1]).toMatch(/flex\s*:\s*1\s*;/)

    const actionsBlock = css.match(/\.footerActions\s*\{([^}]*)\}/)
    expect(actionsBlock).not.toBeNull()
    expect(actionsBlock![1]).toMatch(/gap\s*:\s*var\(--modal-footer-btn-gap\)\s*;/)
  })

  it('no declara border-top en .footer y exige border-radius: var(--btn-radius) en botones hijos (prohibido var(--control-radius))', () => {
    const footerBlock = css.match(/\.footer\s*\{([^}]*)\}/)
    expect(footerBlock).not.toBeNull()
    expect(footerBlock![1]).not.toMatch(/border-top\s*:/i)

    const childrenBlock = css.match(
      /\.footerSecondary\s*>\s*\*\s*,\s*\.footerPrimary\s*>\s*\*\s*,\s*\.footerPrimaryOnly\s*>\s*\*\s*\{([^}]*)\}/
    )
    expect(childrenBlock).not.toBeNull()
    expect(childrenBlock![1]).toMatch(/border-radius\s*:\s*var\(--btn-radius\)\s*;/)
    expect(childrenBlock![1]).not.toMatch(/border-radius\s*:\s*var\(--control-radius\)/)
  })
})
