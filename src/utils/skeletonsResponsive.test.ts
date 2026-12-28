import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

describe('Skeletons responsive y mirroring (fase_g3_skeletons_responsive)', () => {
  const rootDir = process.cwd()

  it('Skeleton.module.css define guardrail universal en .skeleton (max-width: 100% y box-sizing: border-box)', () => {
    const cssPath = path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.module.css')
    const content = fs.readFileSync(cssPath, 'utf-8')

    // Extraer bloque .skeleton
    const skeletonBlockMatch = content.match(/\.skeleton\s*\{([^}]+)\}/)
    expect(skeletonBlockMatch).not.toBeNull()
    const skeletonRules = skeletonBlockMatch![1]
    expect(skeletonRules).toContain('max-width: 100%')
    expect(skeletonRules).toContain('box-sizing: border-box')
  })

  it('GruposCuotasSkeleton monta cuotasMetricsBar solo en >= 768px con useViewport y usa minmax(0, 1fr) para evitar desbordes', () => {
    const cssPath = path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.module.css')
    const content = fs.readFileSync(cssPath, 'utf-8')
    const tsxPath = path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.tsx')
    const tsx = fs.readFileSync(tsxPath, 'utf-8')

    // cuotasMetricsBar se monta condicionalmente con !esCelular y usa display: grid + repeat(3, minmax(0, 1fr))
    expect(tsx).toMatch(/!esCelular\s*&&\s*\(\s*<div className=\{styles\.cuotasMetricsBar\}>/)
    const cuotasBlock = content.match(/\.cuotasMetricsBar\s*\{([^}]+)\}/)
    expect(cuotasBlock).not.toBeNull()
    expect(cuotasBlock![1]).toContain('display: grid')
    expect(cuotasBlock![1]).toContain('grid-template-columns: repeat(3, minmax(0, 1fr))')
  })

  it('Skeleton.module.css define min-width: 0 y overflow: hidden en cuotasMetricItem', () => {
    const cssPath = path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.module.css')
    const content = fs.readFileSync(cssPath, 'utf-8')

    const itemBlock = content.match(/\.cuotasMetricItem\s*\{([^}]+)\}/)
    expect(itemBlock).not.toBeNull()
    expect(itemBlock![1]).toContain('min-width: 0')
    expect(itemBlock![1]).toContain('overflow: hidden')
  })

  it('Skeleton.module.css no contiene anchos fijos rígidos en px mayores a 100px', () => {
    const cssPath = path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.module.css')
    const content = fs.readFileSync(cssPath, 'utf-8')

    const fixedWidthRegex = /(?:^|[^-])\bwidth:\s*(\d+)px/g
    const matches: { full: string; px: number }[] = []
    let match
    while ((match = fixedWidthRegex.exec(content)) !== null) {
      const px = parseInt(match[1], 10)
      if (px > 100) {
        matches.push({ full: match[0], px })
      }
    }

    expect(matches).toHaveLength(0)
  })

  it('Skeleton.module.css define clases para mirroring de las tarjetas principales', () => {
    const cssPath = path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.module.css')
    const content = fs.readFileSync(cssPath, 'utf-8')

    expect(content).toContain('.balanceCardSkeleton')
    expect(content).toContain('.dashboardListSkeleton')
    expect(content).toContain('.wizardSkeletonWrapper')
    expect(content).toContain('.comerciosSkeletonWrapper')
    expect(content).toContain('.seguridadSkeletonWrapper')
  })

  it('Skeleton.tsx exporta todos los componentes de skeleton estructurados', () => {
    const tsxPath = path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.tsx')
    const content = fs.readFileSync(tsxPath, 'utf-8')

    expect(content).toContain('export const Skeleton')
    expect(content).toContain('export const BalanceCardSkeleton')
    expect(content).toContain('export const DashboardListSkeleton')
    expect(content).toContain('export const ConvenienciaWizardSkeleton')
    expect(content).toContain('export const ComerciosRecordadosSkeleton')
    expect(content).toContain('export const PerfilSeguridadSkeleton')
  })

  it('ComerciosRecordados.tsx utiliza ComerciosRecordadosSkeleton en lugar de texto plano', () => {
    const filePath = path.resolve(rootDir, 'src/pages/app/perfil/components/ComerciosRecordados.tsx')
    const content = fs.readFileSync(filePath, 'utf-8')

    expect(content).toContain('<ComerciosRecordadosSkeleton')
    expect(content).not.toContain('<span>Cargando...</span>')
  })

  it('DashboardPage.tsx utiliza BalanceCardSkeleton y DashboardListSkeleton', () => {
    const filePath = path.resolve(rootDir, 'src/pages/app/dashboard/DashboardPage.tsx')
    const content = fs.readFileSync(filePath, 'utf-8')

    expect(content).toContain('BalanceCardSkeleton')
    expect(content).toContain('DashboardListSkeleton')
    expect(content).not.toContain('const BalanceSkeleton =')
    expect(content).not.toContain('const ListSkeleton =')
  })

  it('BilleterasPage.tsx utiliza CardsGridSkeleton en lugar de SkeletonGrid ad-hoc', () => {
    const filePath = path.resolve(rootDir, 'src/pages/app/billeteras/BilleterasPage.tsx')
    const content = fs.readFileSync(filePath, 'utf-8')

    expect(content).toContain('CardsGridSkeleton')
    expect(content).not.toContain('const SkeletonGrid =')
  })

  it('ToolsPage.tsx utiliza ConvenienciaWizardSkeleton durante ipcLoading', () => {
    const filePath = path.resolve(rootDir, 'src/pages/app/tools/ToolsPage.tsx')
    const content = fs.readFileSync(filePath, 'utf-8')

    expect(content).toContain('ConvenienciaWizardSkeleton')
  })

  it('TabSeguridad.tsx expone estado skeleton cuando loadingMetodos es true', () => {
    const filePath = path.resolve(rootDir, 'src/pages/app/perfil/components/TabSeguridad.tsx')
    const content = fs.readFileSync(filePath, 'utf-8')

    expect(content).toContain('loadingMetodos')
    expect(content).toContain('PerfilSeguridadSkeleton')
  })

  it('TransaccionesPage.tsx y VinculacionWhatsAppCard.tsx usan anchos responsivos y relativos', () => {
    const txPath = path.resolve(rootDir, 'src/pages/app/transacciones/TransaccionesPage.tsx')
    const txContent = fs.readFileSync(txPath, 'utf-8')
    expect(txContent).not.toMatch(/<Skeleton\s+variant="text"\s+width=\{110\}/)

    const wppPath = path.resolve(rootDir, 'src/components/whatsapp/VinculacionWhatsAppCard.tsx')
    const wppContent = fs.readFileSync(wppPath, 'utf-8')
    expect(wppContent).not.toMatch(/<Skeleton\s+variant="text"\s+width=\{220\}/)
    expect(wppContent).not.toMatch(/<Skeleton\s+variant="rounded"\s+width=\{200\}/)
  })

  it('Skeleton.module.css y Skeleton.tsx previenen desbordes en Presupuestos y PerfilSeguridad', () => {
    const cssPath = path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.module.css')
    const cssContent = fs.readFileSync(cssPath, 'utf-8')
    expect(cssContent).toContain('.seguridadGridSkeleton')
    expect(cssContent).toContain('.seguridadCardSkeleton')
    expect(cssContent).toContain('.seguridadRowSkeleton')

    const tsxPath = path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.tsx')
    const tsxContent = fs.readFileSync(tsxPath, 'utf-8')
    // No debe haber anidamiento redundante de presupuestosWrapper
    expect(tsxContent).not.toContain('<div className={styles.presupuestosWrapper}>\n        {Array.from({ length: count })')
    expect(tsxContent).not.toContain('<div className={styles.presupuestosWrapper}>\r\n        {Array.from({ length: count })')
    // PerfilSeguridadSkeleton debe renderizar la grilla responsive
    expect(tsxContent).toContain('styles.seguridadGridSkeleton')
  })

  it('Banners y botones de remocion/cierre en toda la app definen contencion y redondez 50%', () => {
    // Importacion de resumen usa IconButton circular (border-radius: 50%) para quitar archivo
    const uploadTsx = fs.readFileSync(path.resolve(rootDir, 'src/components/tools/importacion/UploadPdfResumen.tsx'), 'utf-8')
    const iconBtnCss = fs.readFileSync(path.resolve(rootDir, 'src/components/ui/IconButton/IconButton.module.css'), 'utf-8')
    expect(uploadTsx).toContain('<IconButton')
    expect(uploadTsx).toContain('aria-label="Quitar archivo"')
    expect(iconBtnCss).toMatch(/\.iconBtn\s*\{[^}]*border-radius:\s*50%/)

    // Banners en transacciones, presupuestos y tarjetas definen box-sizing: border-box
    const txCss = fs.readFileSync(path.resolve(rootDir, 'src/pages/app/transacciones/TransaccionesPage.module.css'), 'utf-8')
    expect(txCss).toMatch(/\.pendientesBanner\s*\{[^}]*box-sizing:\s*border-box/)

    const cardCss = fs.readFileSync(path.resolve(rootDir, 'src/components/tarjetas/TarjetaSummary.module.css'), 'utf-8')
    expect(cardCss).toMatch(/\.resumenImpagoBanner\s*\{[^}]*box-sizing:\s*border-box/)

    const presupuestosCss = fs.readFileSync(path.resolve(rootDir, 'src/pages/app/presupuestos/PresupuestosPage.module.css'), 'utf-8')
    expect(presupuestosCss).toMatch(/\.suggestionBanner\s*\{[^}]*box-sizing:\s*border-box/)
  })

  it('TabNotificaciones.tsx y PerfilNotificacionesSkeleton implementan grilla responsive y mirroring', () => {
    const tsxPath = path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.tsx')
    const tsxContent = fs.readFileSync(tsxPath, 'utf-8')
    expect(tsxContent).toContain('export const PerfilNotificacionesSkeleton')

    const tabPath = path.resolve(rootDir, 'src/pages/app/perfil/components/TabNotificaciones.tsx')
    const tabContent = fs.readFileSync(tabPath, 'utf-8')
    expect(tabContent).toContain('PerfilNotificacionesSkeleton')
    expect(tabContent).toContain('localStyles.mainGrid')

    const tabCssPath = path.resolve(rootDir, 'src/pages/app/perfil/components/TabNotificaciones.module.css')
    const tabCss = fs.readFileSync(tabCssPath, 'utf-8')
    expect(tabCss).toContain('.mainGrid')
    expect(tabCss).toContain('repeat(2, minmax(0, 1fr))')
  })

  it('CardsGridSkeleton usa 2 columnas en Tablet (768px-1023.98px) y 3 columnas en Desktop (>= 1024px)', () => {
    const cssPath = path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.module.css')
    const content = fs.readFileSync(cssPath, 'utf-8')

    const tabletBlock = content.match(/@media\s*\(min-width:\s*768px\)\s*and\s*\(max-width:\s*1023\.98px\)\s*\{([\s\S]*?)\n\}/)
    expect(tabletBlock).not.toBeNull()
    expect(tabletBlock![1]).toContain('.cardsGrid')
    expect(tabletBlock![1]).toContain('repeat(2, minmax(0, 1fr))')

    const desktopBlock = content.match(/@media\s*\(min-width:\s*1024px\)\s*\{([\s\S]*?)\n\}/)
    expect(desktopBlock).not.toBeNull()
    expect(desktopBlock![1]).toContain('.cardsGrid')
    expect(desktopBlock![1]).toContain('repeat(3, minmax(0, 1fr))')
  })

  it('GoalsSkeleton y PresupuestosSkeleton espejan la vista mobile de gráfico sin renderizar cards desktop', () => {
    const tsxPath = path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.tsx')
    const tsx = fs.readFileSync(tsxPath, 'utf-8')
    const cssPath = path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.module.css')
    const css = fs.readFileSync(cssPath, 'utf-8')

    expect(tsx).toContain('useViewport')
    expect(tsx).toContain('styles.goalsMobileChartSkeleton')
    expect(tsx).toContain('styles.presupuestosMobileChartSkeleton')
    expect(tsx).toContain('export const SummaryBarSkeleton')
    expect(tsx).toContain('export const LoQueSeRepiteSkeleton')

    const goalsGridBlock = css.match(/\.goalsGrid\s*\{([^}]+)\}/)
    expect(goalsGridBlock).not.toBeNull()
    expect(goalsGridBlock![1]).toContain('display: none')
    expect(css).toContain('.presupuestosMobileChartSkeleton')
  })

  it('Skeleton.module.css ilumina el shimmer en Modo Oscuro hacia --surface-3 con paridad dual', () => {
    const cssPath = path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.module.css')
    const css = fs.readFileSync(cssPath, 'utf-8')

    expect(css).toContain(':global([data-theme="dark"]) .skeleton')
    expect(css).toContain(':global(.dark) .skeleton')
    expect(css).toContain(':global([data-theme="dark"]) .cardSkeleton')
    expect(css).toContain(':global(.dark) .cardSkeleton')
    expect(css).toContain(':global([data-theme="dark"]) .billeteraHeroCard')
    expect(css).toContain(':global(.dark) .billeteraHeroCard')
    expect(css).toContain(':global([data-theme="dark"]) .suscripcionCardSkeleton')
    expect(css).toContain(':global(.dark) .suscripcionCardSkeleton')
    expect(css).toContain('var(--surface-3)')
  })

  it('NumerosPrincipales, BilleterasPage, PresupuestosPage y MetasPage usan SummaryBarSkeleton en carga', () => {
    const numPath = path.resolve(rootDir, 'src/pages/app/analisis/NumerosPrincipales.tsx')
    const numContent = fs.readFileSync(numPath, 'utf-8')
    expect(numContent).toContain('<SummaryBarSkeleton')
    expect(numContent).not.toMatch(/if\s*\(\s*loading\s*&&\s*!data\s*\)\s*\{\s*return\s+null\s*\}/)

    const billeteras = fs.readFileSync(path.resolve(rootDir, 'src/pages/app/billeteras/BilleterasPage.tsx'), 'utf-8')
    expect(billeteras).toContain('<SummaryBarSkeleton')

    const presupuestos = fs.readFileSync(path.resolve(rootDir, 'src/pages/app/presupuestos/PresupuestosPage.tsx'), 'utf-8')
    expect(presupuestos).toContain('<SummaryBarSkeleton')

    const metas = fs.readFileSync(path.resolve(rootDir, 'src/pages/app/metas/MetasPage.tsx'), 'utf-8')
    expect(metas).toContain('<SummaryBarSkeleton')
  })

  it('SuscripcionesPage no cae en EmptyState antes de completar la carga inicial', () => {
    const suscPath = path.resolve(rootDir, 'src/pages/app/suscripciones/SuscripcionesPage.tsx')
    const content = fs.readFileSync(suscPath, 'utf-8')

    expect(content).toContain('hasLoaded')
    expect(content).not.toContain('loading && !hasSubscriptions')
    expect(content).toContain('hasLoaded && !loading && !loadError && suscripciones.length === 0')
  })

  it('Los 6 componentes migrados usan ui/Skeleton en lugar de textos planos Cargando... o skeletons ad-hoc', () => {
    const notifTsx = fs.readFileSync(path.resolve(rootDir, 'src/components/notificaciones/NotificacionesDrawer.tsx'), 'utf-8')
    const notifCss = fs.readFileSync(path.resolve(rootDir, 'src/components/notificaciones/NotificacionesDrawer.module.css'), 'utf-8')
    expect(notifTsx).toContain('<Skeleton')
    expect(notifCss).not.toContain('.skeletonCard')

    const presionTsx = fs.readFileSync(path.resolve(rootDir, 'src/components/tarjetas/PresionFuturaCard.tsx'), 'utf-8')
    const presionCss = fs.readFileSync(path.resolve(rootDir, 'src/components/tarjetas/PresionFuturaCard.module.css'), 'utf-8')
    expect(presionTsx).toContain('<PresionFuturaSkeleton')
    expect(presionCss).not.toContain('@keyframes skeletonPulse')

    const informesTsx = fs.readFileSync(path.resolve(rootDir, 'src/pages/app/analisis/MisInformesTab.tsx'), 'utf-8')
    expect(informesTsx).toContain('<CardsGridSkeleton')
    expect(informesTsx).toContain('<InformeVisorSkeleton')
    expect(informesTsx).not.toContain('>Cargando bloques del informe...<')
    expect(informesTsx).not.toContain('>Cargando tus informes...<')

    const desgloseTsx = fs.readFileSync(path.resolve(rootDir, 'src/pages/app/analisis/DesgloseCategoriasCard.tsx'), 'utf-8')
    expect(desgloseTsx).toContain('<Skeleton')
    expect(desgloseTsx).not.toContain('>Cargando movimientos...<')

    const convsTsx = fs.readFileSync(path.resolve(rootDir, 'src/pages/admin/whatsapp/ConversacionesCard.tsx'), 'utf-8')
    expect(convsTsx).toContain('<TableSkeleton')
    expect(convsTsx).not.toContain('Cargando conversaciones...')

    const repiteTsx = fs.readFileSync(path.resolve(rootDir, 'src/pages/app/lo-que-se-repite/LoQueSeRepitePage.tsx'), 'utf-8')
    expect(repiteTsx).toContain('<LoQueSeRepiteSkeleton')
  })

  it('Skeleton.tsx, SkeletonModulos.tsx y SkeletonAdmin.tsx no declaran props JSX width fijos mayores a 100px', () => {
    const archivos = [
      'src/components/ui/Skeleton/Skeleton.tsx',
      'src/components/ui/Skeleton/SkeletonModulos.tsx',
      'src/components/ui/Skeleton/SkeletonAdmin.tsx',
    ]
    const hallazgos: { archivo: string; coincidencia: string; px: number }[] = []
    const regexAnchoFijoJsx = /\bwidth\s*=\s*(?:\{\s*(\d+)\s*\}|["'](\d+)px["'])/g

    for (const rel of archivos) {
      const content = fs.readFileSync(path.resolve(rootDir, rel), 'utf-8')
      let match
      while ((match = regexAnchoFijoJsx.exec(content)) !== null) {
        const px = parseInt(match[1] ?? match[2], 10)
        if (px > 100) {
          hallazgos.push({ archivo: rel, coincidencia: match[0], px })
        }
      }
    }

    expect(hallazgos).toEqual([])
  })

  it('BilleterasPage.tsx pasa overlap a CardsGridSkeleton para espejar el apilado móvil sin CLS', () => {
    const filePath = path.resolve(rootDir, 'src/pages/app/billeteras/BilleterasPage.tsx')
    const content = fs.readFileSync(filePath, 'utf-8')

    expect(content).toMatch(/<CardsGridSkeleton\b[^>]*\boverlap\b/)
  })

  it('BilleteraDetalleSkeleton espeja hero 80px, monta tabs solo en celular y columna secundaria solo en >= 1024px', () => {
    const cssPath = path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.module.css')
    const css = fs.readFileSync(cssPath, 'utf-8')
    const tsxPath = path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.tsx')
    const tsx = fs.readFileSync(tsxPath, 'utf-8')

    const tabletDesktopBlock = css.match(/@media\s*\(min-width:\s*768px\)\s*\{([\s\S]*?)\n\}/)
    expect(tabletDesktopBlock).not.toBeNull()
    expect(tabletDesktopBlock![1]).toMatch(/\.billeteraHeroCard\s*\{[^}]*height:\s*80px/)

    const desktopBlock = css.match(/@media\s*\(min-width:\s*1024px\)\s*\{([\s\S]*?)\n\}/)
    expect(desktopBlock).not.toBeNull()
    expect(desktopBlock![1]).toMatch(/\.billeteraContentGrid\s*\{[^}]*repeat\(2,\s*minmax\(0,\s*1fr\)\)/)

    expect(tsx).toMatch(/esCelular\s*&&\s*\(\s*<div className=\{styles\.billeteraTabsSkeleton\}>/)
    expect(tsx).toMatch(/esEscritorio\s*&&\s*\(\s*<div className=\{styles\.billeteraSecondaryCol\}/)
    expect(css).toMatch(/\.billeteraSecondaryCol\s*\{[^}]*display:\s*flex/)
  })

  it('TransaccionesPage.tsx renderiza SummaryBarSkeleton durante carga inicial para evitar flash de $0', () => {
    const filePath = path.resolve(rootDir, 'src/pages/app/transacciones/TransaccionesPage.tsx')
    const content = fs.readFileSync(filePath, 'utf-8')

    expect(content).toContain('SummaryBarSkeleton')
    expect(content).toMatch(/<SummaryBarSkeleton\b[^>]*mobileVariant="strip"/)
  })

  it('PerfilFinancieroCard.tsx y DashboardPage.tsx usan InsightsCardSkeleton durante carga sin colapso', () => {
    const perfilPath = path.resolve(rootDir, 'src/components/perfil/PerfilFinancieroCard.tsx')
    const perfilContent = fs.readFileSync(perfilPath, 'utf-8')
    expect(perfilContent).toContain('InsightsCardSkeleton')
    expect(perfilContent).toMatch(/if\s*\(\s*loading\s*\)\s*\{\s*return\s*<InsightsCardSkeleton/)
    expect(perfilContent).not.toMatch(/if\s*\(\s*loading\s*\|\|\s*error\s*\)\s*\{\s*return\s+null/)

    const dashPath = path.resolve(rootDir, 'src/pages/app/dashboard/DashboardPage.tsx')
    const dashContent = fs.readFileSync(dashPath, 'utf-8')
    expect(dashContent).toContain('InsightsCardSkeleton')
    expect(dashContent).toMatch(/<InsightsCardSkeleton\s+variant="finDeMes"/)
  })

  it('InsightsCardSkeleton vive en SkeletonModulos.tsx y se re-exporta desde Skeleton y ui', () => {
    const modulosPath = path.resolve(rootDir, 'src/components/ui/Skeleton/SkeletonModulos.tsx')
    const modulos = fs.readFileSync(modulosPath, 'utf-8')
    expect(modulos).toContain('export const InsightsCardSkeleton')

    const skIndex = fs.readFileSync(path.resolve(rootDir, 'src/components/ui/Skeleton/index.ts'), 'utf-8')
    expect(skIndex).toContain('InsightsCardSkeleton')

    const uiIndex = fs.readFileSync(path.resolve(rootDir, 'src/components/ui/index.ts'), 'utf-8')
    expect(uiIndex).toContain('InsightsCardSkeleton')

    const css = fs.readFileSync(path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.module.css'), 'utf-8')
    expect(css).toContain('.insightsCardSkeleton')
    expect(css).toContain(':global([data-theme="dark"]) .insightsCardSkeleton')
    expect(css).toContain(':global(.dark) .insightsCardSkeleton')
  })

  it('BalanceCardSkeleton usa superficie hero oscura tokenizada y DashboardPage aplica contentIn en BalanceCard', () => {
    const css = fs.readFileSync(path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.module.css'), 'utf-8')
    const block = css.match(/\.balanceCardSkeleton\s*\{([^}]+)\}/)
    expect(block).not.toBeNull()
    expect(block![1]).toContain('var(--dashboard-hero-gradient, var(--dashboard-hero-bg))')
    expect(block![1]).toContain('border-radius: var(--radius-modal)')
    expect(block![1]).toContain('box-shadow: var(--elevation-md)')
    expect(css).toContain(':global([data-theme="dark"]) .balanceCardSkeleton')
    expect(css).toContain(':global(.dark) .balanceCardSkeleton')

    const dash = fs.readFileSync(path.resolve(rootDir, 'src/pages/app/dashboard/DashboardPage.tsx'), 'utf-8')
    expect(dash).toMatch(/<BalanceCard[\s\S]*?styles\.contentIn/)
  })

  it('BilleteraDetallePage.tsx usa columns={1} en el skeleton de tarjetas y CardsGridSkeleton define cardsGridSingle', () => {
    const detalle = fs.readFileSync(path.resolve(rootDir, 'src/pages/app/billeteras/BilleteraDetallePage.tsx'), 'utf-8')
    expect(detalle).toMatch(/<CardsGridSkeleton\b[^>]*columns=\{1\}/)

    const tsx = fs.readFileSync(path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.tsx'), 'utf-8')
    expect(tsx).toContain('columns?: 1')
    expect(tsx).toContain('styles.cardsGridSingle')

    const css = fs.readFileSync(path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.module.css'), 'utf-8')
    expect(css).toMatch(/\.cardsGrid\.cardsGridSingle\s*\{[^}]*grid-template-columns:\s*1fr/)
  })

  it('GruposCuotasSkeleton incluye barra de controles y GruposCuotasTab aplica argentumContentIn en .container', () => {
    const tsx = fs.readFileSync(path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.tsx'), 'utf-8')
    expect(tsx).toContain('styles.cuotasControlsSkeleton')

    const css = fs.readFileSync(path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.module.css'), 'utf-8')
    expect(css).toContain('.cuotasControlsSkeleton')

    const cuotasCss = fs.readFileSync(path.resolve(rootDir, 'src/components/transacciones/GruposCuotasTab.parte1.css'), 'utf-8')
    const containerBlock = cuotasCss.match(/\.container\s*\{([^}]+)\}/)
    expect(containerBlock).not.toBeNull()
    expect(containerBlock![1]).toContain('argentumContentIn')
  })

  it('TransferenciasListSkeleton agrupa por día con card contenedora única y avatar dual', () => {
    const tsx = fs.readFileSync(path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.tsx'), 'utf-8')
    expect(tsx).toContain('styles.transferDayHeaderSkeleton')
    expect(tsx).toContain('styles.transferDualAvatarSkeleton')

    const tabCss = fs.readFileSync(path.resolve(rootDir, 'src/components/transferencias/TransferenciasTab.module.css'), 'utf-8')
    expect(tabCss).toContain('argentumContentIn')
  })

  it('SuscripcionesSkeleton usa SummaryBarSkeleton mobileVariant="card", grid minmax(min(300px, 100%), 1fr) y altura 150px', () => {
    const tsx = fs.readFileSync(path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.tsx'), 'utf-8')
    expect(tsx).toMatch(/<SummaryBarSkeleton\s+items=\{3\}\s+mobileVariant="card"\s*\/>/)

    const css = fs.readFileSync(path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.module.css'), 'utf-8')
    expect(css).toMatch(/\.suscripcionesGrid\s*\{[^}]*repeat\(auto-fill,\s*minmax\(min\(300px,\s*100%\),\s*1fr\)\)/)
    expect(css).toMatch(/\.suscripcionCardSkeleton\s*\{[^}]*height:\s*150px/)
  })

  it('TransaccionModalEntrada.tsx muestra Modal con Skeleton cuando cargandoCompra es true en lugar de retornar null', () => {
    const modalEntrada = fs.readFileSync(path.resolve(rootDir, 'src/components/transacciones/TransaccionModalEntrada.tsx'), 'utf-8')
    expect(modalEntrada).not.toMatch(/if\s*\(\s*cargandoCompra\s*\|\|\s*!compraPadre\s*\)\s*\{[\s\S]*?return\s+null/)
    expect(modalEntrada).toMatch(/function CargandoMovimientoModal[\s\S]*?<Modal[\s\S]*?<Skeleton/)
    expect(modalEntrada).toMatch(/if\s*\(\s*cargandoCompra\s*\)\s*\{\s*return <CargandoMovimientoModal/)
    expect(modalEntrada).toMatch(/if\s*\(\s*cargandoPago\s*\)\s*\{\s*return <CargandoMovimientoModal/)
  })

  it('AnalisisPage.tsx usa Skeleton en el subtítulo y ya no renderiza el literal "Cargando..."', () => {
    const analisisPage = fs.readFileSync(path.resolve(rootDir, 'src/pages/app/analisis/AnalisisPage.tsx'), 'utf-8')
    expect(analisisPage).not.toContain('Cargando... · 0 movimientos')
    expect(analisisPage).not.toContain("'Cargando...'")
    expect(analisisPage).toContain('<Skeleton variant="text"')

    const analisisHeader = fs.readFileSync(path.resolve(rootDir, 'src/pages/app/analisis/AnalisisHeader.tsx'), 'utf-8')
    expect(analisisHeader).toContain('subtituloDesktop: ReactNode')
    expect(analisisHeader).toContain('subtituloMobile: ReactNode')
  })

  it('ChartLoadingState.module.css define min-height en .standaloneRoot (260px base y 300px en >= 768px)', () => {
    const css = fs.readFileSync(path.resolve(rootDir, 'src/pages/app/analisis/ChartLoadingState.module.css'), 'utf-8')
    const baseBlock = css.match(/\.standaloneRoot\s*\{([^}]+)\}/)
    expect(baseBlock).not.toBeNull()
    expect(baseBlock![1]).toContain('min-height: 260px')

    const desktopBlock = css.match(/@media\s*\(min-width:\s*768px\)\s*\{([\s\S]*?)\n\}/)
    expect(desktopBlock).not.toBeNull()
    expect(desktopBlock![1]).toMatch(/\.standaloneRoot\s*\{[^}]*min-height:\s*300px/)
  })

  it('FinancialContextBanner.tsx usa styles.contextGrid en su skeleton sin repeat(2, ...) inline y .contextCard entra con argentumContentIn', () => {
    const banner = fs.readFileSync(path.resolve(rootDir, 'src/components/tools/FinancialContextBanner.tsx'), 'utf-8')
    expect(banner).not.toMatch(/gridTemplateColumns:\s*['"]repeat\(2,/)
    const loadingBlock = banner.match(/if\s*\(\s*loading\s*\)\s*\{([\s\S]*?)\n\s+\}/)
    expect(loadingBlock).not.toBeNull()
    expect(loadingBlock![1]).toContain('className={styles.contextGrid}')

    const toolsCss = fs.readFileSync(path.resolve(rootDir, 'src/components/tools/ToolsComponents.parte2.css'), 'utf-8')
    const cardBlock = toolsCss.match(/\.contextCard\s*\{([^}]+)\}/)
    expect(cardBlock).not.toBeNull()
    expect(cardBlock![1]).toContain('argentumContentIn')
  })

  it('TabSeguridad.tsx chequea loadingMetodos contra !metodosLogin (no !usuario) y aplica argentumContentIn', () => {
    const tab = fs.readFileSync(path.resolve(rootDir, 'src/pages/app/perfil/components/TabSeguridad.tsx'), 'utf-8')
    expect(tab).not.toMatch(/if\s*\(\s*loadingMetodos\s*&&\s*!usuario\s*\)/)
    expect(tab).toMatch(/if\s*\(\s*loadingMetodos\s*&&\s*!metodos/)

    const tabCss = fs.readFileSync(path.resolve(rootDir, 'src/pages/app/perfil/components/TabSeguridad.module.css'), 'utf-8')
    const containerBlock = tabCss.match(/\.tabContainer\s*\{([^}]+)\}/)
    expect(containerBlock).not.toBeNull()
    expect(containerBlock![1]).toContain('argentumContentIn')
  })

  it('OnboardingPage.tsx pasa desktopPlain a OnboardingSkeleton en >= 768px para no duplicar logo, pasos ni card', () => {
    const page = fs.readFileSync(path.resolve(rootDir, 'src/pages/onboarding/OnboardingPage.tsx'), 'utf-8')
    expect(page).toContain('<OnboardingSkeleton desktopPlain')

    const sk = fs.readFileSync(path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.tsx'), 'utf-8')
    expect(sk).toContain('desktopPlain = false')
    expect(sk).toContain('styles.onboardingCardPlain')

    const css = fs.readFileSync(path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.module.css'), 'utf-8')
    expect(css).toContain('.onboardingCardPlain')
  })

  it('AdminUsuariosListaSkeleton no renderiza .filtersGrid ni buscador duplicado', () => {
    const adminTsx = fs.readFileSync(path.resolve(rootDir, 'src/components/ui/Skeleton/SkeletonAdmin.tsx'), 'utf-8')
    expect(adminTsx).not.toContain('styles.filtersGrid')

    const adminCss = fs.readFileSync(path.resolve(rootDir, 'src/components/ui/Skeleton/SkeletonAdmin.module.css'), 'utf-8')
    expect(adminCss).not.toContain('.filtersGrid')
  })

  it('SummaryBarSkeleton usa --summary-cols dinámico y .summaryBarMobileCard alinea radio 20px, padding --space-lg y --elevation-sm', () => {
    const skTsx = fs.readFileSync(path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.tsx'), 'utf-8')
    expect(skTsx).toContain("'--summary-cols': items")

    const skCss = fs.readFileSync(path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.module.css'), 'utf-8')
    const barBlock = skCss.match(/\.summaryBarSkeleton\s*\{([^}]+)\}/)
    expect(barBlock).not.toBeNull()
    expect(barBlock![1]).toContain('repeat(var(--summary-cols, 3), minmax(0, 1fr))')

    const mobileCardBlock = skCss.match(/\.summaryBarMobileCard\s*\{([^}]+)\}/)
    expect(mobileCardBlock).not.toBeNull()
    expect(mobileCardBlock![1]).toContain('border-radius: 20px')
    expect(mobileCardBlock![1]).toContain('padding: var(--space-lg)')
    expect(mobileCardBlock![1]).toContain('box-shadow: var(--elevation-sm)')
  })

  it('PresionFuturaCard importa PresionFuturaSkeleton desde ui/Skeleton y MisInformesTab usa InformeVisorSkeleton consolidado', () => {
    const modulos = fs.readFileSync(path.resolve(rootDir, 'src/components/ui/Skeleton/SkeletonModulos.tsx'), 'utf-8')
    expect(modulos).toContain('export const PresionFuturaSkeleton')
    expect(modulos).toContain('export const InformeVisorSkeleton')

    const skIndex = fs.readFileSync(path.resolve(rootDir, 'src/components/ui/Skeleton/index.ts'), 'utf-8')
    expect(skIndex).toContain('PresionFuturaSkeleton')
    expect(skIndex).toContain('InformeVisorSkeleton')

    const uiIndex = fs.readFileSync(path.resolve(rootDir, 'src/components/ui/index.ts'), 'utf-8')
    expect(uiIndex).toContain('PresionFuturaSkeleton')
    expect(uiIndex).toContain('InformeVisorSkeleton')

    const presion = fs.readFileSync(path.resolve(rootDir, 'src/components/tarjetas/PresionFuturaCard.tsx'), 'utf-8')
    expect(presion).toMatch(/import\s*\{[^}]*PresionFuturaSkeleton[^}]*\}\s*from\s*['"]@\/components\/ui\/Skeleton['"]/)
    expect(presion).not.toContain('const PresionFuturaSkeleton')

    const informes = fs.readFileSync(path.resolve(rootDir, 'src/pages/app/analisis/MisInformesTab.tsx'), 'utf-8')
    expect(informes).toContain('<InformeVisorSkeleton')
    expect(informes).toContain('loadingList || informes.length > 0')
  })

  it('ConvenienciaForm.tsx ya no contiene el literal Cargando proyección mensual y usa Skeleton', () => {
    const conv = fs.readFileSync(path.resolve(rootDir, 'src/components/tools/ConvenienciaForm.tsx'), 'utf-8')
    expect(conv).not.toContain('Cargando proyección mensual')
    expect(conv).toContain('<Skeleton variant="text" width="60%" height={14} />')
  })

  it('Pulido P2: TarjetaSummarySkeleton, ConsejoCard Collapsible, CategoriaSelector subcatSkeleton y ConversacionesCard móvil', () => {
    const skTsx = fs.readFileSync(path.resolve(rootDir, 'src/components/ui/Skeleton/Skeleton.tsx'), 'utf-8')
    expect(skTsx).toContain('tarjetaSummaryFechasBlock')
    expect(skTsx).toContain('tarjetaSummaryConsumos')

    const consejo = fs.readFileSync(path.resolve(rootDir, 'src/components/dashboard/ConsejoCard/ConsejoCard.tsx'), 'utf-8')
    expect(consejo).toContain('<Collapsible open={Boolean(consejo)}>')

    const catSel = fs.readFileSync(path.resolve(rootDir, 'src/components/ui/CategoriaSelector/CategoriaSelector.tsx'), 'utf-8')
    expect(catSel).toContain('className={styles.subcatSkeleton}')

    const convs = fs.readFileSync(path.resolve(rootDir, 'src/pages/admin/whatsapp/ConversacionesCard.tsx'), 'utf-8')
    expect(convs).toContain('useViewport')
    expect(convs).toContain('esCelular ?')
    expect(convs).toContain('<Skeleton variant="text"')
  })

  it('argentumContentIn está aplicado en TransaccionesPage, BudgetHistoryModal, PresupuestoDetailModal, NotificacionesDrawer y PresionFuturaCard', () => {
    const txCss = fs.readFileSync(path.resolve(rootDir, 'src/pages/app/transacciones/TransaccionesPage.module.css'), 'utf-8')
    expect(txCss).toMatch(/\.dayGroupsList\s*\{[^}]*argentumContentIn/)

    const histCss = fs.readFileSync(path.resolve(rootDir, 'src/pages/app/presupuestos/BudgetHistoryModal.module.css'), 'utf-8')
    expect(histCss).toMatch(/\.historyList\s*\{[^}]*argentumContentIn/)

    const detCss = fs.readFileSync(path.resolve(rootDir, 'src/components/presupuestos/PresupuestoDetailModal.module.css'), 'utf-8')
    expect(detCss).toMatch(/\.txList,\s*\.historyList\s*\{[^}]*argentumContentIn/)

    const notifCss = fs.readFileSync(path.resolve(rootDir, 'src/components/notificaciones/NotificacionesDrawer.module.css'), 'utf-8')
    expect(notifCss).toMatch(/\.group\s*\{[^}]*argentumContentIn/)

    const presionCss = fs.readFileSync(path.resolve(rootDir, 'src/components/tarjetas/PresionFuturaCard.module.css'), 'utf-8')
    expect(presionCss).toMatch(/\.summaryContainer\s*\{[^}]*argentumContentIn/)
  })

  it('SkeletonModulos.tsx y SkeletonModulos.module.css cumplen la regla de 0 width > 100 fijo', () => {
    const tsx = fs.readFileSync(path.resolve(rootDir, 'src/components/ui/Skeleton/SkeletonModulos.tsx'), 'utf-8')
    const regexAnchoFijoJsx = /\bwidth\s*=\s*(?:\{\s*(\d+)\s*\}|["'](\d+)px["'])/g
    const hallazgosJsx: number[] = []
    let mJsx
    while ((mJsx = regexAnchoFijoJsx.exec(tsx)) !== null) {
      const px = parseInt(mJsx[1] ?? mJsx[2], 10)
      if (px > 100) hallazgosJsx.push(px)
    }
    expect(hallazgosJsx).toEqual([])

    const css = fs.readFileSync(path.resolve(rootDir, 'src/components/ui/Skeleton/SkeletonModulos.module.css'), 'utf-8')
    const regexCss = /(?:^|[^-])\bwidth:\s*(\d+)px/g
    const hallazgosCss: number[] = []
    let mCss
    while ((mCss = regexCss.exec(css)) !== null) {
      const px = parseInt(mCss[1], 10)
      if (px > 100) hallazgosCss.push(px)
    }
    expect(hallazgosCss).toEqual([])
  })
})
