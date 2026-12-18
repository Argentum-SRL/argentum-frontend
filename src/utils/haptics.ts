const WHEEL_TICK_DURATION_MS = 8
const WHEEL_TICK_THROTTLE_MS = 20

let lastWheelTickAt = -Infinity

/**
 * Dispara una vibración breve si el navegador soporta la Vibration API.
 * Silencioso en iOS, Safari y desktop sin soporte.
 */
export function triggerHaptic(durationMs = 8): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return false
  }
  try {
    const result = navigator.vibrate(durationMs)
    return result !== false
  } catch {
    return false
  }
}

/**
 * Dispara un tick háptico corto (8ms) al cruzar cada ítem del WheelPicker,
 * con throttle mínimo de 20ms para no saturar el motor en flings rápidos.
 */
export function triggerWheelTick(): boolean {
  const now = Date.now()
  if (now >= lastWheelTickAt && now - lastWheelTickAt < WHEEL_TICK_THROTTLE_MS) {
    return false
  }
  const triggered = triggerHaptic(WHEEL_TICK_DURATION_MS)
  if (triggered) {
    lastWheelTickAt = now
  }
  return triggered
}
