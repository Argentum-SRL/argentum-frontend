import { useEffect, useState, type ReactNode, type TransitionEvent } from 'react'
import styles from './Collapsible.module.css'

const COLLAPSIBLE_SETTLE_MS = 240

export interface CollapsibleProps {
  open: boolean
  children: ReactNode
  className?: string
  contentClassName?: string
  id?: string
}

/**
 * Panel colapsable fluido basado en CSS Grid (`grid-template-rows: 0fr -> 1fr`).
 * Mantiene `overflow: hidden` solo cuando está cerrado o durante la transición
 * y libera a `overflow: visible` al terminar de abrir para no recortar sombras ni foco.
 */
export function Collapsible({
  open,
  children,
  className,
  contentClassName,
  id,
}: CollapsibleProps) {
  const [settledOpen, setSettledOpen] = useState(open)
  const [prevOpen, setPrevOpen] = useState(open)

  if (open !== prevOpen) {
    setPrevOpen(open)
    if (!open) {
      setSettledOpen(false)
    }
  }

  useEffect(() => {
    if (!open) return

    const reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const delay = reduced ? 0 : COLLAPSIBLE_SETTLE_MS
    const timer = window.setTimeout(() => {
      setSettledOpen(true)
    }, delay)

    return () => window.clearTimeout(timer)
  }, [open])

  const handleTransitionEnd = (e: TransitionEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return
    if (e.propertyName === 'grid-template-rows' && open) {
      setSettledOpen(true)
    }
  }

  return (
    <div
      id={id}
      className={[styles.collapsible, open ? styles.open : '', className].filter(Boolean).join(' ')}
      data-state={open ? 'open' : 'closed'}
      aria-hidden={!open || undefined}
      onTransitionEnd={handleTransitionEnd}
    >
      <div
        className={[
          styles.inner,
          open && settledOpen ? styles.innerVisible : '',
          contentClassName,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {children}
      </div>
    </div>
  )
}

export default Collapsible
