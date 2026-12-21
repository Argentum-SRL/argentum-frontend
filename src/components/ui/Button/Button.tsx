import {
  forwardRef,
  memo,
  type ButtonHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react'
import { LunarLoader } from '@/components/ui/LunarLoader'
import styles from './Button.module.css'

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'danger-ghost'

export type ButtonSize = 'sm' | 'md' | 'lg'

export type ButtonShape = 'rounded' | 'pill'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Variante visual semántica del botón (por defecto 'primary') */
  variant?: ButtonVariant
  /** Escala de tamaño visual: sm (36px), md (44px) o lg (48px) */
  size?: ButtonSize
  /** Forma del botón: 'pill' (9999px, por defecto) o 'rounded' (12px) */
  shape?: ButtonShape
  /** Si ocupa el 100% del ancho disponible */
  fullWidth?: boolean
  /** Estado de carga accesible (aria-busy sin expulsar foco de teclado) */
  loading?: boolean
  /** Ícono opcional a la izquierda del texto */
  leftIcon?: ReactNode
  /** Ícono opcional a la derecha del texto */
  rightIcon?: ReactNode
}

const VARIANT_CLASS_MAP: Record<ButtonVariant, string> = {
  primary: styles.primary,
  secondary: styles.secondary,
  outline: styles.outline,
  ghost: styles.ghost,
  danger: styles.danger,
  'danger-ghost': styles.dangerGhost,
}

const SIZE_CLASS_MAP: Record<ButtonSize, string> = {
  sm: styles.sizeSm,
  md: styles.sizeMd,
  lg: styles.sizeLg,
}

const LOADER_SIZE_MAP: Record<ButtonSize, number> = {
  sm: 15,
  md: 18,
  lg: 20,
}

/**
 * Componente Button canónico de Argentum.
 * Soporta variantes semánticas WCAG 2.2 AA, escala de tamaños con área táctil >= 44px,
 * formas rounded/pill, íconos normalizados y estado loading accesible sin pérdida de foco.
 */
const Button = memo(
  forwardRef<HTMLButtonElement, ButtonProps>(function Button(
    {
      children,
      onClick,
      type = 'button',
      disabled = false,
      loading = false,
      variant = 'primary',
      size = 'md',
      shape = 'pill',
      fullWidth = false,
      leftIcon,
      rightIcon,
      className,
      'aria-disabled': ariaDisabledProp,
      'aria-busy': ariaBusyProp,
      ...rest
    },
    ref
  ) {
    const isBlocked = Boolean(disabled || loading)

    const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
      if (isBlocked) {
        e.preventDefault()
        e.stopPropagation()
        return
      }
      onClick?.(e)
    }

    const cls = [
      styles.btn,
      VARIANT_CLASS_MAP[variant],
      SIZE_CLASS_MAP[size],
      shape === 'rounded' ? styles.shapeRounded : styles.shapePill,
      fullWidth ? styles.fullWidth : '',
      className,
    ]
      .filter(Boolean)
      .join(' ')

    const hasLabel = children !== null && children !== undefined && children !== false && children !== ''

    return (
      <button
        ref={ref}
        type={type}
        onClick={handleClick}
        disabled={disabled}
        aria-busy={loading ? 'true' : ariaBusyProp}
        aria-disabled={isBlocked ? 'true' : ariaDisabledProp}
        data-loading={loading ? 'true' : undefined}
        className={cls}
        {...rest}
      >
        {/* Contenido siempre montado para conservar ancho estable sin saltos en estado loading */}
        <span className={styles.content}>
          {leftIcon && (
            <span className={styles.icon} aria-hidden="true">
              {leftIcon}
            </span>
          )}
          {hasLabel && <span className={styles.label}>{children}</span>}
          {rightIcon && (
            <span className={styles.icon} aria-hidden="true">
              {rightIcon}
            </span>
          )}
        </span>
        {loading && (
          <span className={styles.loaderOverlay} aria-hidden="true">
            <LunarLoader
              size={LOADER_SIZE_MAP[size]}
              variant="current"
              aria-hidden="true"
            />
          </span>
        )}
      </button>
    )
  })
)

Button.displayName = 'Button'

export { Button }
export default Button
