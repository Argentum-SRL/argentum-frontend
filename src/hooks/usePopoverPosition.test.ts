import { describe, it, expect, vi } from 'vitest'
import {
  calculatePopoverPosition,
  attachPopoverViewportListeners,
  type PopoverListenersEnv,
} from './usePopoverPosition'

describe('usePopoverPosition', () => {
  it('abre hacia abajo por defecto y calcula maxHeight dinámico según el espacio disponible', () => {
    const pos = calculatePopoverPosition({
      triggerRect: { top: 100, bottom: 140, left: 40, right: 200, width: 160, height: 40 },
      popoverWidth: 240,
      popoverHeight: 280,
      viewport: { width: 1280, height: 400 },
      align: 'start',
      offset: 8,
      margin: 12,
      preferredMaxHeight: 360,
    })

    // Espacio abajo: 400 - 140 - 8 - 12 = 240 (mayor que espacio arriba: 100 - 8 - 12 = 80)
    expect(pos.placement).toBe('bottom')
    expect(pos.top).toBe(148)
    expect(pos.bottom).toBeUndefined()
    expect(pos.left).toBe(40)
    expect(pos.maxHeight).toBe(240)
    expect(pos.maxWidth).toBe(1256)
  })

  it('hace flip automático hacia arriba cuando no entra abajo y hay más espacio arriba', () => {
    const pos = calculatePopoverPosition({
      triggerRect: { top: 520, bottom: 560, left: 100, right: 260, width: 160, height: 40 },
      popoverWidth: 220,
      popoverHeight: 260,
      viewport: { width: 1280, height: 640 },
      align: 'start',
      offset: 8,
      margin: 12,
      preferredMaxHeight: 320,
    })

    // Espacio abajo: 640 - 560 - 8 - 12 = 60; espacio arriba: 520 - 8 - 12 = 500
    expect(pos.placement).toBe('top')
    expect(pos.top).toBeUndefined()
    expect(pos.bottom).toBe(640 - 520 + 8)
    expect(pos.maxHeight).toBe(320)
  })

  it('clampea horizontalmente por derecha e izquierda en viewport de 320px sin desbordar', () => {
    // Desborde por derecha con align start
    const rightClamp = calculatePopoverPosition({
      triggerRect: { top: 60, bottom: 100, left: 220, right: 308, width: 88, height: 40 },
      popoverWidth: 260,
      popoverHeight: 200,
      viewport: { width: 320, height: 640 },
      align: 'start',
      margin: 12,
    })

    expect(rightClamp.maxWidth).toBe(296)
    expect(rightClamp.left).toBe(320 - 260 - 12)
    expect(rightClamp.left + 260).toBeLessThanOrEqual(320 - 12)

    // Desborde por izquierda con align end
    const leftClamp = calculatePopoverPosition({
      triggerRect: { top: 60, bottom: 100, left: 12, right: 80, width: 68, height: 40 },
      popoverWidth: 260,
      popoverHeight: 200,
      viewport: { width: 320, height: 640 },
      align: 'end',
      margin: 12,
    })

    expect(leftClamp.left).toBe(12)
    expect(leftClamp.left + 260).toBeLessThanOrEqual(320 - 12)

    // Popover más ancho que el viewport 320px se acota a 320 - 2*margin
    const oversized = calculatePopoverPosition({
      triggerRect: { top: 60, bottom: 100, left: 10, right: 310, width: 300, height: 40 },
      popoverWidth: 360,
      popoverHeight: 200,
      viewport: { width: 320, height: 640 },
      align: 'match-trigger',
      minWidth: 340,
      margin: 12,
    })

    expect(oversized.width).toBe(296)
    expect(oversized.left).toBe(12)
  })

  it('limpia listeners de scroll, resize, visualViewport y cancela rAF pendiente al desmontar', () => {
    const added: Array<{ target: string; type: string; listener: unknown }> = []
    const removed: Array<{ target: string; type: string; listener: unknown }> = []
    let scheduledCb: FrameRequestCallback | null = null
    const cancelledIds: number[] = []

    const env: PopoverListenersEnv = {
      addEventListener: (type, listener) => {
        added.push({ target: 'window', type, listener })
      },
      removeEventListener: (type, listener) => {
        removed.push({ target: 'window', type, listener })
      },
      visualViewport: {
        addEventListener: (type, listener) => {
          added.push({ target: 'vv', type, listener })
        },
        removeEventListener: (type, listener) => {
          removed.push({ target: 'vv', type, listener })
        },
      },
      requestAnimationFrame: (cb) => {
        scheduledCb = cb
        return 42
      },
      cancelAnimationFrame: (id) => {
        cancelledIds.push(id)
      },
    }

    const onUpdate = vi.fn()
    const cleanup = attachPopoverViewportListeners(env, onUpdate)

    expect(added.map((e) => `${e.target}:${e.type}`)).toEqual([
      'window:scroll',
      'window:resize',
      'vv:resize',
      'vv:scroll',
    ])

    // Disparar evento para encolar un rAF pendiente antes de desmontar
    const scrollListener = added[0].listener as () => void
    scrollListener()
    expect(scheduledCb).not.toBeNull()
    expect(onUpdate).not.toHaveBeenCalled()

    cleanup()

    expect(cancelledIds).toEqual([42])
    expect(removed.map((e) => `${e.target}:${e.type}`)).toEqual([
      'window:scroll',
      'window:resize',
      'vv:resize',
      'vv:scroll',
    ])
  })
})
