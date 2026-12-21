import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import {
  acquireBodyScrollLock,
  getBodyScrollLockCount,
  lockBodyScroll,
  resetBodyScrollLockForTests,
  unlockBodyScroll,
} from './bodyScrollLock'

describe('bodyScrollLock — ref-count para modales anidados (B4-21)', () => {
  let originalDocument: typeof globalThis.document | undefined
  let bodyStyle: { overflow: string }

  beforeEach(() => {
    originalDocument = globalThis.document
    bodyStyle = { overflow: '' }
    Object.defineProperty(globalThis, 'document', {
      value: { body: { style: bodyStyle } },
      configurable: true,
      writable: true,
    })
    resetBodyScrollLockForTests()
  })

  afterEach(() => {
    resetBodyScrollLockForTests()
    if (originalDocument === undefined) {
      delete (globalThis as Record<string, unknown>).document
    } else {
      Object.defineProperty(globalThis, 'document', {
        value: originalDocument,
        configurable: true,
        writable: true,
      })
    }
  })

  it('bloquea con overflow="hidden" y restaura el valor previo exacto al liberar', () => {
    bodyStyle.overflow = ''
    const release = acquireBodyScrollLock()

    expect(bodyStyle.overflow).toBe('hidden')
    expect(getBodyScrollLockCount()).toBe(1)

    release()

    expect(bodyStyle.overflow).toBe('')
    expect(getBodyScrollLockCount()).toBe(0)
  })

  it('conserva un valor previo personalizado de overflow en lugar de forzar "unset"', () => {
    bodyStyle.overflow = 'clip'
    const release = acquireBodyScrollLock()

    expect(bodyStyle.overflow).toBe('hidden')

    release()

    expect(bodyStyle.overflow).toBe('clip')
    expect(bodyStyle.overflow).not.toBe('unset')
  })

  it('mantiene overflow="hidden" en modales anidados hasta liberar el último modal', () => {
    const releasePadre = acquireBodyScrollLock()
    const releaseHijo = acquireBodyScrollLock()
    const releaseNieto = acquireBodyScrollLock()

    expect(getBodyScrollLockCount()).toBe(3)
    expect(bodyStyle.overflow).toBe('hidden')

    releaseNieto()
    expect(getBodyScrollLockCount()).toBe(2)
    expect(bodyStyle.overflow).toBe('hidden')

    releaseHijo()
    expect(getBodyScrollLockCount()).toBe(1)
    expect(bodyStyle.overflow).toBe('hidden')

    releasePadre()
    expect(getBodyScrollLockCount()).toBe(0)
    expect(bodyStyle.overflow).toBe('')
  })

  it('el disposer de acquireBodyScrollLock es idempotente y no desbalancea el contador', () => {
    const releasePadre = acquireBodyScrollLock()
    const releaseHijo = acquireBodyScrollLock()

    expect(getBodyScrollLockCount()).toBe(2)

    // Liberar dos veces el modal hijo no debe liberar el lock del padre
    releaseHijo()
    releaseHijo()

    expect(getBodyScrollLockCount()).toBe(1)
    expect(bodyStyle.overflow).toBe('hidden')

    releasePadre()
    expect(getBodyScrollLockCount()).toBe(0)
    expect(bodyStyle.overflow).toBe('')
  })

  it('protege contra underflow al llamar unlockBodyScroll sin locks activos', () => {
    bodyStyle.overflow = 'auto'
    unlockBodyScroll()
    expect(getBodyScrollLockCount()).toBe(0)
    expect(bodyStyle.overflow).toBe('auto')

    lockBodyScroll()
    expect(getBodyScrollLockCount()).toBe(1)
    expect(bodyStyle.overflow).toBe('hidden')

    unlockBodyScroll()
    unlockBodyScroll()
    expect(getBodyScrollLockCount()).toBe(0)
    expect(bodyStyle.overflow).toBe('auto')
  })
})
