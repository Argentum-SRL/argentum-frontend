import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// D-FS (09/12/2026): el usuario no elige ni mueve la fecha del saldo. El backend usa
// el día del alta; un plazo fijo conserva su fecha de constitución.
const SRC = path.resolve(__dirname, '../..')
const leer = (rel: string) => fs.readFileSync(path.join(SRC, rel), 'utf-8')

describe('Sin fecha del saldo para el usuario (paso VA)', () => {
  it('FS.1 el alta de billetera no ofrece elegir la fecha del saldo', () => {
    const tsx = leer('components/billeteras/BankPickerModal.tsx')
    expect(tsx).not.toContain('fecha_saldo')
    expect(tsx).not.toContain('Con lo que arranqué el ciclo')
    expect(tsx).not.toContain('DateInput')
    expect(tsx).not.toContain('usePeriodoActual')
    expect(tsx).toContain('Los gastos anteriores no lo cambian.')
  })

  it('FS.2 agregar una cuenta y crear una billetera no mandan fecha del saldo', () => {
    expect(leer('components/billeteras/AgregarCuentaModal.tsx')).not.toContain('fecha_saldo')
    expect(leer('pages/app/billeteras/BilleterasPage.tsx')).not.toContain('fecha_saldo')
    const servicio = leer('services/billetera.service.ts')
    expect(servicio).not.toContain('fecha_saldo')
    expect(servicio).not.toContain('fecha-saldo')
  })

  it('FS.3 el detalle de la billetera no tiene "Fecha del saldo" y el modal ya no existe', () => {
    const detalle = leer('pages/app/billeteras/BilleteraDetallePage.tsx')
    expect(detalle).not.toContain('Fecha del saldo')
    expect(detalle).not.toContain('CambiarFechaSaldoModal')
    const modal = path.join(SRC, 'components/billeteras/CambiarFechaSaldoModal.tsx')
    expect(fs.existsSync(modal)).toBe(false)
    expect(leer('types/index.ts')).not.toContain('PrevisualizarFechaSaldoResponse')
  })

  it('FS.4 DashboardPage.tsx queda por debajo de 1.300 líneas con los gráficos aparte', () => {
    const dash = leer('pages/app/dashboard/DashboardPage.tsx')
    expect(dash.split('\n').length).toBeLessThan(1300)
    expect(dash).toContain("from './DashboardCharts'")
    const charts = leer('pages/app/dashboard/DashboardCharts.tsx')
    expect(charts).toContain('export const CategoriasChart')
    expect(charts).toContain('export const SubcategoriasChart')
  })
})
