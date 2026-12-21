import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'

const ROOT_DIR = path.resolve(__dirname, '../..')
const SRC_DIR = path.join(ROOT_DIR, 'src')

// Excepción permanente aprobada por Sebastián (no se edita BalanceCard.module.css).
const BALANCE_CARD_CSS = 'src/components/dashboard/BalanceCard/BalanceCard.module.css'

function walkFiles(dir: string, exts: string[], acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      walkFiles(full, exts, acc)
    } else if (
      exts.some((ext) => entry.name.endsWith(ext)) &&
      !entry.name.includes('.test.') &&
      !entry.name.includes('.spec.')
    ) {
      acc.push(full)
    }
  }
  return acc.sort()
}

// Extrae los argumentos de nivel superior de cada llamada clamp(...) respetando paréntesis anidados.
function extraerArgumentosClamp(valor: string): string[][] {
  const resultados: string[][] = []
  const re = /clamp\s*\(/gi
  let m: RegExpExecArray | null

  while ((m = re.exec(valor)) !== null) {
    let i = m.index + m[0].length
    let depth = 1
    const args: string[] = []
    let cur = ''

    while (i < valor.length && depth > 0) {
      const ch = valor[i]
      if (ch === '(') {
        depth++
        cur += ch
      } else if (ch === ')') {
        depth--
        if (depth === 0) {
          args.push(cur.trim())
        } else {
          cur += ch
        }
      } else if (ch === ',' && depth === 1) {
        args.push(cur.trim())
        cur = ''
      } else {
        cur += ch
      }
      i++
    }

    if (args.length === 3) {
      resultados.push(args)
    }
  }

  return resultados
}

describe('Prácticas responsive 2026 (cierre Bloque 1)', () => {
  const cssFiles = walkFiles(SRC_DIR, ['.css'])
  const sourceFiles = walkFiles(SRC_DIR, ['.css', '.ts', '.tsx'])

  it('R26.1: src/index.css usa overflow-x: clip (y no hidden) en html, body dentro de @media (max-width: 767.98px)', () => {
    const indexPath = path.join(SRC_DIR, 'index.css')
    const css = fs.readFileSync(indexPath, 'utf-8')
    const root = postcss.parse(css, { from: 'src/index.css' })

    let tieneClipHtml = false
    let tieneClipBody = false
    const hallazgosHidden: string[] = []

    root.walkAtRules('media', (atRule) => {
      if (!/max-width\s*:\s*767\.98px/i.test(atRule.params)) return
      atRule.walkRules((rule) => {
        const sels = rule.selectors.map((s) => s.trim().toLowerCase())
        const tocaHtml = sels.includes('html')
        const tocaBody = sels.includes('body')
        if (!tocaHtml && !tocaBody) return

        rule.walkDecls(/^overflow-x$/i, (decl) => {
          const val = decl.value.trim().toLowerCase()
          if (val === 'hidden') {
            hallazgosHidden.push(`src/index.css:${decl.source?.start?.line ?? 0} [${rule.selector}] overflow-x: hidden`)
          }
          if (val === 'clip') {
            if (tocaHtml) tieneClipHtml = true
            if (tocaBody) tieneClipBody = true
          }
        })
      })
    })

    expect(hallazgosHidden).toEqual([])
    expect(tieneClipHtml).toBe(true)
    expect(tieneClipBody).toBe(true)
  })

  it('R26.2: cero font-size: clamp(...) sin rem en el término preferido fuera de BalanceCard.module.css', () => {
    const hallazgos: string[] = []

    for (const abs of cssFiles) {
      const rel = path.relative(ROOT_DIR, abs).replace(/\\/g, '/')
      if (rel === BALANCE_CARD_CSS) continue
      const css = fs.readFileSync(abs, 'utf-8')
      const root = postcss.parse(css, { from: rel })

      root.walkDecls(/^font-size$/i, (decl) => {
        if (!/clamp\s*\(/i.test(decl.value)) return
        const clamps = extraerArgumentosClamp(decl.value)
        for (const [, preferido] of clamps) {
          if (!/\d(?:\.\d+)?rem\b/i.test(preferido)) {
            const line = decl.source?.start?.line ?? 0
            hallazgos.push(`${rel}:${line} -> font-size: ${decl.value.trim()} (preferido sin rem: ${preferido})`)
          }
        }
      })
    }

    expect(hallazgos).toEqual([])
  })

  it('R26.3: cero casos de flex-direction: *-reverse sobre contenedores con botones interactivos', () => {
    // Selectores de contenedores que alojan botones o controles interactivos (evita invertir orden Tab WCAG 2.4.3).
    const CONTENEDOR_BOTONES_RE =
      /\.(?:[a-zA-Z0-9_-]*(?:actions|buttons|btns|footer|controls|toolbar|cta|btnRow|btnGroup|actionRow|actionBar|modalFooter|formActions|headerActions|navActions))\b/i
    const hallazgos: string[] = []

    for (const abs of cssFiles) {
      const rel = path.relative(ROOT_DIR, abs).replace(/\\/g, '/')
      const css = fs.readFileSync(abs, 'utf-8')
      const root = postcss.parse(css, { from: rel })

      root.walkDecls(/^flex-direction$/i, (decl) => {
        const val = decl.value.trim().toLowerCase()
        if (val !== 'row-reverse' && val !== 'column-reverse') return
        const rule = decl.parent
        if (!rule || rule.type !== 'rule') return

        const afectaBotones = rule.selectors.some((sel) => CONTENEDOR_BOTONES_RE.test(sel))
        if (afectaBotones) {
          const line = decl.source?.start?.line ?? 0
          hallazgos.push(`${rel}:${line} [${rule.selector}] flex-direction: ${val}`)
        }
      })
    }

    expect(hallazgos).toEqual([])
  })

  it('R26.4: cero usos de vh sin prefijo (d/s/l) ni 100vw en src/', () => {
    const hallazgos: string[] = []
    const vhSinPrefijoRe = /\b\d+(?:\.\d+)?vh\b/i
    const cienVwRe = /\b100vw\b/i

    for (const abs of sourceFiles) {
      const rel = path.relative(ROOT_DIR, abs).replace(/\\/g, '/')
      const contenido = fs.readFileSync(abs, 'utf-8')
      const sinBloqueCom = contenido.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
      const lineas = sinBloqueCom.split(/\r?\n/)
      const esCss = abs.endsWith('.css')

      lineas.forEach((linea, idx) => {
        const limpia = esCss ? linea : linea.replace(/\/\/.*$/, '')
        if (vhSinPrefijoRe.test(limpia)) {
          hallazgos.push(`${rel}:${idx + 1} usa unidad vh sin prefijo (usar dvh/svh/lvh): ${linea.trim()}`)
        }
        if (cienVwRe.test(limpia)) {
          hallazgos.push(`${rel}:${idx + 1} usa 100vw (usar 100%): ${linea.trim()}`)
        }
      })
    }

    expect(hallazgos).toEqual([])
  })

  it('R26.5: scrollbars 100% invisibles en todo src/**/*.css (única excepción solo lectura: BalanceCard.module.css)', () => {
    const hallazgos: string[] = []
    const ceroCssRe = /^0(?:px|rem|em|%)?$/i

    for (const abs of cssFiles) {
      const rel = path.relative(ROOT_DIR, abs).replace(/\\/g, '/')
      // Excepción explícita única: archivo de solo lectura intocable.
      if (rel === BALANCE_CARD_CSS) continue

      const css = fs.readFileSync(abs, 'utf-8')
      const root = postcss.parse(css, { from: rel })

      root.walkDecls((decl) => {
        const prop = decl.prop.trim().toLowerCase()
        const val = decl.value.trim().toLowerCase()
        const line = decl.source?.start?.line ?? 0

        if (prop === 'scrollbar-width' && val !== 'none') {
          hallazgos.push(`${rel}:${line} declara scrollbar-width: ${decl.value.trim()} (solo se permite none)`)
        }
        if (prop === 'scrollbar-color') {
          hallazgos.push(`${rel}:${line} declara scrollbar-color: ${decl.value.trim()} (prohibido)`)
        }
      })

      root.walkRules((rule) => {
        const line = rule.source?.start?.line ?? 0
        const tieneThumbOTrack = rule.selectors.some((sel) =>
          /::-webkit-scrollbar-(?:thumb|track)\b/i.test(sel),
        )
        if (tieneThumbOTrack) {
          hallazgos.push(`${rel}:${line} usa selector prohibido ${rule.selector}`)
          return
        }

        const esWebkitScrollbar = rule.selectors.some((sel) =>
          /::-webkit-scrollbar(?![a-zA-Z0-9_-])/i.test(sel),
        )
        if (!esWebkitScrollbar) return

        rule.walkDecls((decl) => {
          const prop = decl.prop.trim().toLowerCase()
          const val = decl.value.trim().toLowerCase()
          const esPermitida =
            (prop === 'display' && val === 'none') ||
            ((prop === 'width' || prop === 'height') && ceroCssRe.test(val))

          if (!esPermitida) {
            const declLine = decl.source?.start?.line ?? line
            hallazgos.push(
              `${rel}:${declLine} [${rule.selector}] declara ${decl.prop}: ${decl.value.trim()} (solo se permite display: none o width/height: 0)`,
            )
          }
        })
      })
    }

    expect(hallazgos).toEqual([])
  })

  it('R26.6: cero selectores de ocultamiento cruzado por viewport (.desktopOnly*, .mobileOnly*, .onlyDesktop*, .onlyMobile*, .hideMobile*, .hideOnMobile*, .hideDesktop*, .hideOnDesktop*) en src/**/*.css', () => {
    const CLASE_DOBLE_MONTAJE_RE =
      /\.(?:desktopOnly|mobileOnly|onlyDesktop|onlyMobile|hideMobile|hideOnMobile|hideDesktop|hideOnDesktop)[a-zA-Z0-9_-]*/i
    const CLASE_OCULTAMIENTO_SUFIJO_RE =
      /\.[a-zA-Z0-9_-]*(?:desktopOnly|mobileOnly|onlyDesktop|onlyMobile|hideMobile|hideOnMobile|hideDesktop|hideOnDesktop)[a-zA-Z0-9_-]*/i
    const hallazgos: string[] = []

    for (const abs of cssFiles) {
      const rel = path.relative(ROOT_DIR, abs).replace(/\\/g, '/')
      const css = fs.readFileSync(abs, 'utf-8')
      const root = postcss.parse(css, { from: rel })

      root.walkRules((rule) => {
        let ocultaConDisplayNone = false
        rule.walkDecls(/^display$/i, (decl) => {
          if (decl.value.trim().toLowerCase() === 'none') {
            ocultaConDisplayNone = true
          }
        })

        for (const sel of rule.selectors) {
          if (CLASE_DOBLE_MONTAJE_RE.test(sel) || (ocultaConDisplayNone && CLASE_OCULTAMIENTO_SUFIJO_RE.test(sel))) {
            const line = rule.source?.start?.line ?? 0
            hallazgos.push(`${rel}:${line} usa selector de doble montaje prohibido: ${sel.trim()}`)
          }
        }
      })
    }

    expect(hallazgos).toEqual([])
  })

  it('R26.7: cero usos de la propiedad CSS order: en src/**/*.css (WCAG 2.4.3 — orden visual alineado con DOM/foco)', () => {
    // Excepción explícita únicamente para archivos de solo lectura intocables (ninguno la usa hoy).
    const SOLO_LECTURA = new Set([
      BALANCE_CARD_CSS,
      'src/components/ui/SegmentedControl.module.css',
    ])
    const hallazgos: string[] = []

    for (const abs of cssFiles) {
      const rel = path.relative(ROOT_DIR, abs).replace(/\\/g, '/')
      if (SOLO_LECTURA.has(rel)) continue
      const css = fs.readFileSync(abs, 'utf-8')
      const root = postcss.parse(css, { from: rel })

      root.walkDecls(/^order$/i, (decl) => {
        const line = decl.source?.start?.line ?? 0
        const rule = decl.parent && decl.parent.type === 'rule' ? decl.parent.selector : ''
        hallazgos.push(`${rel}:${line} [${rule}] order: ${decl.value.trim()}`)
      })
    }

    expect(hallazgos).toEqual([])
  })

  it('R26.8: todo clamp(...) en font-size o custom properties tipográficas (--*-size, --text-*, --fs-*) incluye rem en el término preferido (WCAG 1.4.4)', () => {
    const PROP_TIPOGRAFICA_RE = /^(?:font-size|--[a-z0-9_-]*-size|--text-[a-z0-9_-]+|--fs-[a-z0-9_-]+)$/i
    const hallazgos: string[] = []

    for (const abs of cssFiles) {
      const rel = path.relative(ROOT_DIR, abs).replace(/\\/g, '/')
      // Excepción permanente solo lectura.
      if (rel === BALANCE_CARD_CSS) continue
      const css = fs.readFileSync(abs, 'utf-8')
      const root = postcss.parse(css, { from: rel })

      root.walkDecls(PROP_TIPOGRAFICA_RE, (decl) => {
        if (!/clamp\s*\(/i.test(decl.value)) return
        const clamps = extraerArgumentosClamp(decl.value)
        for (const [, preferido] of clamps) {
          if (!/\d(?:\.\d+)?rem\b/i.test(preferido)) {
            const line = decl.source?.start?.line ?? 0
            hallazgos.push(
              `${rel}:${line} -> ${decl.prop}: ${decl.value.trim()} (término preferido sin rem: ${preferido})`,
            )
          }
        }
      })
    }

    expect(hallazgos).toEqual([])
  })
})
