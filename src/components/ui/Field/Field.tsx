import {
  forwardRef,
  memo,
  useId,
  type ClipboardEventHandler,
  type FocusEventHandler,
  type KeyboardEventHandler,
  type ReactNode,
} from 'react'
import { AlertCircle } from '@/components/ui/icons'
import styles from './Field.module.css'

export interface FieldProps {
  label: string
  value: string
  onChange: (v: string) => void
  onBlur?: FocusEventHandler<HTMLInputElement>
  onKeyDown?: KeyboardEventHandler<HTMLInputElement>
  onPaste?: ClipboardEventHandler<HTMLInputElement>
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
  readOnly?: boolean
  required?: boolean
  className?: string
}

const FieldBase = forwardRef<HTMLInputElement, FieldProps>(({
  label,
  value,
  onChange,
  onBlur,
  onKeyDown,
  onPaste,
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
  readOnly,
  required,
  className,
}, ref) => {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`
  const hintId = `${inputId}-hint`

  const hasError = Boolean(error)
  const hasHint = Boolean(hint) && !hasError
  const describedBy = [hasError ? errorId : '', hasHint ? hintId : '']
    .filter(Boolean)
    .join(' ') || undefined

  const inputCls = [
    styles.input,
    hasError ? styles.inputError : '',
    rightSlot ? styles.inputWithSlot : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={[styles.field, className].filter(Boolean).join(' ')}>
      <label className={styles.label} htmlFor={inputId}>
        {label}
      </label>
      <div className={styles.inputWrap}>
        <input
          ref={ref}
          data-field-input=""
          id={inputId}
          name={name}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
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
          readOnly={readOnly}
          required={required}
          aria-invalid={hasError ? true : undefined}
          aria-describedby={describedBy}
        />
        {rightSlot && <div className={styles.rightSlot}>{rightSlot}</div>}
      </div>
      <div
        className={[
          styles.feedbackSlot,
          hasError || hasHint ? styles.feedbackSlotVisible : '',
        ].filter(Boolean).join(' ')}
      >
        <div className={styles.feedbackInner}>
          {hasError && (
            <p id={errorId} role="alert" className={styles.error}>
              <AlertCircle size={14} aria-hidden="true" className={styles.errorIcon} />
              <span>{error}</span>
            </p>
          )}
          {hasHint && (
            <p id={hintId} className={styles.hint}>
              {hint}
            </p>
          )}
        </div>
      </div>
    </div>
  )
})

FieldBase.displayName = 'Field'

const Field = memo(FieldBase)
Field.displayName = 'Field'

export default Field
