import type { ReactNode } from 'react'
import { useRouteDirection } from '@/utils/routeTransition'
import styles from './RouteTransition.module.css'

interface RouteTransitionProps {
  children: ReactNode
}

/**
 * Contenedor ligero de transición direccional entre páginas (mobile, tablet y desktop).
 * Usa solo `transform` y `opacity` en GPU con `backwards` (sin `forwards`) para no dejar
 * un `transform` residual que afecte elementos `position: fixed` o `sticky` dentro de la vista.
 */
export function RouteTransition({ children }: RouteTransitionProps) {
  const { pathname, direction } = useRouteDirection()

  const cls = [
    styles.stage,
    direction === 'forward' ? styles.forward : '',
    direction === 'back' ? styles.back : '',
    direction === 'none' ? styles.subtle : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div key={pathname} className={cls}>
      {children}
    </div>
  )
}

export default RouteTransition
