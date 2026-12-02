import { describe, it, expect } from 'vitest'
import { nombreArchivoExcel } from './excelPresupuestos'

describe('excelPresupuestos', () => {
  it('obtiene el nombre desde Content-Disposition', () => {
    const header = 'attachment; filename="Argentum_presupuestos_2025-11-30_2026-11-29.xlsx"'
    const res = nombreArchivoExcel(header, new Date(2026, 10, 2))
    expect(res).toBe('Argentum_presupuestos_2025-11-30_2026-11-29.xlsx')
  })

  it('obtiene el nombre por defecto si header es undefined', () => {
    const res = nombreArchivoExcel(undefined, new Date(2026, 10, 2))
    expect(res).toBe('Argentum_presupuestos_2026-11-02.xlsx')
  })
})

