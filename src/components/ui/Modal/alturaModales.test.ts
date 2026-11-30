import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

interface ExcepcionAltura {
  archivo: string
  selector: string
  propiedad: string
  motivo: string
}

interface Hallazgo {
  archivo: string
  linea: number
  selector: string
  media: string
  propiedad: string
  declaracion: string
}

const ROOT_DIR = path.resolve(__dirname, '../../../..')
const SRC_DIR = path.join(ROOT_DIR, 'src')

const TRIGGER_MODAL_RE = new RegExp(
  '<Modal\\b|<ConfirmModal\\b|variant\\s*=\\s*[\'"]sheet[\'"]|' +
    '\\bcreatePortal\\s*\\(|<NotificacionesDrawer\\b|<MobileMoreSheet\\b',
)
const IMPORT_RE =
  /(?:import\s+(?:[^'"]+\s+from\s+)?|import\s*\()['"]([^'"]+)['"]/g
const CSS_IMPORT_RE = /@import\s+['"]([^'"]+)['"]/g

// Lista cerrada de medidas fijas permitidas dentro del universo de modales.
// Agregar una nueva exige motivo aprobado por Sebastián (fase_j4d).
const EXCEPCIONES: ExcepcionAltura[] = [
  {
    archivo: 'src/components/ui/Modal/Modal.module.css',
    selector: '.sheet',
    propiedad: 'max-height',
    motivo: 'tope oficial del Modal base para hojas con despeje superior iOS',
  },
  {
    archivo: 'src/components/ui/Modal/Modal.module.css',
    selector: '.container',
    propiedad: 'max-height',
    motivo: 'tope oficial del Modal base en celular con despeje superior iOS',
  },
  {
    archivo: 'src/components/ciclo/CicloFinancieroSelector.module.css',
    selector: '.pickerPanel',
    propiedad: 'max-height',
    motivo: 'lista desplegable acotada de CicloFinancieroSelector (260px)',
  },
  {
    archivo: 'src/components/ciclo/CicloFinancieroSelector.module.css',
    selector: '.wheelViewport',
    propiedad: 'height',
    motivo: 'selector de tambor Apple Wheel Picker (200px / 132px celular)',
  },
  {
    archivo: 'src/components/ciclo/CicloFinancieroSelector.module.css',
    selector: '.wheelTrack',
    propiedad: 'padding',
    motivo: 'relleno interno del tambor para centrar día 1 y 31 en lente 44px',
  },
  {
    archivo: 'src/components/perfil/FotoCropModal.module.css',
    selector: '.cropArea',
    propiedad: 'height',
    motivo: 'área fija de recorte de foto de perfil (280px)',
  },
  {
    archivo: 'src/components/perfil/FotoCropModal.module.css',
    selector: '.cropCanvas',
    propiedad: 'height',
    motivo: 'lienzo fijo de recorte de foto de perfil (280px)',
  },
  {
    archivo: 'src/components/ui/SelectInput/SelectInput.module.css',
    selector: '.panel',
    propiedad: 'max-height',
    motivo: 'lista desplegable acotada de SelectInput (320px)',
  },
  {
    archivo: 'src/components/transacciones/FilterBar.parte1.css',
    selector: '.popoverList',
    propiedad: 'max-height',
    motivo: 'desplegable de escritorio de FilterBar (250px, fuera del modal)',
  },
  {
    archivo: 'src/components/goals/GoalDetailModal.module.css',
    selector: '.footer::before',
    propiedad: 'height',
    motivo: 'degradado absoluto sobre el borde del pie, no espaciador en flujo',
  },
  {
    archivo: 'src/components/suscripciones/SuscripcionModal.module.css',
    selector: '.equivalenteMonto',
    propiedad: 'flex',
    motivo: 'flex-basis horizontal en fila, no fija altura del modal',
  },
  {
    archivo: 'src/components/ui/ConfirmModal/ConfirmModal.module.css',
    selector: '.confirmBtn',
    propiedad: 'flex',
    motivo: 'flex-basis horizontal de botón del pie en fila, no fija altura',
  },
  {
    archivo: 'src/components/transacciones/GruposCuotasTab.parte3.css',
    selector: '.fechaCol',
    propiedad: 'flex',
    motivo: 'ancho horizontal de columna de fecha en fila .descFechaRow',
  },
  {
    archivo: 'src/components/transacciones/TransaccionModal.parte3.css',
    selector: '.fechaCol',
    propiedad: 'flex',
    motivo: 'ancho horizontal de columna de fecha en fila .descFechaRow',
  },
  {
    archivo: 'src/components/layout/AppLayout/AppLayout.module.css',
    selector: '.root',
    propiedad: 'min-height',
    motivo: 'shell principal AppLayout, no es un modal',
  },
  {
    archivo: 'src/components/layout/AppLayout/AppLayout.module.css',
    selector: '.main',
    propiedad: 'min-height',
    motivo: 'shell principal AppLayout, no es un modal',
  },
  {
    archivo: 'src/components/layout/AppLayout/AppLayout.module.css',
    selector: '.main',
    propiedad: 'height',
    motivo: 'shell principal AppLayout en >=768px, no es un modal',
  },
  {
    archivo: 'src/components/layout/AppLayout/AppLayout.module.css',
    selector: '.main',
    propiedad: 'padding-bottom',
    motivo: 'despeje de MobileBottomNav en AppLayout (DISENO_UNIFICADO §17)',
  },
  {
    archivo: 'src/components/transacciones/GruposCuotasTab.parte1.css',
    selector: '.emptyFilterState',
    propiedad: 'padding',
    motivo: 'estado vacío de pestaña GruposCuotasTab, fuera de modal',
  },
  {
    archivo: 'src/pages/app/dashboard/DashboardPage.parte1.css',
    selector: '.chartCardContent',
    propiedad: 'min-height',
    motivo: 'tarjeta de gráfico de pantalla Dashboard, no es un modal',
  },
  {
    archivo: 'src/pages/app/dashboard/DashboardPage.parte2.css',
    selector: '.emptyState',
    propiedad: 'padding',
    motivo: 'estado vacío de pantalla Dashboard, no es un modal',
  },
  {
    archivo: 'src/pages/app/dashboard/DashboardPage.parte2.css',
    selector: '.errorState',
    propiedad: 'padding',
    motivo: 'estado de error de pantalla Dashboard, no es un modal',
  },
  {
    archivo: 'src/pages/app/dashboard/DashboardPage.parte3.css',
    selector: '.root::after',
    propiedad: 'height',
    motivo: 'espaciador de pantalla Dashboard, no es un modal',
  },
  {
    archivo: 'src/pages/app/perfil/PerfilPage.parte1.css',
    selector: '.heroGlow',
    propiedad: 'height',
    motivo: 'brillo decorativo del hero de pantalla Perfil, no es un modal',
  },
]

function toPosixRel(absPath: string): string {
  return path.relative(ROOT_DIR, absPath).replace(/\\/g, '/')
}

function walkFiles(dir: string, acc: string[] = []): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true })
  entries.sort((a, b) => a.name.localeCompare(b.name))
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      walkFiles(full, acc)
    } else if (entry.isFile()) {
      acc.push(full)
    }
  }
  return acc
}

function resolveImport(baseFile: string, spec: string): string | null {
  let base: string
  if (spec.startsWith('@/')) {
    base = path.join(SRC_DIR, spec.slice(2))
  } else if (spec.startsWith('.')) {
    base = path.resolve(path.dirname(baseFile), spec)
  } else {
    return null
  }
  const exts = ['', '.tsx', '.ts', '.css', '/index.tsx', '/index.ts']
  for (const ext of exts) {
    const cand = base + ext
    if (fs.existsSync(cand) && fs.statSync(cand).isFile()) {
      return cand
    }
  }
  return null
}

function collectCssImports(cssFile: string, seen: Set<string>): void {
  const norm = path.resolve(cssFile)
  if (seen.has(norm) || !fs.existsSync(norm)) return
  seen.add(norm)
  const txt = fs.readFileSync(norm, 'utf-8')
  for (const m of txt.matchAll(CSS_IMPORT_RE)) {
    const target = path.resolve(path.dirname(norm), m[1])
    if (fs.existsSync(target) && fs.statSync(target).isFile()) {
      collectCssImports(target, seen)
    }
  }
}

function buildModalUniverse(): {
  modalTsx: string[]
  allTsx: string[]
  allCss: string[]
} {
  const files = walkFiles(SRC_DIR)
  const modalTsx: string[] = []
  for (const f of files) {
    if (!f.endsWith('.tsx')) continue
    if (f.includes('.test.') || f.includes('.spec.')) continue
    const content = fs.readFileSync(f, 'utf-8')
    if (TRIGGER_MODAL_RE.test(content)) {
      modalTsx.push(f)
    }
  }

  const allTsx = new Set<string>(modalTsx)
  const allCss = new Set<string>()

  for (const rootModal of modalTsx) {
    const modalDir = path.dirname(path.resolve(rootModal))
    const visited = new Set<string>()
    const queue = [path.resolve(rootModal)]
    while (queue.length > 0) {
      const cur = queue.shift()!
      if (visited.has(cur)) continue
      visited.add(cur)
      const txt = fs.readFileSync(cur, 'utf-8')
      for (const m of txt.matchAll(IMPORT_RE)) {
        const resolved = resolveImport(cur, m[1])
        if (!resolved) continue
        if (resolved.endsWith('.css')) {
          collectCssImports(resolved, allCss)
        } else if (resolved.endsWith('.tsx')) {
          const relToDir = path.relative(modalDir, resolved)
          const sameDir = !relToDir.startsWith('..') && !path.isAbsolute(relToDir)
          if (sameDir && !resolved.includes('.test.') && !visited.has(resolved)) {
            queue.push(resolved)
            allTsx.add(resolved)
          }
        }
      }
    }
  }

  return {
    modalTsx: modalTsx.sort(),
    allTsx: Array.from(allTsx).sort(),
    allCss: Array.from(allCss).sort(),
  }
}

function stripCssComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
}

function splitCssValueTokens(val: string): string[] {
  const tokens: string[] = []
  let cur = ''
  let depth = 0
  for (let i = 0; i < val.length; i++) {
    const ch = val[i]
    if (ch === '(') depth++
    else if (ch === ')' && depth > 0) depth--
    if (/\s/.test(ch) && depth === 0) {
      if (cur) {
        tokens.push(cur)
        cur = ''
      }
    } else {
      cur += ch
    }
  }
  if (cur) tokens.push(cur)
  return tokens
}

function extractPxNumbers(val: string): number[] {
  const out: number[] = []
  const re = /(\d+(?:\.\d+)?)px\b/gi
  for (const m of val.matchAll(re)) {
    out.push(Number(m[1]))
  }
  return out
}

function scanCssFile(absPath: string): Hallazgo[] {
  const rel = toPosixRel(absPath)
  const raw = fs.readFileSync(absPath, 'utf-8')
  const clean = stripCssComments(raw)
  const lines = clean.split('\n')
  const findings: Hallazgo[] = []

  const stack: Array<{ header: string; isAt: boolean }> = []
  let buf = ''
  let bufStartLine = 1

  const checkDecl = (decl: string, lineNo: number, sel: string, media: string) => {
    const colon = decl.indexOf(':')
    if (colon === -1) return
    const prop = decl.slice(0, colon).trim().toLowerCase()
    const val = decl.slice(colon + 1).trim()
    if (!prop || prop.startsWith('@')) return

    if (prop === 'height' || prop === 'min-height' || prop === 'max-height') {
      const hasVh = /\b\d+(?:\.\d+)?[dsl]?vh\b/i.test(val)
      const pxVals = extractPxNumbers(val)
      const hasBigPx = pxVals.some((v) => v >= 100)
      const hasCalcModalMax = /calc\([^)]*var\(--modal-max-h\)/i.test(val)
      const isPseudo = sel.includes('::after') || sel.includes('::before')

      if (isPseudo && prop === 'height' && pxVals.some((v) => v >= 16)) {
        findings.push({
          archivo: rel,
          linea: lineNo,
          selector: sel,
          media,
          propiedad: prop,
          declaracion: `${prop}: ${val}`,
        })
      } else if (hasVh || hasBigPx || hasCalcModalMax) {
        findings.push({
          archivo: rel,
          linea: lineNo,
          selector: sel,
          media,
          propiedad: prop,
          declaracion: `${prop}: ${val}`,
        })
      }
    }

    if (prop === 'padding-bottom' || prop === 'margin-bottom') {
      const pxVals = extractPxNumbers(val)
      if (pxVals.some((v) => v >= 48)) {
        findings.push({
          archivo: rel,
          linea: lineNo,
          selector: sel,
          media,
          propiedad: prop,
          declaracion: `${prop}: ${val}`,
        })
      }
    }

    if (prop === 'padding' || prop === 'margin') {
      const parts = splitCssValueTokens(val)
      const bottomPart =
        parts.length === 1 || parts.length === 2
          ? parts[0]
          : parts.length >= 3
            ? parts[2]
            : ''
      if (bottomPart && extractPxNumbers(bottomPart).some((v) => v >= 48)) {
        findings.push({
          archivo: rel,
          linea: lineNo,
          selector: sel,
          media,
          propiedad: prop,
          declaracion: `${prop}: ${val}`,
        })
      }
    }

    if (prop === 'flex-basis') {
      if (extractPxNumbers(val).some((v) => v >= 100)) {
        findings.push({
          archivo: rel,
          linea: lineNo,
          selector: sel,
          media,
          propiedad: prop,
          declaracion: `${prop}: ${val}`,
        })
      }
    }

    if (prop === 'flex') {
      const parts = splitCssValueTokens(val)
      if (parts.length === 3 && extractPxNumbers(parts[2]).some((v) => v >= 100)) {
        findings.push({
          archivo: rel,
          linea: lineNo,
          selector: sel,
          media,
          propiedad: prop,
          declaracion: `${prop}: ${val}`,
        })
      }
    }
  }

  for (let idx = 0; idx < lines.length; idx++) {
    const lineNo = idx + 1
    const line = lines[idx]
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]
      if (ch === '{') {
        const header = buf.trim().replace(/\s+/g, ' ')
        stack.push({ header, isAt: header.startsWith('@') })
        buf = ''
        bufStartLine = lineNo
      } else if (ch === '}') {
        if (buf.trim()) {
          const sel = stack
            .filter((s) => !s.isAt)
            .map((s) => s.header)
            .join(' | ')
          const media = stack
            .filter((s) => s.isAt)
            .map((s) => s.header)
            .join(' | ')
          checkDecl(buf.trim(), bufStartLine, sel, media)
        }
        buf = ''
        stack.pop()
        bufStartLine = lineNo
      } else if (ch === ';') {
        if (buf.trim()) {
          const sel = stack
            .filter((s) => !s.isAt)
            .map((s) => s.header)
            .join(' | ')
          const media = stack
            .filter((s) => s.isAt)
            .map((s) => s.header)
            .join(' | ')
          checkDecl(buf.trim(), bufStartLine, sel, media)
        }
        buf = ''
        bufStartLine = lineNo
      } else {
        if (!buf.trim() && ch.trim()) {
          bufStartLine = lineNo
        }
        buf += ch
      }
    }
    if (buf) buf += ' '
  }

  return findings
}

function scanTsxInlineHeights(absPath: string): Hallazgo[] {
  const rel = toPosixRel(absPath)
  const txt = fs.readFileSync(absPath, 'utf-8')
  const findings: Hallazgo[] = []
  const styleRe = /style\s*=\s*\{\{([^}]*)\}\}/gs
  for (const m of txt.matchAll(styleRe)) {
    const body = m[1]
    const propRe = /\b(height|minHeight|maxHeight)\s*:\s*([^,\n]+)/g
    for (const pm of body.matchAll(propRe)) {
      const prop = pm[1]
      const val = pm[2].trim()
      const isZero = /^['"]?0(?:px)?['"]?$/.test(val)
      const pxNums = extractPxNumbers(val)
      const isSmallPx =
        pxNums.length > 0 &&
        pxNums.every((n) => n < 100) &&
        !/[dsl]?vh|var\(--modal-max-h\)/i.test(val)
      if (isZero || isSmallPx) continue
      const lineNo = txt.slice(0, m.index ?? 0).split('\n').length
      findings.push({
        archivo: rel,
        linea: lineNo,
        selector: 'style={{...}}',
        media: '',
        propiedad: prop,
        declaracion: `${prop}: ${val}`,
      })
    }
  }
  return findings
}

function matchesException(h: Hallazgo, ex: ExcepcionAltura): boolean {
  if (h.archivo !== ex.archivo || h.propiedad !== ex.propiedad) return false
  return h.selector
    .split(',')
    .map((s) => s.trim())
    .some((s) => s === ex.selector || s.endsWith(` ${ex.selector}`))
}

describe('Altura de modales y hojas (fase_j4d)', () => {
  const { modalTsx, allTsx, allCss } = buildModalUniverse()
  const allFindings: Hallazgo[] = [
    ...allCss.flatMap((c) => scanCssFile(c)),
    ...allTsx.flatMap((t) => scanTsxInlineHeights(t)),
  ]

  it('AM.1: el universo de modales incluye al menos 50 archivos .tsx', () => {
    console.log(
      `[alturaModales] Universo: ${modalTsx.length} TSX con modal, ` +
        `${allTsx.length} TSX totales, ${allCss.length} CSS.`,
    )
    expect(modalTsx.length).toBeGreaterThanOrEqual(50)
  })

  it('AM.2: ningún modal u hoja declara medidas fijas fuera de EXCEPCIONES', () => {
    const infractores = allFindings
      .filter((h) => !EXCEPCIONES.some((ex) => matchesException(h, ex)))
      .map((h) => {
        const mediaStr = h.media ? ` [${h.media}]` : ''
        return `${h.archivo}:${h.linea} (${h.selector}${mediaStr}) -> ${h.declaracion}`
      })

    expect(
      infractores,
      `Medidas prohibidas en modales/hojas:\n${infractores.join('\n')}`,
    ).toEqual([])
  })

  it('AM.3: cada entrada de EXCEPCIONES sigue existiendo en su archivo', () => {
    const obsoletas = EXCEPCIONES.filter(
      (ex) => !allFindings.some((h) => matchesException(h, ex)),
    ).map((ex) => `${ex.archivo} [${ex.selector}] (${ex.propiedad})`)

    expect(
      obsoletas,
      `Excepciones obsoletas o inexistentes:\n${obsoletas.join('\n')}`,
    ).toEqual([])
  })

  it('AM.4: el candado obligatorio está activo en package.json, pre-push y CI', () => {
    const pkgPath = path.join(ROOT_DIR, 'package.json')
    const hooksPath = path.join(ROOT_DIR, 'scripts/install-hooks.mjs')
    const ciPath = path.join(ROOT_DIR, '.github/workflows/ci.yml')

    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8')) as {
      scripts?: Record<string, string>
    }
    expect(pkg.scripts?.prebuild).toBe('npm run audit:modales')
    expect(pkg.scripts?.['audit:modales']).toContain(
      'src/components/ui/Modal/alturaModales.test.ts',
    )

    const hooksSrc = fs.readFileSync(hooksPath, 'utf-8')
    expect(hooksSrc).toContain('npm run audit:modales')

    const ciSrc = fs.readFileSync(ciPath, 'utf-8')
    expect(ciSrc).toContain('npm run audit:modales')
  })
})
