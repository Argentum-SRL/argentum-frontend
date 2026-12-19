import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import styles from './RouteTransition.module.css'

interface RouteTransitionProps {
  children: ReactNode
}

/**
 * Contenedor ligero de transición entre módulos (desktop, tablet y celular).
 * Aplica micro-fade + elevación ultra sutil (`translateY(4px) -> 0`) en 150ms
 * con `backwards` (sin `forwards`) para no dejar `transform` residual sobre
 * elementos `position: fixed` o `sticky` dentro de la vista.
 */
export function RouteTransition({ children }: RouteTransitionProps) {
  const { pathname } = useLocation()

  return (
    <div key={pathname} className={styles.stage}>
      {children}
    </div>
  )
}

export default RouteTransition
