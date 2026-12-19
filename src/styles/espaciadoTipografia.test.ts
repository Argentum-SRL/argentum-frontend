import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { describe, expect, it } from 'vitest'

const FRONT_ROOT = path.resolve(__dirname, '../..')
const SRC_DIR = path.resolve(__dirname, '..')

type AuditModule = {
  runAudit: (options?: { root?: string; baseline?: string }) => {
    filesCount: number
    totalViolations: Record<string, number>
    auditResults: Record<string, Record<string, number>>
  }
}

// Recorre src/ recolectando archivos de código fuente (excluyendo tests)
function listarArchivosFuente(dir: string, acc: string[] = []): string[] {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name)
    if (ent.isDirectory()) {
      listarArchivosFuente(full, acc)
    } else if (
      /\.(?:css|scss|ts|tsx|js|jsx)$/.test(ent.name) &&
      !ent.name.includes('.test.') &&
      !ent.name.includes('.spec.')
    ) {
      acc.push(full)
    }
  }
  return acc
}

// Variables CSS externas o excepciones explícitas documentadas con motivo.
const EXCEPCIONES_VARS_NO_DEFINIDAS: Record<string, string> = {
  '--preview-color': 'Preexistente en BankPickerModal.parte1/2.css (usa fallback y data-color-hex define --custom-color)',
  '--swatch-color': 'Preexistente en BankPickerModal.parte2.css (usa fallback y data-color-hex define --custom-color)',
}

// Recolecta todas las variables CSS --* definidas en archivos de src/ (CSS y estilos inline/setProperty en TS/TSX).
function recolectarVariablesDefinidas(archivos: string[]): Set<string> {
  const definidas = new Set<string>()
  const cssDeclRe = /(?:^|[;{\s])(--[a-zA-Z0-9_-]+)\s*:/gm
  const tsInlineRe = /['"`](--[a-zA-Z0-9_-]+)['"`](?:\s+as\s+string)?\s*\]?\s*:/g
  const tsSetPropRe = /setProperty\(\s*['"`](--[a-zA-Z0-9_-]+)['"`]/g
  const tsVarConstRe = /\b(?:const|let|var)\s+[A-Za-z0-9_$]+\s*=\s*['"`](--[a-zA-Z0-9_-]+)['"`]/g

  for (const file of archivos) {
    const contenido = fs.readFileSync(file, 'utf-8')
    const sinComentarios = contenido.replace(/\/\*[\s\S]*?\*\//g, '')
    if (/\.(?:css|scss)$/.test(file)) {
      let m: RegExpExecArray | null
      cssDeclRe.lastIndex = 0
      while ((m = cssDeclRe.exec(sinComentarios)) !== null) {
        definidas.add(m[1])
      }
    } else {
      for (const re of [tsInlineRe, tsSetPropRe, tsVarConstRe]) {
        let m: RegExpExecArray | null
        re.lastIndex = 0
        while ((m = re.exec(sinComentarios)) !== null) {
          definidas.add(m[1])
        }
      }
    }
  }

  return definidas
}

describe('Espaciado, tipografía, interlineado y regla R43 (Tanda 4)', () => {
  it('ET.1: src/styles/tokens.css define --space-5xl: 48px y los 5 tokens de interlineado --leading-*', () => {
    const tokensCss = fs.readFileSync(path.join(SRC_DIR, 'styles', 'tokens.css'), 'utf-8')

    expect(tokensCss).toMatch(/--space-5xl\s*:\s*48px\s*;/)
    expect(tokensCss).toMatch(/--leading-none\s*:\s*1\s*;/)
    expect(tokensCss).toMatch(/--leading-tight\s*:\s*1\.15\s*;/)
    expect(tokensCss).toMatch(/--leading-snug\s*:\s*1\.25\s*;/)
    expect(tokensCss).toMatch(/--leading-normal\s*:\s*1\.45\s*;/)
    expect(tokensCss).toMatch(/--leading-relaxed\s*:\s*1\.6\s*;/)
  })

  it('ET.2: toda variable CSS var(--*) referenciada en src/ está definida en src/ (sin variables fantasma)', () => {
    const archivos = listarArchivosFuente(SRC_DIR)
    const definidas = recolectarVariablesDefinidas(archivos)
    const varRefRe = /var\(\s*(--[a-zA-Z0-9_-]+)/g
    const fallos: string[] = []

    for (const file of archivos) {
      const rel = path.relative(SRC_DIR, file).replace(/\\/g, '/')
      const contenido = fs.readFileSync(file, 'utf-8')
      const sinBloqueCom = contenido.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
      const lineas = sinBloqueCom.split(/\r?\n/)
      lineas.forEach((linea, idx) => {
        const sinComentario = /\.(?:css|scss)$/.test(file)
          ? linea
          : linea.replace(/\/\/.*$/, '')
        let m: RegExpExecArray | null
        varRefRe.lastIndex = 0
        while ((m = varRefRe.exec(sinComentario)) !== null) {
          const nombre = m[1]
          if (!definidas.has(nombre) && !(nombre in EXCEPCIONES_VARS_NO_DEFINIDAS)) {
            fallos.push(`${rel}:${idx + 1} referencia variable CSS no definida ${nombre}`)
          }
        }
      })
    }

    expect(fallos).toEqual([])
  })

  it('ET.3: scripts/install-hooks.mjs incluye los 4 candados (audit:rules, audit:elevation, audit:modales y audit:avisos)', () => {
    const hooksScript = fs.readFileSync(path.join(FRONT_ROOT, 'scripts', 'install-hooks.mjs'), 'utf-8')

    expect(hooksScript).toContain('npm run audit:rules')
    expect(hooksScript).toContain('npm run audit:elevation')
    expect(hooksScript).toContain('npm run audit:modales')
    expect(hooksScript).toContain('npm run audit:avisos')
  })

  it('ET.4: runAudit() devuelve R43 === 0 y R08 === 0 y la línea base fija ambos en 0', async () => {
    const auditUrl = pathToFileURL(path.join(FRONT_ROOT, 'scripts', 'audit-design-rules.mjs')).href
    const mod = (await import(auditUrl)) as AuditModule
    const res = mod.runAudit({ root: SRC_DIR })

    expect(res.totalViolations.R43).toBe(0)
    expect(res.totalViolations.R08).toBe(0)

    const baselinePath = path.join(FRONT_ROOT, 'scripts', 'design-rules-baseline.json')
    const baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf-8')) as {
      totalViolations: Record<string, number>
    }
    expect(baseline.totalViolations.R43).toBe(0)
    expect(baseline.totalViolations.R08).toBe(0)
  }, 30_000)
})
