import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const UI_DIR = path.resolve(__dirname)
const SRC_DIR = path.resolve(UI_DIR, '..', '..')

interface CerrarSpec {
  css: string
  selector: string
  excepcion?: string
}

const CERRAR: CerrarSpec[] = [
  { css: 'components/ui/IconButton/IconButton.module.css', selector: '.close' },
  { css: 'pages/admin/AnimacionPreviewPage.module.css', selector: '.closeBtn', excepcion: 'separación 8px con .minimizeBtn en .dockActions < 2*10=20px; N máximo sin superposición = 4' },
]

const CORTES_OFICIALES_ANCHO = new Set([
  'max 767.98',
  'min 768',
  'max 1023.98',
  'min 1024',
])

// Única excepción de letra < 11px: letra de respaldo dentro de un ícono de 16px (<= 20px), no es texto de lectura.
const EXCEPCIONES_LETRA_CHICA = new Set([
  'CategoriaIcon.module.css::.size16 .fallbackText',
])

function walkCssFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walkCssFiles(full, acc)
    else if (entry.name.endsWith('.css')) acc.push(full)
  }
  return acc.sort()
}

function stripCssComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
}

interface CssBlock {
  selector: string
  rawBody: string
  cleanBody: string
  startLine: number
}

function extractCssBlocks(css: string, baseLine = 1, skipReducedMotion = false): CssBlock[] {
  const blocks: CssBlock[] = []
  let i = 0
  const n = css.length
  const lineAt = (idx: number) => baseLine + css.slice(0, idx).split('\n').length - 1

  while (i < n) {
    if (css[i] === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2)
      i = end === -1 ? n : end + 2
      continue
    }
    const open = css.indexOf('{', i)
    if (open === -1) break
    const selector = css.slice(i, open).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').trim()
    let depth = 1
    let j = open + 1
    while (j < n && depth > 0) {
      if (css[j] === '/' && css[j + 1] === '*') {
        const end = css.indexOf('*/', j + 2)
        j = end === -1 ? n : end + 2
        continue
      }
      if (css[j] === '{') depth++
      else if (css[j] === '}') depth--
      j++
    }
    const rawBody = css.slice(open + 1, j - 1)
    const bodyStartLine = lineAt(open + 1)
    if (selector.startsWith('@media') || selector.startsWith('@supports')) {
      if (!(skipReducedMotion && /prefers-reduced-motion/i.test(selector))) {
        blocks.push(...extractCssBlocks(rawBody, bodyStartLine, skipReducedMotion))
      }
    } else if (!selector.startsWith('@keyframes') && !selector.startsWith('@font-face')) {
      blocks.push({
        selector,
        rawBody,
        cleanBody: stripCssComments(rawBody),
        startLine: lineAt(i),
      })
    }
    i = j
  }
  return blocks
}

function extractMediaBlock(css: string, headerRe: RegExp): string {
  const clean = stripCssComments(css)
  const m = headerRe.exec(clean)
  if (!m) return ''
  let depth = 1
  let i = m.index + m[0].length
  while (i < clean.length && depth > 0) {
    if (clean[i] === '{') depth++
    else if (clean[i] === '}') depth--
    i++
  }
  return clean.slice(m.index + m[0].length, i - 1)
}

function resolverTamanoMinPx(val: string): number | null {
  const v = val.trim()
  const clampM = v.match(/^clamp\(\s*([^,]+),/)
  const target = clampM ? clampM[1].trim() : v
  const pxM = target.match(/^(-?[\d.]+)px$/i)
  if (pxM) return parseFloat(pxM[1])
  const remM = target.match(/^(-?[\d.]+)(rem|em)$/i)
  if (remM) return parseFloat(remM[1]) * 16
  return null
}

describe('Reglas responsive de componentes compartidos src/components/ui (F1)', () => {
  const cssFiles = walkCssFiles(UI_DIR)

  it('U1: ningún .css de src/components/ui tiene @media de ancho fuera de los oficiales (767.98 / 768 / 1023.98 / 1024)', () => {
    const ilegales: string[] = []
    for (const abs of cssFiles) {
      const rel = path.relative(UI_DIR, abs).replace(/\\/g, '/')
      const clean = stripCssComments(fs.readFileSync(abs, 'utf-8'))
      const re = /@media\s*([^{]+)\{/g
      let m: RegExpExecArray | null
      while ((m = re.exec(clean)) !== null) {
        const cond = m[1]
        for (const wm of cond.matchAll(/\(\s*(min|max)-width\s*:\s*([\d.]+)px\s*\)/gi)) {
          const key = `${wm[1].toLowerCase()} ${wm[2]}`
          if (!CORTES_OFICIALES_ANCHO.has(key)) {
            ilegales.push(`${rel}: @media ${cond.trim()}`)
          }
        }
      }
    }
    expect(ilegales).toEqual([])
  })

  it('U2: ningún font-size menor a 11px en .css de src/components/ui, salvo la excepción documentada', () => {
    const menores: string[] = []
    for (const abs of cssFiles) {
      const rel = path.relative(UI_DIR, abs).replace(/\\/g, '/')
      const blocks = extractCssBlocks(fs.readFileSync(abs, 'utf-8'))
      for (const blk of blocks) {
        for (const fm of blk.cleanBody.matchAll(/font-size\s*:\s*([^;!}]+)/gi)) {
          const px = resolverTamanoMinPx(fm[1])
          if (px !== null && px < 11) {
            const key = `${rel}::${blk.selector}`
            if (!EXCEPCIONES_LETRA_CHICA.has(key)) {
              menores.push(`${rel} [${blk.selector}] -> font-size: ${fm[1].trim()} (${px}px)`)
            }
          }
        }
      }
    }
    expect(menores).toEqual([])
  })

  it('U3: todo white-space: nowrap en src/components/ui tiene text-overflow: ellipsis, comentario nowrap-ok:, o pertenece a Modal.module.css/ModalFooter', () => {
    const sinProteccion: string[] = []
    for (const abs of cssFiles) {
      const rel = path.relative(UI_DIR, abs).replace(/\\/g, '/')
      if (rel === 'Modal/Modal.module.css' || rel === 'Modal/ModalFooter.module.css') continue
      const content = fs.readFileSync(abs, 'utf-8')
      const lines = content.split(/\r?\n/)
      const blocks = extractCssBlocks(content)
      for (const blk of blocks) {
        if (!/white-space\s*:\s*nowrap/i.test(blk.cleanBody)) continue
        const hasEllipsis = /text-overflow\s*:\s*ellipsis/i.test(blk.cleanBody)
        if (hasEllipsis) continue

        // Verificar que cada línea con white-space: nowrap dentro del bloque tenga /* nowrap-ok: ... */
        const rawLines = blk.rawBody.split(/\r?\n/)
        const cleanLines = blk.cleanBody.split(/\r?\n/)
        let allMarkedOk = true
        for (let idx = 0; idx < cleanLines.length; idx++) {
          if (/white-space\s*:\s*nowrap/i.test(cleanLines[idx])) {
            const rawLine = rawLines[idx] ?? ''
            if (!/\/\*\s*nowrap-ok\s*:/.test(rawLine)) {
              allMarkedOk = false
              const absLine = blk.startLine + idx
              sinProteccion.push(`${rel}:${absLine} [${blk.selector}] -> ${lines[absLine - 1]?.trim() ?? rawLine.trim()}`)
            }
          }
        }
        if (!allMarkedOk && sinProteccion.length === 0) {
          sinProteccion.push(`${rel} [${blk.selector}]`)
        }
      }
    }
    expect(sinProteccion).toEqual([])
  })

  it('U4: Modal usa IconButton variant="close" y IconButton.module.css define .close::before con inset: -6px para alcanzar 44px táctiles', () => {
    const modalTsx = fs.readFileSync(path.join(UI_DIR, 'Modal/Modal.tsx'), 'utf-8')
    expect(modalTsx).toMatch(/<IconButton\b[^>]*variant="close"/)

    const iconBtnCss = stripCssComments(fs.readFileSync(path.join(UI_DIR, 'IconButton/IconButton.module.css'), 'utf-8'))
    const closeBtnMatch = iconBtnCss.match(/\.close\s*\{([^}]*)\}/)
    expect(closeBtnMatch).not.toBeNull()
    expect(closeBtnMatch![1]).toMatch(/position\s*:\s*relative/)

    const beforeMatch = iconBtnCss.match(/\.close::before\s*\{([^}]*)\}/)
    expect(beforeMatch).not.toBeNull()
    expect(beforeMatch![1]).toMatch(/inset\s*:\s*-6px/)
  })

  it('U5: ConfirmModal.module.css no contiene 100vw', () => {
    const confirmCss = stripCssComments(fs.readFileSync(path.join(UI_DIR, 'ConfirmModal/ConfirmModal.module.css'), 'utf-8'))
    expect(confirmCss).not.toMatch(/100vw/i)
  })

  it('U6: Button.module.css pasa .btn a white-space: normal dentro de @media (max-width: 767.98px)', () => {
    const buttonCss = fs.readFileSync(path.join(UI_DIR, 'Button/Button.module.css'), 'utf-8')
    const mobileBlock = extractMediaBlock(buttonCss, /@media\s*\(\s*max-width\s*:\s*767\.98px\s*\)\s*\{/)
    expect(mobileBlock).not.toBe('')
    expect(mobileBlock).toMatch(/\.btn\s*\{[^}]*white-space\s*:\s*normal/)
  })

  it('U7: todo botón de cerrar en CERRAR tiene ::before/::after con inset >= 6px (o excepción documentada) y no hay selectores con "close"/"cerrar" fuera de CERRAR', () => {
    const fallos: string[] = []
    const cerrarKeys = new Set(CERRAR.map((item) => `${item.css}::${item.selector}`))

    for (const item of CERRAR) {
      const abs = path.join(SRC_DIR, item.css)
      if (!fs.existsSync(abs)) {
        fallos.push(`Falta archivo: ${item.css}`)
        continue
      }
      const blocks = extractCssBlocks(fs.readFileSync(abs, 'utf-8'), 1, true)
      const splitSel = (s: string) => s.split(',').map((p) => p.trim())

      const baseBlocks = blocks.filter((b) => splitSel(b.selector).includes(item.selector))
      if (item.excepcion === 'maqueta sin onClick' || item.excepcion?.startsWith('pendiente fase ')) {
        if (baseBlocks.length === 0) {
          fallos.push(`${item.css} [${item.selector}]: no se encontró el selector en CSS`)
        }
        continue
      }

      const hasNonStaticPos = baseBlocks.some((b) =>
        /position\s*:\s*(relative|absolute|fixed|sticky)\b/i.test(b.cleanBody)
      )
      if (!hasNonStaticPos) {
        fallos.push(`${item.css} [${item.selector}]: falta position no-static`)
      }

      const pseudoBlocks = blocks.filter((b) =>
        splitSel(b.selector).some(
          (p) => p === `${item.selector}::before` || p === `${item.selector}::after`
        )
      )
      if (pseudoBlocks.length === 0) {
        fallos.push(`${item.css} [${item.selector}]: falta ::before o ::after`)
        continue
      }

      const hasContentAbs = pseudoBlocks.some(
        (b) => /content\s*:\s*['"]['"]/i.test(b.cleanBody) && /position\s*:\s*absolute\b/i.test(b.cleanBody)
      )
      if (!hasContentAbs) {
        fallos.push(`${item.css} [${item.selector}]: el pseudo-elemento debe definir content: '' y position: absolute`)
      }

      const insetMatch = pseudoBlocks
        .map((b) => b.cleanBody.match(/inset\s*:\s*([^;!}]+)/i))
        .find((m) => m !== null)
      if (!insetMatch) {
        fallos.push(`${item.css} [${item.selector}]: falta inset negativo en pseudo-elemento`)
        continue
      }

      const insetVal = insetMatch[1].trim()
      if (!item.excepcion) {
        const singleNeg = insetVal.match(/^-(\d+)px$/i)
        if (!singleNeg || parseInt(singleNeg[1], 10) < 6) {
          fallos.push(`${item.css} [${item.selector}]: inset=${insetVal} (se esperaba -Npx con N >= 6)`)
        }
      } else {
        if (!/-\d+px/i.test(insetVal)) {
          fallos.push(`${item.css} [${item.selector}]: excepción sin inset negativo válido (${insetVal})`)
        }
      }
    }

    const todosCssSrc = walkCssFiles(SRC_DIR)
    for (const abs of todosCssSrc) {
      const rel = path.relative(SRC_DIR, abs).replace(/\\/g, '/')
      const blocks = extractCssBlocks(fs.readFileSync(abs, 'utf-8'), 1, true)
      for (const blk of blocks) {
        for (const part of blk.selector.split(',').map((s) => s.trim())) {
          if (/::?(hover|active|focus|disabled|before|after)/i.test(part)) continue
          for (const m of part.matchAll(/(\.[A-Za-z0-9_-]*(?:close|cerrar)[A-Za-z0-9_-]*)(?=$|[\s>+~,.[])/gi)) {
            const key = `${rel}::${m[1]}`
            if (!cerrarKeys.has(key)) {
              fallos.push(`Fuera de CERRAR: ${key} (selector "${part}")`)
            }
          }
        }
      }
    }

    expect(fallos).toEqual([])
  })

  it('U8: CategoriaSelector.module.css .categoriaGrid define grid-auto-rows: 1fr', () => {
    const catCss = stripCssComments(
      fs.readFileSync(path.join(UI_DIR, 'CategoriaSelector/CategoriaSelector.module.css'), 'utf-8')
    )
    const gridMatch = catCss.match(/\.categoriaGrid\s*\{([^}]*)\}/)
    expect(gridMatch).not.toBeNull()
    expect(gridMatch![1]).toMatch(/grid-auto-rows\s*:\s*1fr\b/)
  })

  it('U9: controles pequeños móviles garantizan área táctil >= 44×44px (incluyendo ::before)', () => {
    // 1) Button.module.css (.sizeSm::before con min-width/min-height >= 44px)
    const buttonCss = stripCssComments(
      fs.readFileSync(path.join(UI_DIR, 'Button/Button.module.css'), 'utf-8')
    )
    const sizeSmBefore = buttonCss.match(/\.sizeSm::before\s*\{([^}]*)\}/)
    expect(sizeSmBefore).not.toBeNull()
    expect(sizeSmBefore![1]).toMatch(/min-width\s*:\s*max\(\s*100%\s*,\s*44px\s*\)/)
    expect(sizeSmBefore![1]).toMatch(/min-height\s*:\s*max\(\s*100%\s*,\s*44px\s*\)/)

    // 2) IconButton.module.css (.sizeSm, .sizeMd, .sizeLg con width/height + 2*|inset| >= 44px)
    const iconCss = stripCssComments(
      fs.readFileSync(path.join(UI_DIR, 'IconButton/IconButton.module.css'), 'utf-8')
    )
    for (const cls of ['sizeSm', 'sizeMd', 'sizeLg']) {
      const base = iconCss.match(new RegExp(`\\.${cls}\\s*\\{([^}]*)\\}`))
      const before = iconCss.match(new RegExp(`\\.${cls}::before\\s*\\{([^}]*)\\}`))
      expect(base, `Falta .${cls} en IconButton.module.css`).not.toBeNull()
      expect(before, `Falta .${cls}::before en IconButton.module.css`).not.toBeNull()
      const w = Number(base![1].match(/width\s*:\s*(\d+)px/)?.[1] ?? 0)
      const h = Number(base![1].match(/height\s*:\s*(\d+)px/)?.[1] ?? 0)
      const inset = Number(before![1].match(/inset\s*:\s*-(\d+)px/)?.[1] ?? 0)
      expect(w + inset * 2).toBeGreaterThanOrEqual(44)
      expect(h + inset * 2).toBeGreaterThanOrEqual(44)
    }

    // 3) CategoriaSelector.module.css (.subcatChip::before en @media (max-width: 767.98px))
    const catCss = fs.readFileSync(
      path.join(UI_DIR, 'CategoriaSelector/CategoriaSelector.module.css'),
      'utf-8'
    )
    const catMobile = extractMediaBlock(catCss, /@media\s*\(\s*max-width\s*:\s*767\.98px\s*\)\s*\{/)
    const subcatBefore = catMobile.match(/\.subcatChip::before\s*\{([^}]*)\}/)
    expect(subcatBefore).not.toBeNull()
    expect(subcatBefore![1]).toMatch(/min-width\s*:\s*max\(\s*100%\s*,\s*44px\s*\)/)
    expect(subcatBefore![1]).toMatch(/min-height\s*:\s*max\(\s*100%\s*,\s*44px\s*\)/)

    // 4) PresupuestoModal.module.css (.customSubcatBtn::before >= 44×44px)
    const presCss = stripCssComments(
      fs.readFileSync(path.join(SRC_DIR, 'components/presupuestos/PresupuestoModal.module.css'), 'utf-8')
    )
    const customBefore = presCss.match(/\.customSubcatBtn::before\s*\{([^}]*)\}/)
    expect(customBefore).not.toBeNull()
    expect(customBefore![1]).toMatch(/min-width\s*:\s*max\(\s*100%\s*,\s*44px\s*\)/)
    expect(customBefore![1]).toMatch(/min-height\s*:\s*max\(\s*100%\s*,\s*44px\s*\)/)
  })

  it('U10: CategoriaSelector.module.css .categoriaGrid mantiene separación >= 8px', () => {
    const tokensCss = stripCssComments(
      fs.readFileSync(path.join(SRC_DIR, 'styles/tokens.css'), 'utf-8')
    )
    const spaceTokens: Record<string, number> = {}
    for (const m of tokensCss.matchAll(/(--space-[a-z0-9-]+)\s*:\s*(\d+(?:\.\d+)?)px\s*;/gi)) {
      spaceTokens[m[1]] = parseFloat(m[2])
    }

    const catCss = stripCssComments(
      fs.readFileSync(path.join(UI_DIR, 'CategoriaSelector/CategoriaSelector.module.css'), 'utf-8')
    )
    const gridMatch = catCss.match(/\.categoriaGrid\s*\{([^}]*)\}/)
    expect(gridMatch).not.toBeNull()
    const gapMatch = gridMatch![1].match(/(?:^|[;\s])gap\s*:\s*([^;!}]+)/i)
    expect(gapMatch).not.toBeNull()
    const rawGap = gapMatch![1].trim()
    let gapPx = 0
    const varMatch = rawGap.match(/^var\(\s*(--[a-z0-9-]+)\s*\)$/i)
    if (varMatch && spaceTokens[varMatch[1]] !== undefined) {
      gapPx = spaceTokens[varMatch[1]]
    } else {
      const pxMatch = rawGap.match(/^(\d+(?:\.\d+)?)px$/i)
      if (pxMatch) gapPx = parseFloat(pxMatch[1])
    }
    expect(gapPx).toBeGreaterThanOrEqual(8)
  })
})
