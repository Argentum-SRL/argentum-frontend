import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const FRONT_ROOT = path.resolve(__dirname, '../..')
const SRC_DIR = path.resolve(__dirname, '..')

function listarArchivos(dir: string, predicate: (name: string) => boolean, acc: string[] = []): string[] {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name)
    if (ent.isDirectory()) {
      listarArchivos(full, predicate, acc)
    } else if (predicate(ent.name)) {
      acc.push(full)
    }
  }
  return acc.sort()
}

function stripCssComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '')
}

describe('Higiene CSS de botones (Bloque 3, Tanda 5)', () => {
  it('HYG.1: cero clases *Btn o *Button muertas en src/**/*.module.css', () => {
    const moduleCssFiles = listarArchivos(SRC_DIR, (n) => n.endsWith('.module.css'))
    const tsFiles = listarArchivos(
      SRC_DIR,
      (n) => (n.endsWith('.tsx') || n.endsWith('.ts')) && !n.includes('.test.') && !n.includes('.spec.')
    )

    const allTsContent = tsFiles.map((f) => fs.readFileSync(f, 'utf-8')).join('\n')
    const muertas: string[] = []

    for (const cssFile of moduleCssFiles) {
      const rel = path.relative(SRC_DIR, cssFile).replace(/\\/g, '/')
      const clean = stripCssComments(fs.readFileSync(cssFile, 'utf-8'))
      const foundClasses = new Set<string>()

      const blockRe = /([^{}]+)\{/g
      let bm: RegExpExecArray | null
      while ((bm = blockRe.exec(clean)) !== null) {
        const selectorPart = bm[1]
        if (selectorPart.trim().startsWith('@')) continue
        for (const cm of selectorPart.matchAll(/\.([a-zA-Z_][a-zA-Z0-9_-]*(?:Btn|Button))(?![a-zA-Z0-9_-])/g)) {
          foundClasses.add(cm[1])
        }
      }

      for (const clsName of foundClasses) {
        const refRe = new RegExp(`\\b${clsName}\\b`)
        if (!refRe.test(allTsContent)) {
          muertas.push(`${rel}::.${clsName}`)
        }
      }
    }

    expect(muertas).toEqual([])
  })

  it('HYG.2: design-rules-baseline.json mantiene en 0 las reglas R12, R48, R49, R50 y R51', () => {
    const baseline = JSON.parse(
      fs.readFileSync(path.join(FRONT_ROOT, 'scripts/design-rules-baseline.json'), 'utf-8')
    ) as { totalViolations: Record<string, number> }

    expect(baseline.totalViolations.R12).toBe(0)
    expect(baseline.totalViolations.R48).toBe(0)
    expect(baseline.totalViolations.R49).toBe(0)
    expect(baseline.totalViolations.R50).toBe(0)
    expect(baseline.totalViolations.R51).toBe(0)
  })
})
