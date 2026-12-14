import { ChevronLeft, Trash2 } from '@/components/ui/icons'
import { TextoConAyuda, Button, IconButton, ModalFooter } from '@/components/ui'
import modalStyles from '@/components/ui/Modal/Modal.module.css'
import { AYUDAS } from '@/data/ayudas'
import styles from './TransaccionModal.module.css'
import ReintegroBloque from './ReintegroBloque'
import type { useReintegro } from './useReintegro'

export interface ReintegroPasoProps {
  step: number
  slideDirection: 'forward' | 'back'
  isEdit: boolean
  isCuotaHija: boolean
  isSubmitting: boolean
  isPendienteIA: boolean
  esDebitoUsdEnPesos: boolean
  reintegroHook: ReturnType<typeof useReintegro>
  onGoBack: () => void
  onGoNext: () => void
  onSubmit: () => void
  onClose: () => void
  onDelete: () => void
  onToggleOff: () => void
}

export default function ReintegroPaso({
  step,
  slideDirection,
  isEdit,
  isCuotaHija,
  isSubmitting,
  isPendienteIA,
  esDebitoUsdEnPesos,
  reintegroHook,
  onGoBack,
  onGoNext,
  onSubmit,
  onClose,
  onDelete,
  onToggleOff,
}: ReintegroPasoProps) {
  return (
    <div
      className={`${styles.slide} ${
        step === 4
          ? styles.slideVisible
          : step < 4
          ? (slideDirection === 'forward' ? styles.slideEnterRight : styles.slideEnterLeft)
          : (slideDirection === 'forward' ? styles.slideExitLeft : styles.slideExitRight)
      }`}
      data-modal-frame
    >
      <form 
        className={styles.formContainer}
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          if (isSubmitting) return
          if (esDebitoUsdEnPesos) {
            onGoNext()
          } else {
            onSubmit()
          }
        }}
      >
        <div
          className={`${styles.formBody} ${styles.formBodyWithHeader}`}
        >
          <div className={styles.formHeader}>
            <div className={styles.headerLeft}>
              <IconButton variant="subtle" size="md" onClick={onGoBack} title="Atrás" aria-label="Atrás">
                <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" />
              </IconButton>
              <h2 className={styles.headerTitle}>
                <TextoConAyuda
                  texto="Reintegro o devolución"
                  ayuda={AYUDAS.reintegro}
                />
              </h2>
            </div>
            <div className={styles.headerRightActions}>
              {isEdit && (
                <IconButton
                  variant="danger-ghost"
                  size="md"
                  onClick={onDelete}
                  title={isCuotaHija ? 'Eliminar esta cuota' : 'Eliminar transacción'}
                  aria-label={isCuotaHija ? 'Eliminar esta cuota' : 'Eliminar transacción'}
                  data-modal-delete
                >
                  <Trash2 size={16} aria-hidden="true" />
                </IconButton>
              )}
              <IconButton variant="close" size="md" onClick={onClose} title="Cerrar" aria-label="Cerrar" />
            </div>
          </div>

          <div className={styles.formFields} data-modal-stack>
            <ReintegroBloque
              reintegro={reintegroHook}
              isEdit={isEdit}
              onToggleOff={onToggleOff}
            />
          </div>
        </div>

        <div className={modalStyles.footer}>
          <ModalFooter
            secondary={
              <Button
                type="button"
                variant="secondary"
                fullWidth
                onClick={onGoBack}
                disabled={isSubmitting}
              >
                Atrás
              </Button>
            }
            primary={
              <Button
                type="submit"
                variant="primary"
                fullWidth
                loading={!esDebitoUsdEnPesos && isSubmitting}
                disabled={isSubmitting}
              >
                {esDebitoUsdEnPesos
                  ? 'Continuar'
                  : isPendienteIA
                  ? 'Confirmar transacción'
                  : isEdit
                  ? 'Guardar cambios'
                  : 'Guardar transacción'}
              </Button>
            }
          />
        </div>
      </form>
    </div>
  )
}
