import { forwardRef, useId, type TextareaHTMLAttributes } from 'react'
import { AlertCircle } from '@/components/ui/icons'
import styles from './Textarea.module.css'

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  hint?: string
  error?: string | null
  wrapperClassName?: string
}

/**
 * Área de texto multilínea accesible con useId, soporte de error con role="alert" y contraste WCAG 2.2 AA.
 */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(({
  label,
  hint,
  error,
  id,
  wrapperClassName,
  className,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedby,
  ...props
}, ref) => {
  const generatedId = useId()
  const textareaId = id ?? generatedId
  const errorId = `${textareaId}-error`
  const hintId = `${textareaId}-hint`

  const hasError = Boolean(error)
  const hasHint = Boolean(hint) && !hasError
  const describedBy = [ariaDescribedby ?? '', hasError ? errorId : '', hasHint ? hintId : '']
    .filter(Boolean)
    .join(' ') || undefined

  return (
    <div className={[styles.wrapper, wrapperClassName].filter(Boolean).join(' ')}>
      {label && (
        <label htmlFor={textareaId} className={styles.label}>
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={textareaId}
        aria-invalid={ariaInvalid ?? (hasError ? true : undefined)}
        aria-describedby={describedBy}
        className={[
          styles.textarea,
          hasError ? styles.textareaError : '',
          className,
        ].filter(Boolean).join(' ')}
        {...props}
      />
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

Textarea.displayName = 'Textarea'

export default Textarea
