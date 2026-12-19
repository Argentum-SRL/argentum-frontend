const SWIPE_DISMISS_DISTANCE_PX = 65
const SWIPE_FLICK_MIN_DISTANCE_PX = 24
const SWIPE_FLICK_MIN_VELOCITY = 0.45
const SWIPE_UPWARD_RESISTANCE = 0.15
const SWIPE_UPWARD_MAX_PX = -24

/**
 * Aplica resistencia elástica suave al tirar hacia arriba (`deltaY < 0`)
 * y mantiene el arrastre 1:1 hacia abajo.
 */
export function calcularDesplazamientoSwipe(rawDeltaY: number): number {
  if (rawDeltaY < 0) {
    return Math.max(SWIPE_UPWARD_MAX_PX, rawDeltaY * SWIPE_UPWARD_RESISTANCE)
  }
  return rawDeltaY
}

/**
 * Determina si el gesto vertical sobre un bottom sheet debe cerrar el modal
 * (por distancia > 65px o por flick rápido hacia abajo).
 */
export function debeCerrarPorSwipe(finalDeltaY: number, elapsedMs: number): boolean {
  if (finalDeltaY > SWIPE_DISMISS_DISTANCE_PX) return true
  if (finalDeltaY > SWIPE_FLICK_MIN_DISTANCE_PX && elapsedMs > 0) {
    return finalDeltaY / elapsedMs >= SWIPE_FLICK_MIN_VELOCITY
  }
  return false
}
