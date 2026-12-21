import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'

const ROOT_DIR = path.resolve(__dirname, '../..')
const SRC_DIR = path.join(ROOT_DIR, 'src')

// Lista cerrada de excepciones de cascada con motivo (esperada vacía).
const EXCEPCIONES_CASCADA: Record<string, string> = {}

// Archivos de solo lectura intocables eximidos del orden estricto de @media al final.
const ARCHIVOS_SOLO_LECTURA_MEDIA = new Set([
  'src/components/dashboard/BalanceCard/BalanceCard.module.css',
  'src/components/ui/SegmentedControl.module.css',
])

/**
 * Escanea un archivo CSS mediante conteo real de llaves (ignorando comentarios /* ... * /
 * y bloques @keyframes/@supports/@container/@property/@font-face/@import) y reporta si
 * aparece alguna regla base top-level DESPUÉS de un bloque @media dentro del mismo archivo.
 */
function detectarReglasBasePostMedia(css: string, rel: string): string[] {
  // Reemplazar comentarios preservando saltos de línea para mantener números de línea exactos
  const limpio = css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
  const hallazgos: string[] = []

  let i = 0
  const n = limpio.length
  let line = 1
  let primerMediaLinea: number | null = null
  let primerMediaCabecera = ''

  while (i < n) {
    // Saltar espacios en blanco y punto y coma sueltos
    while (i < n && (/\s/.test(limpio[i]) || limpio[i] === ';')) {
      if (limpio[i] === '\n') line++
      i++
    }
    if (i >= n) break

    const startLine = line
    let header = ''
    let inString: string | null = null

    // Leer cabecera de la sentencia o regla hasta '{' o ';'
    while (i < n) {
      const ch = limpio[i]
      if (ch === '\n') line++
      if (inString) {
        header += ch
        if (ch === '\\' && i + 1 < n) {
          i++
          header += limpio[i]
        } else if (ch === inString) {
          inString = null
        }
        i++
        continue
      }
      if (ch === '"' || ch === "'") {
        inString = ch
        header += ch
        i++
        continue
      }
      if (ch === ';' || ch === '{') {
        break
      }
      header += ch
      i++
    }

    const trimmedHeader = header.replace(/\s+/g, ' ').trim()

    if (i >= n) break

    if (limpio[i] === ';') {
      // At-rule sin bloque (ej. @import, @charset)
      i++
      continue
    }

    // Bloque delimitado por llaves con conteo real de profundidad
    if (limpio[i] === '{') {
      i++
      let depth = 1
      inString = null
      while (i < n && depth > 0) {
        const ch = limpio[i]
        if (ch === '\n') line++
        if (inString) {
          if (ch === '\\' && i + 1 < n) {
            i++
          } else if (ch === inString) {
            inString = null
          }
          i++
          continue
        }
        if (ch === '"' || ch === "'") {
          inString = ch
        } else if (ch === '{') {
          depth++
        } else if (ch === '}') {
          depth--
        }
        i++
      }

      if (/^@media\b/i.test(trimmedHeader)) {
        if (primerMediaLinea === null) {
          primerMediaLinea = startLine
          primerMediaCabecera = trimmedHeader
        }
      } else if (/^@(?:(?:-webkit-)?keyframes|supports|container|property|font-face|layer)\b/i.test(trimmedHeader)) {
        // At-rules top-level ignoradas para el control de reglas base post-@media
      } else if (trimmedHeader.length > 0 && primerMediaLinea !== null) {
        hallazgos.push(
          `${rel}:${startLine} regla base [${trimmedHeader}] después de ${primerMediaCabecera} (L${primerMediaLinea})`,
        )
      }
    }
  }

  return hallazgos
}

function walkCssFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walkCssFiles(full, acc)
    else if (entry.name.endsWith('.css')) acc.push(full)
  }
  return acc.sort()
}

interface LineOrigin {
  file: string
  line: number
}

/**
 * Une un archivo .css con los .parteN.css importados mediante @import en su orden real
 * (y en src/index.css también sigue @import "./styles/*.css" para detectar cascadas globales),
 * conservando el mapa línea combinada -> archivo y línea original.
 */
function cargarCssUnido(absPath: string, partesUsadas: Set<string>): { css: string; lineMap: LineOrigin[] } {
  const relMain = path.relative(ROOT_DIR, absPath).replace(/\\/g, '/')
  const mainLines = fs.readFileSync(absPath, 'utf-8').split(/\r?\n/)
  const mergedLines: string[] = []
  const lineMap: LineOrigin[] = []
  const importRe =
    relMain === 'src/index.css'
      ? /^\s*@import\s+['"](\.\/(?:[^'"]+\.parte\d+\.css|styles\/[^'"]+\.css))['"]\s*;?\s*$/
      : /^\s*@import\s+['"](\.\/[^'"]+\.parte\d+\.css)['"]\s*;?\s*$/

  for (let i = 0; i < mainLines.length; i++) {
    const ln = mainLines[i]
    const match = ln.match(importRe)
    if (match) {
      const partRel = path.posix.join(path.posix.dirname(relMain), match[1])
      const partAbs = path.join(ROOT_DIR, partRel)
      if (fs.existsSync(partAbs)) {
        partesUsadas.add(partRel)
        const partLines = fs.readFileSync(partAbs, 'utf-8').split(/\r?\n/)
        for (let j = 0; j < partLines.length; j++) {
          mergedLines.push(partLines[j])
          lineMap.push({ file: partRel, line: j + 1 })
        }
        continue
      }
    }
    mergedLines.push(ln)
    lineMap.push({ file: relMain, line: i + 1 })
  }

  return { css: mergedLines.join('\n'), lineMap }
}

interface DeclItem {
  idx: number
  sel: string
  prop: string
  val: string
  important: boolean
  ctx: string
  file: string
  line: number
}

function detectarPisadasEnCss(css: string, fromRel: string, lineMap: LineOrigin[]): string[] {
  const root = postcss.parse(css, { from: fromRel })
  const decls: DeclItem[] = []
  let idx = 0

  root.walkDecls((decl) => {
    const rule = decl.parent
    if (!rule || rule.type !== 'rule') return
    const ctx: string[] = []
    let p = rule.parent
    while (p && p.type !== 'root') {
      if (p.type === 'atrule') ctx.unshift(`@${p.name} ${p.params}`)
      p = p.parent
    }
    if (ctx.some((c) => /^@(?:-webkit-)?keyframes\b/i.test(c))) return

    const mergedLine = decl.source?.start?.line ?? 1
    const origin = lineMap[mergedLine - 1] ?? { file: fromRel, line: mergedLine }
    for (const rawSel of rule.selectors) {
      decls.push({
        idx: idx++,
        sel: rawSel.replace(/\s+/g, ' ').trim(),
        prop: decl.prop.toLowerCase(),
        val: decl.value.trim(),
        important: Boolean(decl.important),
        ctx: ctx.join(' > '),
        file: origin.file,
        line: origin.line,
      })
    }
  })

  const hallazgos: string[] = []
  const esSelectorBaseSimple = (sel: string): boolean => /^\.[A-Za-z_][A-Za-z0-9_-]*$/.test(sel)
  const esOverrideEstadoOTema = (sel: string): boolean =>
    /(?::hover|:focus|:active|:disabled|:checked|:global\(|\[data-|\[aria-)/.test(sel)
  const esDescendienteOModificador = (baseSel: string, candSel: string): boolean => {
    if (candSel === baseSel || esOverrideEstadoOTema(candSel)) return false
    const esc = baseSel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    // Descendiente (ej. ".sm .trigger" o ".wrap > .trigger") o modificador compuesto (ej. ".trigger.compact")
    const descRe = new RegExp(`(?:\\s|>|\\+|~)${esc}(?:\\.[A-Za-z_][A-Za-z0-9_-]*)*$`)
    const modRe = new RegExp(`(?:^|\\s)${esc}\\.[A-Za-z_][A-Za-z0-9_-]*$`)
    const modPreRe = new RegExp(`(?:^|\\s)\\.[A-Za-z_][A-Za-z0-9_-]*${esc}$`)
    return descRe.test(candSel) || modRe.test(candSel) || modPreRe.test(candSel)
  }

  const CORTE_OFICIAL_RE =
    /(?:max-width\s*:\s*767\.98px|min-width\s*:\s*768px|max-width\s*:\s*1023\.98px|min-width\s*:\s*1024px|min-width\s*:\s*1920px|min-width\s*:\s*2560px)/i

  for (const a of decls) {
    if (!a.ctx || a.important || !/^@media\b/i.test(a.ctx)) continue
    const b = decls.find(
      (x) => x.idx > a.idx && x.sel === a.sel && x.prop === a.prop && x.ctx === ''
    )
    if (b && b.val !== a.val) {
      const clave = `${a.file}::${a.sel}::${a.prop}`
      if (clave in EXCEPCIONES_CASCADA) continue
      hallazgos.push(
        `${a.file}:${a.line} [${a.sel}] ${a.prop}: ${a.val} (${a.ctx}) pisada por ${b.file}:${b.line} (${b.val})`
      )
      continue
    }

    // También detectar selectores descendientes/modificadores base posteriores a cualquier corte oficial
    // que pisan una propiedad responsiva del selector base (ej. ".sm .trigger" pisando ".trigger").
    if (CORTE_OFICIAL_RE.test(a.ctx) && esSelectorBaseSimple(a.sel)) {
      const c = decls.find(
        (x) =>
          x.idx > a.idx &&
          x.ctx === '' &&
          x.prop === a.prop &&
          x.val !== a.val &&
          esDescendienteOModificador(a.sel, x.sel)
      )
      if (c) {
        const clave = `${a.file}::${a.sel}::${c.sel}::${a.prop}`
        if (clave in EXCEPCIONES_CASCADA) continue
        hallazgos.push(
          `${a.file}:${a.line} [${a.sel}] ${a.prop}: ${a.val} (${a.ctx}) pisada por selector derivado [${c.sel}] en ${c.file}:${c.line} (${c.val})`
        )
      }
    }
  }

  return hallazgos
}

describe('Cascada de @media en CSS (FC1)', () => {
  it('ninguna declaración dentro de @media queda pisada por una declaración posterior fuera de @media del mismo selector y propiedad', () => {
    const todosCss = walkCssFiles(SRC_DIR)
    const partesUsadas = new Set<string>()
    const hallazgos: string[] = []

    // Primero analizar los archivos principales (uniendo sus .parteN.css en orden de @import)
    for (const absPath of todosCss) {
      const rel = path.relative(ROOT_DIR, absPath).replace(/\\/g, '/')
      if (/\.parte\d+\.css$/.test(rel)) continue
      const { css, lineMap } = cargarCssUnido(absPath, partesUsadas)
      hallazgos.push(...detectarPisadasEnCss(css, rel, lineMap))
    }

    // Respaldo: si quedara algún .parteN.css no importado, analizarlo también por separado
    for (const absPath of todosCss) {
      const rel = path.relative(ROOT_DIR, absPath).replace(/\\/g, '/')
      if (!/\.parte\d+\.css$/.test(rel) || partesUsadas.has(rel)) continue
      const lines = fs.readFileSync(absPath, 'utf-8').split(/\r?\n/)
      const lineMap = lines.map((_, i) => ({ file: rel, line: i + 1 }))
      hallazgos.push(...detectarPisadasEnCss(lines.join('\n'), rel, lineMap))
    }

    expect(hallazgos).toEqual([])
  })

  it('EXCEPCIONES_CASCADA se mantiene vacía', () => {
    expect(Object.keys(EXCEPCIONES_CASCADA)).toEqual([])
  })

  it('B6: ningún archivo CSS editable declara reglas base top-level después de un bloque @media', () => {
    const todosCss = walkCssFiles(SRC_DIR)
    const hallazgos: string[] = []

    for (const absPath of todosCss) {
      const rel = path.relative(ROOT_DIR, absPath).replace(/\\/g, '/')
      if (ARCHIVOS_SOLO_LECTURA_MEDIA.has(rel)) continue
      const css = fs.readFileSync(absPath, 'utf-8')
      hallazgos.push(...detectarReglasBasePostMedia(css, rel))
    }

    expect(hallazgos).toEqual([])
  })
})
