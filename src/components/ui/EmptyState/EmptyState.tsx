import { type ReactNode, type ComponentType } from 'react'
import Button from '../Button/Button'
import styles from './EmptyState.module.css'

interface EmptyStateProps {
  icon?: ComponentType<{ size?: number; className?: string; strokeWidth?: number }>
  title: string
  description?: ReactNode
  actionLabel?: string
  onActionClick?: () => void
  secondaryActionLabel?: string
  onSecondaryActionClick?: () => void
  variant?: 'card' | 'compact'
  className?: string
}

export default function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onActionClick,
  secondaryActionLabel,
  onSecondaryActionClick,
  variant = 'card',
  className = ''
}: EmptyStateProps) {
  const containerClass = [
    styles.emptyState,
    styles[variant],
    className
  ].filter(Boolean).join(' ')

  const hasPrimaryAction = Boolean(actionLabel && onActionClick)
  const hasSecondaryAction = Boolean(secondaryActionLabel && onSecondaryActionClick)

  return (
    <div className={containerClass}>
      {Icon && (
        <div className={styles.iconWrapper}>
          <Icon size={variant === 'card' ? 26 : 20} className={styles.icon} />
        </div>
      )}
      <h3 className={styles.title}>{title}</h3>
      {description && <div className={styles.description}>{description}</div>}

      {(hasPrimaryAction || hasSecondaryAction) && (
        <div className={styles.actions}>
          {hasSecondaryAction && (
            <Button
              variant="secondary"
              size="sm"
              shape="pill"
              onClick={onSecondaryActionClick}
            >
              {secondaryActionLabel}
            </Button>
          )}
          {hasPrimaryAction && (
            <Button
              variant="primary"
              size="sm"
              shape="pill"
              onClick={onActionClick}
            >
              {actionLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
