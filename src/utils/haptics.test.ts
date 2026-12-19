import fs from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  triggerHaptic,
  triggerHapticConfirm,
  triggerHapticTick,
  triggerHapticToggle,
  triggerWheelTick,
} from './haptics'

const SRC_DIR = path.resolve(__dirname, '..')

function walkFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      walkFiles(full, acc)
    } else if (entry.isFile()) {
      acc.push(full)
    }
  }
  return acc
}

function mockReducedMotion(matches: boolean): void {
  Object.defineProperty(globalThis, 'window', {
    value: {
      matchMedia: vi.fn(() => ({ matches })),
    },
    configurable: true,
    writable: true,
  })
}

describe('Háptica centralizada (src/utils/haptics.ts)', () => {
  const originalNavigator = globalThis.navigator
  const originalWindow = globalThis.window

  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-18T12:00:00.000Z'))
    mockReducedMotion(false)
  })

  afterEach(() => {
    vi.useRealTimers()
    Object.defineProperty(globalThis, 'navigator', {
      value: originalNavigator,
      configurable: true,
      writable: true,
    })
    Object.defineProperty(globalThis, 'window', {
      value: originalWindow,
      configurable: true,
      writable: true,
    })
  })

  it('HP.1: triggerHapticTick dispara 6ms y respeta el throttle mínimo de 20ms', () => {
    const vibrateMock = vi.fn(() => true)
    Object.defineProperty(globalThis, 'navigator', {
      value: { vibrate: vibrateMock },
      configurable: true,
      writable: true,
    })

    vi.advanceTimersByTime(100)
    expect(triggerHapticTick()).toBe(true)
    expect(vibrateMock).toHaveBeenCalledTimes(1)
    expect(vibrateMock).toHaveBeenLastCalledWith(6)

    // Dentro de los 20ms debe quedar bloqueado por throttle
    vi.advanceTimersByTime(10)
    expect(triggerHapticTick()).toBe(false)
    expect(vibrateMock).toHaveBeenCalledTimes(1)

    // Al cumplir 20ms exactos vuelve a disparar
    vi.advanceTimersByTime(10)
    expect(triggerHapticTick()).toBe(true)
    expect(vibrateMock).toHaveBeenCalledTimes(2)
    expect(vibrateMock).toHaveBeenLastCalledWith(6)
  })

  it('HP.2: triggerHapticToggle dispara 8ms y triggerHapticConfirm dispara [10, 30, 10]', () => {
    const vibrateMock = vi.fn(() => true)
    Object.defineProperty(globalThis, 'navigator', {
      value: { vibrate: vibrateMock },
      configurable: true,
      writable: true,
    })

    expect(triggerHapticToggle()).toBe(true)
    expect(vibrateMock).toHaveBeenLastCalledWith(8)

    expect(triggerHapticConfirm()).toBe(true)
    expect(vibrateMock).toHaveBeenLastCalledWith([10, 30, 10])
  })

  it('HP.3: bloquea toda vibración cuando prefers-reduced-motion: reduce está activo', () => {
    const vibrateMock = vi.fn(() => true)
    Object.defineProperty(globalThis, 'navigator', {
      value: { vibrate: vibrateMock },
      configurable: true,
      writable: true,
    })
    mockReducedMotion(true)
    vi.advanceTimersByTime(100)

    expect(triggerHaptic()).toBe(false)
    expect(triggerHapticTick()).toBe(false)
    expect(triggerHapticToggle()).toBe(false)
    expect(triggerHapticConfirm()).toBe(false)
    expect(triggerWheelTick()).toBe(false)
    expect(vibrateMock).not.toHaveBeenCalled()
  })

  it('HP.4: tolera ausencia de navigator.vibrate o errores lanzados por el navegador', () => {
    Object.defineProperty(globalThis, 'navigator', {
      value: {},
      configurable: true,
      writable: true,
    })
    vi.advanceTimersByTime(100)
    expect(triggerHapticTick()).toBe(false)
    expect(triggerHapticToggle()).toBe(false)
    expect(triggerHapticConfirm()).toBe(false)

    Object.defineProperty(globalThis, 'navigator', {
      value: {
        vibrate: () => {
          throw new Error('blocked')
        },
      },
      configurable: true,
      writable: true,
    })
    vi.advanceTimersByTime(100)
    expect(triggerHapticTick()).toBe(false)
    expect(triggerHapticToggle()).toBe(false)
    expect(triggerHapticConfirm()).toBe(false)
  })

  it('HP.5: no existen llamadas directas a navigator.vibrate fuera de src/utils/haptics.ts', () => {
    const offenders = walkFiles(SRC_DIR)
      .filter((f) => /\.(ts|tsx|js|jsx)$/.test(f))
      .filter((f) => !f.endsWith('.test.ts') && !f.endsWith('.test.tsx'))
      .filter((f) => path.normalize(f) !== path.normalize(path.join(SRC_DIR, 'utils/haptics.ts')))
      .filter((f) => fs.readFileSync(f, 'utf-8').includes('navigator.vibrate'))

    expect(offenders).toEqual([])
  })
})
