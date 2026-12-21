import { useCallback, useEffect, useState, type AnimationEvent } from 'react'

export type AnimatedPresencePhase = 'closed' | 'open' | 'closing'

export interface AnimatedPresenceResult {
  shouldRender: boolean
  isClosing: boolean
  onAnimationEnd: (event?: AnimationEvent<HTMLElement>) => void
}

/**
 * Consulta si el usuario tiene activada la preferencia de movimiento reducido.
 */
export function prefersReducedMotionNow(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

/**
 * Resuelve la fase inicial sin pasar nunca por 'closing' cuando arranca cerrado.
 */
export function resolveInitialPresencePhase(isOpen: boolean): AnimatedPresencePhase {
  return isOpen ? 'open' : 'closed'
}

/**
 * Calcula la siguiente fase del ciclo de vida animado ante un cambio de `isOpen`.
 */
export function transitionAnimatedPresence(
  current: AnimatedPresencePhase,
  isOpen: boolean,
  reducedMotion: boolean
): AnimatedPresencePhase {
  if (isOpen) {
    return 'open'
  }
  if (current === 'closed') {
    return 'closed'
  }
  if (reducedMotion) {
    return 'closed'
  }
  return 'closing'
}

/**
 * Finaliza la fase de cierre si sigue activa; no altera otros estados.
 */
export function completeAnimatedPresenceExit(
  current: AnimatedPresencePhase
): AnimatedPresencePhase {
  return current === 'closing' ? 'closed' : current
}

/**
 * Determina si un evento `animationend` pertenece al nodo principal y debe cerrar el ciclo.
 */
export function shouldFinishPresenceOnAnimationEnd(
  phase: AnimatedPresencePhase,
  target: EventTarget | null | undefined,
  currentTarget: EventTarget | null | undefined
): boolean {
  if (phase !== 'closing') return false
  if (target !== undefined && currentTarget !== undefined && target !== currentTarget) {
    return false
  }
  return true
}

/**
 * Hook liviano sin dependencias externas para diferir el desmontaje mientras corre
 * la animación de salida, con fallback temporal de seguridad y soporte inmediato
 * para `prefers-reduced-motion: reduce`.
 */
export function useAnimatedPresence(
  isOpen: boolean,
  fallbackMs: number = 240
): AnimatedPresenceResult {
  const [phase, setPhase] = useState<AnimatedPresencePhase>(() =>
    resolveInitialPresencePhase(isOpen)
  )
  const [prevIsOpen, setPrevIsOpen] = useState<boolean>(isOpen)

  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen)
    const nextPhase = transitionAnimatedPresence(phase, isOpen, prefersReducedMotionNow())
    if (nextPhase !== phase) {
      setPhase(nextPhase)
    }
  }

  useEffect(() => {
    if (phase !== 'closing') return
    const safeMs = Math.max(0, fallbackMs)
    const timer = window.setTimeout(() => {
      setPhase((current) => completeAnimatedPresenceExit(current))
    }, safeMs)
    return () => {
      window.clearTimeout(timer)
    }
  }, [phase, fallbackMs])

  const onAnimationEnd = useCallback(
    (event?: AnimationEvent<HTMLElement>) => {
      if (!shouldFinishPresenceOnAnimationEnd(phase, event?.target, event?.currentTarget)) {
        return
      }
      setPhase((current) => completeAnimatedPresenceExit(current))
    },
    [phase]
  )

  return {
    shouldRender: phase !== 'closed',
    isClosing: phase === 'closing',
    onAnimationEnd,
  }
}
