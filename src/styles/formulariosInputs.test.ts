import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { describe, expect, it } from 'vitest'
import { parsearMontoPegado } from '@/components/ui/MontoInput/parsearMontoPegado'

const FRONT_ROOT = path.resolve(__dirname, '../..')
const SRC_DIR = path.resolve(__dirname, '..')

type AuditModule = {
  runAudit: (options?: { root?: string; baseline?: string }) => {
    filesCount: number
    totalViolations: Record<string, number>
    auditResults: Record<string, Record<string, number>>
  }
}

describe('Formularios, inputs, validación y regla R44 (Tanda 4)', () => {
  it('FI.1: Field, MontoInput, SelectInput, DateInput, TimeInput, ColorPicker y CategoriaBuscador importan y llaman useId()', () => {
    const componentes = [
      'components/ui/Field/Field.tsx',
      'components/ui/MontoInput/MontoInput.tsx',
      'components/ui/SelectInput/SelectInput.tsx',
      'components/ui/DateInput/DateInput.tsx',
      'components/ui/TimeInput/TimeInput.tsx',
      'components/ui/ColorPicker/ColorPicker.tsx',
      'components/ui/CategoriaSelector/CategoriaBuscador.tsx',
    ]

    for (const rel of componentes) {
      const code = fs.readFileSync(path.join(SRC_DIR, rel), 'utf-8')
      expect(code, `${rel} debe importar useId desde react`).toMatch(
        /import\s+[^;]*\buseId\b[^;]*from\s+['"]react['"]/,
      )
      expect(code, `${rel} debe invocar useId()`).toMatch(/\buseId\s*\(\s*\)/)
    }
  })

  it('FI.2: Field.tsx emite aria-invalid, aria-describedby, role="alert" y <AlertCircle aria-hidden="true" />', () => {
    const fieldCode = fs.readFileSync(
      path.join(SRC_DIR, 'components/ui/Field/Field.tsx'),
      'utf-8',
    )

    expect(fieldCode).toContain('aria-invalid=')
    expect(fieldCode).toContain('aria-describedby=')
    expect(fieldCode).toContain('role="alert"')
    expect(fieldCode).toMatch(/<AlertCircle\b[^>]*aria-hidden="true"/)
  })

  it('FI.3: SelectInput.tsx y PhoneCountrySelect.tsx emiten aria-haspopup="listbox", aria-expanded, role="listbox", role="option" y aria-selected', () => {
    const archivos = [
      'components/ui/SelectInput/SelectInput.tsx',
      'components/ui/PhoneCountrySelect/PhoneCountrySelect.tsx',
    ]

    for (const rel of archivos) {
      const code = fs.readFileSync(path.join(SRC_DIR, rel), 'utf-8')
      expect(code, `${rel} falta aria-haspopup="listbox"`).toContain('aria-haspopup="listbox"')
      expect(code, `${rel} falta aria-expanded`).toContain('aria-expanded=')
      expect(code, `${rel} falta role="listbox"`).toContain('role="listbox"')
      expect(code, `${rel} falta role="option"`).toContain('role="option"')
      expect(code, `${rel} falta aria-selected`).toContain('aria-selected=')
    }
  })

  it('FI.4: parsearMontoPegado normaliza montos argentinos, ingleses, símbolos y decimales', () => {
    expect(parsearMontoPegado('1.234,56', true)).toBe('1234,56')
    expect(parsearMontoPegado('$ 1.250.000,50', true)).toBe('1250000,50')
    expect(parsearMontoPegado('1234.56', true)).toBe('1234,56')
    expect(parsearMontoPegado('1.234', true)).toBe('1234')
    expect(parsearMontoPegado('1.234,56', false)).toBe('1234')
    expect(parsearMontoPegado('100,999', true)).toBe('100,99')
  })

  it('FI.5: AuthLayout.module.css no sobreescribe border-color ni rebaja --border-control a --border en input[data-field-input]', () => {
    const css = fs
      .readFileSync(
        path.join(SRC_DIR, 'components/auth/AuthLayout/AuthLayout.module.css'),
        'utf-8',
      )
      .replace(/\/\*[\s\S]*?\*\//g, '')

    const blockRe = /([^{}]+)\{([^{}]+)\}/g
    const fallos: string[] = []
    let m: RegExpExecArray | null

    while ((m = blockRe.exec(css)) !== null) {
      const selector = m[1].trim()
      const body = m[2]
      if (!/input\s*\[\s*data-field-input\s*\]/.test(selector)) continue

      if (/(?:^|[;\s])border-color\s*:/i.test(body)) {
        fallos.push(`Selector "${selector}" sobreescribe border-color en input[data-field-input]`)
      }
      if (/(?:^|[;\s])border\s*:[^;]*var\(\s*--border\s*(?:,|\))/i.test(body)) {
        fallos.push(`Selector "${selector}" rebaja --border-control a --border en input[data-field-input]`)
      }
    }

    expect(fallos).toEqual([])
  })

  it('FI.6: runAudit() devuelve R44 === 0 y R34 === 0 y la línea base fija ambos en 0', async () => {
    const auditUrl = pathToFileURL(path.join(FRONT_ROOT, 'scripts', 'audit-design-rules.mjs')).href
    const mod = (await import(auditUrl)) as AuditModule
    const res = mod.runAudit({ root: SRC_DIR })

    expect(res.totalViolations.R44).toBe(0)
    expect(res.totalViolations.R34).toBe(0)

    const baselinePath = path.join(FRONT_ROOT, 'scripts', 'design-rules-baseline.json')
    const baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf-8')) as {
      totalViolations: Record<string, number>
    }
    expect(baseline.totalViolations.R44).toBe(0)
    expect(baseline.totalViolations.R34).toBe(0)
  }, 30_000)
})
