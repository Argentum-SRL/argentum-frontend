import { Check, ChevronLeft } from '@/components/ui/icons'
import { Button, IconButton, ModalFooter, StepTransition, type StepTransitionDirection } from '@/components/ui'
import modalStyles from '@/components/ui/Modal/Modal.module.css'
import type { TipoBloqueInforme } from '@/services/analisis.service'
import fieldStyles from '@/components/ui/Field/Field.module.css'
import { CATALOGO_BLOQUES } from './informeEditorOpciones'
import styles from './InformeEditor.module.css'

interface InformeModulosPasoProps {
  direction: StepTransitionDirection
  bloques: TipoBloqueInforme[]
  errorBloques?: string
  saving: boolean
  submitLabel: string
  onToggleBloque: (tipo: TipoBloqueInforme) => void
  onBack: () => void
  onClose: () => void
  onSubmit: () => void
}

export default function InformeModulosPaso({
  direction,
  bloques,
  errorBloques,
  saving,
  submitLabel,
  onToggleBloque,
  onBack,
  onClose,
  onSubmit,
}: InformeModulosPasoProps) {
  return (
    <StepTransition stepKey={2} direction={direction} className={styles.slide} data-modal-frame>
      <form
        className={styles.formContainer}
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          if (saving) return
          onSubmit()
        }}
      >
        <div className={styles.formHeader}>
          <div className={styles.headerLeft}>
            <IconButton
              variant="subtle"
              size="md"
              onClick={onBack}
              title="Atrás"
              aria-label="Atrás"
              disabled={saving}
            >
              <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" />
            </IconButton>
            <h2 className={styles.headerTitle}>Módulos incluidos</h2>
          </div>
          <div className={styles.headerRightActions}>
            <IconButton
              variant="close"
              size="md"
              onClick={onClose}
              title="Cerrar"
              aria-label="Cerrar"
            />
          </div>
        </div>

        <div className={styles.formBody}>
          <div className={styles.formFields} data-modal-stack>
            <div data-modal-block>
              <div className={styles.modulosIntro}>
                <p className={styles.modulosHint}>
                  Elegí qué bloques querés ver en tu informe.
                </p>
                <span className={styles.modulosCounter}>
                  {bloques.length} de {CATALOGO_BLOQUES.length}
                </span>
              </div>

              <div id="inf-bloques" data-modal-options>
                {CATALOGO_BLOQUES.map((b) => {
                  const active = bloques.includes(b.tipo)
                  const Icon = b.icon
                  return (
                    <button
                      key={b.tipo}
                      type="button"
                      role="checkbox"
                      aria-checked={active}
                      className={`${styles.moduloOption} ${active ? styles.moduloOptionActive : ''}`}
                      onClick={() => onToggleBloque(b.tipo)}
                    >
                      <div className={`${styles.moduloIcon} ${active ? styles.moduloIconActive : ''}`}>
                        <Icon size={16} />
                      </div>
                      <div className={styles.moduloTexts}>
                        <span className={styles.moduloTitle}>{b.titulo}</span>
                        <span className={styles.moduloDesc}>{b.descripcion}</span>
                      </div>
                      <div className={`${styles.moduloCheck} ${active ? styles.moduloCheckActive : ''}`}>
                        {active && <Check size={12} strokeWidth={2.5} />}
                      </div>
                    </button>
                  )
                })}
              </div>

              {errorBloques && (
                <p id="inf-bloques-error" className={fieldStyles.error}>
                  {errorBloques}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className={modalStyles.footer}>
          <ModalFooter
            secondary={
              <Button
                type="button"
                variant="secondary"
                fullWidth
                onClick={onBack}
                disabled={saving}
              >
                Atrás
              </Button>
            }
            primary={
              <Button type="submit" variant="primary" fullWidth loading={saving}>
                {submitLabel}
              </Button>
            }
          />
        </div>
      </form>
    </StepTransition>
  )
}
