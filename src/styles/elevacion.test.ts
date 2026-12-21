import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { describe, expect, it } from 'vitest'

const FRONT_ROOT = path.resolve(__dirname, '../..')
const SRC_DIR = path.resolve(__dirname, '..')

type ShadowFinding = {
  file: string
  line: number
  category: string
  val: string
}

type TokenRegistry = {
  elevationTokens: Set<string>
  dropShadowTokens: Set<string>
  focusRingTokens: Set<string>
}

type ShadowAuditModule = {
  ALLOWED_TAILWIND_SHADOWS: Set<string>
  loadTokenRegistry: (srcDir?: string) => TokenRegistry
  auditElevationTokenFile: (content: string) => ShadowFinding[]
  scanCssContent: (
    relPath: string,
    content: string,
    tokenRegistry?: TokenRegistry,
  ) => { findings: ShadowFinding[]; tokenizedCount: number }
  scanScriptContent: (
    relPath: string,
    content: string,
    isJsx: boolean,
    tokenRegistry?: TokenRegistry,
  ) => { findings: ShadowFinding[]; tokenizedCount: number }
  runElevationAudit: (srcDir?: string) => {
    totalFilesScanned: number
    totalTokenizedShadows: number
    findings: ShadowFinding[]
  }
}

type DesignRulesModule = {
  auditCssFile: (
    filePath: string,
    relPath: string,
    content: string,
  ) => Record<string, number>
  auditTsxFile: (
    filePath: string,
    relPath: string,
    content: string,
  ) => Record<string, number>
}

function listarArchivosProductivos(dir: string, exts: string[], acc: string[] = []): string[] {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name)
    if (ent.isDirectory()) {
      listarArchivosProductivos(full, exts, acc)
    } else if (exts.some((ext) => ent.name.endsWith(ext)) && !/\.(?:test|spec)\./.test(ent.name)) {
      acc.push(full)
    }
  }
  return acc
}

function extraerBloquesElevation(css: string): {
  lightSel: string
  darkSelectors: string[]
  lightProps: Record<string, string>
  darkProps: Record<string, string>
} {
  const sinComentarios = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const bloqueRe = /([^{}]+)\{([^{}]+)\}/g
  let lightSel = ''
  let darkSelectors: string[] = []
  const lightProps: Record<string, string> = {}
  const darkProps: Record<string, string> = {}

  let m: RegExpExecArray | null
  while ((m = bloqueRe.exec(sinComentarios)) !== null) {
    const rawSel = m[1].trim()
    const body = m[2]
    const sels = rawSel
      .split(',')
      .map((s) => s.trim().replace(/'/g, '"').replace(/\s+/g, ' '))
      .filter(Boolean)

    const isLight = sels.length === 1 && sels[0] === ':root'
    const isDark = sels.some((s) => s.includes('dark'))
    if (!isLight && !isDark) continue

    if (isLight) lightSel = rawSel
    if (isDark) darkSelectors = sels

    const target = isDark ? darkProps : lightProps
    const propRe = /(--[a-zA-Z0-9_-]+)\s*:\s*([^;]+);/g
    let pm: RegExpExecArray | null
    while ((pm = propRe.exec(body)) !== null) {
      target[pm[1].trim()] = pm[2].replace(/\s+/g, ' ').trim()
    }
  }

  return { lightSel, darkSelectors, lightProps, darkProps }
}

function extraerBlurYAlphaPrincipal(val: string): { blur: number; alpha: number } {
  const primeraCapa = val.split(/,(?![^(]*\))/)[0]?.trim() ?? ''
  const blurM = primeraCapa.match(
    /^\s*-?\d+(?:\.\d+)?(?:px)?\s+-?\d+(?:\.\d+)?(?:px)?\s+(\d+(?:\.\d+)?)px/,
  )
  const alphaM = primeraCapa.match(
    /rgba\(\s*var\(\s*--shadow-color-rgb\s*\)\s*,\s*(\d*\.?\d+)\s*\)/i,
  )
  expect(blurM, `No se pudo extraer blur principal de "${val}"`).not.toBeNull()
  expect(alphaM, `No se pudo extraer alpha principal de "${val}"`).not.toBeNull()
  return {
    blur: parseFloat(blurM![1]),
    alpha: parseFloat(alphaM![1]),
  }
}

function extraerBlurYAlphaDropShadow(val: string): { blur: number; alpha: number } {
  const m = val.match(
    /drop-shadow\(\s*-?\d+(?:\.\d+)?(?:px)?\s+-?\d+(?:\.\d+)?(?:px)?\s+(\d+(?:\.\d+)?)px\s+rgba\(\s*var\(\s*--shadow-color-rgb\s*\)\s*,\s*(\d*\.?\d+)\s*\)\s*\)/i,
  )
  expect(m, `No se pudo parsear drop-shadow "${val}"`).not.toBeNull()
  return {
    blur: parseFloat(m![1]),
    alpha: parseFloat(m![2]),
  }
}

async function importarAuditSombras(): Promise<ShadowAuditModule> {
  const url = pathToFileURL(path.join(FRONT_ROOT, 'scripts', 'audit-hardcoded-shadows.mjs')).href
  return (await import(url)) as ShadowAuditModule
}

async function importarAuditReglas(): Promise<DesignRulesModule> {
  const url = pathToFileURL(path.join(FRONT_ROOT, 'scripts', 'audit-design-rules.mjs')).href
  return (await import(url)) as DesignRulesModule
}

describe('Sistema Global de Elevación y candados anti-regresión B-01 a B-10 (Bloque 2, Tanda 4)', () => {
  const elevationCss = fs.readFileSync(path.join(SRC_DIR, 'styles/elevation.css'), 'utf-8')
  const tokensCss = fs.readFileSync(path.join(SRC_DIR, 'styles/tokens.css'), 'utf-8')

  it('EL.1: src/styles/elevation.css cumple paridad de 4 selectores dark, paridad 1:1 de claves, pureza cromática Tinta Nocturna y Plata y progresión monotónica', () => {
    const { darkSelectors, lightProps, darkProps } = extraerBloquesElevation(elevationCss)

    // 1. Paridad dual de los 4 selectores Dark Mode
    expect(darkSelectors).toEqual(
      expect.arrayContaining([
        ':root.dark',
        ':root[data-theme="dark"]',
        '.dark',
        '[data-theme="dark"]',
      ]),
    )

    // 2. Paridad 1:1 de claves --elevation-* y --drop-shadow-* entre Light y Dark
    const clavesLight = Object.keys(lightProps)
      .filter((k) => k.startsWith('--elevation-') || k.startsWith('--drop-shadow-'))
      .sort()
    const clavesDark = Object.keys(darkProps)
      .filter((k) => k.startsWith('--elevation-') || k.startsWith('--drop-shadow-'))
      .sort()
    expect(clavesDark).toEqual(clavesLight)

    // 3. Consumo real de var(--shadow-color-rgb), cero rgba(0,0,0,...), cero #000000 y cero #171F2E
    expect(lightProps['--shadow-color-rgb']).toBe('13, 25, 45')
    expect(darkProps['--shadow-color-rgb']).toBe('2, 4, 10')

    const sinComentarios = elevationCss.replace(/\/\*[\s\S]*?\*\//g, '')
    expect(sinComentarios).not.toMatch(/rgba?\(\s*0\s*,\s*0\s*,\s*0(?:\s*,|\s*\))/i)
    expect(sinComentarios).not.toMatch(/#000000\b|#000\b/i)
    expect(sinComentarios).not.toMatch(/#171f2e\b/i)

    // Verificar ausencia de manchas densas >= 0.70 en Dark Mode (Tinta Nocturna y Plata)
    for (const [k, v] of Object.entries(darkProps)) {
      if (!k.startsWith('--elevation-') && !k.startsWith('--drop-shadow-')) continue
      for (const am of v.matchAll(/rgba\(\s*var\(\s*--shadow-color-rgb\s*\)\s*,\s*(\d*\.?\d+)\s*\)/gi)) {
        expect(parseFloat(am[1]), `Dark ${k} excede opacidad suave de Tinta Nocturna y Plata`).toBeLessThan(0.7)
      }
    }

    // 4. Progresión monotónica numérica Light y Dark para --elevation-xs..xl y --drop-shadow-xs..md
    const escalaElev = [
      '--elevation-xs',
      '--elevation-sm',
      '--elevation-md',
      '--elevation-lg',
      '--elevation-xl',
    ] as const
    const escalaDrop = ['--drop-shadow-xs', '--drop-shadow-sm', '--drop-shadow-md'] as const

    for (const [modo, props] of [
      ['Light', lightProps],
      ['Dark', darkProps],
    ] as const) {
      const elevMetrics = escalaElev.map((tok) => extraerBlurYAlphaPrincipal(props[tok]))
      for (let i = 1; i < elevMetrics.length; i++) {
        expect(
          elevMetrics[i].blur,
          `${modo} blur ${escalaElev[i]} debe ser > ${escalaElev[i - 1]}`,
        ).toBeGreaterThan(elevMetrics[i - 1].blur)
        expect(
          elevMetrics[i].alpha,
          `${modo} alpha ${escalaElev[i]} debe ser > ${escalaElev[i - 1]}`,
        ).toBeGreaterThan(elevMetrics[i - 1].alpha)
      }

      const dropMetrics = escalaDrop.map((tok) => extraerBlurYAlphaDropShadow(props[tok]))
      for (let i = 1; i < dropMetrics.length; i++) {
        expect(
          dropMetrics[i].blur,
          `${modo} drop-shadow blur ${escalaDrop[i]} debe ser > ${escalaDrop[i - 1]}`,
        ).toBeGreaterThan(dropMetrics[i - 1].blur)
        expect(
          dropMetrics[i].alpha,
          `${modo} drop-shadow alpha ${escalaDrop[i]} debe ser > ${escalaDrop[i - 1]}`,
        ).toBeGreaterThan(dropMetrics[i - 1].alpha)
      }

      expect(props['--drop-shadow-contrast'], `${modo} debe definir --drop-shadow-contrast`).toBeDefined()
      expect(props['--svg-shadow-color'], `${modo} debe definir --svg-shadow-color`).toContain(
        'var(--shadow-color-rgb)',
      )
      expect(props['--svg-shadow-opacity'], `${modo} debe definir --svg-shadow-opacity`).toBeDefined()
    }
  })

  it('EL.2: limpieza de código muerto del Bloque 2 (sin clases .elevation-* ni tokens/variables retirados)', () => {
    const clasesMuertas = [
      '.elevation-none',
      '.elevation-xs',
      '.elevation-sm',
      '.elevation-md',
      '.elevation-lg',
      '.elevation-xl',
      '.elevation-sheet',
      '.elevation-selection',
      '.elevation-selection-modal',
    ]
    const elevSinCom = elevationCss.replace(/\/\*[\s\S]*?\*\//g, '')
    for (const cls of clasesMuertas) {
      expect(elevSinCom, `Clase muerta ${cls} reintroducida en elevation.css`).not.toMatch(
        new RegExp(`${cls.replace('.', '\\.')}\\b`),
      )
    }

    const tokensRetirados = [
      '--elevation-selection-current',
      '--elevation-reach-selection-carousel',
      '--bg',
      '--surface-card',
      '--bg-card',
      '--sb-bg',
      '--sb-shadow',
      '--sb-border',
      '--sb-text-hover',
      '--sb-sep',
    ]

    const archivos = listarArchivosProductivos(SRC_DIR, ['.css', '.ts', '.tsx'])
    const reintroducidos: string[] = []
    for (const file of archivos) {
      const rel = path.relative(SRC_DIR, file).replace(/\\/g, '/')
      const sinCom = fs
        .readFileSync(file, 'utf-8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/(^|[^:])\/\/.*$/gm, '$1')
      for (const tok of tokensRetirados) {
        const re = new RegExp(`${tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-zA-Z0-9_-])`)
        if (re.test(sinCom)) {
          reintroducidos.push(`${rel} -> ${tok}`)
        }
      }
    }
    expect(reintroducidos).toEqual([])
  })

  it('EL.3: contrato anti-doble sombra en <RealCardPreview> dentro de <SelectableSurface>', () => {
    const selectableTsx = fs.readFileSync(
      path.join(SRC_DIR, 'components/ui/SelectableSurface/SelectableSurface.tsx'),
      'utf-8',
    )
    const realCardTsx = fs.readFileSync(
      path.join(SRC_DIR, 'components/tarjetas/RealCardPreview.tsx'),
      'utf-8',
    )
    const tarjetaModalCss = fs.readFileSync(
      path.join(SRC_DIR, 'components/tarjetas/TarjetaModal.module.css'),
      'utf-8',
    )

    expect(selectableTsx).toContain('data-selectable-surface')
    expect(realCardTsx).toMatch(/flat\?:\s*boolean/)
    expect(tarjetaModalCss).toMatch(
      /\.realCardFlat[\s\S]*?:global\(\[data-selectable-surface\]\)\s*\.realCard\s*\{[^}]*box-shadow\s*:\s*var\(--elevation-none\)/s,
    )

    const modales = [
      'components/suscripciones/SuscripcionModal.tsx',
      'components/transacciones/TransaccionModal.tsx',
      'components/transacciones/GrupoCuotasEditarModal.tsx',
    ]
    for (const rel of modales) {
      const tsx = fs.readFileSync(path.join(SRC_DIR, rel), 'utf-8')
      expect(tsx, `${rel} debe pasar flat a <RealCardPreview> dentro de <SelectableSurface>`).toMatch(
        /<RealCardPreview\b[^>]*\bflat\b/s,
      )
    }
  })

  it('EL.4: unificación tonal Dark Mode (Tinta Nocturna y Plata) en popovers, modales y cards en reposo', () => {
    const popoversUnificados = [
      'components/transacciones/FilterBar.parte1.css',
      'components/transferencias/TransferenciasFilterBar.module.css',
      'components/ciclo/CicloFinancieroSelector.module.css',
      'components/ui/SelectInput/SelectInput.module.css',
      'components/billeteras/BilleteraCard.module.css',
      'components/notificaciones/NotificacionesDrawer.module.css',
      'components/layout/AppLayout/AppLayout.module.css',
      'components/ui/DateInput/DateInput.module.css',
      'components/ui/TimeInput/TimeInput.module.css',
      'components/ui/ColorPicker/ColorPicker.module.css',
      'components/ui/PhoneCountrySelect/PhoneCountrySelect.module.css',
      'components/tools/ToolsComponents.parte3.css',
      'pages/app/analisis/ComparativaCiclosCard.module.css',
      'pages/app/analisis/DesgloseCategoriasCard.module.css',
      'pages/app/analisis/EvolucionCiclosCard.module.css',
      'pages/app/analisis/ProyeccionCuotasCard.module.css',
    ]

    for (const rel of popoversUnificados) {
      const css = fs.readFileSync(path.join(SRC_DIR, rel), 'utf-8')
      expect(css, `${rel} debe usar var(--surface-elevated)`).toContain('var(--surface-elevated)')
      expect(css, `${rel} no debe regresar a var(--surface-3)`).not.toContain('var(--surface-3)')
    }

    // Modal base: --surface-modal, --elevation-lg y --elevation-sheet
    const modalCss = fs.readFileSync(
      path.join(SRC_DIR, 'components/ui/Modal/Modal.module.css'),
      'utf-8',
    )
    expect(modalCss).toContain('var(--surface-modal)')
    expect(modalCss).toContain('var(--elevation-lg)')
    expect(modalCss).toContain('var(--elevation-sheet)')

    // Cards en reposo emparejadas en Tanda 3 con --elevation-sm
    const cardsReposoSm = [
      'components/ui/PageSummaryBar/PageSummaryBar.module.css',
      'components/dashboard/AvisosConfianza/AvisosConfianza.module.css',
      'components/ui/EmptyState/EmptyState.module.css',
      'components/ui/ErrorState/ErrorState.module.css',
      'pages/app/analisis/MisInformesTab.module.css',
    ]
    for (const rel of cardsReposoSm) {
      const css = fs.readFileSync(path.join(SRC_DIR, rel), 'utf-8')
      expect(css, `${rel} debe mantener var(--elevation-sm) en reposo`).toContain('var(--elevation-sm)')
    }
  })

  it('EL.5: sincronización documental (cero tokens fantasma en ELEVATION_SYSTEM.md y DISENO_UNIFICADO.md §3 y §4)', () => {
    const elevationDoc = fs.readFileSync(path.join(FRONT_ROOT, 'ELEVATION_SYSTEM.md'), 'utf-8')
    const disenoDoc = fs.readFileSync(path.join(FRONT_ROOT, 'DISENO_UNIFICADO.md'), 'utf-8')

    // Extraer secciones §3 y §4 de DISENO_UNIFICADO.md
    const idx3 = disenoDoc.indexOf('## 3. Sombras')
    const idx5 = disenoDoc.indexOf('## 5. Selector')
    expect(idx3).toBeGreaterThan(-1)
    expect(idx5).toBeGreaterThan(idx3)
    const seccion3y4 = disenoDoc.slice(idx3, idx5)

    const tokensFantasma = [
      '--drop-shadow-lg',
      '--z-fixed',
      '--z-tooltip',
      '--z-overlay',
      '--z-base',
      '--elevation-reach-md',
    ]

    for (const fantasma of tokensFantasma) {
      const re = new RegExp(`${fantasma.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-zA-Z0-9_-])`)
      expect(elevationDoc, `ELEVATION_SYSTEM.md menciona token fantasma ${fantasma}`).not.toMatch(re)
      expect(seccion3y4, `DISENO_UNIFICADO.md §3-§4 menciona token fantasma ${fantasma}`).not.toMatch(re)
    }

    // Todos los --elevation-*, --drop-shadow-* y --z-* citados en §3 y §4 existen en disco
    const { lightProps } = extraerBloquesElevation(elevationCss)
    const tokensDefinidosElevation = new Set(Object.keys(lightProps))
    const zDefinidos = new Set(
      [...tokensCss.matchAll(/(--z-[a-z0-9-]+)\s*:/g)].map((m) => m[1]),
    )

    for (const m of seccion3y4.matchAll(/(--(?:elevation|drop-shadow)-[a-z0-9-]+)(?![a-zA-Z0-9_-])/g)) {
      expect(
        tokensDefinidosElevation.has(m[1]),
        `DISENO_UNIFICADO.md §3-§4 cita ${m[1]} que no existe en elevation.css`,
      ).toBe(true)
    }
    for (const m of seccion3y4.matchAll(/(--z-[a-z0-9-]+)(?![a-zA-Z0-9_-])/g)) {
      if (m[1] === '--z-') continue
      expect(
        zDefinidos.has(m[1]),
        `DISENO_UNIFICADO.md §3-§4 cita ${m[1]} que no existe en tokens.css`,
      ).toBe(true)
    }
  })

  it('EL.6: pruebas negativas sintéticas de los candados B-01 a B-09 (anti-regresión real)', async () => {
    const shadowMod = await importarAuditSombras()
    const rulesMod = await importarAuditReglas()
    const registry = shadowMod.loadTokenRegistry(SRC_DIR)

    // B-02 (+ P2-10): lista blanca de sombras Tailwind vacía
    expect(shadowMod.ALLOWED_TAILWIND_SHADOWS.size).toBe(0)

    // B-01: rechaza <feDropShadow> con floodColor / floodOpacity literales
    const b01 = shadowMod.scanScriptContent(
      'components/demo/BadChart.tsx',
      `export const BadChart = () => (
        <svg><defs><filter id="f">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#000000" floodOpacity="0.35" />
        </filter></defs></svg>
      )`,
      true,
      registry,
    )
    expect(b01.findings.some((f) => f.category === 'svg-feDropShadow')).toBe(true)

    // B-02: rechaza className="shadow-md" y className="drop-shadow-sm"
    const b02 = shadowMod.scanScriptContent(
      'components/demo/BadTailwind.tsx',
      `export const BadTailwind = () => (
        <div className="shadow-md">
          <span className="drop-shadow-sm" />
        </div>
      )`,
      true,
      registry,
    )
    expect(b02.findings.filter((f) => f.category === 'tailwind-shadow').length).toBeGreaterThanOrEqual(2)

    // B-03: rechaza tokens fantasma var(--elevation-2xl) y var(--drop-shadow-lg)
    const b03 = shadowMod.scanCssContent(
      'components/demo/BadTokens.module.css',
      `.card { box-shadow: var(--elevation-2xl); }
       .icon { filter: var(--drop-shadow-lg); }`,
      registry,
    )
    expect(b03.findings.some((f) => f.category === 'box-shadow')).toBe(true)
    expect(b03.findings.some((f) => f.category === 'drop-shadow-token')).toBe(true)

    // B-04: rechaza elevation.css sintético sin paridad dark, con rgba(0, 0, 0, 0.5) o no monotónico
    const b04Bad = shadowMod.auditElevationTokenFile(`
      :root {
        --shadow-color-rgb: 13, 25, 45;
        --elevation-xs: 0 1px 2px rgba(0, 0, 0, 0.5);
        --elevation-sm: 0 2px 16px rgba(var(--shadow-color-rgb), 0.12);
        --elevation-md: 0 6px 8px rgba(var(--shadow-color-rgb), 0.09);
        --elevation-lg: 0 14px 32px rgba(var(--shadow-color-rgb), 0.12);
        --elevation-xl: 0 22px 44px rgba(var(--shadow-color-rgb), 0.15);
        --drop-shadow-xs: drop-shadow(0 1px 2px rgba(var(--shadow-color-rgb), 0.07));
        --drop-shadow-sm: drop-shadow(0 2px 6px rgba(var(--shadow-color-rgb), 0.10));
        --drop-shadow-md: drop-shadow(0 4px 12px rgba(var(--shadow-color-rgb), 0.14));
      }
      .dark {
        --shadow-color-rgb: 2, 4, 10;
        --elevation-xs: 0 1px 4px rgba(var(--shadow-color-rgb), 0.16);
      }
    `)
    expect(b04Bad.length).toBeGreaterThan(0)
    expect(b04Bad.some((f) => f.val.includes('paridad Dark Mode'))).toBe(true)
    expect(b04Bad.some((f) => f.val.includes('rgba(0, 0, 0'))).toBe(true)
    expect(b04Bad.some((f) => f.val.includes('no monotónico'))).toBe(true)

    // B-05: rechaza boxShadow multilínea literal en JSX/TSX
    const b05 = shadowMod.scanScriptContent(
      'components/demo/BadMultiline.tsx',
      `export const BadMultiline = () => (
        <div
          style={{
            boxShadow:
              '0 4px 12px rgba(0,0,0,0.2)',
          }}
        />
      )`,
      true,
      registry,
    )
    expect(b05.findings.some((f) => f.category === 'boxShadow-inline')).toBe(true)

    // B-06 (R04): rechaza combinación híbrida capa por capa
    const b06 = rulesMod.auditCssFile(
      'BadR04.module.css',
      'components/demo/BadR04.module.css',
      `.hybrid { box-shadow: var(--elevation-sm), 0 0 20px red; }`,
    )
    expect(b06.R04).toBeGreaterThan(0)

    // B-07 (R01): rechaza z-index: -1 en CSS y zIndex={100} en TSX
    const b07Css = rulesMod.auditCssFile(
      'BadR01.module.css',
      'components/demo/BadR01.module.css',
      `.neg { z-index: -1; }`,
    )
    expect(b07Css.R01).toBeGreaterThan(0)

    const b07Tsx = rulesMod.auditTsxFile(
      'BadR01.tsx',
      'components/demo/BadR01.tsx',
      `export const BadR01 = () => <div zIndex={100} style={{ zIndex: -1 }} />`,
    )
    expect(b07Tsx.R01).toBe(2)

    // B-08 (R21): rechaza recorte de tokens ampliados (--elevation-sheet / --elevation-xs) por overflow: hidden sin padding
    const b08 = rulesMod.auditCssFile(
      'BadR21.module.css',
      'components/demo/BadR21.module.css',
      `.wrap { overflow: hidden; }
       .wrap > .item { box-shadow: var(--elevation-sheet); }`,
    )
    expect(b08.R21).toBeGreaterThan(0)

    // B-09 (R05): rechaza -webkit-box-shadow !important y filter: var(--drop-shadow-sm) !important
    const b09 = rulesMod.auditCssFile(
      'BadR05.module.css',
      'components/demo/BadR05.module.css',
      `.a { -webkit-box-shadow: var(--elevation-sm) !important; }
       .b { filter: var(--drop-shadow-sm) !important; }`,
    )
    expect(b09.R05).toBe(2)
  })
})
