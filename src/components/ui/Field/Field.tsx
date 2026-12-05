import { memo, type ReactNode } from 'react'
import styles from './Field.module.css'

interface FieldProps {
  label: string
  value: string
  onChange: (v: string) => void
  type?: string
  name?: string
  autoComplete?: string
  autoFocus?: boolean
  autoCapitalize?: 'off' | 'none' | 'on' | 'sentences' | 'words' | 'characters'
  autoCorrect?: 'on' | 'off'
  spellCheck?: boolean
  enterKeyHint?: 'enter' | 'done' | 'go' | 'next' | 'previous' | 'search' | 'send'
  error?: string | null
  rightSlot?: ReactNode
  placeholder?: string
  hint?: string
  inputMode?: 'text' | 'numeric' | 'tel' | 'email' | 'search' | 'url' | 'none' | 'decimal'
  maxLength?: number
  min?: number | string
  max?: number | string
  step?: number | string
  id?: string
  disabled?: boolean
  required?: boolean
  className?: string
}

const Field = memo(({
  label,
  value,
  onChange,
  type = 'text',
  name,
  autoComplete,
  autoFocus,
  autoCapitalize,
  autoCorrect,
  spellCheck,
  enterKeyHint,
  error,
  rightSlot,
  placeholder,
  hint,
  inputMode,
  maxLength,
  min,
  max,
  step,
  id,
  disabled,
  required,
  className,
}: FieldProps) => {
  const inputCls = [
    styles.input,
    error ? styles.inputError : '',
    rightSlot ? styles.inputWithSlot : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={[styles.field, className].filter(Boolean).join(' ')}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <div className={styles.inputWrap}>
        <input
          data-field-input=""
          id={id}
          name={name}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoFocus={autoFocus}
          autoComplete={autoComplete}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCorrect}
          spellCheck={spellCheck}
          enterKeyHint={enterKeyHint}
          className={inputCls}
          placeholder={placeholder}
          inputMode={inputMode}
          maxLength={maxLength}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          required={required}
        />
        {rightSlot && <div className={styles.rightSlot}>{rightSlot}</div>}
      </div>
      {error && <p className={styles.error}>{error}</p>}
      {hint && !error && <p className={styles.hint}>{hint}</p>}
    </div>
  )
})

Field.displayName = 'Field'

export default Field
