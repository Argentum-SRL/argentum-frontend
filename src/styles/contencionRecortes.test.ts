import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { buildIconSvgStyle } from '@/components/ui/icons/core/use-parent-hover'

const FRONT_ROOT = path.resolve(__dirname, '../..')
const SRC_DIR = path.resolve(__dirname, '..')

type AuditModule = {
  runAudit: (options?: { root?: string; baseline?: string }) => {
    filesCount: number
    totalViolations: Record<string, number>
    auditResults: Record<string, Record<string, number>>
  }
}

function getJsxAttrText(
  openElem: ts.JsxOpeningElement | ts.JsxSelfClosingElement,
  attrName: string,
  sf: ts.SourceFile,
): string {
  for (const attr of openElem.attributes.properties) {
    if (ts.isJsxAttribute(attr) && attr.name && attr.name.getText(sf) === attrName && attr.initializer) {
      return attr.initializer.getText(sf)
    }
  }
  return ''
}

describe('Contención visual, anti-recortes y regla R41 (Tanda 3)', () => {
  it('buildIconSvgStyle aplica overflow: visible y flexShrink: 0 por defecto', () => {
    const base = buildIconSvgStyle()
    expect(base).toMatchObject({ overflow: 'visible', flexShrink: 0 })

    const custom = buildIconSvgStyle({ color: 'red' })
    expect(custom).toMatchObject({ overflow: 'visible', flexShrink: 0, color: 'red' })
  })

  it('los 70 íconos animados de ui/icons/animated declaran overflow visible y flexShrink: 0', () => {
    const animatedDir = path.join(SRC_DIR, 'components', 'ui', 'icons', 'animated')
    const files = fs
      .readdirSync(animatedDir)
      .filter((f) => f.endsWith('.tsx') && !f.includes('.test.'))
      .sort()

    expect(files.length).toBeGreaterThanOrEqual(70)

    const fallos: string[] = []
    for (const file of files) {
      const fullPath = path.join(animatedDir, file)
      const code = fs.readFileSync(fullPath, 'utf-8')
      const sf = ts.createSourceFile(fullPath, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)

      let svgCount = 0
      const visitar = (node: ts.Node) => {
        if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
          const tag = node.tagName.getText(sf)
          if (tag === 'motion.svg' || tag === 'svg') {
            svgCount++
            const overflowAttr = getJsxAttrText(node, 'overflow', sf)
            const styleAttr = getJsxAttrText(node, 'style', sf)
            const tieneOverflow =
              /['"]visible['"]/.test(overflowAttr) ||
              /buildIconSvgStyle\s*\(/.test(styleAttr) ||
              /overflow\s*:\s*['"]visible['"]/.test(styleAttr)
            const tieneFlexShrink =
              /buildIconSvgStyle\s*\(/.test(styleAttr) ||
              /flexShrink\s*:\s*0\b/.test(styleAttr)
            if (!tieneOverflow || !tieneFlexShrink) {
              fallos.push(`${file}: <${tag}> sin overflow visible o flexShrink: 0`)
            }
          }
        }
        ts.forEachChild(node, visitar)
      }
      visitar(sf)

      if (svgCount === 0) {
        const tieneOverflow = /overflow\s*:\s*['"]visible['"]|buildIconSvgStyle\s*\(/.test(code)
        const tieneFlexShrink = /flexShrink\s*:\s*0\b|buildIconSvgStyle\s*\(/.test(code)
        if (!tieneOverflow || !tieneFlexShrink) {
          fallos.push(`${file}: wrapper sin overflow visible o flexShrink: 0`)
        }
      }
    }

    expect(fallos).toEqual([])
  })

  it('SubcategoriaIcon y MovimientoAvatar protegen todas sus ramas con flexShrink: 0', () => {
    const subPath = path.join(SRC_DIR, 'components', 'ui', 'SubcategoriaIcon.tsx')
    const subCode = fs.readFileSync(subPath, 'utf-8')
    expect(subCode).toMatch(/flexShrink\s*:\s*0/)
    expect(subCode).toMatch(/display\s*:\s*['"]block['"]/)
    expect(subCode).toMatch(/objectFit\s*:\s*['"]contain['"]/)

    const avatarPath = path.join(SRC_DIR, 'components', 'ui', 'MovimientoAvatar.tsx')
    const avatarCode = fs.readFileSync(avatarPath, 'utf-8')
    const sf = ts.createSourceFile(avatarPath, avatarCode, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)

    const ramasRequeridas = new Set(['img', 'Target', 'ArrowLeftRight', 'SubcategoriaIcon', 'CreditCard'])
    const encontradas = new Set<string>()
    const sinFlexShrink: string[] = []

    const visitar = (node: ts.Node) => {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const tag = node.tagName.getText(sf)
        if (ramasRequeridas.has(tag)) {
          encontradas.add(tag)
          const styleAttr = getJsxAttrText(node, 'style', sf)
          if (!/flexShrink\s*:\s*0\b/.test(styleAttr)) {
            sinFlexShrink.push(tag)
          }
        }
      }
      ts.forEachChild(node, visitar)
    }
    visitar(sf)

    expect(Array.from(encontradas).sort()).toEqual(Array.from(ramasRequeridas).sort())
    expect(sinFlexShrink).toEqual([])

    // Verificar que los avatares complementarios también conservan flex-shrink: 0 en CSS
    const catCss = fs.readFileSync(path.join(SRC_DIR, 'components', 'ui', 'CategoriaIcon.module.css'), 'utf-8')
    expect(catCss).toMatch(/flex-shrink\s*:\s*0/)
    const dualCss = fs.readFileSync(
      path.join(SRC_DIR, 'components', 'ui', 'TransferenciaDualAvatar', 'TransferenciaDualAvatar.module.css'),
      'utf-8',
    )
    expect(dualCss).toMatch(/flex-shrink\s*:\s*0/)
  })

  it('cumple R41 = 0 y R21 = 0 en toda la aplicación y fija línea base 0 en design-rules-baseline.json', async () => {
    const auditUrl = pathToFileURL(path.join(FRONT_ROOT, 'scripts', 'audit-design-rules.mjs')).href
    const mod = (await import(auditUrl)) as AuditModule
    const res = mod.runAudit({ root: SRC_DIR })

    expect(res.totalViolations.R41).toBe(0)
    expect(res.totalViolations.R21).toBe(0)

    const baselinePath = path.join(FRONT_ROOT, 'scripts', 'design-rules-baseline.json')
    const baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf-8')) as {
      totalViolations: Record<string, number>
    }
    expect(baseline.totalViolations.R41).toBe(0)
    expect(baseline.totalViolations.R21).toBe(0)
  }, 30_000)

  it('mantiene los ajustes de contención de Tanda 3 (tokens, ColorPicker, chip EMV y focos internos)', () => {
    const tokensCss = fs.readFileSync(path.join(SRC_DIR, 'styles', 'tokens.css'), 'utf-8')
    expect(tokensCss).toMatch(/--carousel-reach-bottom\s*:\s*20px\s*;/)

    const colorPickerTsx = fs.readFileSync(
      path.join(SRC_DIR, 'components', 'ui', 'ColorPicker', 'ColorPicker.tsx'),
      'utf-8',
    )
    expect(colorPickerTsx).not.toMatch(/document\.body\.style\.overflow/)

    const realCardTsx = fs.readFileSync(
      path.join(SRC_DIR, 'components', 'tarjetas', 'RealCardPreview.tsx'),
      'utf-8',
    )
    expect(realCardTsx).toMatch(/<clipPath\b/)
    expect(realCardTsx).toMatch(/strokeLinecap="butt"/)

    const searchCss = fs.readFileSync(
      path.join(SRC_DIR, 'components', 'layout', 'AppLayout', 'SearchModal.module.css'),
      'utf-8',
    )
    expect(searchCss).toMatch(/\.gridCard:focus-visible\s*\{[^}]*outline-offset\s*:\s*-2px/s)

    const catSelCss = fs.readFileSync(
      path.join(SRC_DIR, 'components', 'ui', 'CategoriaSelector', 'CategoriaSelector.module.css'),
      'utf-8',
    )
    expect(catSelCss).toMatch(/\.catBtn:focus-visible\s*\{[^}]*outline-offset\s*:\s*-2px/s)

    const debitoCss = fs.readFileSync(
      path.join(SRC_DIR, 'components', 'transacciones', 'DebitoEnDolares.module.css'),
      'utf-8',
    )
    expect(debitoCss).toMatch(/\.unifiedCard:has\(:focus-visible\)\s*\{[^}]*box-shadow\s*:\s*var\(--focus-ring\)/s)
    expect(debitoCss).toMatch(/\.inputArea\s+\.montoOverride\s*>\s*div:focus-within\s*\{[^}]*box-shadow\s*:\s*none/s)
  })

  it('evita doble sombra en RealCardPreview dentro de SelectableSurface (P0-01)', () => {
    const selectableTsx = fs.readFileSync(
      path.join(SRC_DIR, 'components', 'ui', 'SelectableSurface', 'SelectableSurface.tsx'),
      'utf-8',
    )
    const realCardTsx = fs.readFileSync(
      path.join(SRC_DIR, 'components', 'tarjetas', 'RealCardPreview.tsx'),
      'utf-8',
    )
    const tarjetaModalCss = fs.readFileSync(
      path.join(SRC_DIR, 'components', 'tarjetas', 'TarjetaModal.module.css'),
      'utf-8',
    )
    const modalesConCarrusel = [
      path.join(SRC_DIR, 'components', 'suscripciones', 'SuscripcionModal.tsx'),
      path.join(SRC_DIR, 'components', 'transacciones', 'TransaccionModal.tsx'),
      path.join(SRC_DIR, 'components', 'transacciones', 'GrupoCuotasEditarModal.tsx'),
    ]

    expect(selectableTsx).toContain('data-selectable-surface')
    expect(realCardTsx).toMatch(/flat\?:\s*boolean/)
    expect(tarjetaModalCss).toMatch(/\.realCardFlat[\s\S]*?:global\(\[data-selectable-surface\]\)\s*\.realCard\s*\{[^}]*box-shadow\s*:\s*var\(--elevation-none\)/s)

    for (const archivo of modalesConCarrusel) {
      const tsx = fs.readFileSync(archivo, 'utf-8')
      expect(tsx, `${path.basename(archivo)} debe pasar flat a RealCardPreview`).toMatch(/<RealCardPreview\b[^>]*\bflat\b/s)
    }
  })
})
