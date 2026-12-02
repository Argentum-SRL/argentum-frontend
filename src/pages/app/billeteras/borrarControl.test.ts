import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { descripcionBorradoControl } from './borrarControl'
import { formatMonto } from '@/utils/format'

describe('Borrar control de saldo (Parte H)', () => {
  it('CF.1 arma la descripción exacta cuando cambia el saldo y cuando no cambia', () => {
    const conCambio = descripcionBorradoControl('Galicia', 'ARS', 80000, 85000)
    const esperadoCambio =
      `El saldo de Galicia pasa de ${formatMonto(80000, 'ARS')} ` +
      `a ${formatMonto(85000, 'ARS')}.`
    expect(conCambio).toBe(esperadoCambio)

    const sinCambio = descripcionBorradoControl('Galicia', 'ARS', 80000, 80000)
    expect(sinCambio).toBe('El saldo de Galicia no cambia.')
  })

  it('CF.2 estático: BilleteraDetallePage sin -montoNum y depende de se_puede_borrar', () => {
    const ruta = resolve(__dirname, 'BilleteraDetallePage.tsx')
    const contenido = readFileSync(ruta, 'utf8')
    expect(contenido).not.toContain('-montoNum')
    expect(contenido).not.toContain('cambio = -')
    expect(contenido).toContain('ajuste.se_puede_borrar')
  })
})
