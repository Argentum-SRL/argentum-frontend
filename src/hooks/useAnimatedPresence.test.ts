import { describe, expect, it, vi, afterEach } from 'vitest'
import {
  completeAnimatedPresenceExit,
  prefersReducedMotionNow,
  resolveInitialPresencePhase,
  shouldFinishPresenceOnAnimationEnd,
  transitionAnimatedPresence,
} from './useAnimatedPresence'

describe('useAnimatedPresence (ciclo de vida animado)', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('al montarse cerrado (isOpen=false) queda en closed y no entra en closing', () => {
    const initial = resolveInitialPresencePhase(false)
    expect(initial).toBe('closed')
    expect(transitionAnimatedPresence(initial, false, false)).toBe('closed')
  })

  it('al montarse abierto (isOpen=true) arranca en open', () => {
    expect(resolveInitialPresencePhase(true)).toBe('open')
  })

  it('cuando pasa de open a cerrado sin reduced-motion entra en closing y desmonta al terminar la animación', () => {
    const closing = transitionAnimatedPresence('open', false, false)
    expect(closing).toBe('closing')

    const finished = completeAnimatedPresenceExit(closing)
    expect(finished).toBe('closed')
  })

  it('cuando prefers-reduced-motion está activo desmonta de inmediato (0ms) sin pasar por closing', () => {
    const next = transitionAnimatedPresence('open', false, true)
    expect(next).toBe('closed')
  })

  it('si isOpen vuelve a true mientras está cerrando cancela el cierre limpiamente', () => {
    const closing = transitionAnimatedPresence('open', false, false)
    expect(closing).toBe('closing')

    const reopened = transitionAnimatedPresence(closing, true, false)
    expect(reopened).toBe('open')
    expect(completeAnimatedPresenceExit(reopened)).toBe('open')
  })

  it('ignora eventos animationend burbujeados desde hijos y solo cierra si target === currentTarget', () => {
    const parentNode = {} as EventTarget
    const childNode = {} as EventTarget

    expect(shouldFinishPresenceOnAnimationEnd('closing', childNode, parentNode)).toBe(false)
    expect(shouldFinishPresenceOnAnimationEnd('closing', parentNode, parentNode)).toBe(true)
    expect(shouldFinishPresenceOnAnimationEnd('open', parentNode, parentNode)).toBe(false)
    expect(shouldFinishPresenceOnAnimationEnd('closing', undefined, undefined)).toBe(true)
  })

  it('prefersReducedMotionNow detecta correctamente la media query de movimiento reducido', () => {
    vi.stubGlobal('window', {
      matchMedia: vi.fn().mockReturnValue({ matches: true }),
    })
    expect(prefersReducedMotionNow()).toBe(true)

    vi.stubGlobal('window', {
      matchMedia: vi.fn().mockReturnValue({ matches: false }),
    })
    expect(prefersReducedMotionNow()).toBe(false)
  })
})
