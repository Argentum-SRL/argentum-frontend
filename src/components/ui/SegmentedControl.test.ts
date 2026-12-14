import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import type { SegmentedControlSize, SegmentedControlProps } from './SegmentedControl'
import {
  SEGMENTED_DRAG_THRESHOLD_PX,
  SEGMENTED_RUBBER_MAX_PX,
  aplicarResistenciaElastica,
  calcularPosicionArrastre,
  encontrarIndiceMasCercano,
  resolverSeleccionAlSoltar,
  type SegmentRect,
} from './segmentedControlDrag'

const UI_DIR = path.resolve(__dirname)
const SRC_DIR = path.resolve(__dirname, '../..')
const TOKENS_PATH = path.resolve(__dirname, '../../styles/tokens.css')

function extractMediaBlocks(css: string, mediaRegex: RegExp): string[] {
  const blocks: string[] = []
  let searchFrom = 0
  while (searchFrom < css.length) {
    const slice = css.slice(searchFrom)
    const m = slice.match(mediaRegex)
    if (!m || m.index === undefined) break
    const absStart = searchFrom + m.index
    const openBrace = css.indexOf('{', absStart)
    if (openBrace === -1) break
    let depth = 0
    let endIdx = -1
    for (let i = openBrace; i < css.length; i++) {
      if (css[i] === '{') depth++
      else if (css[i] === '}') {
        depth--
        if (depth === 0) {
          endIdx = i
          break
        }
      }
    }
    if (endIdx === -1) break
    blocks.push(css.slice(openBrace + 1, endIdx))
    searchFrom = endIdx + 1
  }
  return blocks
}

function walkTsxFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      const norm = full.replace(/\\/g, '/')
      if (norm.includes('/pages/admin/diseno')) continue
      walkTsxFiles(full, out)
    } else if (entry.name.endsWith('.tsx') && !entry.name.endsWith('.test.tsx')) {
      out.push(full)
    }
  }
  return out
}

function extractSegmentedControlTags(content: string): string[] {
  const tags: string[] = []
  let idx = 0
  while (idx < content.length) {
    const pos = content.indexOf('<SegmentedControl', idx)
    if (pos === -1) break
    const nextChar = content[pos + '<SegmentedControl'.length]
    if (nextChar !== '<' && !/\s/.test(nextChar) && nextChar !== '>') {
      idx = pos + '<SegmentedControl'.length
      continue
    }
    let braceDepth = 0
    let quote: string | null = null
    let i = pos + '<SegmentedControl'.length
    while (i < content.length) {
      const ch = content[i]
      if (quote) {
        if (ch === '\\') {
          i += 2
          continue
        }
        if (ch === quote) quote = null
        i++
        continue
      }
      if (ch === "'" || ch === '"' || ch === '`') {
        quote = ch
        i++
        continue
      }
      if (ch === '{') braceDepth++
      else if (ch === '}') braceDepth = Math.max(0, braceDepth - 1)
      else if (braceDepth === 0 && ch === '/' && content[i + 1] === '>') {
        tags.push(content.slice(pos, i + 2))
        i += 2
        break
      }
      i++
    }
    idx = i
  }
  return tags
}

describe('FS1 / FS1B / FS1C: Verificación estática de SegmentedControl y sus tamaños', () => {
  it('SegmentedControl.module.css no contiene "flex: 1 1 0" en .pill ni en fullWidth', () => {
    const css = fs.readFileSync(path.join(UI_DIR, 'SegmentedControl.module.css'), 'utf-8')
    const pillBlock = css.match(/\.pill\s*\{[^}]*\}/)?.[0] ?? ''
    expect(pillBlock).not.toContain('flex: 1 1 0')
    expect(css).not.toContain('flex: 1 1 0')
  })

  it('SegmentedControl.module.css contiene grid-auto-columns y --selector-pill-h-sm', () => {
    const css = fs.readFileSync(path.join(UI_DIR, 'SegmentedControl.module.css'), 'utf-8')
    expect(css).toContain('grid-auto-columns')
    expect(css).toContain('--selector-pill-h-sm')
  })

  it('T1: tokens.css define --selector-pill-h-sm: 28px, --selector-pill-h: 32px, --selector-pill-h-lg: 36px, --selector-pill-h-stacked: 44px, --selector-touch: 44px y --radius-selector-pill: 8px', () => {
    const tokens = fs.readFileSync(TOKENS_PATH, 'utf-8')
    expect(tokens).toMatch(/--selector-pill-h-sm:\s*28px\s*;/)
    expect(tokens).toMatch(/--selector-pill-h:\s*32px\s*;/)
    expect(tokens).toMatch(/--selector-pill-h-lg:\s*36px\s*;/)
    expect(tokens).toMatch(/--selector-pill-h-stacked:\s*44px\s*;/)
    expect(tokens).toMatch(/--selector-touch:\s*44px\s*;/)
    expect(tokens).toMatch(/--radius-selector-pill:\s*8px\s*;/)
  })

  it('T2: ni tokens.css ni SegmentedControl.module.css reasignan --selector-pill-h* ni min-height dentro de pointer: coarse', () => {
    const tokens = fs.readFileSync(TOKENS_PATH, 'utf-8')
    const css = fs.readFileSync(path.join(UI_DIR, 'SegmentedControl.module.css'), 'utf-8')
    for (const block of extractMediaBlocks(tokens, /@media[^{]*pointer:\s*coarse[^{]*\{/)) {
      expect(block).not.toMatch(/--selector-pill-h/)
      expect(block).not.toMatch(/min-height/)
    }
    for (const block of extractMediaBlocks(css, /@media[^{]*pointer:\s*coarse[^{]*\{/)) {
      expect(block).not.toMatch(/--selector-pill-h/)
      expect(block).not.toMatch(/min-height/)
    }
  })

  it('T3: SegmentedControl.module.css contiene .pill::before con --selector-touch y position: relative en .pill', () => {
    const css = fs.readFileSync(path.join(UI_DIR, 'SegmentedControl.module.css'), 'utf-8')
    const pillBlock = css.match(/\.pill\s*\{[^}]*\}/)?.[0] ?? ''
    const beforeBlock = css.match(/\.pill::before\s*\{[^}]*\}/)?.[0] ?? ''
    expect(pillBlock).toMatch(/position:\s*relative/)
    expect(beforeBlock).toContain('--selector-touch')
  })

  it('T4: .fullWidth .pill no declara padding con valor vertical (solo padding-inline)', () => {
    const css = fs.readFileSync(path.join(UI_DIR, 'SegmentedControl.module.css'), 'utf-8')
    const fullWidthPill = css.match(/\.fullWidth\s+\.pill\s*\{[^}]*\}/)?.[0] ?? ''
    expect(fullWidthPill).toContain('padding-inline:')
    expect(fullWidthPill).not.toMatch(/(?:^|[;\s])padding\s*:/)
    expect(fullWidthPill).not.toMatch(/padding-block/)
  })

  it('SegmentedControl.tsx exporta el tipo de size con sm, md y lg', () => {
    const tsx = fs.readFileSync(path.join(UI_DIR, 'SegmentedControl.tsx'), 'utf-8')
    expect(tsx).toMatch(/export\s+type\s+SegmentedControlSize\s*=\s*'sm'\s*\|\s*'md'\s*\|\s*'lg'/)

    // Verificación de tipos en tiempo de compilación para los tres tamaños permitidos
    const tamanos: SegmentedControlSize[] = ['sm', 'md', 'lg']
    const sizePropCheck: SegmentedControlProps['size'] = tamanos[0]
    expect(tamanos).toEqual(['sm', 'md', 'lg'])
    expect(sizePropCheck).toBe('sm')
  })

  it('SegmentedControl.module.css contiene un bloque @media (max-width: 767.98px) con flex-wrap: wrap para el track inline', () => {
    const css = fs.readFileSync(path.join(UI_DIR, 'SegmentedControl.module.css'), 'utf-8')
    const blocks = extractMediaBlocks(css, /@media\s*\(max-width:\s*767\.98px\)\s*\{/)
    expect(blocks.length).toBeGreaterThan(0)
    const mediaBlock = blocks[0]
    expect(mediaBlock).toContain('.track')
    expect(mediaBlock).toContain('display: flex')
    expect(mediaBlock).toContain('flex-wrap: wrap')
    expect(mediaBlock).toContain('flex: 1 1 auto')
    expect(mediaBlock).toContain('min-width: min(max-content, 100%)')
  })

  it('T5: todo <SegmentedControl de src (excluyendo tests y admin/diseno) tiene prop size= explícita', () => {
    const files = walkTsxFiles(SRC_DIR)
    const missing: string[] = []
    let totalFound = 0
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf-8')
      const matches = content.match(/<SegmentedControl(?=[\s<>])/g) ?? []
      if (matches.length === 0) continue
      const tags = extractSegmentedControlTags(content)
      expect(tags.length).toBe(matches.length)
      for (const tag of tags) {
        totalFound++
        if (!/\bsize=(?:"(?:sm|md|lg)"|'?(?:sm|md|lg)'?|\{)/.test(tag)) {
          missing.push(`${path.relative(SRC_DIR, file)}: ${tag.slice(0, 80)}`)
        }
      }
    }
    expect(totalFound).toBeGreaterThan(0)
    expect(missing).toEqual([])
  })

  it('SG.1: la clase .label tiene white-space: nowrap y no vuelve a normal en fullWidth', () => {
    const css = fs.readFileSync(path.join(UI_DIR, 'SegmentedControl.module.css'), 'utf-8')
    const limpio = css.replace(/\/\*[\s\S]*?\*\//g, '')
    const labelBlock = limpio.match(/(?:^|\})\s*\.label\s*\{([^{}]*)\}/)?.[1] ?? ''
    expect(labelBlock).toMatch(/white-space\s*:\s*nowrap/)
    expect(limpio).not.toMatch(/\.fullWidth\s+\.label\s*\{[^{}]*white-space\s*:\s*normal/)
  })

  it('SG.2: ocultarIconosEnCelular oculta el ícono solo en @media (max-width: 767.98px)', () => {
    const tsx = fs.readFileSync(path.join(UI_DIR, 'SegmentedControl.tsx'), 'utf-8')
    const css = fs.readFileSync(path.join(UI_DIR, 'SegmentedControl.module.css'), 'utf-8')
    expect(tsx).toMatch(/ocultarIconosEnCelular\?\s*:\s*boolean/)
    expect(tsx).toMatch(/ocultarIconosEnCelular\s*=\s*false/)
    expect(tsx).toMatch(/ocultarIconosEnCelular\s*\?\s*styles\.iconOcultoCelular/)

    const mobileBlocks = extractMediaBlocks(css, /@media\s*\(max-width:\s*767\.98px\)\s*\{/)
    expect(mobileBlocks.length).toBe(1)
    expect(mobileBlocks[0]).toMatch(/\.iconOcultoCelular\s*\{[^{}]*display\s*:\s*none/)

    // Fuera del @media de celular no debe ocultarse el ícono
    const sinMobile = css.replace(
      /@media\s*\(max-width:\s*767\.98px\)\s*\{[\s\S]*?\n\}/,
      '',
    )
    expect(sinMobile).not.toMatch(/\.iconOcultoCelular\s*\{[^{}]*display\s*:\s*none/)
  })

  it('SG.3: PresupuestoModal pasa ocultarIconosEnCelular al selector de período', () => {
    const modalPath = path.join(SRC_DIR, 'components/presupuestos/PresupuestoModal.tsx')
    const tsx = fs.readFileSync(modalPath, 'utf-8')
    const tags = extractSegmentedControlTags(tsx)
    const periodoTag = tags.find((t) => /ariaLabel="Periodo de tiempo"/.test(t))
    expect(periodoTag, 'Debe existir SegmentedControl de Periodo de tiempo').toBeDefined()
    expect(periodoTag).toMatch(/\bocultarIconosEnCelular\b/)
  })
})

describe('Tanda C: SegmentedControl riel sin borde y arrastre elástico estilo iOS', () => {
  const rectsTresOpciones: SegmentRect[] = [
    { left: 4, top: 4, width: 100, height: 32 },
    { left: 110, top: 4, width: 100, height: 32 },
    { left: 216, top: 4, width: 100, height: 32 },
  ]

  it('TC.1: riel sin borde (border: none), fondo suave en Light/Dark y sin infracciones R14', () => {
    const css = fs.readFileSync(path.join(UI_DIR, 'SegmentedControl.module.css'), 'utf-8')
    const limpio = css.replace(/\/\*[\s\S]*?\*\//g, '')
    const trackBlock = limpio.match(/\.track\s*\{([^{}]*)\}/)?.[1] ?? ''
    expect(trackBlock).toMatch(/border\s*:\s*none/)
    expect(trackBlock).toMatch(/background\s*:\s*rgba\(\s*10,\s*13,\s*18,\s*0\.04\s*\)/)
    expect(trackBlock).toMatch(/border-radius\s*:\s*9999px/)

    expect(limpio).toMatch(/:global\(\[data-theme="dark"\]\)\s*\.track/)
    expect(limpio).toMatch(/:global\(\.dark\)\s*\.track/)
    expect(limpio).toMatch(/rgba\(\s*255,\s*255,\s*255,\s*0\.04\s*\)/)

    // Cumplimiento estricto R14
    expect(limpio).not.toMatch(/(?:^|[;\s])transform\s*:/i)
    expect(limpio).not.toMatch(/(?:^|[;\s])z-index\s*:/i)
    expect(limpio).not.toMatch(/!important/i)
    expect(limpio).toMatch(/cubic-bezier\(\s*0\.2,\s*0\.8,\s*0\.2,\s*1\s*\)/)
  })

  it('TC.2: SegmentedControl.tsx expone handlers de arrastre y captura de puntero', () => {
    const tsx = fs.readFileSync(path.join(UI_DIR, 'SegmentedControl.tsx'), 'utf-8')
    expect(tsx).toContain('onPointerDown=')
    expect(tsx).toContain('onPointerMove=')
    expect(tsx).toContain('onPointerUp=')
    expect(tsx).toContain('onPointerCancel=')
    expect(tsx).toContain('setPointerCapture')
  })

  it('TC.3: respeta el umbral mínimo de arrastre para no interferir con clics rápidos', () => {
    const debajo = calcularPosicionArrastre({
      startClientX: 100,
      currentClientX: 100 + SEGMENTED_DRAG_THRESHOLD_PX - 1,
      wasDragging: false,
      baseLeft: 4,
      thumbWidth: 100,
      rects: rectsTresOpciones,
    })
    expect(debajo.isDragging).toBe(false)
    expect(debajo.left).toBe(4)

    const encima = calcularPosicionArrastre({
      startClientX: 100,
      currentClientX: 100 + SEGMENTED_DRAG_THRESHOLD_PX,
      wasDragging: false,
      baseLeft: 4,
      thumbWidth: 100,
      rects: rectsTresOpciones,
    })
    expect(encima.isDragging).toBe(true)
    expect(encima.left).toBe(4 + SEGMENTED_DRAG_THRESHOLD_PX)
  })

  it('TC.4: aplica resistencia elástica amortiguada en extremos izquierdo y derecho con tope máximo', () => {
    // Dentro del rango: sin amortiguación
    expect(aplicarResistenciaElastica(110, 4, 216)).toBe(110)

    // Exceso izquierdo (menor que min = 4)
    const izqLeve = aplicarResistenciaElastica(-16, 4, 216)
    const izqFuerte = aplicarResistenciaElastica(-500, 4, 216)
    expect(izqLeve).toBeLessThan(4)
    expect(izqLeve).toBeGreaterThan(4 - SEGMENTED_RUBBER_MAX_PX)
    expect(izqFuerte).toBeLessThan(izqLeve)
    expect(izqFuerte).toBeGreaterThan(4 - SEGMENTED_RUBBER_MAX_PX)

    // Exceso derecho (mayor que max = 216)
    const derLeve = aplicarResistenciaElastica(240, 4, 216)
    const derFuerte = aplicarResistenciaElastica(900, 4, 216)
    expect(derLeve).toBeGreaterThan(216)
    expect(derLeve).toBeLessThan(216 + SEGMENTED_RUBBER_MAX_PX)
    expect(derFuerte).toBeGreaterThan(derLeve)
    expect(derFuerte).toBeLessThan(216 + SEGMENTED_RUBBER_MAX_PX)

    // Integrado en calcularPosicionArrastre al arrastrar pasado el extremo izquierdo y derecho
    const dragIzq = calcularPosicionArrastre({
      startClientX: 50,
      currentClientX: -150,
      wasDragging: true,
      baseLeft: 4,
      thumbWidth: 100,
      rects: rectsTresOpciones,
    })
    expect(dragIzq.left).toBeLessThan(4)
    expect(dragIzq.left).toBeGreaterThan(4 - SEGMENTED_RUBBER_MAX_PX)
    expect(dragIzq.nearestIndex).toBe(0)

    const dragDer = calcularPosicionArrastre({
      startClientX: 250,
      currentClientX: 550,
      wasDragging: true,
      baseLeft: 216,
      thumbWidth: 100,
      rects: rectsTresOpciones,
    })
    expect(dragDer.left).toBeGreaterThan(216)
    expect(dragDer.left).toBeLessThan(216 + SEGMENTED_RUBBER_MAX_PX)
    expect(dragDer.nearestIndex).toBe(2)
  })

  it('TC.5: encaja en la opción habilitada más cercana al soltar y omite opciones deshabilitadas o cancelación', () => {
    const rectsConDisabled: SegmentRect[] = [
      { left: 4, top: 4, width: 100, height: 32 },
      { left: 110, top: 4, width: 100, height: 32, disabled: true },
      { left: 216, top: 4, width: 100, height: 32 },
    ]
    // Centro sobre la opción 1 (disabled) debe resolver hacia la habilitada más cercana
    expect(encontrarIndiceMasCercano(rectsConDisabled, 175)).toBe(2)
    expect(encontrarIndiceMasCercano(rectsConDisabled, 145)).toBe(0)

    const opciones = [
      { value: 'a' },
      { value: 'b', disabled: true },
      { value: 'c' },
    ]
    // Arrastre válido a opción habilitada distinta -> dispara nuevo valor
    expect(
      resolverSeleccionAlSoltar({
        isDragging: true,
        cancelled: false,
        currentIndex: 0,
        nearestIndex: 2,
        options: opciones,
      }),
    ).toBe('c')

    // Soltar en el mismo índice -> null (sin onChange redundante)
    expect(
      resolverSeleccionAlSoltar({
        isDragging: true,
        cancelled: false,
        currentIndex: 0,
        nearestIndex: 0,
        options: opciones,
      }),
    ).toBeNull()

    // Cancelado (onPointerCancel) -> null
    expect(
      resolverSeleccionAlSoltar({
        isDragging: true,
        cancelled: true,
        currentIndex: 0,
        nearestIndex: 2,
        options: opciones,
      }),
    ).toBeNull()

    // Opción destino deshabilitada -> null
    expect(
      resolverSeleccionAlSoltar({
        isDragging: true,
        cancelled: false,
        currentIndex: 0,
        nearestIndex: 1,
        options: opciones,
      }),
    ).toBeNull()
  })
})
