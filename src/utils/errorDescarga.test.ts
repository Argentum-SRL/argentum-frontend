import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { leerErrorDescarga } from './errorDescarga'
import { getErrorMessage } from './errorMessages'

const SRC_DIR = path.resolve(__dirname, '..')

function listarArchivos(dir: string, acc: string[] = []): string[] {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name)
    if (ent.isDirectory()) {
      listarArchivos(full, acc)
    } else if (ent.name.endsWith('.ts') || ent.name.endsWith('.tsx')) {
      acc.push(full)
    }
  }
  return acc
}

describe('leerErrorDescarga (EX.3 y EX.4)', () => {
  it('EX.3: lee error.message, detail, Blob no JSON y errores sin response', async () => {
    const fallback = 'No se pudo descargar. Probá de nuevo.'

    const blobError = new Blob(
      ['{"success":false,"error":{"code":"NOT_FOUND","message":"No hay datos."}}'],
      { type: 'application/json' },
    )
    expect(await leerErrorDescarga({ response: { data: blobError } }, fallback)).toBe(
      'No hay datos.',
    )

    const blobDetail = new Blob(['{"detail":"Falta algo."}'], {
      type: 'application/json',
    })
    expect(await leerErrorDescarga({ response: { data: blobDetail } }, fallback)).toBe(
      'Falta algo.',
    )

    const blobTexto = new Blob(['no es json'], { type: 'text/plain' })
    expect(await leerErrorDescarga({ response: { data: blobTexto } }, fallback)).toBe(
      fallback,
    )

    const errRed = { code: 'ERR_NETWORK', message: 'Network Error' }
    expect(await leerErrorDescarga(errRed, fallback)).toBe(
      getErrorMessage(errRed, fallback),
    )

    const errPlano = new Error('fallo')
    expect(await leerErrorDescarga(errPlano, fallback)).toBe(
      getErrorMessage(errPlano, fallback),
    )
  })

  it('EX.4: las tres descargas importan leerErrorDescarga y no queda leerDetalleError', () => {
    const rutas = [
      'pages/app/presupuestos/DescargarExcelModal.tsx',
      'pages/app/analisis/DescargarAnalisisModal.tsx',
      'pages/app/perfil/components/TabSeguridad.tsx',
    ]
    for (const rel of rutas) {
      const code = fs.readFileSync(path.join(SRC_DIR, rel), 'utf-8')
      expect(code, `${rel} debe importar leerErrorDescarga`).toContain(
        'leerErrorDescarga',
      )
    }

    const hallazgos: string[] = []
    for (const abs of listarArchivos(SRC_DIR)) {
      const rel = path.relative(SRC_DIR, abs).replace(/\\/g, '/')
      if (rel === 'utils/errorDescarga.test.ts') continue
      if (fs.readFileSync(abs, 'utf-8').includes('leerDetalleError')) {
        hallazgos.push(rel)
      }
    }
    expect(hallazgos).toEqual([])
  })

  it('SD.1: ninguna de las tres descargas envuelve leerErrorDescarga en objeto falso', () => {
    const rutas = [
      'pages/app/perfil/components/TabSeguridad.tsx',
      'pages/app/presupuestos/DescargarExcelModal.tsx',
      'pages/app/analisis/DescargarAnalisisModal.tsx',
    ]
    for (const rel of rutas) {
      const code = fs.readFileSync(path.join(SRC_DIR, rel), 'utf-8')
      expect(code, `${rel} no debe armar objeto falso`).not.toContain(
        'response: { data: { detail',
      )
    }
  })
})
