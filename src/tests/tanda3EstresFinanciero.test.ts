import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { formatMonto, formatMontoCorto } from '@/utils/format'
import { elegirFormatoMonto } from '@/utils/montoFit'

const SRC_DIR = path.resolve(__dirname, '..')

function leer(relPath: string): string {
  return fs.readFileSync(path.join(SRC_DIR, relPath), 'utf-8')
}

function stripCssComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
}

function walkCssFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist') continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      walkCssFiles(full, acc)
    } else if (entry.name.endsWith('.css')) {
      acc.push(full)
    }
  }
  return acc.sort()
}

describe('Fase RE-04 Tanda 3 — Estrés financiero 7+ dígitos en 320px, tabular-nums y cadena flex min-width: 0', () => {
  it('T3.1: montos extremos de 7–9 dígitos formatean completo y corto sin perder signo ni moneda y MontoFit elige corto si no entran', () => {
    const positivoCompleto = formatMonto(99999999.99, 'ARS')
    const positivoCorto = formatMontoCorto(99999999.99, 'ARS')
    const negativoCompleto = formatMonto(-12345678.9, 'ARS')
    const negativoCorto = formatMontoCorto(-12345678.9, 'ARS')

    expect(positivoCompleto).toContain('$')
    expect(positivoCorto).toContain('M')
    expect(negativoCompleto).toContain('-')
    expect(negativoCorto).toMatch(/^-\$/)

    expect(elegirFormatoMonto(120, 180)).toBe('corto')
    expect(elegirFormatoMonto(200, 180)).toBe('completo')
  })

  it('T3.2 (B4-07): TransaccionRow y MovimientoRow integran MontoFit y eliminan min-width: max-content de .amountArea', () => {
    for (const nombre of ['TransaccionRow', 'MovimientoRow']) {
      const tsx = leer(`components/transacciones/${nombre}.tsx`)
      const css = stripCssComments(leer(`components/transacciones/${nombre}.module.css`))

      expect(tsx, `${nombre}.tsx debe usar MontoFit`).toContain('<MontoFit')
      expect(tsx, `${nombre}.tsx debe usar formatMontoCorto`).toContain('formatMontoCorto')

      const amountAreaBlock = css.match(/\.amountArea\s*\{([^}]*)\}/)?.[1] ?? ''
      expect(amountAreaBlock, `${nombre} .amountArea no debe usar min-width: max-content`).not.toMatch(
        /min-width\s*:\s*max-content/i,
      )
      expect(amountAreaBlock, `${nombre} .amountArea debe declarar min-width: 0`).toMatch(
        /min-width\s*:\s*0\b/i,
      )
      expect(css, `${nombre} debe acotar .amountArea en móvil`).toMatch(
        /\.amountArea\s*\{[^}]*max-width\s*:\s*45%/i,
      )
    }
  })

  it('T3.3 (B4-08): GoalCard, BudgetCard, SuscripcionCard y FacturaPanel integran MontoFit y tabular-nums', () => {
    const targets = [
      ['components/goals/GoalCard.tsx', 'components/goals/GoalCard.module.css'],
      ['pages/app/presupuestos/BudgetCard.tsx', 'pages/app/presupuestos/BudgetCard.module.css'],
      ['components/suscripciones/SuscripcionCard.tsx', 'components/suscripciones/SuscripcionCard.module.css'],
      ['components/facturas/FacturaPanel.tsx', 'components/facturas/FacturaPanel.module.css'],
    ] as const

    for (const [tsxRel, cssRel] of targets) {
      const tsx = leer(tsxRel)
      const css = stripCssComments(leer(cssRel))
      expect(tsx, `${tsxRel} debe usar MontoFit`).toContain('<MontoFit')
      expect(css, `${cssRel} debe declarar font-variant-numeric: tabular-nums`).toMatch(
        /font-variant-numeric\s*:\s*tabular-nums/i,
      )
      expect(css, `${cssRel} debe declarar min-width: 0`).toMatch(/min-width\s*:\s*0\b/i)
    }
  })

  it('T3.4 (B4-14): ConversacionesCard .mobileConvWho tiene trío ellipsis funcional, min-width: 0 y title accesible', () => {
    const tsx = leer('pages/admin/whatsapp/ConversacionesCard.tsx')
    const css = stripCssComments(leer('pages/admin/whatsapp/ConversacionesCard.module.css'))

    const block = css.match(/\.mobileConvWho\s*\{([^}]*)\}/)?.[1] ?? ''
    expect(block).toMatch(/overflow\s*:\s*hidden/i)
    expect(block).toMatch(/white-space\s*:\s*nowrap/i)
    expect(block).toMatch(/text-overflow\s*:\s*ellipsis/i)
    expect(block).toMatch(/min-width\s*:\s*0\b/i)
    expect(block).not.toMatch(/display\s*:\s*(inline-)?flex/i)
    expect(tsx).toMatch(/mobileConvWho[^>]*title=/)
  })

  it('T3.5 (B4-18): todos los selectores montoHeroField / montoHeroAmountDisplay declaran tabular-nums', () => {
    const checks = [
      ['components/ui/MontoInput/MontoInput.module.css', /\.montoHeroField\s*\{([^}]*)\}/],
      ['components/tarjetas/PagarResumenModal.module.css', /\.montoHeroAmountDisplay\s*\{([^}]*)\}/],
      ['components/transacciones/TransaccionModal.parte1.css', /\.montoHeroField\s*\{([^}]*)\}/],
      ['components/transacciones/TransaccionModal.parte3.css', /\.montoHeroField\s*\{([^}]*)\}/],
      ['components/billeteras/BankPickerModal.parte1.css', /\.montoHeroField\s*\{([^}]*)\}/],
      ['components/suscripciones/SuscripcionModal.module.css', /\.montoHeroField\s*\{([^}]*)\}/],
    ] as const

    for (const [cssRel, regex] of checks) {
      const css = stripCssComments(leer(cssRel))
      const block = css.match(regex)?.[1] ?? ''
      expect(block, `${cssRel} debe incluir font-variant-numeric: tabular-nums`).toMatch(
        /font-variant-numeric\s*:\s*tabular-nums/i,
      )
    }
  })

  it('T3.6 (B4-22A): las 14 vistas adicionales integran MontoFit y tabular-nums', () => {
    const tsxConMontoFit = [
      'pages/app/dashboard/DashboardPage.tsx',
      'pages/app/suscripciones/SuscripcionesPage.tsx',
      'components/tools/ParametersSummaryBar.tsx',
      'components/tarjetas/TarjetaSummary.tsx',
      'components/tarjetas/PagarResumenModal.tsx',
      'components/presupuestos/PresupuestoDetailModal.tsx',
      'pages/app/presupuestos/BudgetHistoryModal.tsx',
      'components/goals/GoalDetailModal.tsx',
      'components/goals/GoalContributionModal.tsx',
      'pages/app/metas/GoalsBarChart.tsx',
      'pages/app/presupuestos/BudgetBarChart.tsx',
      'components/billeteras/ActualizarSaldoModal.tsx',
      'pages/app/analisis/ProyeccionCuotasCard.tsx',
      'pages/app/analisis/DesgloseCategoriasCard.tsx',
    ]

    for (const rel of tsxConMontoFit) {
      expect(leer(rel), `${rel} debe integrar MontoFit`).toContain('MontoFit')
    }

    const cssConTabularNums = [
      'pages/app/dashboard/DashboardPage.parte2.css',
      'pages/app/suscripciones/SuscripcionesPage.module.css',
      'components/tools/ToolsComponents.module.css',
      'components/tools/ToolsComponents.parte1.css',
      'components/tools/ToolsComponents.parte2.css',
      'components/tools/Conveniencia.module.css',
      'components/tools/importacion/ImportacionResumenSection.module.css',
      'components/tools/importacion/TablaPreviewImportacion.module.css',
      'components/tarjetas/TarjetaSummary.module.css',
      'components/tarjetas/PagarResumenModal.module.css',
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
      const css = stripCssComments(leer(rel))
      expect(css, `${rel} debe declarar tabular-nums`).toMatch(
        /font-variant-numeric\s*:\s*tabular-nums/i,
      )
    }
  })

  it('T3.7 (B4-22B): ningún selector CSS en src/ mezcla display: flex con text-overflow: ellipsis ni omite white-space: nowrap o min-width: 0', () => {
    const cssFiles = walkCssFiles(SRC_DIR)
    const violaciones: string[] = []

    for (const abs of cssFiles) {
      const rel = path.relative(SRC_DIR, abs).replace(/\\/g, '/')
      if (/BalanceCard|SegmentedControl/.test(rel)) continue

      const clean = stripCssComments(fs.readFileSync(abs, 'utf-8'))
      const re = /([^{}@]+)\{([^{}]*text-overflow\s*:\s*ellipsis[^{}]*)\}/g
      let m: RegExpExecArray | null
      while ((m = re.exec(clean)) !== null) {
        const selector = m[1].replace(/\s+/g, ' ').trim()
        const body = m[2]
        // Modificador de MontoFit que hereda overflow, nowrap y min-width: 0 de .contenedor
        if (rel === 'components/ui/MontoFit/MontoFit.module.css' && selector === '.cortoFallback') {
          continue
        }

        if (/display\s*:\s*(inline-)?flex\b/i.test(body)) {
          violaciones.push(`${rel} [${selector}]: mezcla display: flex con text-overflow: ellipsis`)
        }
        if (!/overflow\s*:\s*(hidden|clip)\b/i.test(body)) {
          violaciones.push(`${rel} [${selector}]: falta overflow: hidden`)
        }
        if (!/white-space\s*:\s*nowrap\b/i.test(body) && !/line-clamp\b/i.test(body)) {
          violaciones.push(`${rel} [${selector}]: falta white-space: nowrap`)
        }
        if (!/min-width\s*:\s*0\b/i.test(body)) {
          violaciones.push(`${rel} [${selector}]: falta min-width: 0`)
        }
      }
    }

    expect(violaciones).toEqual([])
  })
})
