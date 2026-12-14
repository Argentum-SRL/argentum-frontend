import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'

// En navegador mide sincrónicamente antes del paint; en entornos sin DOM (tests en Node) cae a useEffect.
const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect
import styles from './SegmentedControl.module.css'
import {
  calcularPosicionArrastre,
  resolverSeleccionAlSoltar,
  type SegmentRect,
} from './segmentedControlDrag'

export interface SegmentedControlOption<T extends string = string> {
  value: T
  label: string
  /* Línea secundaria opcional para mostrar información complementaria */
  description?: string
  /* Indicador numérico o texto breve opcional junto a la etiqueta */
  badge?: number | string
  icon?: ReactNode
  disabled?: boolean
}

export type SegmentedControlSize = 'sm' | 'md' | 'lg'

export interface SegmentedControlProps<T extends string = string> {
  options: SegmentedControlOption<T>[]
  value: T
  onChange: (value: T) => void
  className?: string
  ariaLabel?: string
  fullWidth?: boolean
  /* inline: columnas iguales en una línea en desktop (>= 768px) y pasa a la fila siguiente en celular (<= 767px); wrap: multilínea siempre; stacked: píldora vertical */
  layout?: 'inline' | 'stacked' | 'wrap'
  size?: SegmentedControlSize
  /* Oculta los íconos de las opciones debajo de 768px */
  ocultarIconosEnCelular?: boolean
}

interface DragSession {
  pointerId: number
  startClientX: number
  baseLeft: number
  thumbWidth: number
  rects: SegmentRect[]
  isMultiRow: boolean
  isDragging: boolean
  nearestIndex: number
  hasCaptured: boolean
}

/**
 * Componente SegmentedControl oficial de Argentum (Selector Cápsula).
 * Implementa el patrón accesibilidad WAI-ARIA radiogroup completo con
 * navegación táctil, arrastre interactivo con resistencia elástica estilo iOS
 * y navegación por teclado (flechas, Home y End).
 */
export default function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  className,
  ariaLabel = 'Opciones de selección',
  fullWidth = false,
  layout = 'inline',
  size = 'md',
  ocultarIconosEnCelular = false,
}: SegmentedControlProps<T>) {
  const trackRef = useRef<HTMLDivElement | null>(null)
  const thumbRef = useRef<HTMLSpanElement | null>(null)
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([])
  const dragSessionRef = useRef<DragSession | null>(null)
  const suppressNextClickRef = useRef(false)
  const hasMeasuredRef = useRef(false)

  // Buscar el índice activo entre las opciones habilitadas
  const currentIndex = options.findIndex((opt) => opt.value === value)

  const measureRects = useCallback((): SegmentRect[] => {
    return options.map((opt, idx) => {
      const btn = buttonRefs.current[idx]
      if (!btn) {
        return { left: 0, top: 0, width: 0, height: 0, disabled: Boolean(opt.disabled) }
      }
      return {
        left: btn.offsetLeft,
        top: btn.offsetTop,
        width: btn.offsetWidth,
        height: btn.offsetHeight,
        disabled: Boolean(opt.disabled),
      }
    })
  }, [options])

  const syncThumbToIndex = useCallback((index: number, instant = false) => {
    const track = trackRef.current
    const thumb = thumbRef.current
    if (!track || !thumb) return

    const activeBtn = index >= 0 ? buttonRefs.current[index] : null
    if (!activeBtn || activeBtn.offsetWidth === 0 || activeBtn.offsetHeight === 0) {
      track.classList.remove(styles.hasThumb)
      return
    }

    if (instant) {
      thumb.classList.add(styles.thumbDragging)
    }

    thumb.style.left = `${activeBtn.offsetLeft}px`
    thumb.style.top = `${activeBtn.offsetTop}px`
    thumb.style.width = `${activeBtn.offsetWidth}px`
    thumb.style.height = `${activeBtn.offsetHeight}px`
    track.classList.add(styles.hasThumb)

    if (instant) {
      // Forzar reflow antes de reactivar la transición para evitar salto inicial desde (0,0)
      void thumb.offsetWidth
      thumb.classList.remove(styles.thumbDragging)
    }
  }, [])

  useIsomorphicLayoutEffect(() => {
    const instant = !hasMeasuredRef.current
    syncThumbToIndex(currentIndex, instant)
    hasMeasuredRef.current = true
  }, [currentIndex, options, size, layout, fullWidth, ocultarIconosEnCelular, syncThumbToIndex])

  useIsomorphicLayoutEffect(() => {
    const track = trackRef.current
    if (!track || typeof ResizeObserver === 'undefined') return

    const observer = new ResizeObserver(() => {
      if (!dragSessionRef.current?.isDragging) {
        syncThumbToIndex(currentIndex, true)
      }
    })
    observer.observe(track)
    return () => observer.disconnect()
  }, [currentIndex, syncThumbToIndex])

  const selectOptionByIndex = (targetIndex: number) => {
    const targetOption = options[targetIndex]
    if (targetOption && !targetOption.disabled) {
      onChange(targetOption.value)
      buttonRefs.current[targetIndex]?.focus()
    }
  }

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary) return
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if (currentIndex < 0 || options.length <= 1) return

    const track = trackRef.current
    const activeBtn = buttonRefs.current[currentIndex]
    if (!track || !activeBtn) return

    const rects = measureRects()
    const activeRect = rects[currentIndex]
    if (!activeRect || activeRect.width <= 0) return
    if (!rects.some((r) => !r.disabled)) return

    const startedOnActive =
      e.target instanceof Node && activeBtn.contains(e.target)

    const trackBox = track.getBoundingClientRect()
    const pointerXInTrack = e.clientX - trackBox.left
    const baseLeft = startedOnActive
      ? activeRect.left
      : pointerXInTrack - activeRect.width / 2

    const isMultiRow = rects.some((r) => Math.abs(r.top - activeRect.top) > 4)

    let hasCaptured = false
    if (startedOnActive) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
        hasCaptured = true
      } catch {
        // Ignorar si el navegador no permite captura en este entorno
      }
    }

    dragSessionRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      baseLeft,
      thumbWidth: activeRect.width,
      rects,
      isMultiRow,
      isDragging: false,
      nearestIndex: currentIndex,
      hasCaptured,
    }
  }

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const session = dragSessionRef.current
    if (!session || e.pointerId !== session.pointerId) return

    const track = trackRef.current
    const thumb = thumbRef.current
    if (!track || !thumb) return

    let centerY: number | undefined
    if (session.isMultiRow) {
      const trackBox = track.getBoundingClientRect()
      centerY = e.clientY - trackBox.top
    }

    const result = calcularPosicionArrastre({
      startClientX: session.startClientX,
      currentClientX: e.clientX,
      wasDragging: session.isDragging,
      baseLeft: session.baseLeft,
      thumbWidth: session.thumbWidth,
      rects: session.rects,
      centerY,
    })

    if (!result.isDragging) return

    if (!session.isDragging) {
      session.isDragging = true
      if (!session.hasCaptured) {
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
          session.hasCaptured = true
        } catch {
          // Ignorar si el navegador no permite captura
        }
      }
      thumb.classList.add(styles.thumbDragging)
      track.classList.add(styles.trackDragging)
      track.classList.add(styles.hasThumb)
    }

    session.nearestIndex = result.nearestIndex
    thumb.style.left = `${result.left}px`

    const nearestRect = session.rects[result.nearestIndex]
    if (nearestRect) {
      thumb.style.top = `${nearestRect.top}px`
      thumb.style.width = `${nearestRect.width}px`
      thumb.style.height = `${nearestRect.height}px`
    }
  }

  const finishDrag = (e: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const session = dragSessionRef.current
    if (!session || e.pointerId !== session.pointerId) return
    dragSessionRef.current = null

    if (session.hasCaptured) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId)
        }
      } catch {
        // Ignorar si la captura ya fue liberada
      }
    }

    const track = trackRef.current
    const thumb = thumbRef.current
    thumb?.classList.remove(styles.thumbDragging)
    track?.classList.remove(styles.trackDragging)

    if (!session.isDragging) return

    // Evitar que el click sintético posterior al drag dispare un segundo onChange
    suppressNextClickRef.current = true
    window.setTimeout(() => {
      suppressNextClickRef.current = false
    }, 0)

    const nextValue = resolverSeleccionAlSoltar({
      isDragging: session.isDragging,
      cancelled,
      currentIndex,
      nearestIndex: session.nearestIndex,
      options,
    })

    if (nextValue !== null) {
      syncThumbToIndex(session.nearestIndex, false)
      onChange(nextValue)
    } else {
      syncThumbToIndex(currentIndex, false)
    }
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const total = options.length
    if (total === 0) return

    let nextIndex = -1

    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowDown': {
        e.preventDefault()
        // Buscar el siguiente elemento no deshabilitado
        for (let i = 1; i <= total; i++) {
          const candidate = (index + i) % total
          if (!options[candidate]?.disabled) {
            nextIndex = candidate
            break
          }
        }
        break
      }
      case 'ArrowLeft':
      case 'ArrowUp': {
        e.preventDefault()
        // Buscar el anterior elemento no deshabilitado
        for (let i = 1; i <= total; i++) {
          const candidate = (index - i + total) % total
          if (!options[candidate]?.disabled) {
            nextIndex = candidate
            break
          }
        }
        break
      }
      case 'Home': {
        e.preventDefault()
        // Buscar el primer elemento habilitado
        for (let i = 0; i < total; i++) {
          if (!options[i]?.disabled) {
            nextIndex = i
            break
          }
        }
        break
      }
      case 'End': {
        e.preventDefault()
        // Buscar el último elemento habilitado
        for (let i = total - 1; i >= 0; i--) {
          if (!options[i]?.disabled) {
            nextIndex = i
            break
          }
        }
        break
      }
      default:
        break
    }

    if (nextIndex !== -1 && nextIndex !== index) {
      selectOptionByIndex(nextIndex)
    }
  }

  return (
    <div
      ref={trackRef}
      role="radiogroup"
      aria-label={ariaLabel}
      className={[
        styles.track,
        fullWidth ? styles.fullWidth : '',
        layout === 'wrap' ? styles.trackWrap : '',
        className,
      ].filter(Boolean).join(' ')}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(e) => finishDrag(e, false)}
      onPointerCancel={(e) => finishDrag(e, true)}
    >
      {/* Pastilla indicadora deslizante pintada detrás de los botones sin z-index */}
      <span ref={thumbRef} className={styles.thumb} aria-hidden="true" />
      {options.map((option, idx) => {
        const isActive = option.value === value
        const isDisabled = Boolean(option.disabled)

        // En radiogroup el tabIndex es 0 para el activo, o para el primero si ninguno está activo
        const isFocusable = isActive || (currentIndex === -1 && idx === 0 && !isDisabled)

        return (
          <button
            key={option.value}
            ref={(el) => {
              buttonRefs.current[idx] = el
            }}
            type="button"
            role="radio"
            aria-checked={isActive}
            aria-disabled={isDisabled ? 'true' : undefined}
            tabIndex={isFocusable ? 0 : -1}
            disabled={isDisabled}
            className={[
              styles.pill,
              size === 'sm' ? styles.pillSm : '',
              size === 'lg' ? styles.pillLg : '',
              layout === 'stacked' ? styles.pillStacked : '',
              isActive ? styles.pillActive : '',
              isDisabled ? styles.pillDisabled : '',
            ].filter(Boolean).join(' ')}
            onClick={() => {
              if (suppressNextClickRef.current) {
                suppressNextClickRef.current = false
                return
              }
              if (!isDisabled && !isActive) {
                onChange(option.value)
              }
            }}
            onKeyDown={(e) => handleKeyDown(e, idx)}
          >
            {option.icon ? (
              <span
                className={[
                  styles.icon,
                  ocultarIconosEnCelular ? styles.iconOcultoCelular : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {option.icon}
              </span>
            ) : null}
            {option.description ? (
              /* Contenedor en columna para etiqueta y descripción secundaria */
              <span className={styles.text}>
                <span className={styles.label}>{option.label}</span>
                <span className={styles.description}>{option.description}</span>
              </span>
            ) : (
              <span className={styles.label}>{option.label}</span>
            )}
            {option.badge !== undefined && (
              <span className={styles.badge}>{option.badge}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}
