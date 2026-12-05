import { useEffect, useRef, useState } from 'react'

const HERO_LUNAR_CYCLE_MS = 14000
const INITIAL_CRESCENT_PROGRESS = 0.16

/**
 * Ciclo lunar contemplativo de 14s para el escenario nocturno de escritorio y tablet
 * (se pausa si la pestaña está oculta y respeta `prefers-reduced-motion`).
 */
export function useDesktopLunarCycle() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })
  const [progress, setProgress] = useState(INITIAL_CRESCENT_PROGRESS)
  const rafRef = useRef<number | null>(null)
  const startRef = useRef<number | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (prefersReducedMotion) return

    let visible = !document.hidden
    const onVis = () => {
      visible = !document.hidden
      if (!visible) startRef.current = null
    }
    document.addEventListener('visibilitychange', onVis)

    const initialOffsetMs = INITIAL_CRESCENT_PROGRESS * HERO_LUNAR_CYCLE_MS
    const step = (timestamp: number) => {
      if (visible) {
        if (startRef.current === null) {
          startRef.current = timestamp - initialOffsetMs
        }
        const elapsed = timestamp - startRef.current
        setProgress((elapsed / HERO_LUNAR_CYCLE_MS) % 1)
      }
      rafRef.current = requestAnimationFrame(step)
    }

    rafRef.current = requestAnimationFrame(step)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [prefersReducedMotion])

  return prefersReducedMotion ? INITIAL_CRESCENT_PROGRESS : progress
}
