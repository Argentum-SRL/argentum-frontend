import { useEffect } from 'react'
import type { RefObject } from 'react'

export type ScrollFadeAxis = 'y' | 'x'
export type ScrollFadeVariant = 'default' | 'sm'

// Umbral estricto en píxeles para ignorar desbordes subpíxel o sombras de 1px-4px
const OVERFLOW_THRESHOLD = 4

/**
 * Conecta detección real de overflow sobre un elemento desplazable para gobernar
 * la máscara ultra-sutil [data-scroll-fade] sin provocar re-renders en React.
 */
export function attachScrollFade(
  el: HTMLElement,
  axis: ScrollFadeAxis,
  variant: ScrollFadeVariant = 'default',
): () => void {
  const attrValue = variant === 'sm' ? `${axis}-sm` : axis
  el.setAttribute('data-scroll-fade', attrValue)

  const update = () => {
    const start =
      axis === 'y'
        ? el.scrollTop > OVERFLOW_THRESHOLD
        : el.scrollLeft > OVERFLOW_THRESHOLD
    const end =
      axis === 'y'
        ? el.scrollHeight - el.clientHeight - el.scrollTop > OVERFLOW_THRESHOLD
        : el.scrollWidth - el.clientWidth - el.scrollLeft > OVERFLOW_THRESHOLD

    const nextStart = start ? 'true' : 'false'
    const nextEnd = end ? 'true' : 'false'

    if (el.dataset.fadeStart !== nextStart) {
      el.dataset.fadeStart = nextStart
    }
    if (el.dataset.fadeEnd !== nextEnd) {
      el.dataset.fadeEnd = nextEnd
    }
  }

  update()
  const rafId = typeof window !== 'undefined' ? window.requestAnimationFrame(update) : 0

  el.addEventListener('scroll', update, { passive: true })

  let resizeObserver: ResizeObserver | null = null
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(update)
    resizeObserver.observe(el)
    if (el.firstElementChild instanceof HTMLElement) {
      resizeObserver.observe(el.firstElementChild)
    }
  }

  return () => {
    if (rafId && typeof window !== 'undefined') {
      window.cancelAnimationFrame(rafId)
    }
    el.removeEventListener('scroll', update)
    if (resizeObserver) {
      resizeObserver.disconnect()
    }
    el.removeAttribute('data-scroll-fade')
    delete el.dataset.fadeStart
    delete el.dataset.fadeEnd
  }
}

/**
 * Hook liviano para aplicar difuminado ultra-sutil dirigido por overflow real (> 4px).
 */
export function useScrollFade(
  ref: RefObject<HTMLElement | null>,
  axis: ScrollFadeAxis,
  variant: ScrollFadeVariant = 'default',
  enabled = true,
): void {
  useEffect(() => {
    if (!enabled) return
    const el = ref.current
    if (!el) return
    return attachScrollFade(el, axis, variant)
  }, [ref, axis, variant, enabled])
}
