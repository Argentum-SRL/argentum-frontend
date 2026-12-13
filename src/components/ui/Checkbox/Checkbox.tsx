import { forwardRef, useId, type ReactNode } from 'react'
import { Check } from '@/components/ui/icons'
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
        {checked && <Check size={14} strokeWidth={2.75} className={styles.checkIcon} aria-hidden="true" />}
      </span>
      {label && <span className={styles.labelText}>{label}</span>}
    </label>
  )
})

Checkbox.displayName = 'Checkbox'

export default Checkbox
