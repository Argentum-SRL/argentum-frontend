import { useEffect, useRef, useState } from 'react'
import { getContinuousMoonProgress, getStaticMoonProgress } from './lunarClock'

/**
 * Ciclo lunar contemplativo de 14s para el escenario nocturno de escritorio y tablet
 * sincronizado con el reloj lunar continuo de sesión (sin saltos al navegar entre rutas auth).
 */
export function useDesktopLunarCycle() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })
  const [progress, setProgress] = useState(getStaticMoonProgress)
  const rafRef = useRef<number | null>(null)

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
    }
    document.addEventListener('visibilitychange', onVis)

    const step = (timestamp: number) => {
      if (visible) {
        setProgress(getContinuousMoonProgress(timestamp))
      }
      rafRef.current = requestAnimationFrame(step)
    }

    rafRef.current = requestAnimationFrame(step)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [prefersReducedMotion])

  return prefersReducedMotion ? 0.16 : progress
}
