import React, { useRef } from 'react'
import { createPortal } from 'react-dom'
import {
  usePopoverPosition,
  type PopoverAlign,
} from '@/hooks/usePopoverPosition'

export interface PopoverPortalProps {
  /** Controla si el popover está montado y debe calcular posición viewport-safe. */
  isOpen: boolean
  /** Indica si está corriendo la animación de cierre de `useAnimatedPresence`. */
  isClosing?: boolean
  /** Callback `onAnimationEnd` de `useAnimatedPresence`. */
  onAnimationEnd?: (event: React.AnimationEvent<HTMLDivElement>) => void
  /** Referencia al elemento disparador para anclar el popover. */
  triggerRef: React.RefObject<HTMLElement | null>
  /** Referencia opcional al contenedor del popover (para click-outside). */
  popoverRef?: React.RefObject<HTMLDivElement | null>
  /** Alineación horizontal preferida respecto del disparador. */
  align?: PopoverAlign
  /** Separación vertical en píxeles respecto del disparador. */
  offset?: number
  /** Margen mínimo contra los bordes del viewport. */
  margin?: number
  /** Ancho mínimo opcional del panel. */
  minWidth?: number
  /** Ancho máximo opcional del panel. */
  maxWidth?: number
  /** Altura máxima deseada antes de scrollear. */
  preferredMaxHeight?: number
  /** Altura mínima preferida si hay espacio disponible. */
  minHeight?: number
  /** Clave opcional para recalcular posición ante cambios de contenido. */
  recalcKey?: string | number
  /** Identificador `data-portal` del portal en `document.body`. */
  portalName: string
  /** Clases CSS del panel popover. */
  className?: string
  /** Rol ARIA opcional (`menu`, `listbox`, etc.). */
  role?: React.AriaRole
  /** Etiqueta accesible opcional. */
  ariaLabel?: string
  children: React.ReactNode
}

/**
 * Primitiva reutilizable para montar popovers y menús en `document.body`
 * con posicionamiento viewport-safe (`position: fixed`, flip Y, clamp X,
 * `maxHeight` dinámico y listeners `scroll`/`resize`).
 */
export const PopoverPortal: React.FC<PopoverPortalProps> = ({
  isOpen,
  isClosing = false,
  onAnimationEnd,
  triggerRef,
  popoverRef: externalPopoverRef,
  align = 'start',
  offset = 8,
  margin = 12,
  minWidth,
  maxWidth,
  preferredMaxHeight = 360,
  minHeight = 120,
  recalcKey,
  portalName,
  className,
  role,
  ariaLabel,
  children,
}) => {
  const internalRef = useRef<HTMLDivElement>(null)
  const effectiveRef = externalPopoverRef ?? internalRef

  usePopoverPosition({
    isOpen,
    triggerRef,
    popoverRef: effectiveRef,
    align,
    offset,
    margin,
    minWidth,
    maxWidth,
    preferredMaxHeight,
    minHeight,
    recalcKey,
  })

  if (!isOpen || typeof document === 'undefined') {
    return null
  }

  return createPortal(
    <div
      ref={effectiveRef}
      className={className}
      role={role}
      aria-label={ariaLabel}
      data-portal={portalName}
      data-placement="bottom"
      data-closing={isClosing ? 'true' : undefined}
      onAnimationEnd={onAnimationEnd}
    >
      {children}
    </div>,
    document.body
  )
}

export default PopoverPortal
