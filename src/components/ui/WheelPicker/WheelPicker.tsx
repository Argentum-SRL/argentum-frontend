import React, { useCallback, useEffect, useId, useImperativeHandle, useRef, useState } from 'react'
import { triggerWheelTick } from '@/utils/haptics'
import styles from './WheelPicker.module.css'

export const WHEEL_ITEM_HEIGHT = 44
const DRAG_THRESHOLD_PX = 5
const TYPEAHEAD_RESET_MS = 500
const PROGRAMMATIC_SCROLL_MS = 320

export interface WheelPickerOption<T extends string | number = string | number> {
  value: T
  label: string
  disabled?: boolean
}

export interface WheelPickerProps<T extends string | number = string | number> {
  options: ReadonlyArray<WheelPickerOption<T>>
  value: T
  onChange: (value: T) => void
  ariaLabel: string
  ariaLabelledBy?: string
  visibleRows?: 3 | 5
  disabled?: boolean
  onNavigateColumn?: (direction: 'prev' | 'next') => void
  listboxRef?: React.Ref<HTMLDivElement>
  className?: string
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n))
}

function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function findEnabledIndex<T extends string | number>(
  options: ReadonlyArray<WheelPickerOption<T>>,
  startIndex: number,
  direction: 1 | -1
): number {
  let idx = startIndex
  while (idx >= 0 && idx < options.length) {
    if (!options[idx]?.disabled) return idx
    idx += direction
  }
  return -1
}

function findNearestEnabledIndex<T extends string | number>(
  options: ReadonlyArray<WheelPickerOption<T>>,
  targetIndex: number,
  preferredDirection: 1 | -1
): number {
  const clamped = clamp(targetIndex, 0, options.length - 1)
  if (!options[clamped]?.disabled) return clamped
  const forward = findEnabledIndex(options, clamped + preferredDirection, preferredDirection)
  if (forward !== -1) return forward
  const backward = findEnabledIndex(options, clamped - preferredDirection, -preferredDirection as 1 | -1)
  return backward
}

export function WheelPicker<T extends string | number>({
  options,
  value,
  onChange,
  ariaLabel,
  ariaLabelledBy,
  visibleRows = 5,
  disabled = false,
  onNavigateColumn,
  listboxRef,
  className,
}: WheelPickerProps<T>) {
  const baseId = useId()
  const trackRef = useRef<HTMLDivElement | null>(null)

  const resolveValueIndex = useCallback(
    (val: T): number => {
      const idx = options.findIndex((o) => o.value === val)
      return idx >= 0 ? idx : 0
    },
    [options]
  )

  const initialIndex = resolveValueIndex(value)
  const [activeIndex, setActiveIndex] = useState<number>(initialIndex)
  const [isDragging, setIsDragging] = useState(false)

  const activeIndexRef = useRef<number>(initialIndex)
  const lastEmittedValueRef = useRef<T | null>(null)
  const isProgrammaticScrollRef = useRef(false)
  const programmaticTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const rafRef = useRef<number | null>(null)

  // Estado de arrastre exclusivo para mouse
  const isMouseDownRef = useRef(false)
  const didDragRef = useRef(false)
  const pointerCapturedRef = useRef(false)
  const startYRef = useRef(0)
  const startScrollTopRef = useRef(0)
  const suppressNextClickRef = useRef(false)
  const suppressClickTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Buffer de búsqueda por teclado (typeahead 500ms)
  const typeaheadBufferRef = useRef('')
  const typeaheadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearProgrammaticLock = useCallback(() => {
    if (programmaticTimerRef.current !== null) {
      clearTimeout(programmaticTimerRef.current)
      programmaticTimerRef.current = null
    }
    if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    isProgrammaticScrollRef.current = false
  }, [])

  const scrollToIndex = useCallback(
    (index: number, smooth: boolean) => {
      const track = trackRef.current
      if (!track) return
      const targetTop = index * WHEEL_ITEM_HEIGHT
      const useSmooth = smooth && !prefersReducedMotion()

      clearProgrammaticLock()
      isProgrammaticScrollRef.current = true

      if (typeof track.scrollTo === 'function') {
        track.scrollTo({
          top: targetTop,
          behavior: useSmooth ? 'smooth' : 'auto',
        })
      } else {
        track.scrollTop = targetTop
      }

      if (useSmooth) {
        programmaticTimerRef.current = setTimeout(() => {
          isProgrammaticScrollRef.current = false
          programmaticTimerRef.current = null
        }, PROGRAMMATIC_SCROLL_MS)
      } else if (typeof requestAnimationFrame === 'function') {
        rafRef.current = requestAnimationFrame(() => {
          isProgrammaticScrollRef.current = false
          rafRef.current = null
        })
      } else {
        isProgrammaticScrollRef.current = false
      }
    },
    [clearProgrammaticLock]
  )

  // Posicionar scroll inicial al montar y cuando cambia la prop value desde el exterior
  useEffect(() => {
    if (options.length === 0) return

    if (lastEmittedValueRef.current !== null && value === lastEmittedValueRef.current) {
      lastEmittedValueRef.current = null
      return
    }

    const nextIndex = resolveValueIndex(value)
    activeIndexRef.current = nextIndex
    setActiveIndex(nextIndex)
    scrollToIndex(nextIndex, false)
  }, [value, options, resolveValueIndex, scrollToIndex])

  // Limpiar timers y frames al desmontar
  useEffect(() => {
    return () => {
      clearProgrammaticLock()
      if (typeaheadTimerRef.current !== null) {
        clearTimeout(typeaheadTimerRef.current)
        typeaheadTimerRef.current = null
      }
      if (suppressClickTimerRef.current !== null) {
        clearTimeout(suppressClickTimerRef.current)
        suppressClickTimerRef.current = null
      }
    }
  }, [clearProgrammaticLock])

  // Exponer el nodo listbox sin mutar el prop ref directamente
  useImperativeHandle<HTMLDivElement | null, HTMLDivElement | null>(
    listboxRef,
    () => trackRef.current
  )

  const commitIndex = useCallback(
    (index: number, shouldScroll: boolean) => {
      const opt = options[index]
      if (!opt || opt.disabled) return
      const changed = index !== activeIndexRef.current
      activeIndexRef.current = index
      setActiveIndex(index)
      if (changed) {
        triggerWheelTick()
        lastEmittedValueRef.current = opt.value
        onChange(opt.value)
      }
      if (shouldScroll) {
        scrollToIndex(index, true)
      }
    },
    [options, onChange, scrollToIndex]
  )

  // Detección de cruce de ítems en vivo durante el scroll del usuario
  const handleScroll = useCallback(() => {
    const track = trackRef.current
    if (!track || disabled || options.length === 0 || isProgrammaticScrollRef.current) {
      return
    }
    const index = clamp(
      Math.round(track.scrollTop / WHEEL_ITEM_HEIGHT),
      0,
      options.length - 1
    )
    if (index !== activeIndexRef.current) {
      activeIndexRef.current = index
      setActiveIndex(index)
      triggerWheelTick()
      const opt = options[index]
      if (opt && !opt.disabled) {
        lastEmittedValueRef.current = opt.value
        onChange(opt.value)
      }
    }
  }, [disabled, options, onChange])

  // Interrupción inmediata del scroll programático si el usuario interactúa con rueda o tacto
  const handleUserInterrupt = useCallback(() => {
    if (isProgrammaticScrollRef.current) {
      clearProgrammaticLock()
    }
  }, [clearProgrammaticLock])

  // Arrastre con mouse exclusivamente (touch y pen usan scroll nativo sin interferencias)
  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (disabled || e.pointerType !== 'mouse' || e.button !== 0) return
      clearProgrammaticLock()
      isMouseDownRef.current = true
      didDragRef.current = false
      pointerCapturedRef.current = false
      startYRef.current = e.clientY
      startScrollTopRef.current = trackRef.current?.scrollTop ?? 0
    },
    [disabled, clearProgrammaticLock]
  )

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!isMouseDownRef.current || !trackRef.current) return
    const deltaY = e.clientY - startYRef.current

    if (!didDragRef.current && Math.abs(deltaY) > DRAG_THRESHOLD_PX) {
      didDragRef.current = true
      setIsDragging(true)
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
        pointerCapturedRef.current = true
      } catch {
        // Ignorar si el navegador no permite capturar el puntero
      }
    }

    if (didDragRef.current) {
      trackRef.current.scrollTop = startScrollTopRef.current - deltaY
    }
  }, [])

  const finishMouseDrag = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isMouseDownRef.current) return
      isMouseDownRef.current = false

      if (pointerCapturedRef.current) {
        pointerCapturedRef.current = false
        try {
          e.currentTarget.releasePointerCapture(e.pointerId)
        } catch {
          // Ignorar si ya fue liberado
        }
      }

      if (didDragRef.current) {
        didDragRef.current = false
        setIsDragging(false)
        suppressNextClickRef.current = true
        if (suppressClickTimerRef.current !== null) {
          clearTimeout(suppressClickTimerRef.current)
        }
        suppressClickTimerRef.current = setTimeout(() => {
          suppressNextClickRef.current = false
          suppressClickTimerRef.current = null
        }, 0)

        const track = trackRef.current
        if (track && options.length > 0) {
          const nearest = clamp(
            Math.round(track.scrollTop / WHEEL_ITEM_HEIGHT),
            0,
            options.length - 1
          )
          scrollToIndex(nearest, true)
        }
      }
    },
    [options.length, scrollToIndex]
  )

  const handleOptionClick = useCallback(
    (index: number) => {
      if (disabled || suppressNextClickRef.current) return
      const opt = options[index]
      if (!opt || opt.disabled) return
      commitIndex(index, true)
    },
    [disabled, options, commitIndex]
  )

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (disabled || options.length === 0) return

      if (e.key === 'ArrowLeft') {
        if (onNavigateColumn) {
          e.preventDefault()
          onNavigateColumn('prev')
        }
        return
      }
      if (e.key === 'ArrowRight') {
        if (onNavigateColumn) {
          e.preventDefault()
          onNavigateColumn('next')
        }
        return
      }

      let targetIndex = -1

      if (e.key === 'ArrowUp') {
        e.preventDefault()
        targetIndex = findEnabledIndex(options, activeIndexRef.current - 1, -1)
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        targetIndex = findEnabledIndex(options, activeIndexRef.current + 1, 1)
      } else if (e.key === 'PageUp') {
        e.preventDefault()
        targetIndex = findNearestEnabledIndex(options, activeIndexRef.current - 5, -1)
      } else if (e.key === 'PageDown') {
        e.preventDefault()
        targetIndex = findNearestEnabledIndex(options, activeIndexRef.current + 5, 1)
      } else if (e.key === 'Home') {
        e.preventDefault()
        targetIndex = findEnabledIndex(options, 0, 1)
      } else if (e.key === 'End') {
        e.preventDefault()
        targetIndex = findEnabledIndex(options, options.length - 1, -1)
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const char = normalizeText(e.key)
        if (!char) return
        e.preventDefault()
        typeaheadBufferRef.current += char
        if (typeaheadTimerRef.current !== null) {
          clearTimeout(typeaheadTimerRef.current)
        }
        typeaheadTimerRef.current = setTimeout(() => {
          typeaheadBufferRef.current = ''
          typeaheadTimerRef.current = null
        }, TYPEAHEAD_RESET_MS)

        const query = typeaheadBufferRef.current
        const matchIdx = options.findIndex(
          (o) => !o.disabled && normalizeText(o.label).startsWith(query)
        )
        if (matchIdx !== -1) {
          targetIndex = matchIdx
        }
      } else {
        return
      }

      if (targetIndex !== -1 && targetIndex !== activeIndexRef.current) {
        commitIndex(targetIndex, true)
      }
    },
    [disabled, options, onNavigateColumn, commitIndex]
  )

  const clampedActive = options.length > 0 ? clamp(activeIndex, 0, options.length - 1) : 0
  const activeOptionId = options.length > 0 ? `${baseId}-opt-${clampedActive}` : undefined

  return (
    <div
      className={[
        styles.viewport,
        visibleRows === 3 ? styles.rows3 : styles.rows5,
        disabled ? styles.disabled : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className={styles.highlight} aria-hidden="true" />
      <div
        ref={trackRef}
        className={[styles.track, visibleRows === 3 ? styles.trackRows3 : styles.trackRows5].join(' ')}
        role="listbox"
        tabIndex={disabled ? -1 : 0}
        aria-label={ariaLabelledBy ? undefined : ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-activedescendant={activeOptionId}
        aria-disabled={disabled || undefined}
        data-dragging={isDragging ? 'true' : undefined}
        onScroll={handleScroll}
        onWheel={handleUserInterrupt}
        onTouchStart={handleUserInterrupt}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishMouseDrag}
        onPointerCancel={finishMouseDrag}
        onKeyDown={handleKeyDown}
      >
        {options.map((opt, idx) => {
          const isActive = idx === clampedActive
          const dist = Math.abs(idx - clampedActive)
          const distanceAttr = dist === 0 ? '0' : dist === 1 ? '1' : '2'

          return (
            <div
              key={`${String(opt.value)}-${idx}`}
              id={`${baseId}-opt-${idx}`}
              role="option"
              tabIndex={-1}
              aria-selected={isActive}
              aria-disabled={opt.disabled || undefined}
              data-distance={distanceAttr}
              className={styles.option}
              onClick={() => handleOptionClick(idx)}
            >
              <span className={styles.optionLabel}>{opt.label}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default WheelPicker
