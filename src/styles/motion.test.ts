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

describe('Sistema Unificado de Motion y candados R45–R47 (Prioridad 3, Tanda 7)', () => {
  it('MT.1: tokens.css declara los 11 tokens de duración --motion-* y las 2 curvas sin rebote (--ease-out, --ease-move)', () => {
    const tokensCss = fs
      .readFileSync(path.join(SRC_DIR, 'styles/tokens.css'), 'utf-8')
      .replace(/\/\*[\s\S]*?\*\//g, '')

    const duracionesEsperadas = [
      '--motion-instant',
      '--motion-popover-exit',
      '--motion-fast',
      '--motion-popover',
      '--motion-exit',
      '--motion-content',
      '--motion-base',
      '--motion-modal',
      '--motion-shell',
      '--motion-sheet',
      '--motion-chart',
    ]

    for (const token of duracionesEsperadas) {
      const re = new RegExp(`${token}\\s*:\\s*\\d+(?:\\.\\d+)?m?s\\s*;`)
      expect(tokensCss, `Falta token de duración ${token} en tokens.css`).toMatch(re)
    }

    const curvasEsperadas = ['--ease-out', '--ease-move']
    for (const curva of curvasEsperadas) {
      const m = tokensCss.match(
        new RegExp(
          `${curva}\\s*:\\s*cubic-bezier\\(\\s*([-\\d.]+)\\s*,\\s*([-\\d.]+)\\s*,\\s*([-\\d.]+)\\s*,\\s*([-\\d.]+)\\s*\\)\\s*;`,
        ),
      )
      expect(m, `Falta curva canónica ${curva} en tokens.css`).not.toBeNull()
      if (m) {
        const y1 = parseFloat(m[2])
        const y2 = parseFloat(m[4])
        expect(y1, `${curva} no puede tener rebote (y1 > 1)`).toBeLessThanOrEqual(1)
        expect(y2, `${curva} no puede tener rebote (y2 > 1)`).toBeLessThanOrEqual(1)
      }
    }
  })

  it('MT.2: index.css declara los 9 keyframes canónicos, incluye scroll-behavior: auto en reduced-motion y no aplica scale() global sobre button svg', () => {
    const indexCss = fs
      .readFileSync(path.join(SRC_DIR, 'index.css'), 'utf-8')
      .replace(/\/\*[\s\S]*?\*\//g, '')

    const keyframesEsperados = [
      'argentumPopoverIn',
      'argentumPopoverOut',
      'argentumShellEnter',
      'argentumErrorIn',
      'argentumContentIn',
      'argentumShake',
      'argentumSpin',
      'argentumSwapIn',
      'argentumGoalComplete',
    ]

    for (const kf of keyframesEsperados) {
      expect(indexCss, `Falta @keyframes ${kf} en src/index.css`).toMatch(
        new RegExp(`@keyframes\\s+${kf}\\s*\\{`),
      )
    }

    // Verificar scroll-behavior: auto dentro de @media (prefers-reduced-motion: reduce)
    const reducedIdx = indexCss.search(/@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/i)
    expect(reducedIdx, 'Falta bloque @media (prefers-reduced-motion: reduce) en src/index.css').toBeGreaterThan(-1)
    const reducedSection = indexCss.slice(reducedIdx)
    expect(reducedSection).toMatch(/scroll-behavior\s*:\s*auto\s*;/i)

    // Prohibido aplicar reglas globales de scale(...) sobre button svg
    expect(indexCss).not.toMatch(/button[^{}]*svg[^{}]*\{[^}]*scale\s*\(/i)
  })

  it('MT.3: existen las primitivas canónicas de motion y Modal.tsx usa useAnimatedPresence (0 cierres en seco)', () => {
    const primitivas = [
      'hooks/useAnimatedPresence.ts',
      'utils/motionTimings.ts',
      'utils/chartMotion.ts',
      'components/ui/StepTransition/StepTransition.tsx',
      'components/ui/Collapsible/Collapsible.tsx',
    ]

    for (const rel of primitivas) {
      const fullPath = path.join(SRC_DIR, rel)
      expect(fs.existsSync(fullPath), `Falta primitiva canónica ${rel}`).toBe(true)
    }

    const modalCode = fs.readFileSync(
      path.join(SRC_DIR, 'components/ui/Modal/Modal.tsx'),
      'utf-8',
    )
    expect(modalCode).toMatch(/import\s+[^;]*\buseAnimatedPresence\b[^;]*from\s+['"]@\/hooks\/useAnimatedPresence['"]/)
    expect(modalCode).toMatch(/\buseAnimatedPresence\s*\(/)
  })

  it('MT.4: los 5 gráficos Recharts importan chartMotion y aplican isAnimationActive respetando prefers-reduced-motion', () => {
    const graficos = [
      'pages/app/analisis/ComparativaCiclosCard.tsx',
      'pages/app/analisis/DesgloseCategoriasCard.tsx',
      'pages/app/analisis/EvolucionCiclosCard.tsx',
      'pages/app/analisis/ProyeccionCuotasCard.tsx',
      'components/tools/DetalleCuotasChart.tsx',
    ]

    for (const rel of graficos) {
      const code = fs.readFileSync(path.join(SRC_DIR, rel), 'utf-8')
      expect(code, `${rel} debe importar chartMotion`).toMatch(/from\s+['"]@\/utils\/chartMotion['"]/)
      expect(code, `${rel} debe invocar usePrefersReducedMotion()`).toMatch(/\busePrefersReducedMotion\s*\(\s*\)/)
      expect(code, `${rel} debe pasar isAnimationActive respetando prefers-reduced-motion`).toMatch(
        /\bisAnimationActive\s*=\s*\{[^}]*![a-zA-Z0-9_]*[Rr]educed/,
      )
    }
  })

  it('MT.5: runAudit() devuelve R45=0, R46=0, R47=0, R06=0, R29=0, R30=0 y baseline fija R45, R46 y R47 en 0', async () => {
    const auditUrl = pathToFileURL(path.join(FRONT_ROOT, 'scripts', 'audit-design-rules.mjs')).href
    const mod = (await import(auditUrl)) as AuditModule
    const res = mod.runAudit({ root: SRC_DIR })

    expect(res.totalViolations.R45).toBe(0)
    expect(res.totalViolations.R46).toBe(0)
    expect(res.totalViolations.R47).toBe(0)
    expect(res.totalViolations.R06).toBe(0)
    expect(res.totalViolations.R29).toBe(0)
    expect(res.totalViolations.R30).toBe(0)

    const baselinePath = path.join(FRONT_ROOT, 'scripts', 'design-rules-baseline.json')
    const baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf-8')) as {
      totalViolations: Record<string, number>
    }
    expect(baseline.totalViolations.R45).toBe(0)
    expect(baseline.totalViolations.R46).toBe(0)
    expect(baseline.totalViolations.R47).toBe(0)
  }, 30_000)
})
