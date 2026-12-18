import fs from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { triggerHaptic, triggerWheelTick } from '@/utils/haptics'
import { WHEEL_ITEM_HEIGHT } from './WheelPicker'

const ROOT_DIR = path.resolve(__dirname, '../../../..')
const SRC_DIR = path.join(ROOT_DIR, 'src')

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(SRC_DIR, relPath), 'utf-8')
}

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

describe('Háptica centralizada (src/utils/haptics.ts)', () => {
  const originalNavigator = globalThis.navigator

  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-18T12:00:00.000Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
    Object.defineProperty(globalThis, 'navigator', {
      value: originalNavigator,
      configurable: true,
      writable: true,
    })
  })

  it('WP.1: triggerHaptic invoca navigator.vibrate con la duración indicada', () => {
    const vibrateMock = vi.fn(() => true)
    Object.defineProperty(globalThis, 'navigator', {
      value: { vibrate: vibrateMock },
      configurable: true,
      writable: true,
    })

    expect(triggerHaptic()).toBe(true)
    expect(vibrateMock).toHaveBeenCalledWith(8)

    expect(triggerHaptic(15)).toBe(true)
    expect(vibrateMock).toHaveBeenCalledWith(15)
  })

  it('WP.2: triggerWheelTick usa 8ms y respeta el throttle mínimo de 20ms', () => {
    const vibrateMock = vi.fn(() => true)
    Object.defineProperty(globalThis, 'navigator', {
      value: { vibrate: vibrateMock },
      configurable: true,
      writable: true,
    })

    // Avanzar tiempo para asegurar ventana limpia respecto de pruebas previas
    vi.advanceTimersByTime(100)

    expect(triggerWheelTick()).toBe(true)
    expect(vibrateMock).toHaveBeenCalledTimes(1)
    expect(vibrateMock).toHaveBeenLastCalledWith(8)

    // Dentro de los 20ms: debe ser bloqueado por throttle
    vi.advanceTimersByTime(10)
    expect(triggerWheelTick()).toBe(false)
    expect(vibrateMock).toHaveBeenCalledTimes(1)

    // Al cumplir 20ms exactos: vuelve a disparar
    vi.advanceTimersByTime(10)
    expect(triggerWheelTick()).toBe(true)
    expect(vibrateMock).toHaveBeenCalledTimes(2)
  })

  it('WP.3: no falla cuando navigator.vibrate no existe o lanza error', () => {
    Object.defineProperty(globalThis, 'navigator', {
      value: {},
      configurable: true,
      writable: true,
    })
    expect(triggerHaptic()).toBe(false)
    expect(triggerWheelTick()).toBe(false)

    Object.defineProperty(globalThis, 'navigator', {
      value: {
        vibrate: () => {
          throw new Error('blocked')
        },
      },
      configurable: true,
      writable: true,
    })
    vi.advanceTimersByTime(50)
    expect(triggerHaptic()).toBe(false)
    expect(triggerWheelTick()).toBe(false)
  })
})

describe('WheelPicker unificado — contratos de arquitectura, a11y, touch y diseño (H1–H8)', () => {
  const wheelTsx = readSrc('components/ui/WheelPicker/WheelPicker.tsx')
  const wheelCss = readSrc('components/ui/WheelPicker/WheelPicker.module.css')
  const dateTsx = readSrc('components/ui/DateInput/DateInput.tsx')
  const dateCss = readSrc('components/ui/DateInput/DateInput.module.css')
  const timeTsx = readSrc('components/ui/TimeInput/TimeInput.tsx')
  const timeCss = readSrc('components/ui/TimeInput/TimeInput.module.css')
  const cicloTsx = readSrc('components/ciclo/CicloFinancieroSelector.tsx')
  const cicloCss = readSrc('components/ciclo/CicloFinancieroSelector.module.css')
  const filterBarTsx = readSrc('components/transacciones/FilterBar.tsx')

  it('WP.4: quedan 0 imports o referencias a @ncdai/react-wheel-picker en src/', () => {
    const files = walkFiles(SRC_DIR).filter(
      (f) => !f.endsWith('WheelPicker.test.ts')
    )
    const offenders = files.filter((f) =>
      fs.readFileSync(f, 'utf-8').includes('@ncdai/react-wheel-picker')
    )
    expect(offenders).toEqual([])
    expect(filterBarTsx).not.toContain('.react-wheel-picker')
    expect(filterBarTsx).toContain('[data-portal="date-picker"]')
  })

  it('WP.5: primitiva WheelPicker cumple H1 (háptica en vivo), H2 (ARIA y teclado), H3 (mouse-only) y H7 (reduced motion)', () => {
    expect(WHEEL_ITEM_HEIGHT).toBe(44)
    expect(wheelTsx).toContain("from '@/utils/haptics'")
    expect(wheelTsx).toContain('triggerWheelTick()')
    expect(wheelTsx).toContain('role="listbox"')
    expect(wheelTsx).toContain('role="option"')
    expect(wheelTsx).toContain('aria-activedescendant={activeOptionId}')
    expect(wheelTsx).toContain('aria-selected={isActive}')
    expect(wheelTsx).toContain('useId()')
    expect(wheelTsx).toContain("e.pointerType !== 'mouse'")
    expect(wheelTsx).toContain('(prefers-reduced-motion: reduce)')
    expect(wheelTsx).toContain("'PageUp'")
    expect(wheelTsx).toContain("'PageDown'")
    expect(wheelTsx).toContain("'ArrowLeft'")
    expect(wheelTsx).toContain("'ArrowRight'")
  })

  it('WP.6: estilos de WheelPicker cumplen H5 (sin bordes en indicador central), H6 (44px), H7 y overscroll', () => {
    expect(wheelCss).toContain('height: 44px;')
    expect(wheelCss).toContain('min-height: 44px;')
    expect(wheelCss).toContain('scroll-snap-type: y mandatory;')
    expect(wheelCss).toContain('overscroll-behavior-y: contain;')
    expect(wheelCss).toContain('touch-action: pan-y;')
    expect(wheelCss).toContain('border: none;')
    expect(wheelCss).toContain('border-radius: 10px;')
    expect(wheelCss).toContain('box-shadow: var(--elevation-xs);')
    expect(wheelCss).toContain('outline: 2px solid var(--primary);')
    expect(wheelCss).toContain('@media (prefers-reduced-motion: reduce)')
  })

  it('WP.7: DateInput, TimeInput y CicloFinancieroSelector migran a WheelPicker y cierran H4, H5 y H8', () => {
    // DateInput
    expect(dateTsx).toContain("from '@/components/ui/WheelPicker'")
    expect(dateTsx).toContain('useDevolverFoco(open)')
    expect(dateTsx).toContain('role="dialog"')
    expect(dateTsx).toContain('aria-label="Seleccionar fecha"')
    expect(dateTsx).toContain('preferredDay')
    expect(dateTsx).not.toContain('triggerHapticFeedback')
    expect(dateCss).toContain('--wheel-highlight-bg: var(--surface-active);')
    expect(dateCss).not.toContain('.sheet {')

    // TimeInput
    expect(timeTsx).toContain("from '@/components/ui/WheelPicker'")
    expect(timeTsx).toContain('useDevolverFoco(open)')
    expect(timeTsx).toContain('role="dialog"')
    expect(timeTsx).toContain('aria-label="Seleccionar hora"')
    expect(timeTsx).not.toContain('visibleCount')
    expect(timeTsx).not.toContain('triggerHapticFeedback')
    expect(timeCss).toContain('--wheel-highlight-bg: var(--surface-active);')
    expect(timeCss).not.toContain('.wheelHighlightWrapper')

    // CicloFinancieroSelector
    expect(cicloTsx).toContain('WheelPicker')
    expect(cicloTsx).toContain('visibleRows={isMobile ? 3 : 5}')
    expect(cicloTsx).toContain('ariaLabel="Día del mes del 1 al 31"')
    expect(cicloTsx).not.toContain('AppleWheelPicker')
    expect(cicloCss).not.toContain('.wheelCenterLens')
    expect(cicloCss).not.toContain('.wheelTrack')
  })
})
