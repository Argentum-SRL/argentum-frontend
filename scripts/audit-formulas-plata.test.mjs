import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  PALABRAS_CLAVE,
  detectarFormulasPlata,
  ejecutarAuditoria,
} from './audit-formulas-plata.mjs'

describe('audit-formulas-plata (W14 y W15)', () => {
  it('W14 falla (codigo 1) si una entrada de la base tiene categoria pendiente', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-plata-'))
    try {
      const srcDir = path.join(tmpDir, 'src')
      fs.mkdirSync(srcDir, { recursive: true })
      const basePath = path.join(tmpDir, 'base.json')
      fs.writeFileSync(
        basePath,
        JSON.stringify([
          {
            archivo: 'src/demo.ts',
            expresion: 'monto * 2',
            cantidad: 1,
            categoria: 'pendiente',
            motivo: 'Deuda técnica sin migrar',
          },
        ]),
        'utf8'
      )

      const res = ejecutarAuditoria({ basePath, srcDir })
      expect(res.codigo).toBe(1)
      expect(res.problemas).toBe(1)
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true })
    }
  })

  it('W14 pasa (codigo 0) cuando la base real tiene 0 pendientes y 0 problemas', () => {
    const res = ejecutarAuditoria()
    expect(res.codigo).toBe(0)
    expect(res.problemas).toBe(0)
  }, 15000)

  it('W15 incluye las 17 palabras clave nuevas y las detecta en expresiones', () => {
    const nuevas = [
      'importe', 'gasto', 'gastos', 'ingreso', 'ingresos', 'balance',
      'deuda', 'restante', 'sobrante', 'libre', 'disponible', 'patrimonio',
      'rendimiento', 'aporte', 'objetivo', 'ahorrado', 'presupuesto',
    ]
    for (const palabra of nuevas) {
      expect(PALABRAS_CLAVE).toContain(palabra)
    }
    const hallazgos = detectarFormulasPlata(
      'const x = objetivo - ahorrado\nconst y = deuda + importe\n',
      'src/ejemplo.ts'
    )
    expect(hallazgos).toContain('objetivo - ahorrado')
    expect(hallazgos).toContain('deuda + importe')
  })
})
