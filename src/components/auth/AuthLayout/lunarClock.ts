const HERO_LUNAR_CYCLE_MS = 14000
const INITIAL_CRESCENT_PROGRESS = 0.16

let sessionEpochMs: number | null = null

/**
 * Reloj lunar continuo compartido entre todas las pantallas de autenticación:
 * al navegar de /login a /register o /auth/recuperar-password la luna conserva
 * su fase exacta sin reiniciar ni saltar.
 */
export function getContinuousMoonProgress(timestampMs: number): number {
  if (sessionEpochMs === null) {
    sessionEpochMs = timestampMs - INITIAL_CRESCENT_PROGRESS * HERO_LUNAR_CYCLE_MS
  }
  const elapsed = Math.max(0, timestampMs - sessionEpochMs)
  return (elapsed / HERO_LUNAR_CYCLE_MS) % 1
}

export function getStaticMoonProgress(): number {
  if (typeof performance === 'undefined') return INITIAL_CRESCENT_PROGRESS
  return getContinuousMoonProgress(performance.now())
}
