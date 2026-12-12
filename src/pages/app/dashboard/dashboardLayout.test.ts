import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

describe('DashboardPage topRow y BalanceCard layout consistente entre usuarios', () => {
  const rootDir = process.cwd()
  const parte1Path = path.resolve(rootDir, 'src/pages/app/dashboard/DashboardPage.parte1.css')
  const parte2Path = path.resolve(rootDir, 'src/pages/app/dashboard/DashboardPage.parte2.css')
  const parte3Path = path.resolve(rootDir, 'src/pages/app/dashboard/DashboardPage.parte3.css')
  const balanceCssPath = path.resolve(rootDir, 'src/components/dashboard/BalanceCard/BalanceCard.module.css')

  it('permite que BalanceCard determine el alto de .topRow sin recortar .trendsBar en usuarios con dólar', () => {
    const css = fs.readFileSync(parte1Path, 'utf-8')

    expect(css).toContain('grid-template-rows: minmax(230px, auto)')
    expect(css).not.toMatch(/\.topRowCompact\s*\{[^}]*max-height:\s*230px/)
    expect(css).not.toMatch(/\.topRowExpanded\s*\{[^}]*max-height:\s*425px/)

    const balanceOverrideMatch = css.match(/\.topRowCompact\s+\.balanceCardTopRow,\s*\.topRowExpanded\s+\.balanceCardTopRow\s*\{([^}]+)\}/)
    expect(balanceOverrideMatch).not.toBeNull()
    const balanceRules = balanceOverrideMatch![1]
    expect(balanceRules).toContain('height: auto')
    expect(balanceRules).toContain('min-height: 100%')
    expect(balanceRules).toContain('max-height: none')
    expect(balanceRules).not.toMatch(/transition:[^;]*\bheight\b/)
  })

  it('mantiene diseño intermedio de tablet y altura natural en tarjetas adyacentes sin recorte silencioso', () => {
    const css = fs.readFileSync(parte1Path, 'utf-8')

    // Tablet 2 columnas con BalanceCard ocupando todo el ancho arriba
    expect(css).toMatch(/@media\s*\(min-width:\s*768px\)\s*and\s*\(max-width:\s*1023\.98px\)\s*\{[\s\S]*?\.topRow\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/)
    expect(css).toContain('grid-column: 1 / -1')

    // Desktop garantiza mínimo 320px a BalanceCard y altura natural sin contain: size
    expect(css).toContain('grid-template-columns: minmax(320px, 1.15fr) repeat(2, minmax(0, 1fr))')
    const cardsMatch = css.match(/\.topRowCompact\s+\.card,\s*\.topRowExpanded\s+\.card\s*\{([^}]+)\}/)
    expect(cardsMatch).not.toBeNull()
    const cardRules = cardsMatch![1]
    expect(cardRules).not.toContain('contain: size')
    expect(cardRules).not.toContain('overflow: hidden')
    expect(cardRules).toContain('height: auto')
    expect(cardRules).toContain('min-height: 0')

    const contentMatch = css.match(/\.topRowCompact\s+\.chartCardContent[\s\S]*?\.topRowExpanded\s+\.cardContent\s*\{([^}]+)\}/)
    expect(contentMatch).not.toBeNull()
    expect(contentMatch![1]).not.toContain('overflow: hidden')
    expect(contentMatch![1]).toContain('min-height: 0')
    expect(contentMatch![1]).toContain('flex: 1')

    expect(css).toMatch(/\.cardHeader\s*\{[^}]*flex-shrink:\s*0/)
    expect(css).toMatch(/\.cardHeaderWithToggle\s*\{[^}]*flex-shrink:\s*0/)
  })

  it('mantiene compactación interna de .saldosHero y .trendsBar al pie en BalanceCard', () => {
    const balanceCss = fs.readFileSync(balanceCssPath, 'utf-8')
    const heroMatch = balanceCss.match(/\.saldosHero\s*\{([^}]+)\}/)
    expect(heroMatch).not.toBeNull()
    expect(heroMatch![1]).toContain('justify-content: flex-start')
    expect(heroMatch![1]).not.toContain('space-between')

    const trendsMatch = balanceCss.match(/\.trendsBar\s*\{([^}]+)\}/)
    expect(trendsMatch).not.toBeNull()
    expect(trendsMatch![1]).toContain('margin-top: auto')
  })

  it('garantiza min-width: 0 y flex-shrink en cabeceras/barras para evitar desbordes horizontales', () => {
    const parte2 = fs.readFileSync(parte2Path, 'utf-8')
    const parte3 = fs.readFileSync(parte3Path, 'utf-8')

    expect(parte2).toMatch(/\.barContent\s*\{[^}]*min-width:\s*0/)
    expect(parte2).toMatch(/\.barAmount\s*\{[^}]*flex-shrink:\s*0/)
    expect(parte3).toMatch(/\.cardTitleContainer\s*\{[^}]*min-width:\s*0/)
  })

  it('ubica PerfilFinancieroCard y FinDeMesCard juntos en .insightsRow y Últimos movimientos debajo a ancho completo', () => {
    const tsxPath = path.resolve(rootDir, 'src/pages/app/dashboard/DashboardPage.tsx')
    const tsx = fs.readFileSync(tsxPath, 'utf-8')
    const parte1 = fs.readFileSync(parte1Path, 'utf-8')

    const idxInsights = tsx.indexOf('className={styles.insightsRow}')
    const idxPerfil = tsx.indexOf('<PerfilFinancieroCard')
    const idxFinDeMes = tsx.indexOf('<FinDeMesCard')
    const idxBottomRow = tsx.indexOf('className={styles.bottomRow}')
    const idxUltimos = tsx.indexOf('Últimos movimientos')

    expect(idxInsights).toBeGreaterThan(-1)
    expect(idxPerfil).toBeGreaterThan(idxInsights)
    expect(idxFinDeMes).toBeGreaterThan(idxPerfil)
    expect(idxBottomRow).toBeGreaterThan(idxFinDeMes)
    expect(idxUltimos).toBeGreaterThan(idxBottomRow)

    expect(parte1).toMatch(/\.insightsRow\s*\{[^}]*display:\s*grid/)
    expect(parte1).toMatch(/\.insightsRow:empty\s*\{[^}]*display:\s*none/)
    expect(parte1).toMatch(/@media\s*\(min-width:\s*1024px\)\s*\{[\s\S]*?\.insightsRow\s*\{[^}]*grid-auto-flow:\s*column[^}]*grid-auto-columns:\s*minmax\(0,\s*1fr\)[^}]*align-items:\s*start/)
    expect(parte1).not.toContain('.bottomRowSingle')
  })

  it('integra saludo, BalanceCard y avisos en un hero inmersivo full-bleed solo en celular sin tocar BalanceCard', () => {
    const tsxPath = path.resolve(rootDir, 'src/pages/app/dashboard/DashboardPage.tsx')
    const tsx = fs.readFileSync(tsxPath, 'utf-8')
    const parte1 = fs.readFileSync(parte1Path, 'utf-8')

    expect(tsx).toContain('useViewport()')
    expect(tsx).toContain('styles.mobileHero')
    expect(tsx).toContain('styles.balanceCardInHero')
    expect(tsx).toContain('variant="hero"')

    // El hero sangra hasta safe-area superior y laterales respetando el despeje móvil
    expect(parte1).toContain('margin-top: calc(-1 * (var(--mobile-top-clearance, 48px) + env(safe-area-inset-top, 0px)))')
    expect(parte1).toContain('padding-top: calc(env(safe-area-inset-top, 0px) + var(--mobile-top-clearance, 48px))')
    expect(parte1).toContain('border-radius: 0 0 28px 28px')
  })
})

