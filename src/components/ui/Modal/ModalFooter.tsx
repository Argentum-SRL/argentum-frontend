import React, { type ReactNode } from 'react'
import styles from './Modal.module.css'

export interface ModalFooterProps {
  secondary?: ReactNode
  primary: ReactNode
  className?: string
}

/**
 * Pie de modal canónico según DISENO_UNIFICADO.md (sección 7).
 * Con acción secundaria: secundario (flex 1) + principal (flex 2).
 * Sin acción secundaria: el botón principal ocupa el ancho completo.
 * Los botones hijos ocupan el 100% de su celda con radio --control-radius (12px).
 */
export const ModalFooter: React.FC<ModalFooterProps> = ({ secondary, primary, className }) => {
  const actionsClass = className ? `${styles.footerActions} ${className}` : styles.footerActions

  if (secondary) {
    return (
      <div className={actionsClass}>
        <div className={styles.footerSecondary}>{secondary}</div>
        <div className={styles.footerPrimary}>{primary}</div>
      </div>
    )
  }

  return (
    <div className={actionsClass}>
      <div className={styles.footerPrimaryOnly}>
        {primary}
      </div>
    </div>
  )
}

export default ModalFooter
