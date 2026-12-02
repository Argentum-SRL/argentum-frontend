import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const MODAL_PATH = path.resolve(__dirname, 'ActualizarSaldoModal.tsx')
const TYPES_PATH = path.resolve(__dirname, '../../types/index.ts')

describe('Limpieza ActualizarSaldoModal y ControlSaldoPreview (CS.2)', () => {
  it('CS.2: ActualizarSaldoModal no tiene previewInicial y types no tiene guardar_directo', () => {
    const modalSrc = fs.readFileSync(MODAL_PATH, 'utf-8')
    const typesSrc = fs.readFileSync(TYPES_PATH, 'utf-8')

    expect(modalSrc).not.toContain('previewInicial')
    expect(typesSrc).not.toContain('guardar_directo')
  })
})
