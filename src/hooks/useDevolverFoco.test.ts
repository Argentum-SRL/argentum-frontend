import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { debeDevolverFoco } from './useDevolverFoco'

const RAIZ_SRC = path.resolve(__dirname, '..')

function listarTsx(dir: string): string[] {
  const salida: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      salida.push(...listarTsx(full))
    } else if (entry.isFile() && entry.name.endsWith('.tsx')) {
      salida.push(full)
    }
  }
  return salida
}

describe('debeDevolverFoco', () => {
  it('devuelve true solo con puntero fino, elemento en documento y método focus', () => {
    const el = { focus() {} }
    expect(debeDevolverFoco(el, true, true)).toBe(true)
    expect(debeDevolverFoco(el, false, true)).toBe(false)
    expect(debeDevolverFoco(null, true, true)).toBe(false)
    expect(debeDevolverFoco(el, true, false)).toBe(false)
    expect(debeDevolverFoco({}, true, true)).toBe(false)
  })
})

describe('cobertura estática de useDevolverFoco en diálogos', () => {
  it('cada diálogo propio (Modal, ColorPicker, selector de cuentas) importa y llama al hook', () => {
    const esperados = [
      'components/billeteras/CuentasDeBilletera.tsx',
      'components/ui/ColorPicker/ColorPicker.tsx',
      'components/ui/DateInput/DateInput.tsx',
      'components/ui/Modal/Modal.tsx',
      'components/ui/TimeInput/TimeInput.tsx',
    ]

    for (const rel of esperados) {
      const contenido = fs.readFileSync(path.join(RAIZ_SRC, rel), 'utf-8')
      expect(contenido).toMatch(/import\s+\{[^}]*useDevolverFoco[^}]*\}/)
      expect(contenido).toMatch(/\buseDevolverFoco\s*\(/)
    }

    const conDialogo = listarTsx(RAIZ_SRC)
      .filter((archivo) => {
        const txt = fs.readFileSync(archivo, 'utf-8')
        return /role=["']dialog["']|aria-modal\b/.test(txt)
      })
      .map((archivo) => path.relative(RAIZ_SRC, archivo).replace(/\\/g, '/'))
      .sort()

    expect(conDialogo).toEqual(esperados)
  })
})
