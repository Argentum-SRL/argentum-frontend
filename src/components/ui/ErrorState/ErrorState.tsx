import { AlertCircle, RefreshCw } from '@/components/ui/icons'
import Button from '../Button/Button'
import styles from './ErrorState.module.css'

export interface ErrorStateProps {
  title?: string
  description?: string
  onRetry?: () => void
  retrying?: boolean
  retryLabel?: string
  variant?: 'card' | 'compact'
  className?: string
}

/**
 * Estado de error recuperable unificado para pantallas y tarjetas de datos.
 * Muestra un aviso claro y un botón píldora "Reintentar" protegido contra doble clic.
 */
export default function ErrorState({
  title = 'No se pudieron cargar los datos.',
  description,
  onRetry,
  retrying = false,
  retryLabel = 'Reintentar',
  variant = 'card',
  className = '',
}: ErrorStateProps) {
  const containerClass = [
    styles.errorState,
    styles[variant],
    className,
  ]
    .filter(Boolean)
    .join(' ')

  const handleRetry = () => {
    if (retrying) return
    onRetry?.()
  }

  return (
    <div className={containerClass} role="alert">
      <div className={styles.iconWrapper} aria-hidden="true">
        <AlertCircle size={variant === 'card' ? 24 : 20} className={styles.icon} />
      </div>
      <h3 className={styles.title}>{title}</h3>
      {description && <p className={styles.description}>{description}</p>}
      {onRetry && (
        <div className={styles.actions}>
          <Button
            variant="secondary"
            size="sm"
            shape="pill"
            leftIcon={<RefreshCw size={14} />}
            loading={retrying}
            onClick={handleRetry}
          >
            {retryLabel}
          </Button>
        </div>
      )}
    </div>
  )
}
