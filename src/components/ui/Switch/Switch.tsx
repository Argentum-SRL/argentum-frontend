import { forwardRef, useId } from 'react'
import { triggerHapticToggle } from '@/utils/haptics'
import styles from './Switch.module.css'

export interface SwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
  id?: string
  name?: string
  size?: 'sm' | 'md'
  className?: string
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
}

/**
 * Interruptor binario accesible con rol ARIA switch y área táctil >= 44x44px.
 */
export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(({
  checked,
  onChange,
  disabled = false,
  id,
  name,
  size = 'md',
  className,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
}, ref) => {
  const generatedId = useId()
  const switchId = id ?? generatedId

  return (
    <>
      <button
        ref={ref}
        id={switchId}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        aria-describedby={ariaDescribedby}
        disabled={disabled}
        onClick={() => {
          if (!disabled) {
            triggerHapticToggle()
            onChange(!checked)
          }
        }}
        className={[
          styles.switch,
          size === 'sm' ? styles.sm : '',
          checked ? styles.checked : '',
          disabled ? styles.disabled : '',
          className,
        ].filter(Boolean).join(' ')}
      >
        <span className={styles.thumb} aria-hidden="true" />
      </button>
      {name && <input type="hidden" name={name} value={checked ? 'true' : 'false'} />}
    </>
  )
})

Switch.displayName = 'Switch'

export default Switch
