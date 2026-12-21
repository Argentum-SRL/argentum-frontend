import { useCallback, useLayoutEffect, type RefObject } from 'react'

export type PopoverAlign = 'start' | 'end' | 'match-trigger'
export type PopoverPlacement = 'bottom' | 'top'

export interface PopoverRectLike {
  top: number
  bottom: number
  left: number
  right: number
  width: number
  height: number
}

export interface PopoverViewportLike {
  width: number
  height: number
}

export interface CalculatePopoverPositionInput {
  triggerRect: PopoverRectLike
  popoverWidth: number
  popoverHeight: number
  viewport: PopoverViewportLike
  align?: PopoverAlign
  offset?: number
  margin?: number
  minWidth?: number
  maxWidth?: number
  preferredMaxHeight?: number
  minHeight?: number
}

export interface CalculatedPopoverPosition {
  placement: PopoverPlacement
  top?: number
  bottom?: number
  left: number
  width?: number
  maxWidth: number
  maxHeight: number
}

const DEFAULT_OFFSET = 8
const DEFAULT_MARGIN = 12
const DEFAULT_PREFERRED_MAX_HEIGHT = 360
const DEFAULT_MIN_HEIGHT = 120

/**
 * Calcula la geometría viewport-safe (flip Y, clamp X y maxHeight dinámico real)
 * para un popover renderizado en `document.body` con `position: fixed`.
 */
export function calculatePopoverPosition({
  triggerRect,
  popoverWidth,
  popoverHeight,
  viewport,
  align = 'start',
  offset = DEFAULT_OFFSET,
  margin = DEFAULT_MARGIN,
  minWidth,
  maxWidth,
  preferredMaxHeight = DEFAULT_PREFERRED_MAX_HEIGHT,
  minHeight = DEFAULT_MIN_HEIGHT,
}: CalculatePopoverPositionInput): CalculatedPopoverPosition {
  const safeViewportWidth = Math.max(0, viewport.width)
  const safeViewportHeight = Math.max(0, viewport.height)
  const maxViewportWidth = Math.max(0, safeViewportWidth - margin * 2)

  // Espacio real disponible arriba y abajo del trigger descontando separación y margen
  const spaceBelow = Math.max(0, safeViewportHeight - triggerRect.bottom - offset - margin)
  const spaceAbove = Math.max(0, triggerRect.top - offset - margin)

  const desiredHeight = Math.min(
    Math.max(popoverHeight, minHeight),
    preferredMaxHeight
  )
  const shouldFlipUp = desiredHeight > spaceBelow && spaceAbove > spaceBelow
  const placement: PopoverPlacement = shouldFlipUp ? 'top' : 'bottom'
  const availableSpace = placement === 'top' ? spaceAbove : spaceBelow

  // maxHeight dinámico real: nunca supera el espacio disponible ni el tope preferido
  const clampedPreferred = Math.min(preferredMaxHeight, availableSpace)
  const effectiveMin = Math.min(minHeight, availableSpace)
  const maxHeight = Math.max(0, Math.floor(Math.max(effectiveMin, clampedPreferred)))

  let top: number | undefined
  let bottom: number | undefined
  if (placement === 'bottom') {
    top = Math.max(margin, Math.round(triggerRect.bottom + offset))
  } else {
    bottom = Math.max(margin, Math.round(safeViewportHeight - triggerRect.top + offset))
  }

  // Ancho efectivo acotado al viewport (cero desborde horizontal en 320px)
  const capWidth =
    maxWidth !== undefined ? Math.min(maxWidth, maxViewportWidth) : maxViewportWidth
  let explicitWidth: number | undefined
  let effectiveWidth: number

  if (align === 'match-trigger') {
    const desiredWidth = Math.max(triggerRect.width, minWidth ?? 0)
    explicitWidth = Math.round(Math.min(desiredWidth, capWidth))
    effectiveWidth = explicitWidth
  } else {
    const baseWidth = popoverWidth > 0 ? popoverWidth : (minWidth ?? triggerRect.width)
    effectiveWidth = Math.min(Math.max(baseWidth, minWidth ?? 0), capWidth)
  }

  const rawLeft =
    align === 'end' ? triggerRect.right - effectiveWidth : triggerRect.left
  const maxLeft = Math.max(margin, safeViewportWidth - effectiveWidth - margin)
  const left = Math.round(Math.max(margin, Math.min(rawLeft, maxLeft)))

  return {
    placement,
    top,
    bottom,
    left,
    width: explicitWidth,
    maxWidth: Math.round(capWidth),
    maxHeight,
  }
}

export interface PopoverListenersEnv {
  addEventListener: (
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions
  ) => void
  removeEventListener: (
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions
  ) => void
  visualViewport?: {
    addEventListener: (type: string, listener: EventListenerOrEventListenerObject) => void
    removeEventListener: (type: string, listener: EventListenerOrEventListenerObject) => void
  } | null
  requestAnimationFrame?: (cb: FrameRequestCallback) => number
  cancelAnimationFrame?: (id: number) => void
}

/**
 * Suscribe listeners de `scroll` (capture), `resize`, `visualViewport` y `ResizeObserver`
 * con coalescencia por `requestAnimationFrame` y limpieza completa garantizada.
 */
export function attachPopoverViewportListeners(
  env: PopoverListenersEnv,
  onUpdate: () => void,
  observedElements: Array<Element | null | undefined> = []
): () => void {
  let rafId: number | null = null

  const scheduleUpdate = () => {
    if (env.requestAnimationFrame) {
      if (rafId !== null) return
      rafId = env.requestAnimationFrame(() => {
        rafId = null
        onUpdate()
      })
    } else {
      onUpdate()
    }
  }

  env.addEventListener('scroll', scheduleUpdate, { capture: true, passive: true })
  env.addEventListener('resize', scheduleUpdate, { passive: true })
  env.visualViewport?.addEventListener('resize', scheduleUpdate)
  env.visualViewport?.addEventListener('scroll', scheduleUpdate)

  let resizeObserver: ResizeObserver | null = null
  if (typeof ResizeObserver !== 'undefined') {
    const validEls = observedElements.filter((el): el is Element => Boolean(el))
    if (validEls.length > 0) {
      resizeObserver = new ResizeObserver(scheduleUpdate)
      for (const el of validEls) {
        resizeObserver.observe(el)
      }
    }
  }

  return () => {
    if (rafId !== null && env.cancelAnimationFrame) {
      env.cancelAnimationFrame(rafId)
      rafId = null
    }
    env.removeEventListener('scroll', scheduleUpdate, { capture: true })
    env.removeEventListener('resize', scheduleUpdate)
    env.visualViewport?.removeEventListener('resize', scheduleUpdate)
    env.visualViewport?.removeEventListener('scroll', scheduleUpdate)
    resizeObserver?.disconnect()
  }
}

export interface UsePopoverPositionOptions {
  isOpen: boolean
  triggerRef: RefObject<HTMLElement | null>
  popoverRef: RefObject<HTMLElement | null>
  align?: PopoverAlign
  offset?: number
  margin?: number
  minWidth?: number
  maxWidth?: number
  preferredMaxHeight?: number
  minHeight?: number
  /** Clave opcional para forzar recálculo ante cambios internos de contenido */
  recalcKey?: string | number
}

/**
 * Hook unificado de posicionamiento viewport-safe para popovers portalizados en `document.body`.
 * Aplica coordenadas, `data-placement`, `maxHeight` y `maxWidth` directamente sobre el nodo DOM
 * en `useLayoutEffect` (sin flicker ni CLS) y los mantiene sincronizados ante scroll/resize.
 */
export function usePopoverPosition({
  isOpen,
  triggerRef,
  popoverRef,
  align = 'start',
  offset = DEFAULT_OFFSET,
  margin = DEFAULT_MARGIN,
  minWidth,
  maxWidth,
  preferredMaxHeight = DEFAULT_PREFERRED_MAX_HEIGHT,
  minHeight = DEFAULT_MIN_HEIGHT,
  recalcKey,
}: UsePopoverPositionOptions): { updatePosition: () => void } {
  const updatePosition = useCallback(() => {
    const triggerEl = triggerRef.current
    const popoverEl = popoverRef.current
    if (!triggerEl || !popoverEl || typeof window === 'undefined') return

    const triggerRect = triggerEl.getBoundingClientRect()
    const popoverRect = popoverEl.getBoundingClientRect()
    const viewportWidth = window.visualViewport?.width ?? window.innerWidth
    const viewportHeight = window.visualViewport?.height ?? window.innerHeight

    const pos = calculatePopoverPosition({
      triggerRect,
      popoverWidth: popoverRect.width,
      popoverHeight: Math.max(popoverRect.height, popoverEl.scrollHeight),
      viewport: { width: viewportWidth, height: viewportHeight },
      align,
      offset,
      margin,
      minWidth,
      maxWidth,
      preferredMaxHeight,
      minHeight,
    })

    popoverEl.dataset.placement = pos.placement
    if (pos.top !== undefined) {
      popoverEl.style.top = `${pos.top}px`
      popoverEl.style.bottom = ''
    } else if (pos.bottom !== undefined) {
      popoverEl.style.bottom = `${pos.bottom}px`
      popoverEl.style.top = ''
    }
    popoverEl.style.left = `${pos.left}px`
    popoverEl.style.right = 'auto'
    if (pos.width !== undefined) {
      popoverEl.style.width = `${pos.width}px`
    }
    popoverEl.style.maxWidth = `${pos.maxWidth}px`
    popoverEl.style.maxHeight = `${pos.maxHeight}px`
    popoverEl.style.visibility = 'visible'
  }, [
    triggerRef,
    popoverRef,
    align,
    offset,
    margin,
    minWidth,
    maxWidth,
    preferredMaxHeight,
    minHeight,
  ])

  useLayoutEffect(() => {
    if (!isOpen || typeof window === 'undefined') return

    updatePosition()

    return attachPopoverViewportListeners(
      window,
      updatePosition,
      [triggerRef.current, popoverRef.current]
    )
  }, [isOpen, updatePosition, triggerRef, popoverRef, recalcKey])

  return { updatePosition }
}
