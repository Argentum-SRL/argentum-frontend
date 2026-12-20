import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  BANKS,
  DEFAULT_BANK_ACCENT,
  DEFAULT_WALLET_BG,
  EFECTIVO_BG,
  EXTRA_BANK_ACCENTS,
  getBankAccentColors,
} from './banks'
import { ratioContraste } from '@/styles/contraste'

const SRC_DIR = path.resolve(__dirname, '../..')
const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

function listarCss(dir: string, acc: string[] = []): string[] {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name)
    if (ent.isDirectory()) {
      listarCss(full, acc)
    } else if (ent.name.endsWith('.css')) {
      acc.push(full)
    }
  }
  return acc
}

describe('Fuente única de verdad de bancos, efectivo y placas de logos (Tanda 3)', () => {
  it('B1: todas las entidades de BANKS y EXTRA_BANK_ACCENTS tienen colores válidos y contraste WCAG 2.2 AA', () => {
    const ids = new Set<string>()
    expect(BANKS.length).toBeGreaterThan(0)

    for (const bank of BANKS) {
      expect(bank.id.trim().length, `id vacío en ${bank.nombre}`).toBeGreaterThan(0)
      expect(ids.has(bank.id), `id duplicado: ${bank.id}`).toBe(false)
      ids.add(bank.id)

      expect(bank.colorPrimario, `${bank.id} colorPrimario`).toMatch(HEX_COLOR_RE)
      expect(bank.colorAcento, `${bank.id} colorAcento`).toMatch(HEX_COLOR_RE)
      expect(bank.colorAcentoDark, `${bank.id} colorAcentoDark`).toMatch(HEX_COLOR_RE)

      // Contraste AA sobre superficies claras (--surface-alt #ECEAE4 y --surface #FFFFFF)
      expect(
        ratioContraste(bank.colorAcento, '#ECEAE4'),
        `${bank.id} Light sobre --surface-alt`
      ).toBeGreaterThanOrEqual(4.5)
      expect(
        ratioContraste(bank.colorAcento, '#FFFFFF'),
        `${bank.id} Light sobre --surface`
      ).toBeGreaterThanOrEqual(4.5)

      // Contraste AA sobre superficies oscuras "Tinta Nocturna y Plata" (--surface-3 #1D2230 y --surface #12151E)
      expect(
        ratioContraste(bank.colorAcentoDark, '#1D2230'),
        `${bank.id} Dark sobre --surface-3`
      ).toBeGreaterThanOrEqual(4.5)
      expect(
        ratioContraste(bank.colorAcentoDark, '#12151E'),
        `${bank.id} Dark sobre --surface`
      ).toBeGreaterThanOrEqual(4.5)

      expect(getBankAccentColors(bank.id)).toEqual({
        light: bank.colorAcento,
        dark: bank.colorAcentoDark,
      })
    }

    for (const [id, accent] of Object.entries(EXTRA_BANK_ACCENTS)) {
      expect(accent.light, `extra ${id} light`).toMatch(HEX_COLOR_RE)
      expect(accent.dark, `extra ${id} dark`).toMatch(HEX_COLOR_RE)
      expect(ratioContraste(accent.light, '#ECEAE4'), `extra ${id} Light`).toBeGreaterThanOrEqual(4.5)
      expect(ratioContraste(accent.dark, '#1D2230'), `extra ${id} Dark`).toBeGreaterThanOrEqual(4.5)
      expect(getBankAccentColors(id)).toEqual(accent)
    }

    // Fallback seguro para entidades desconocidas o vacías
    expect(getBankAccentColors('entidad_desconocida_xyz')).toEqual(DEFAULT_BANK_ACCENT)
    expect(getBankAccentColors(null)).toEqual(DEFAULT_BANK_ACCENT)
    expect(getBankAccentColors(undefined)).toEqual(DEFAULT_BANK_ACCENT)
  })

  it('B2: no existen mapas CSS duplicados [data-bank] en BankPickerModal.parte2.css ni EditBilleteraModal.module.css', () => {
    const pickerCss = fs.readFileSync(
      path.join(SRC_DIR, 'components/billeteras/BankPickerModal.parte2.css'),
      'utf-8'
    )
    const editCss = fs.readFileSync(
      path.join(SRC_DIR, 'components/billeteras/EditBilleteraModal.module.css'),
      'utf-8'
    )

    expect(pickerCss).not.toMatch(/\[data-bank=/)
    expect(pickerCss).not.toMatch(/\[data-color-hex=/)
    expect(editCss).not.toMatch(/\[data-bank=/)
  })

  it('B3: EFECTIVO_BG se define únicamente en banks.ts y mantiene contraste AA con texto blanco', () => {
    expect(EFECTIVO_BG.ARS).toMatch(/linear-gradient\(/)
    expect(EFECTIVO_BG.USD).toMatch(/linear-gradient\(/)
    expect(DEFAULT_WALLET_BG).toMatch(/linear-gradient\(/)

    // Verificar contraste del texto blanco (--on-dark-text) contra los stops del gradiente
    for (const [moneda, grad] of Object.entries(EFECTIVO_BG)) {
      const stops = grad.match(/#[0-9a-fA-F]{6}/g) ?? []
      expect(stops.length, `stops de EFECTIVO_BG.${moneda}`).toBeGreaterThanOrEqual(2)
      for (const stop of stops) {
        expect(
          ratioContraste('#FFFFFF', stop),
          `EFECTIVO_BG.${moneda} (${stop}) con #FFFFFF`
        ).toBeGreaterThanOrEqual(4.5)
      }
    }

    const consumidores = [
      'components/billeteras/BilleteraCard.tsx',
      'pages/app/billeteras/BilleteraDetallePage.tsx',
      'components/tarjetas/TarjetaModal.tsx',
    ]
    for (const rel of consumidores) {
      const code = fs.readFileSync(path.join(SRC_DIR, rel), 'utf-8')
      expect(code, `${rel} no debe redeclarar EFECTIVO_BG`).not.toMatch(/\bconst\s+EFECTIVO_BG\b/)
      expect(code, `${rel} debe importar EFECTIVO_BG desde banks`).toMatch(
        /from\s+['"]@\/lib\/constants\/banks['"]/
      )
    }
  })

  it('B4: toda regla CSS que usa var(--logo-plate-bg) declara también var(--logo-plate-border)', () => {
    const archivosCss = listarCss(SRC_DIR)
    const fallos: string[] = []
    const bloqueRe = /([^{}@]+)\{([^{}]+)\}/g

    for (const file of archivosCss) {
      const rel = path.relative(SRC_DIR, file).replace(/\\/g, '/')
      if (rel === 'index.css') continue
      const sinCom = fs.readFileSync(file, 'utf-8').replace(/\/\*[\s\S]*?\*\//g, '')
      let m: RegExpExecArray | null
      while ((m = bloqueRe.exec(sinCom)) !== null) {
        const selector = m[1].trim()
        const body = m[2]
        if (body.includes('var(--logo-plate-bg)') && !body.includes('var(--logo-plate-border)')) {
          fallos.push(`${rel} -> ${selector}`)
        }
      }
    }

    expect(fallos).toEqual([])
  })
})
