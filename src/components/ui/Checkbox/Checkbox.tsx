import { forwardRef, useId, type ReactNode } from 'react'
import styles from './Checkbox.module.css'

export interface CheckboxProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label?: ReactNode
  disabled?: boolean
  required?: boolean
  id?: string
  name?: string
  value?: string
  className?: string
  'aria-label'?: string
  'aria-describedby'?: string
}

/**
 * Casilla de verificación accesible con input nativo vinculado por useId y área táctil >= 44x44px.
 */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(({
  checked,
  onChange,
  label,
  disabled = false,
  required = false,
  id,
  name,
  value,
  className,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedby,
}, ref) => {
  const generatedId = useId()
  const inputId = id ?? generatedId

  return (
    <label
      htmlFor={inputId}
      className={[
        styles.wrapper,
        !label ? styles.standalone : '',
        disabled ? styles.disabled : '',
        className,
      ].filter(Boolean).join(' ')}
    >
      <input
        ref={ref}
        id={inputId}
        name={name}
        value={value}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        required={required}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedby}
        onChange={(e) => onChange(e.target.checked)}
        className={styles.nativeInput}
      />
      <span
        className={[styles.box, checked ? styles.boxChecked : ''].filter(Boolean).join(' ')}
        aria-hidden="true"
      >
        {checked && (
          <svg
            width={14}
            height={14}
            viewBox="0 0 14 14"
            fill="none"
            overflow="visible"
            className={styles.checkIcon}
            aria-hidden="true"
            data-no-animate
          >
            <path
              d="M2.5 7.3L5.6 10.4L11.5 3.6"
              stroke="currentColor"
              strokeWidth={2.25}
              strokeLinecap="round"
              strokeLinejoin="round"
              className={styles.checkPath}
            />
          </svg>
        )}
      </span>
      {label && <span className={styles.labelText}>{label}</span>}
    </label>
  )
})

Checkbox.displayName = 'Checkbox'

export default Checkbox
