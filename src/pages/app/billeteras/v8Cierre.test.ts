import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

// V8: controles de los arreglos de cierre (sección de tarjetas, ancho del celular y barras).
const SRC = path.resolve(__dirname, '../../..')
const leer = (rel: string) => fs.readFileSync(path.join(SRC, rel), 'utf-8').replace(/\r\n/g, '\n')

const bloque = (css: string, selector: string) => {
  const i = css.indexOf(`${selector} {`)
  expect(i, `falta ${selector}`).toBeGreaterThanOrEqual(0)
  return css.slice(i, css.indexOf('}', i))
}

describe('V8 cierre', () => {
  it('V8.1: el detalle de una cuenta sin tarjetas no muestra la sección vacía y ofrece Agregar tarjeta', () => {
    const tsx = leer('pages/app/billeteras/BilleteraDetallePage.tsx')
    expect(tsx).not.toContain('Sin tarjetas registradas')
    expect(tsx).toContain('const conTarjetas = !billetera.es_efectivo && tarjetas.length > 0')
    expect(tsx).toMatch(/const puedeAgregarTarjeta =[\s\S]{0,200}tarjetas\.length === 0[\s\S]{0,120}admiteUso\(billetera, 'tarjeta'\)/)
    expect(tsx).toMatch(/\{puedeAgregarTarjeta && \([\s\S]{0,200}onClick=\{handleCreateTarjeta\}[\s\S]{0,120}aria-label="Agregar tarjeta"/)
  })

  it('V8.2: el main del layout no se estira más que la pantalla', () => {
    const css = leer('components/layout/AppLayout/AppLayout.module.css')
    expect(bloque(css, '.main')).toMatch(/min-width:\s*0;/)
  })

  it('V8.3: en metas y presupuestos el relleno de la barra queda por encima del fondo del marco', () => {
    for (const rel of [
      'pages/app/metas/GoalsBarChart.module.css',
      'pages/app/presupuestos/BudgetBarChart.module.css',
    ]) {
      const css = leer(rel)
      expect(bloque(css, '.dashedFrame'), rel).toMatch(/background:\s*transparent;/)
      expect(bloque(css, '.fillTrack'), rel).toMatch(/background:\s*var\(--surface-2\);/)
    }
  })
})
