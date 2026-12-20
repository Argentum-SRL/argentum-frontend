import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const ROOT_DIR = path.resolve(__dirname, '../..')
const SRC_DIR = path.join(ROOT_DIR, 'src')

// Cortes legados en cero al cierre de F8 (baja de 10 a 0 tras cerrar ui, whatsapp y admin).
const TOPE_LEGADO = 0

const LEGADO: Record<string, Record<string, number>> = {}

const OFICIALES = new Set([
  'max 767.98',
  'min 768',
  'max 1023.98',
  'min 1024',
])

const TOKENS_EXTRA = new Set([
  'min 1440',
  'min 1920',
  'min 2560',
])

// Excepción única del corte 1199.98 / 1200 solo para el header de computadora
const HEADER_CORTE_ARCHIVO = 'src/components/layout/AppLayout/AppLayout.module.css'
const HEADER_CORTE_EXTRA = new Set([
  'max 1199.98',
  'min 1200',
])

function walkFiles(dir: string, exts: string[], acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walkFiles(full, exts, acc)
    else if (exts.some((ext) => entry.name.endsWith(ext))) acc.push(full)
  }
  return acc
}

function stripCssComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, ' ')
}

function extractMediaConditions(css: string): string[] {
  const clean = stripCssComments(css)
  const out: string[] = []
  const re = /@media\s*([^{]+)\{/g
  let m: RegExpExecArray | null
  while ((m = re.exec(clean)) !== null) {
    out.push(m[1])
  }
  return out
}

describe('Trinquete de puntos de corte y defectos (FS2B)', () => {
  const cssFiles = walkFiles(SRC_DIR, ['.css']).sort()

  it('T-A1: ninguna @media de ancho usa sintaxis de rango', () => {
    for (const abs of cssFiles) {
      const rel = path.relative(ROOT_DIR, abs).replace(/\\/g, '/')
      const conds = extractMediaConditions(fs.readFileSync(abs, 'utf-8'))
      for (const c of conds) {
        expect(c, `${rel} tiene sintaxis de rango: ${c}`).not.toMatch(/\bwidth\s*[<>]/)
      }
    }
  })

  it('T-A2: ningún max-width 767, 768, 1023 ni 1024 en @media', () => {
    for (const abs of cssFiles) {
      const rel = path.relative(ROOT_DIR, abs).replace(/\\/g, '/')
      const conds = extractMediaConditions(fs.readFileSync(abs, 'utf-8'))
      for (const c of conds) {
        expect(c, `${rel} tiene corte viejo en @media: ${c}`).not.toMatch(
          /max-width\s*:\s*(?:767|768|1023|1024)px\b/
        )
      }
    }
  })

  it('T-A3: ningún archivo tiene a la vez max-width y min-width para 768 o 1024', () => {
    for (const abs of cssFiles) {
      const rel = path.relative(ROOT_DIR, abs).replace(/\\/g, '/')
      const conds = extractMediaConditions(fs.readFileSync(abs, 'utf-8'))
      const maxVals = new Set<string>()
      const minVals = new Set<string>()
      for (const c of conds) {
        for (const m of c.matchAll(/(min|max)-width\s*:\s*([\d.]+)px/gi)) {
          if (m[1].toLowerCase() === 'max') maxVals.add(m[2])
          else minVals.add(m[2])
        }
      }
      for (const n of ['768', '1024']) {
        expect(maxVals.has(n) && minVals.has(n), `${rel} solapa N=${n}`).toBe(false)
      }
    }
  })

  it('T-A4: todo corte fuera de los oficiales coincide exactamente con LEGADO', () => {
    const actual: Record<string, Record<string, number>> = {}
    for (const abs of cssFiles) {
      const rel = path.relative(ROOT_DIR, abs).replace(/\\/g, '/')
      const conds = extractMediaConditions(fs.readFileSync(abs, 'utf-8'))
      const counts: Record<string, number> = {}
      for (const c of conds) {
        for (const m of c.matchAll(/\(\s*(min|max)-width\s*:\s*([\d.]+)px\s*\)/gi)) {
          const key = `${m[1].toLowerCase()} ${m[2]}`
          if (OFICIALES.has(key)) continue
          if (rel === 'src/styles/tokens.css' && TOKENS_EXTRA.has(key)) continue
          if (rel === HEADER_CORTE_ARCHIVO && HEADER_CORTE_EXTRA.has(key)) continue
          counts[key] = (counts[key] || 0) + 1
        }
      }
      if (Object.keys(counts).length > 0) {
        const sorted: Record<string, number> = {}
        for (const k of Object.keys(counts).sort()) sorted[k] = counts[k]
        actual[rel] = sorted
      }
    }
    expect(actual).toEqual(LEGADO)
  })

  it('T-A5: el total de cortes legados es <= TOPE_LEGADO', () => {
    let total = 0
    for (const counts of Object.values(LEGADO)) {
      for (const v of Object.values(counts)) total += v
    }
    expect(total).toBeLessThanOrEqual(TOPE_LEGADO)
  })

  it('T-A6: ningún archivo fuera de AppLayout.module.css usa 1199.98 ni 1200 en @media', () => {
    const prohibidos: string[] = []
    for (const abs of cssFiles) {
      const rel = path.relative(ROOT_DIR, abs).replace(/\\/g, '/')
      if (rel === HEADER_CORTE_ARCHIVO) continue
      const conds = extractMediaConditions(fs.readFileSync(abs, 'utf-8'))
      for (const c of conds) {
        if (/(?:min|max)-width\s*:\s*(?:1199\.98|1200)px\b/i.test(c)) {
          prohibidos.push(`${rel}: ${c.trim()}`)
        }
      }
    }
    expect(prohibidos).toEqual([])
  })

  it('T-A6: en TS/TSX fuera de useViewport.ts no hay innerWidth comparativo ni matchMedia de ancho', () => {
    const tsFiles = walkFiles(SRC_DIR, ['.ts', '.tsx'])
      .filter((f) => !f.endsWith('.test.ts') && !f.endsWith('.test.tsx'))
      .sort()
    const innerWidthRe = /innerWidth\s*(<=|>=|<|>)/
    const matchMediaWidthRe = /matchMedia\(\s*['"`]\s*\(\s*(min|max)-width/g

    for (const abs of tsFiles) {
      const rel = path.relative(ROOT_DIR, abs).replace(/\\/g, '/')
      if (rel === 'src/hooks/useViewport.ts') continue
      const content = fs.readFileSync(abs, 'utf-8')
      expect(content, `${rel} usa innerWidth para decidir`).not.toMatch(innerWidthRe)
      const mmMatches = [...content.matchAll(matchMediaWidthRe)]
      expect(mmMatches, `${rel} usa matchMedia de ancho fuera de useViewport`).toHaveLength(0)
    }
  })

  it('P1: PerfilFinancieroCard.module.css sin 640, sin 1023 y sin la tira vieja', () => {
    const css = fs.readFileSync(
      path.join(SRC_DIR, 'components/perfil/PerfilFinancieroCard.module.css'),
      'utf-8'
    )
    expect(css).not.toMatch(/max-width\s*:\s*640px/)
    expect(css).not.toMatch(/max-width\s*:\s*1023px/)
    expect(css).not.toContain('pfKpiCell')
  })

  it('P2: UsuariosPanel.module.css tiene overflow-x: auto en .desktopTableWrap', () => {
    const css = fs.readFileSync(
      path.join(SRC_DIR, 'pages/admin/usuarios/UsuariosPanel.module.css'),
      'utf-8'
    )
    const wrapBlock = css.match(/\.desktopTableWrap\s*\{([^}]*)\}/)?.[1] ?? ''
    expect(wrapBlock).toMatch(/overflow-x\s*:\s*auto/)
  })

  it('P3: FiltrosAnalisis, FotoCropModal, DateInput y TimeInput usan min() en sus anchos de E', () => {
    const filtrosCss = fs.readFileSync(path.join(SRC_DIR, 'pages/app/analisis/FiltrosAnalisis.module.css'), 'utf-8')
    const fotoCss = fs.readFileSync(path.join(SRC_DIR, 'components/perfil/FotoCropModal.module.css'), 'utf-8')
    const dateCss = fs.readFileSync(path.join(SRC_DIR, 'components/ui/DateInput/DateInput.module.css'), 'utf-8')
    const timeCss = fs.readFileSync(path.join(SRC_DIR, 'components/ui/TimeInput/TimeInput.module.css'), 'utf-8')

    expect(filtrosCss.match(/\.sideMenuCard\s*\{[^}]*\}/)?.[0] ?? '').not.toMatch(/\bwidth\s*:\s*\d{3}px/)
    for (const sel of ['.cropArea', '.cropCanvas', '.zoomRow']) {
      const blk = fotoCss.match(new RegExp(`\\${sel}[^{]*\\{[^}]*\\}`))?.[0] ?? ''
      expect(blk, `FotoCropModal ${sel}`).not.toMatch(/\bwidth\s*:\s*\d{3}px/)
    }
    const datePopover = dateCss.match(/\.popover\s*\{[^}]*\}/)?.[0] ?? ''
    expect(datePopover).not.toMatch(/(?:min-)?width\s*:\s*\d{3}px/)
    const timePopover = timeCss.match(/\.popover\s*\{[^}]*\}/)?.[0] ?? ''
    expect(timePopover).not.toMatch(/\bwidth\s*:\s*\d{3}px/)
  })

  it('T-A7: Tailwind CSS retirado (sin config ni imports) y ningún TSX usa prefijos responsive ni clases utilitarias sueltas de Tailwind', () => {
    // Verificar que tailwind.config.js y postcss.config.js fueron retirados y index.css no importa tailwindcss
    expect(fs.existsSync(path.join(ROOT_DIR, 'tailwind.config.js'))).toBe(false)
    expect(fs.existsSync(path.join(ROOT_DIR, 'postcss.config.js'))).toBe(false)
    const indexCss = fs.readFileSync(path.join(SRC_DIR, 'index.css'), 'utf-8')
    expect(indexCss).not.toMatch(/@import\s+["']tailwindcss\//)

    // Verificar que ningún TSX (no test) usa prefijos responsive ni clases utilitarias Tailwind sueltas en className
    const tsxFiles = walkFiles(SRC_DIR, ['.tsx'])
      .filter((f) => !f.endsWith('.test.tsx') && !f.endsWith('.spec.tsx'))
      .sort()
    const prohibidos: string[] = []
    const twPrefixRe = /(?:^|[\s"'`])(?:xs|sm|md|lg|xl|2xl):[a-z[!]/g

    // Patrón de clases utilitarias típicas de Tailwind que quedarían como clases muertas sin motor Tailwind
    const TW_UTILITY_TOKEN_RE = new RegExp(
      '^(?:' +
        'flex|inline-flex|grid|inline-grid|block|inline-block|hidden|' +
        'flex-(?:row|col|wrap|nowrap|1|auto|initial|none)|' +
        'items-(?:start|end|center|baseline|stretch)|' +
        'justify-(?:start|end|center|between|around|evenly)|' +
        '(?:gap|gap-x|gap-y|space-x|space-y)-(?:\\d+(?:\\.5)?|px|\\[.+\\])|' +
        '(?:p|px|py|pt|pr|pb|pl|m|mx|my|mt|mr|mb|ml)-(?:auto|\\d+(?:\\.5)?|px|\\[.+\\])|' +
        '(?:w|h|min-w|min-h|max-w|max-h)-(?:full|screen|auto|fit|min|max|\\d+(?:\\/\\d+)?|\\[.+\\])|' +
        'text-(?:xs|sm|base|lg|xl|[2-9]xl|left|center|right|justify|\\[.+\\])|' +
        'font-(?:thin|extralight|light|normal|medium|semibold|bold|extrabold|black)|' +
        'rounded(?:-(?:none|sm|md|lg|xl|2xl|3xl|full))?|' +
        'border-(?:\\d+|t|r|b|l|x|y|solid|dashed|dotted|none)|' +
        'bg-(?:white|black|transparent|current|slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)(?:-\\d{2,3})?|' +
        'overflow-(?:auto|hidden|clip|visible|scroll)|' +
        'overflow-[xy]-(?:auto|hidden|clip|visible|scroll)|' +
        'cursor-(?:pointer|default|not-allowed|grab|grabbing)' +
      ')$'
    )

    // Extrae los literales estáticos dentro de className="..." o className={`...`} (excluyendo ${...} de CSS Modules)
    const classNameStaticRe = /\bclassName\s*=\s*(?:"([^"]*)"|'([^']*)'|\{\s*`([^`]*)`\s*\})/g

    for (const abs of tsxFiles) {
      const rel = path.relative(ROOT_DIR, abs).replace(/\\/g, '/')
      const content = fs.readFileSync(abs, 'utf-8')
      const lines = content.split(/\r?\n/)
      lines.forEach((line, idx) => {
        const trimmed = line.trim()
        if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) return
        twPrefixRe.lastIndex = 0
        const match = twPrefixRe.exec(line)
        if (match) {
          prohibidos.push(`${rel}:${idx + 1} -> prefijo Tailwind ${match[0].trim()}`)
        }
      })

      // Revisar tokens literales dentro de className (ignorando expresiones ${...} de CSS Modules)
      classNameStaticRe.lastIndex = 0
      let cm: RegExpExecArray | null
      while ((cm = classNameStaticRe.exec(content)) !== null) {
        const raw = cm[1] ?? cm[2] ?? (cm[3] ?? '').replace(/\$\{[^}]*\}/g, ' ')
        const tokens = raw.split(/\s+/).filter(Boolean)
        const lineNum = content.slice(0, cm.index).split(/\r?\n/).length
        for (const tok of tokens) {
          if (TW_UTILITY_TOKEN_RE.test(tok)) {
            prohibidos.push(`${rel}:${lineNum} -> clase utilitaria Tailwind suelta "${tok}"`)
          }
        }
      }
    }

    expect(prohibidos).toEqual([])
  })
})
