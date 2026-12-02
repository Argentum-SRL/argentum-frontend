import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

describe('PresupuestosPage usa resumen del servidor (Parte P)', () => {
  it('PRF.1 estático: PresupuestosPage no hace reduce sobre montos ni * 100', () => {
    const ruta = resolve(__dirname, 'PresupuestosPage.tsx')
    const contenido = readFileSync(ruta, 'utf8')

    expect(contenido).not.toMatch(/monto_usado[^;\n]*\.reduce\(/)
    expect(contenido).not.toMatch(/\.reduce\([^)]*monto_usado/)
    expect(contenido).not.toMatch(/\.reduce\([^)]*monto_limite/)
    expect(contenido).not.toContain('* 100')
    expect(contenido).not.toContain('.toFixed(')
    expect(contenido).toContain('presupuestoService.getResumen')
    expect(contenido).toContain(
      'Límite total de tus presupuestos de cobro a cobro:'
    )
  })
})
