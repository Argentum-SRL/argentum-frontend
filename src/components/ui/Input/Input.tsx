import { forwardRef, useId } from 'react'
import type { InputHTMLAttributes, ReactNode } from 'react'
import styles from './Input.module.css'

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  icon?: ReactNode
  rightSlot?: ReactNode
  error?: string | boolean | null
  size?: 'sm' | 'md'
  wrapperClassName?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(({
  icon,
  rightSlot,
  error,
  size = 'md',
  wrapperClassName = '',
  className = '',
  id,
  'aria-invalid': ariaInvalid,
  ...props
}, ref) => {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const hasError = Boolean(error)

  const inputCls = [
    styles.input,
    size === 'sm' ? styles.sm : '',
    icon ? styles.withIcon : '',
    rightSlot ? styles.withRightSlot : '',
    hasError ? styles.inputError : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={[styles.wrapper, wrapperClassName].filter(Boolean).join(' ')}>
      {icon && <div className={styles.icon}>{icon}</div>}
      <input
        ref={ref}
        id={inputId}
        className={inputCls}
        aria-invalid={ariaInvalid ?? (hasError ? true : undefined)}
        {...props}
      />
      {rightSlot && <div className={styles.rightSlot}>{rightSlot}</div>}
    </div>
  )
})

Input.displayName = 'Input'
