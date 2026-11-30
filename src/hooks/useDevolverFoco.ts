import { useEffect, useRef } from 'react'
import { esPunteroFino } from '@/utils/foco'

interface ElementoEnfocable {
  focus: (options?: FocusOptions) => void
}

/** Decide si corresponde devolver el foco al elemento previo tras cerrar un diálogo. */
export function debeDevolverFoco(
  el: unknown,
  punteroFino: boolean,
  enDocumento: boolean
): el is ElementoEnfocable {
  if (!punteroFino || !enDocumento || el === null || el === undefined) {
    return false
  }
  return typeof (el as { focus?: unknown }).focus === 'function'
}

/**
 * Guarda el elemento con foco al abrir un diálogo y lo devuelve al cerrar o desmontar,
 * solo cuando el dispositivo usa puntero fino (nunca en celular).
 */
export function useDevolverFoco(abierto: boolean): void {
  const elementoPrevioRef = useRef<Element | null>(null)
  const estabaAbiertoRef = useRef(false)

  useEffect(() => {
    if (abierto) {
      if (!estabaAbiertoRef.current && typeof document !== 'undefined') {
        elementoPrevioRef.current = document.activeElement
      }
      estabaAbiertoRef.current = true
      return
    }

    if (estabaAbiertoRef.current) {
      estabaAbiertoRef.current = false
      const previo = elementoPrevioRef.current
      elementoPrevioRef.current = null
      const enDoc =
        typeof document !== 'undefined' &&
        previo !== null &&
        document.contains(previo)
      if (debeDevolverFoco(previo, esPunteroFino(), enDoc)) {
        previo.focus({ preventScroll: true })
      }
    }
  }, [abierto])

  useEffect(() => {
    return () => {
      if (!estabaAbiertoRef.current) return
      estabaAbiertoRef.current = false
      const previo = elementoPrevioRef.current
      elementoPrevioRef.current = null
      const enDoc =
        typeof document !== 'undefined' &&
        previo !== null &&
        document.contains(previo)
      if (debeDevolverFoco(previo, esPunteroFino(), enDoc)) {
        previo.focus({ preventScroll: true })
      }
    }
  }, [])
}
