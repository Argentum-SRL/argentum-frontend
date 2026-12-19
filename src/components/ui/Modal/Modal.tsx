import React, { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from '@/components/ui/icons'
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence'
import { useDevolverFoco } from '@/hooks/useDevolverFoco'
import { attachScrollFade } from '@/hooks/useScrollFade'
import { useViewport } from '@/hooks/useViewport'
import { triggerHapticToggle } from '@/utils/haptics'
import { MODAL_EXIT_MS } from '@/utils/motionTimings'
import { calcularDesplazamientoSwipe, debeCerrarPorSwipe } from './swipeSheet'
import styles from './Modal.module.css'

const MODAL_EXIT_FALLBACK_MS = MODAL_EXIT_MS + 60

export interface ModalStepDots {
  total: number
  current: number
}

export interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title?: React.ReactNode
  children: React.ReactNode
  footer?: React.ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
  variant?: 'dialog' | 'sheet'
  showHeader?: boolean
  noPadding?: boolean
  className?: string
  autoHeight?: boolean
  ariaLabel?: string
  closeOnOverlayClick?: boolean
  closeOnEscape?: boolean
  stepDots?: ModalStepDots
}

// Estado a nivel de módulo para modales apilados (bloqueo de scroll y Escape jerárquico)
let openModalCount = 0
const modalEscapeStack: Array<() => void> = []

if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Escape' && modalEscapeStack.length > 0) {
      const topCloseHandler = modalEscapeStack[modalEscapeStack.length - 1]
      topCloseHandler()
      e.stopPropagation()
    }
  })
}

interface ModalContentProps extends ModalProps {
  isClosing: boolean
  onAnimationEnd: (event?: React.AnimationEvent<HTMLElement>) => void
}

const ModalContent: React.FC<ModalContentProps> = ({
  isOpen,
  isClosing,
  onAnimationEnd,
  onClose,
  title,
  children,
  footer,
  size = 'md',
  variant = 'dialog',
  showHeader = true,
  noPadding = false,
  className = '',
  autoHeight = false,
  ariaLabel,
  closeOnOverlayClick = true,
  closeOnEscape = true,
  stepDots,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const contentRef = useRef<HTMLDivElement | null>(null)
  const dragStartYRef = useRef(0)
  const dragStartTimeRef = useRef(0)
  const isDraggingSheetRef = useRef(false)
  const sheetDeltaYRef = useRef(0)

  const { esCelular } = useViewport()
  const isBottomSheet = variant === 'sheet' || esCelular
  const canSwipeDismiss = isBottomSheet && closeOnOverlayClick && typeof onClose === 'function'

  // Limpia cualquier desplazamiento residual de swipe al reabrir o al finalizar el cierre
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    if (isOpen) {
      el.style.removeProperty('--sheet-drag-y')
      el.classList.remove(styles.sheetDragging, styles.sheetSnapBack)
      isDraggingSheetRef.current = false
      sheetDeltaYRef.current = 0
    }
  }, [isOpen])

  const handleSheetPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canSwipeDismiss || isClosing || !e.isPrimary) return
    isDraggingSheetRef.current = true
    dragStartYRef.current = e.clientY
    dragStartTimeRef.current = Date.now()
    sheetDeltaYRef.current = 0
    if (containerRef.current) {
      containerRef.current.classList.remove(styles.sheetSnapBack)
      containerRef.current.classList.add(styles.sheetDragging)
      containerRef.current.style.setProperty('--sheet-drag-y', '0px')
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // Ignore
    }
  }

  const handleSheetPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingSheetRef.current || !containerRef.current) return
    const dampedDelta = calcularDesplazamientoSwipe(e.clientY - dragStartYRef.current)
    sheetDeltaYRef.current = dampedDelta
    containerRef.current.style.setProperty('--sheet-drag-y', `${dampedDelta}px`)
  }

  const finishSheetDrag = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    if (!isDraggingSheetRef.current) return
    isDraggingSheetRef.current = false
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId)
      }
    } catch {
      // Ignore
    }
    const el = containerRef.current
    const finalDelta = sheetDeltaYRef.current
    const elapsedMs = Date.now() - dragStartTimeRef.current
    sheetDeltaYRef.current = 0
    if (!el) return

    el.classList.remove(styles.sheetDragging)

    if (!cancelled && canSwipeDismiss && debeCerrarPorSwipe(finalDelta, elapsedMs)) {
      // Conserva --sheet-drag-y para que el keyframe de salida continúe desde el pixel soltado
      el.style.setProperty('--sheet-drag-y', `${Math.max(0, finalDelta)}px`)
      triggerHapticToggle()
      onClose()
    } else {
      el.classList.add(styles.sheetSnapBack)
      el.style.setProperty('--sheet-drag-y', '0px')
    }
  }

  useEffect(() => {
    if (!isOpen) return

    openModalCount++
    if (openModalCount === 1) {
      document.body.style.overflow = 'hidden'
    }

    if (closeOnEscape) {
      modalEscapeStack.push(onClose)
    }

    return () => {
      openModalCount = Math.max(0, openModalCount - 1)
      if (openModalCount === 0) {
        document.body.style.overflow = 'unset'
      }

      if (closeOnEscape) {
        const idx = modalEscapeStack.lastIndexOf(onClose)
        if (idx !== -1) {
          modalEscapeStack.splice(idx, 1)
        }
      }
    }
  }, [isOpen, onClose, closeOnEscape])

  // Conecta difuminado ultra-sutil automático en .content, scrollers internos, carruseles y tiras horizontales
  useEffect(() => {
    if (!isOpen) return
    const contentEl = contentRef.current
    if (!contentEl || typeof window === 'undefined') return

    const cleanups = new Map<HTMLElement, () => void>()

    const esContenedorTabla = (el: HTMLElement): boolean =>
      el.tagName === 'TABLE' || Boolean(el.querySelector('table'))

    const sincronizarScrollers = () => {
      const detectados = new Map<HTMLElement, { axis: 'y' | 'x'; variant: 'default' | 'sm' }>()

      if (!noPadding) {
        detectados.set(contentEl, { axis: 'y', variant: 'default' })
      }

      const nodos = contentEl.querySelectorAll<HTMLElement>('*')
      nodos.forEach((el) => {
        if (el.hasAttribute('data-no-scroll-fade')) return
        // Respetar elementos ya gestionados explícitamente por useScrollFade (p. ej. y-sm en SelectInput)
        if (el.hasAttribute('data-scroll-fade') && !cleanups.has(el)) return

        if (el.hasAttribute('data-modal-carousel')) {
          detectados.set(el, { axis: 'x', variant: 'default' })
          return
        }

        if (el.hasAttribute('data-scroll-fade-x-sm')) {
          detectados.set(el, { axis: 'x', variant: 'sm' })
          return
        }

        const cs = window.getComputedStyle(el)
        if (cs.overflowY === 'auto' || cs.overflowY === 'scroll') {
          detectados.set(el, { axis: 'y', variant: 'default' })
          return
        }

        if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll') && !esContenedorTabla(el)) {
          detectados.set(el, { axis: 'x', variant: 'sm' })
        }
      })

      // Desconectar elementos que salieron del DOM o dejaron de ser scrollers
      for (const [el, cleanup] of cleanups.entries()) {
        if (!detectados.has(el)) {
          cleanup()
          cleanups.delete(el)
        }
      }

      // Conectar nuevos scrollers detectados
      for (const [el, cfg] of detectados.entries()) {
        if (!cleanups.has(el)) {
          cleanups.set(el, attachScrollFade(el, cfg.axis, cfg.variant))
        }
      }
    }

    sincronizarScrollers()

    let mutationObserver: MutationObserver | null = null
    if (typeof MutationObserver !== 'undefined') {
      mutationObserver = new MutationObserver(() => {
        sincronizarScrollers()
      })
      mutationObserver.observe(contentEl, { childList: true, subtree: true })
    }

    return () => {
      if (mutationObserver) {
        mutationObserver.disconnect()
      }
      for (const cleanup of cleanups.values()) {
        cleanup()
      }
      cleanups.clear()
    }
  }, [isOpen, noPadding])

  const modalNode = (
    <div
      className={`${styles.overlay} ${variant === 'sheet' ? styles.sheetOverlay : ''}`}
      data-closing={isClosing ? 'true' : undefined}
      role="presentation"
      tabIndex={-1}
      onClick={!isClosing && closeOnOverlayClick ? onClose : undefined}
    >
      <div 
        ref={containerRef}
        className={`
          ${styles.container} 
          ${variant === 'sheet' ? styles.sheet : styles[size]} 
          ${noPadding ? styles.noPadding : ''} 
          ${autoHeight ? styles.modalAuto : ''}
          ${className}
        `} 
        data-closing={isClosing ? 'true' : undefined}
        onClick={e => e.stopPropagation()}
        onAnimationEnd={onAnimationEnd}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        data-elevation-context="modal"
        tabIndex={-1}
      >
        {/* Handle superior unificado para bottom sheets (variant="sheet" o móvil) cuando se permite cerrar */}
        {canSwipeDismiss && (
          <div
            className={styles.sheetHandle}
            aria-hidden="true"
            onPointerDown={handleSheetPointerDown}
            onPointerMove={handleSheetPointerMove}
            onPointerUp={(e) => finishSheetDrag(e, false)}
            onPointerCancel={(e) => finishSheetDrag(e, true)}
          />
        )}
        {/* Indicador de pasos superior opcional (solo se muestra si total > 1) */}
        {stepDots && stepDots.total > 1 && (
          <div
            className={styles.stepDots}
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={stepDots.total}
            aria-valuenow={stepDots.current + 1}
            aria-label={`Paso ${stepDots.current + 1} de ${stepDots.total}`}
          >
            {Array.from({ length: stepDots.total }, (_, idx) => (
              <span
                key={idx}
                className={`${styles.stepDot} ${
                  idx === stepDots.current ? styles.stepDotActive : styles.stepDotInactive
                }`}
              />
            ))}
          </div>
        )}
        {showHeader && (
          <div className={styles.header}>
            <div className={styles.title}>{title}</div>
            <button 
              type="button"
              className={styles.closeButton} 
              onClick={onClose}
              aria-label="Cerrar modal"
            >
              <X size={18} />
            </button>
          </div>
        )}
        <div ref={contentRef} className={styles.content}>
          {children}
        </div>
        {footer && (
          <div className={styles.footer}>
            {footer}
          </div>
        )}
      </div>
    </div>
  )

  return typeof document !== 'undefined'
    ? createPortal(modalNode, document.body)
    : modalNode
}

const Modal: React.FC<ModalProps> = (props) => {
  const { isOpen } = props
  useDevolverFoco(isOpen)
  const { shouldRender, isClosing, onAnimationEnd } = useAnimatedPresence(
    isOpen,
    MODAL_EXIT_FALLBACK_MS
  )

  if (!shouldRender) return null

  return (
    <ModalContent
      {...props}
      isClosing={isClosing}
      onAnimationEnd={onAnimationEnd}
    />
  )
}

export default Modal
