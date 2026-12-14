import {
  forwardRef,
  memo,
  type ButtonHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react'
import { X } from '@/components/ui/icons'
import { LunarLoader } from '@/components/ui/LunarLoader'
import styles from './IconButton.module.css'

export type IconButtonVariant = 'ghost' | 'subtle' | 'danger-ghost' | 'close'

export type IconButtonSize = 'sm' | 'md' | 'lg'

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> {
  /** Etiqueta accesible obligatoria para botones solo de ícono (WCAG 2.2 AA) */
  'aria-label': string
  /** Variante visual circular sin bordes (por defecto 'ghost') */
  variant?: IconButtonVariant
  /** Tamaño visual: sm (28px), md (32px) o lg (40px), siempre con área táctil de 44×44px */
  size?: IconButtonSize
  /** Estado de carga accesible (aria-busy sin expulsar foco de teclado) */
  loading?: boolean
  /** Ícono a renderizar; si variant="close" y se omite, renderiza el ícono X */
  children?: ReactNode
}

const VARIANT_CLASS_MAP: Record<IconButtonVariant, string> = {
  ghost: styles.ghost,
  subtle: styles.subtle,
  'danger-ghost': styles.dangerGhost,
  close: styles.close,
}

const SIZE_CLASS_MAP: Record<IconButtonSize, string> = {
  sm: styles.sizeSm,
  md: styles.sizeMd,
  lg: styles.sizeLg,
}

const LOADER_SIZE_MAP: Record<IconButtonSize, number> = {
  sm: 14,
  md: 16,
  lg: 18,
}

const CLOSE_ICON_SIZE_MAP: Record<IconButtonSize, number> = {
  sm: 15,
  md: 18,
  lg: 20,
}

/**
 * Componente IconButton canónico de Argentum.
 * 100% circular (border-radius: 50%), sin recuadros, con aria-label obligatorio,
 * type="button" por defecto y área táctil mínima de 44×44px mediante ::before.
 */
const IconButton = memo(
  forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
    {
      children,
      onClick,
      type = 'button',
      disabled = false,
      loading = false,
      variant = 'ghost',
      size = 'md',
      className,
      'aria-label': ariaLabel,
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
      styles.iconBtn,
      VARIANT_CLASS_MAP[variant],
      SIZE_CLASS_MAP[size],
      className,
    ]
      .filter(Boolean)
      .join(' ')

    const iconNode =
      children ?? (variant === 'close' ? <X size={CLOSE_ICON_SIZE_MAP[size]} aria-hidden="true" /> : null)

    return (
      <button
        ref={ref}
        type={type}
        onClick={handleClick}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-busy={loading ? 'true' : ariaBusyProp}
        aria-disabled={isBlocked ? 'true' : ariaDisabledProp}
        data-loading={loading ? 'true' : undefined}
        className={cls}
        {...rest}
      >
        {loading ? (
          <LunarLoader
            size={LOADER_SIZE_MAP[size]}
            variant="current"
            aria-hidden="true"
          />
        ) : (
          iconNode
        )}
      </button>
    )
  })
)

IconButton.displayName = 'IconButton'

export { IconButton }
export default IconButton
