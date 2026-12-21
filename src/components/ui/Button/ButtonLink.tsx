import {
  forwardRef,
  memo,
  type AnchorHTMLAttributes,
  type ReactNode,
} from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import {
  type ButtonShape,
  type ButtonSize,
  type ButtonVariant,
} from './Button'
import styles from './Button.module.css'

interface ButtonLinkBaseProps {
  /** Variante visual semántica (por defecto 'primary') */
  variant?: ButtonVariant
  /** Escala de tamaño visual: sm (36px), md (44px) o lg (48px) */
  size?: ButtonSize
  /** Forma del botón: 'pill' (9999px, por defecto) o 'rounded' (12px) */
  shape?: ButtonShape
  /** Si ocupa el 100% del ancho disponible */
  fullWidth?: boolean
  /** Ícono opcional a la izquierda del texto */
  leftIcon?: ReactNode
  /** Ícono opcional a la derecha del texto */
  rightIcon?: ReactNode
  className?: string
  children?: ReactNode
}

export type ButtonLinkRouterProps = ButtonLinkBaseProps &
  Omit<LinkProps, 'className' | 'children'> & {
    to: LinkProps['to']
    href?: never
  }

export type ButtonLinkAnchorProps = ButtonLinkBaseProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'className' | 'children'> & {
    href: string
    to?: never
  }

export type ButtonLinkProps = ButtonLinkRouterProps | ButtonLinkAnchorProps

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

/**
 * Componente ButtonLink canónico de Argentum.
 * Renderiza un <Link> de React Router (prop `to`) o un <a> nativo (prop `href`)
 * compartiendo exactamente la geometría, variantes y accesibilidad de <Button>.
 */
const ButtonLink = memo(
  forwardRef<HTMLAnchorElement, ButtonLinkProps>(function ButtonLink(props, ref) {
    const {
      children,
      variant = 'primary',
      size = 'md',
      shape = 'pill',
      fullWidth = false,
      leftIcon,
      rightIcon,
      className,
    } = props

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

    const innerContent = (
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
    )

    if ('to' in props && props.to !== undefined) {
      const {
        variant: _v,
        size: _s,
        shape: _sh,
        fullWidth: _fw,
        leftIcon: _li,
        rightIcon: _ri,
        className: _cn,
        children: _ch,
        to,
        ...routerRest
      } = props
      void _v; void _s; void _sh; void _fw; void _li; void _ri; void _cn; void _ch
      return (
        <Link ref={ref} to={to} className={cls} {...routerRest}>
          {innerContent}
        </Link>
      )
    }

    const {
      variant: _v,
      size: _s,
      shape: _sh,
      fullWidth: _fw,
      leftIcon: _li,
      rightIcon: _ri,
      className: _cn,
      children: _ch,
      href,
      ...anchorRest
    } = props as ButtonLinkAnchorProps
    void _v; void _s; void _sh; void _fw; void _li; void _ri; void _cn; void _ch

    return (
      <a ref={ref} href={href} className={cls} {...anchorRest}>
        {innerContent}
      </a>
    )
  })
)

ButtonLink.displayName = 'ButtonLink'

export { ButtonLink }
export default ButtonLink
