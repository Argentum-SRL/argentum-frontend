const HAPTIC_TICK_DURATION_MS = 6
const WHEEL_TICK_DURATION_MS = 8
const HAPTIC_TOGGLE_DURATION_MS = 8
const HAPTIC_CONFIRM_PATTERN: number[] = [10, 30, 10]
const HAPTIC_TICK_THROTTLE_MS = 20

let lastTickAt = -Infinity
let lastWheelTickAt = -Infinity

/**
 * Devuelve true si el usuario activó movimiento reducido en el sistema.
 */
function prefersReducedMotion(): boolean {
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
 * Único punto de vibración de la app.
 * Respeta prefers-reduced-motion, verifica soporte de navigator.vibrate y aísla errores.
 */
export function triggerHaptic(pattern: number | number[] = HAPTIC_TOGGLE_DURATION_MS): boolean {
  if (prefersReducedMotion()) {
    return false
  }
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return false
  }
  try {
    const result = navigator.vibrate(pattern)
    return result !== false
  } catch {
    return false
  }
}

/**
 * Tick háptico liviano (6ms, throttle 20ms) para scrubbing de MobileBottomNav y selectores continuos.
 */
export function triggerHapticTick(): boolean {
  const now = Date.now()
  if (now >= lastTickAt && now - lastTickAt < HAPTIC_TICK_THROTTLE_MS) {
    return false
  }
  const triggered = triggerHaptic(HAPTIC_TICK_DURATION_MS)
  if (triggered) {
    lastTickAt = now
  }
  return triggered
}

/**
 * Pulso háptico de cambio de estado (8ms) para Switch, selección de píldora y swipe-to-dismiss.
 */
export function triggerHapticToggle(): boolean {
  return triggerHaptic(HAPTIC_TOGGLE_DURATION_MS)
}

/**
 * Patrón háptico de confirmación ([10, 30, 10]) para acciones importantes o destructivas.
 */
export function triggerHapticConfirm(): boolean {
  return triggerHaptic(HAPTIC_CONFIRM_PATTERN)
}

/**
 * Dispara un tick háptico corto (8ms) al cruzar cada ítem del WheelPicker,
 * con throttle mínimo de 20ms para no saturar el motor en flings rápidos.
 */
export function triggerWheelTick(): boolean {
  const now = Date.now()
  if (now >= lastWheelTickAt && now - lastWheelTickAt < HAPTIC_TICK_THROTTLE_MS) {
    return false
  }
  const triggered = triggerHaptic(WHEEL_TICK_DURATION_MS)
  if (triggered) {
    lastWheelTickAt = now
  }
  return triggered
}
