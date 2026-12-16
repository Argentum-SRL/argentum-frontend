/**
 * V7: en la lista de compras en cuotas, la cuenta de una compra sin tarjeta (Mercado Crédito)
 * no se escribe con la letra de los números de tarjeta.
 */
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const DIR = path.resolve(process.cwd(), 'src/components/transacciones')
const tsx = fs.readFileSync(path.join(DIR, 'GruposCuotasTab.tsx'), 'utf-8')
const css = fs.readFileSync(path.join(DIR, 'GruposCuotasTab.parte1.css'), 'utf-8')

describe('V7 cuotas sin tarjeta en la lista', () => {
  it('V7C.1: con tarjeta usa metaCard; sin tarjeta suma metaCuenta', () => {
    expect(tsx).toContain('grupo.tarjeta_nombre\n                              ? styles.metaCard\n')
    expect(tsx).toContain('`${styles.metaCard} ${styles.metaCuenta}`')
  })

  it('V7C.2: metaCuenta vuelve a la letra normal', () => {
    const bloque = css.slice(css.indexOf('.metaCuenta {'), css.indexOf('}', css.indexOf('.metaCuenta {')))
    expect(bloque).toContain('font-family: inherit;')
    expect(bloque).toContain('letter-spacing: normal;')
  })
})
