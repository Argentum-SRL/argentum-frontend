/**
 * Bloqueo de scroll del body con contador de referencias (ref-count)
 * para soportar modales y hojas anidadas sin destrabar el scroll prematuramente.
 */

let lockCount = 0
let previousOverflow = ''

export function lockBodyScroll(): void {
  if (typeof document === 'undefined') return
  if (lockCount === 0) {
    previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  }
  lockCount += 1
}

export function unlockBodyScroll(): void {
  if (typeof document === 'undefined') return
  if (lockCount <= 0) return
  lockCount -= 1
  if (lockCount === 0) {
    document.body.style.overflow = previousOverflow
    previousOverflow = ''
  }
}

/**
 * Adquiere un bloqueo de scroll y devuelve un disposer idempotente:
 * llamarlo más de una vez solo decrementa el contador una vez.
 */
export function acquireBodyScrollLock(): () => void {
  lockBodyScroll()
  let released = false
  return () => {
    if (released) return
    released = true
    unlockBodyScroll()
  }
}

export function getBodyScrollLockCount(): number {
  return lockCount
}

export function resetBodyScrollLockForTests(): void {
  if (typeof document !== 'undefined' && lockCount > 0) {
    document.body.style.overflow = previousOverflow
  }
  lockCount = 0
  previousOverflow = ''
}
