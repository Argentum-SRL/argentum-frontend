import { useState, useCallback } from 'react'
import { esPunteroFino } from '@/utils/foco'
import { triggerHapticConfirm } from '@/utils/haptics'
import { AlertTriangle, Info } from '@/components/ui/icons'
import Modal from '@/components/ui/Modal/Modal'
import ModalFooter from '@/components/ui/Modal/ModalFooter'
import Button from '@/components/ui/Button/Button'
import styles from './ConfirmModal.module.css'

/**
 * COMPONENTE CANÓNICO DE ARGENTUM PARA CONFIRMACIONES.
 * Ningún módulo futuro debe implementar su propio modal de confirmación o usar window.confirm().
 */

interface ConfirmModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void | Promise<void>
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  variant?: 'danger' | 'warning' | 'default'
  isLoading?: boolean
  requireTyping?: string
  size?: 'sm' | 'md' | 'lg'
}

export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  variant = 'default',
  isLoading = false,
  requireTyping,
  size = 'sm'
}: ConfirmModalProps) {
  const [inputValue, setInputValue] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Unifica estado de carga externo e interno para mostrar spinner y bloquear Cancelar
  const busy = Boolean(isLoading || isSubmitting)

  const handleClose = useCallback(() => {
    if (busy) return
    setInputValue('')
    onClose()
  }, [busy, onClose])

  const handleConfirm = useCallback(async () => {
    if (requireTyping && inputValue !== requireTyping) return
    if (busy) return

    if (variant === 'danger') {
      triggerHapticConfirm()
    }

    setIsSubmitting(true)
    try {
      await onConfirm()
      setInputValue('')
      onClose()
    } catch (error) {
      console.error(error)
    } finally {
      setIsSubmitting(false)
    }
  }, [requireTyping, inputValue, busy, variant, onConfirm, onClose])

  const isTypingCorrect = requireTyping ? inputValue === requireTyping : true
  const canConfirm = isTypingCorrect && !busy

  const iconMap = {
    danger: <AlertTriangle size={32} />,
    warning: <AlertTriangle size={32} />,
    default: <Info size={32} />
  }

  const iconClassMap = {
    danger: styles.iconWrapDanger,
    warning: styles.iconWrapWarning,
    default: styles.iconWrapDefault
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      showHeader={false}
      size={size}
      autoHeight
      className={styles.confirmModal}
    >
      <form
        className={styles.modalContent}
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          if (canConfirm) handleConfirm()
        }}
        data-modal-frame
      >
        <div className={styles.modalHeader}>
          <div className={[styles.iconWrap, iconClassMap[variant]].join(' ')}>
            {iconMap[variant]}
          </div>

          <h2 className={styles.title}>{title}</h2>
        </div>

        <div className={styles.modalBody} data-modal-stack>
          <p className={styles.description}>{description}</p>

          {requireTyping && (
            <div data-modal-block>
              <div className={styles.requireWrap} data-modal-field>
                <p className={styles.requireLabel}>Escribí <strong>{requireTyping}</strong> para confirmar</p>
                <input
                  type="text"
                  className={styles.requireInput}
                  aria-label={`Escribí ${requireTyping} para confirmar`}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="..."
                  disabled={busy}
                  autoFocus={esPunteroFino()}
                />
              </div>
            </div>
          )}
        </div>

        <ModalFooter
          secondary={
            <Button
              type="button"
              variant="secondary"
              fullWidth
              onClick={handleClose}
              disabled={busy}
            >
              {cancelLabel}
            </Button>
          }
          primary={
            <Button
              type="submit"
              variant={variant === 'danger' ? 'danger' : 'primary'}
              fullWidth
              loading={busy}
              disabled={!isTypingCorrect}
              autoFocus={!requireTyping}
              data-modal-delete={variant === 'danger' ? '' : undefined}
            >
              {confirmLabel}
            </Button>
          }
        />
      </form>
    </Modal>
  )
}
