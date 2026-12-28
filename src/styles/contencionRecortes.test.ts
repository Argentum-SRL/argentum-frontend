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
  auditCssFile: (filePath: string, relPath: string, content: string) => Record<string, number>
  auditTsxFile: (filePath: string, relPath: string, content: string) => Record<string, number>
  auditTsFile: (filePath: string, relPath: string, content: string) => Record<string, number>
  checkR52LucideReact: (filePath: string, normRel: string, content: string) => number
  checkR53BodyScrollOverflow: (filePath: string, normRel: string, content: string) => number
  checkR54FixedZIndexCss: (normRel: string, content: string) => number
  checkR54InlineZIndexTsx: (filePath: string, normRel: string, content: string) => number
  checkR55ScrollableSafeCenterCss: (normRel: string, content: string) => number
  checkR56InlineOverflowTsx: (filePath: string, normRel: string, content: string) => number
  checkR57InlineSvgOverflowTsx: (filePath: string, normRel: string, content: string) => number
}

function stripCssComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '')
}

function contarLineasUtf8(absPath: string): number {
  const contenido = fs.readFileSync(absPath, 'utf-8')
  if (contenido.length === 0) return 0
  return contenido.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n').length
}

function listarArchivosSrc(dir: string, pred: (name: string) => boolean, acc: string[] = []): string[] {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name)
    if (ent.isDirectory()) {
      listarArchivosSrc(full, pred, acc)
    } else if (pred(ent.name)) {
      acc.push(full)
    }
  }
  return acc.sort()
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

describe('Bloque 4 Tanda 5 — Bloque 1: Pruebas negativas y positivas de reglas R41 y R52–R57 (anti-candado de cartón)', () => {
  async function cargarAuditoria(): Promise<AuditModule> {
    const auditUrl = pathToFileURL(path.join(FRONT_ROOT, 'scripts', 'audit-design-rules.mjs')).href
    return (await import(auditUrl)) as AuditModule
  }

  it('R52: rechaza cualquier import/re-export/require/import() de lucide-react y aprueba íconos propios', async () => {
    const mod = await cargarAuditoria()

    // Negativos
    expect(
      mod.checkR52LucideReact('src/demo/A.tsx', 'demo/A.tsx', "import { X } from 'lucide-react'\nexport const A = () => <X />"),
    ).toBeGreaterThan(0)
    expect(
      mod.checkR52LucideReact('src/demo/B.ts', 'demo/B.ts', "import type { LucideIcon } from 'lucide-react'\nexport type T = LucideIcon"),
    ).toBeGreaterThan(0)
    expect(
      mod.checkR52LucideReact('src/demo/C.ts', 'demo/C.ts', "export { Search } from 'lucide-react'"),
    ).toBeGreaterThan(0)
    expect(
      mod.checkR52LucideReact('src/demo/D.ts', 'demo/D.ts', "const lib = require('lucide-react'); export { lib }"),
    ).toBeGreaterThan(0)
    expect(
      mod.checkR52LucideReact('src/demo/E.ts', 'demo/E.ts', "export const cargar = () => import('lucide-react')"),
    ).toBeGreaterThan(0)

    // Positivo
    expect(
      mod.checkR52LucideReact(
        'src/demo/Ok.tsx',
        'demo/Ok.tsx',
        "import { XIcon } from '@/components/ui/icons'\nexport const Ok = () => <XIcon />",
      ),
    ).toBe(0)
  })

  it('R53: rechaza document.body.style.overflow fuera de bodyScrollLock.ts y aprueba acquireBodyScrollLock y bodyScrollLock.ts', async () => {
    const mod = await cargarAuditoria()

    // Negativo en componente de producción
    expect(
      mod.checkR53BodyScrollOverflow(
        'src/components/demo/DemoModal.tsx',
        'components/demo/DemoModal.tsx',
        "export function DemoModal() { document.body.style.overflow = 'unset'; return null }",
      ),
    ).toBeGreaterThan(0)

    // Positivos: uso de acquireBodyScrollLock y el propio bodyScrollLock.ts
    expect(
      mod.checkR53BodyScrollOverflow(
        'src/components/demo/DemoModal.tsx',
        'components/demo/DemoModal.tsx',
        "import { acquireBodyScrollLock } from '@/utils/bodyScrollLock'\nexport function DemoModal() { const release = acquireBodyScrollLock(); release(); return null }",
      ),
    ).toBe(0)
    expect(
      mod.checkR53BodyScrollOverflow(
        'src/utils/bodyScrollLock.ts',
        'utils/bodyScrollLock.ts',
        "document.body.style.overflow = 'hidden'",
      ),
    ).toBe(0)
  })

  it('R54: rechaza z-index literal en position: fixed (CSS) y zIndex >= 10 en TSX; aprueba var(--z-*)', async () => {
    const mod = await cargarAuditoria()

    // Negativos
    expect(
      mod.checkR54FixedZIndexCss('components/demo/Demo.module.css', '.overlay { position: fixed; z-index: 9999; }'),
    ).toBeGreaterThan(0)
    expect(
      mod.checkR54InlineZIndexTsx(
        'src/components/demo/Demo.tsx',
        'components/demo/Demo.tsx',
        'export const Demo = () => <div style={{ zIndex: 9999 }} />',
      ),
    ).toBeGreaterThan(0)

    // Positivos
    expect(
      mod.checkR54FixedZIndexCss(
        'components/demo/Demo.module.css',
        '.overlay { position: fixed; z-index: var(--z-popover-top); }',
      ),
    ).toBe(0)
    expect(
      mod.checkR54InlineZIndexTsx(
        'src/components/demo/Demo.tsx',
        'components/demo/Demo.tsx',
        "export const Demo = () => <div style={{ zIndex: 'var(--z-popover-top)' }} />",
      ),
    ).toBe(0)
  })

  it('R55: rechaza justify-content: center sin safe en contenedores scrolleables y aprueba safe center', async () => {
    const mod = await cargarAuditoria()

    // Negativo
    expect(
      mod.checkR55ScrollableSafeCenterCss(
        'components/demo/Demo.module.css',
        '.panel { display: flex; overflow-y: auto; justify-content: center; }',
      ),
    ).toBeGreaterThan(0)

    // Positivo
    expect(
      mod.checkR55ScrollableSafeCenterCss(
        'components/demo/Demo.module.css',
        '.panel { display: flex; overflow-y: auto; justify-content: safe center; }',
      ),
    ).toBe(0)
  })

  it('R56: rechaza overflow / overflowX / overflowY inline en style={{ ... }} y aprueba contención en CSS', async () => {
    const mod = await cargarAuditoria()

    // Negativos
    expect(
      mod.checkR56InlineOverflowTsx(
        'src/components/demo/Demo.tsx',
        'components/demo/Demo.tsx',
        "export const Demo = () => <div style={{ overflow: 'hidden' }} />",
      ),
    ).toBeGreaterThan(0)
    expect(
      mod.checkR56InlineOverflowTsx(
        'src/components/demo/Demo.tsx',
        'components/demo/Demo.tsx',
        "export const Demo = () => <div style={{ overflowX: 'hidden' }} />",
      ),
    ).toBeGreaterThan(0)

    // Positivos
    expect(
      mod.checkR56InlineOverflowTsx(
        'src/components/demo/Demo.tsx',
        'components/demo/Demo.tsx',
        'export const Demo = () => <div className="clipBox" style={{ paddingInline: 12 }} />',
      ),
    ).toBe(0)
    expect(
      mod.auditCssFile('src/components/demo/Demo.module.css', 'components/demo/Demo.module.css', '.clipBox { overflow-x: clip; }')
        .R56,
    ).toBe(0)
  })

  it('R57: rechaza <svg> inline sin overflow="visible" y aprueba <svg overflow="visible">', async () => {
    const mod = await cargarAuditoria()

    // Negativo
    expect(
      mod.checkR57InlineSvgOverflowTsx(
        'src/components/demo/Demo.tsx',
        'components/demo/Demo.tsx',
        'export const Demo = () => <svg viewBox="0 0 24 24"><path d="M0 0" /></svg>',
      ),
    ).toBeGreaterThan(0)

    // Positivo
    expect(
      mod.checkR57InlineSvgOverflowTsx(
        'src/components/demo/Demo.tsx',
        'components/demo/Demo.tsx',
        'export const Demo = () => <svg viewBox="0 0 24 24" overflow="visible"><path d="M0 0" /></svg>',
      ),
    ).toBe(0)
  })

  it('R41.1: rechaza display: inline-flex combinado con text-overflow: ellipsis y aprueba truncamiento seguro', async () => {
    const mod = await cargarAuditoria()

    // Negativo
    const bad = mod.auditCssFile(
      'src/components/demo/Demo.module.css',
      'components/demo/Demo.module.css',
      '.item { display: inline-flex; text-overflow: ellipsis; }',
    )
    expect(bad.R41).toBeGreaterThan(0)

    // Positivo
    const good = mod.auditCssFile(
      'src/components/demo/Demo.module.css',
      'components/demo/Demo.module.css',
      '.item { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }',
    )
    expect(good.R41).toBe(0)
  })
})

describe('Bloque 4 Tanda 5 — Bloque 2: Contratos de integridad del Bloque 4 sobre el repositorio real', () => {
  it('T4: package.json sin lucide-react ni librerías wheel-picker externas, 0 imports lucide-react y archivos muertos eliminados', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(FRONT_ROOT, 'package.json'), 'utf-8')) as {
      dependencies?: Record<string, string>
      devDependencies?: Record<string, string>
    }

    const allDeps = [
      ...Object.keys(pkg.dependencies ?? {}),
      ...Object.keys(pkg.devDependencies ?? {}),
    ]
    expect(pkg.dependencies?.['lucide-react']).toBeUndefined()
    expect(pkg.devDependencies?.['lucide-react']).toBeUndefined()
    expect(allDeps.filter((d) => /^@ncdai\/|wheel-picker/i.test(d))).toEqual([])

    const tsFiles = listarArchivosSrc(
      SRC_DIR,
      (n) => (n.endsWith('.ts') || n.endsWith('.tsx')) && !n.includes('.test.') && !n.includes('.spec.'),
    )
    const conLucide: string[] = []
    for (const f of tsFiles) {
      const code = fs.readFileSync(f, 'utf-8')
      if (/from\s+['"]lucide-react(?:\/[^'"]*)?['"]|require\(\s*['"]lucide-react/.test(code)) {
        conLucide.push(path.relative(SRC_DIR, f).replace(/\\/g, '/'))
      }
    }
    expect(conLucide).toEqual([])

    const archivosEliminados = [
      path.join(SRC_DIR, 'assets', 'react.svg'),
      path.join(SRC_DIR, 'assets', 'hero.png'),
      path.join(SRC_DIR, 'components', 'ui', 'icons', 'animated', 'globe.tsx'),
      path.join(SRC_DIR, 'components', 'ui', 'icons', 'animated', 'grip-horizontal.tsx'),
      path.join(SRC_DIR, 'components', 'ui', 'icons', 'animated', 'loader.tsx'),
    ]
    for (const dead of archivosEliminados) {
      expect(fs.existsSync(dead), `${path.relative(FRONT_ROOT, dead)} no debe existir`).toBe(false)
    }
  })

  it('T1 y T2: primitivas vigentes, bodyScrollLock único, RealCardPreview con useId, PagarResumenModal limpio y contención CSS', () => {
    const primitivas = [
      path.join(SRC_DIR, 'hooks', 'usePopoverPosition.ts'),
      path.join(SRC_DIR, 'components', 'ui', 'PopoverPortal', 'PopoverPortal.tsx'),
      path.join(SRC_DIR, 'utils', 'bodyScrollLock.ts'),
    ]
    for (const p of primitivas) {
      expect(fs.existsSync(p), `${path.relative(FRONT_ROOT, p)} debe existir`).toBe(true)
    }

    // Ningún archivo de producción fuera de bodyScrollLock.ts manipula document.body.style.overflow
    const prodTs = listarArchivosSrc(
      SRC_DIR,
      (n) => (n.endsWith('.ts') || n.endsWith('.tsx')) && !n.includes('.test.') && !n.includes('.spec.'),
    )
    const infractoresOverflow: string[] = []
    for (const f of prodTs) {
      const rel = path.relative(SRC_DIR, f).replace(/\\/g, '/')
      if (rel === 'utils/bodyScrollLock.ts') continue
      if (/document\.body\.style\.overflow\b/.test(fs.readFileSync(f, 'utf-8'))) {
        infractoresOverflow.push(rel)
      }
    }
    expect(infractoresOverflow).toEqual([])

    // RealCardPreview usa useId y cero IDs estáticos en linearGradient/clipPath
    const realCard = fs.readFileSync(path.join(SRC_DIR, 'components', 'tarjetas', 'RealCardPreview.tsx'), 'utf-8')
    expect(realCard).toMatch(/\buseId\b/)
    expect(realCard).not.toMatch(/<(?:linearGradient|clipPath)\b[^>]*\bid=["'][^"']+["']/)

    // PagarResumenModal tiene 0 style={{ overflow / overflowX / overflowY }} inline
    const pagarResumen = fs.readFileSync(path.join(SRC_DIR, 'components', 'tarjetas', 'PagarResumenModal.tsx'), 'utf-8')
    expect(pagarResumen).not.toMatch(/style=\{\{[^}]*\boverflow(?:X|Y)?\s*:/s)

    // AuthLayout, OnboardingPage y RegisterPage conservan justify-content: safe center
    const safeCenterFiles = [
      'components/auth/AuthLayout/AuthLayout.module.css',
      'pages/onboarding/OnboardingPage.module.css',
      'pages/auth/register/RegisterPage.module.css',
    ]
    for (const rel of safeCenterFiles) {
      const css = stripCssComments(fs.readFileSync(path.join(SRC_DIR, rel), 'utf-8'))
      expect(css, `${rel} debe conservar justify-content: safe center`).toMatch(/justify-content\s*:\s*safe\s+center/i)
    }

    // Los 7 bodies scrolleables verticales de Tanda 2 mantienen overflow-x: clip y scrollbar-width: none
    const cuerposTanda2 = [
      'components/billeteras/CuentasDeBilletera.module.css',
      'components/dashboard/ExplicativoFinancieroModal/ExplicativoFinancieroModal.module.css',
      'components/goals/GoalDetailModal.module.css',
      'components/presupuestos/PresupuestoDetailModal.module.css',
      'components/tools/importacion/ModalesImportacion.module.css',
      'components/ui/Modal/Modal.module.css',
      'components/transacciones/FilterBar.parte1.css',
    ]
    for (const rel of cuerposTanda2) {
      const css = stripCssComments(fs.readFileSync(path.join(SRC_DIR, rel), 'utf-8'))
      expect(css, `${rel} debe declarar overflow-x: clip`).toMatch(/overflow-x\s*:\s*clip\b/i)
      expect(css, `${rel} debe declarar scrollbar-width: none`).toMatch(/scrollbar-width\s*:\s*none\b/i)
    }

    // GoalsBarChart y BudgetBarChart sin declaraciones scroll-padding-left duplicadas en un mismo bloque
    const chartFiles = [
      'pages/app/metas/GoalsBarChart.module.css',
      'pages/app/presupuestos/BudgetBarChart.module.css',
    ]
    for (const rel of chartFiles) {
      const css = stripCssComments(fs.readFileSync(path.join(SRC_DIR, rel), 'utf-8'))
      const blockRe = /\{([^{}]+)\}/g
      let bm: RegExpExecArray | null
      while ((bm = blockRe.exec(css)) !== null) {
        const matches = bm[1].match(/scroll-padding-left\s*:/gi) ?? []
        expect(matches.length, `${rel} no debe duplicar scroll-padding-left en el mismo bloque`).toBeLessThanOrEqual(1)
      }
    }
  })

  it('T3: los módulos de montos críticos blindados en Tanda 3 conservan font-variant-numeric: tabular-nums', () => {
    const cssConTabularNums = [
      'components/ui/MontoInput/MontoInput.module.css',
      'components/tarjetas/PagarResumenModal.module.css',
      'components/transacciones/TransaccionModal.parte1.css',
      'components/transacciones/TransaccionModal.parte3.css',
      'components/billeteras/BankPickerModal.parte1.css',
      'components/suscripciones/SuscripcionModal.module.css',
      'components/goals/GoalCard.module.css',
      'pages/app/presupuestos/BudgetCard.module.css',
      'components/suscripciones/SuscripcionCard.module.css',
      'components/facturas/FacturaPanel.module.css',
      'pages/app/dashboard/DashboardPage.parte2.css',
      'pages/app/suscripciones/SuscripcionesPage.module.css',
      'components/tarjetas/TarjetaSummary.module.css',
      'components/presupuestos/PresupuestoDetailModal.module.css',
      'pages/app/presupuestos/BudgetHistoryModal.module.css',
      'components/goals/GoalDetailModal.module.css',
      'components/goals/GoalContributionModal.module.css',
      'pages/app/metas/GoalsBarChart.module.css',
      'pages/app/presupuestos/BudgetBarChart.module.css',
      'components/billeteras/ActualizarSaldoModal.module.css',
      'pages/app/analisis/ProyeccionCuotasCard.module.css',
      'pages/app/analisis/DesgloseCategoriasCard.module.css',
    ]

    for (const rel of cssConTabularNums) {
      const css = stripCssComments(fs.readFileSync(path.join(SRC_DIR, rel), 'utf-8'))
      expect(css, `${rel} debe conservar font-variant-numeric: tabular-nums`).toMatch(
        /font-variant-numeric\s*:\s*tabular-nums/i,
      )
    }
  })

  it('B4-24: los 4 logos de marca de bancos siguen presentes e intactos', () => {
    const bankLogos = [
      'assets/banks/bancoprovincia.svg',
      'assets/banks/hipotecario.png',
      'assets/banks/icbc.png',
      'assets/banks/naranjax.svg',
    ]
    for (const rel of bankLogos) {
      const abs = path.join(SRC_DIR, rel)
      expect(fs.existsSync(abs), `${rel} debe existir`).toBe(true)
      const stat = fs.statSync(abs)
      expect(stat.size, `${rel} debe tener contenido`).toBeGreaterThan(0)
    }
  })

  it('B4-13: auditoría global arroja 0 infracciones en R52–R57 y línea base en 0', async () => {
    const auditUrl = pathToFileURL(path.join(FRONT_ROOT, 'scripts', 'audit-design-rules.mjs')).href
    const mod = (await import(auditUrl)) as AuditModule
    const res = mod.runAudit({ root: SRC_DIR })

    const baselinePath = path.join(FRONT_ROOT, 'scripts', 'design-rules-baseline.json')
    const baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf-8')) as {
      totalViolations: Record<string, number>
    }

    for (const rule of ['R52', 'R53', 'R54', 'R55', 'R56', 'R57']) {
      expect(res.totalViolations[rule], `${rule} debe estar en 0 en src/`).toBe(0)
      expect(baseline.totalViolations[rule], `${rule} debe estar en 0 en design-rules-baseline.json`).toBe(0)
    }
  }, 30_000)
})

describe('Bloque 4 Tanda 5 — Bloque 3: Verificación automática de topes de líneas (B4-20)', () => {
  it('B4-20: los archivos con tope respetan sus límites vigentes y Skeleton.tsx no crece sobre su línea base', () => {
    const dashboardLineas = contarLineasUtf8(path.join(SRC_DIR, 'pages', 'app', 'dashboard', 'DashboardPage.tsx'))
    const transaccionLineas = contarLineasUtf8(path.join(SRC_DIR, 'components', 'transacciones', 'TransaccionModal.tsx'))
    const suscripcionLineas = contarLineasUtf8(path.join(SRC_DIR, 'components', 'suscripciones', 'SuscripcionModal.tsx'))
    const informesLineas = contarLineasUtf8(path.join(SRC_DIR, 'pages', 'app', 'analisis', 'MisInformesTab.tsx'))
    const skeletonLineas = contarLineasUtf8(path.join(SRC_DIR, 'components', 'ui', 'Skeleton', 'Skeleton.tsx'))

    expect(dashboardLineas, 'DashboardPage.tsx debe tener < 1300 líneas').toBeLessThan(1300)
    expect(transaccionLineas, 'TransaccionModal.tsx debe tener <= 1300 líneas').toBeLessThanOrEqual(1300)
    expect(suscripcionLineas, 'SuscripcionModal.tsx debe tener <= 1300 líneas').toBeLessThanOrEqual(1300)
    expect(informesLineas, 'MisInformesTab.tsx debe tener <= 420 líneas').toBeLessThanOrEqual(420)
    // Techo anti-crecimiento para Skeleton.tsx hasta su refactor en Bloque 11 (sin comprimirlo artificialmente)
    expect(skeletonLineas, 'Skeleton.tsx no debe crecer por encima de su línea base actual (1313)').toBeLessThanOrEqual(1313)
  })
})
