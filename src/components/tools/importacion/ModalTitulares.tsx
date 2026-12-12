import React from 'react'
import Modal from '@/components/ui/Modal/Modal'
import { Button, ModalFooter } from '@/components/ui'
import styles from './ModalesImportacion.module.css'

interface ModalTitularesProps {
  isOpen: boolean
  onClose: () => void
  titulares: string[]
  seleccionados: string[]
  onChange: (seleccionados: string[]) => void
  onConfirm: () => void
  onBack: () => void
  onCancelImport: () => void
  currentStep: number
  totalSteps: number
}

export const ModalTitulares: React.FC<ModalTitularesProps> = ({
  isOpen,
  onClose,
  titulares,
  seleccionados,
  onChange,
  onConfirm,
  onBack,
  onCancelImport,
  currentStep,
  totalSteps,
}) => {
  const handleToggle = (titular: string) => {
    if (seleccionados.includes(titular)) {
      onChange(seleccionados.filter(t => t !== titular))
    } else {
      onChange([...seleccionados, titular])
    }
  }

  const handleSelectAll = () => {
    onChange([...titulares])
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      showHeader={true}
      title="¿De quién son estos gastos?"
      size="md"
      stepDots={totalSteps > 1 ? { total: totalSteps, current: currentStep } : undefined}
    >
      <div className={styles.formContainer} data-modal-frame>
        <div className={styles.formBody} data-modal-stack>
          <p className={styles.modalText}>
            Detectamos consumos de múltiples personas en este resumen. Seleccioná de quiénes querés importar los gastos.
          </p>

          <button
            type="button"
            className={styles.selectAllBtn}
            onClick={handleSelectAll}
            disabled={seleccionados.length === titulares.length}
          >
            Seleccionar todos
          </button>

          <div data-modal-block>
          <div className={styles.checkboxGroup} data-modal-options>
            {titulares.map(titular => {
              const isChecked = seleccionados.includes(titular)
              return (
                <div
                  key={titular}
                  className={`${styles.checkboxItem} ${
                    isChecked ? styles.checkboxItemActive : ''
                  }`}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleToggle(titular)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      handleToggle(titular)
                    }
                  }}
                >
                  <input
                    type="checkbox"
                    className={styles.checkboxInput}
                    checked={isChecked}
                    onChange={() => {}} // Manejado por el onClick del contenedor
                    aria-label={`Seleccionar titular ${titular}`}
                  />
                  <span className={styles.checkboxLabel}>{titular}</span>
                </div>
              )
            })}
          </div>
          </div>
        </div>

        <div className={styles.formFooter}>
          <ModalFooter
            secondary={
              <Button type="button" variant="secondary" fullWidth onClick={onBack}>
                Atrás
              </Button>
            }
            primary={
              <Button
                type="button"
                variant="primary"
                fullWidth
                onClick={onConfirm}
                disabled={seleccionados.length === 0}
              >
                Continuar
              </Button>
            }
          />
          <Button
            type="button"
            variant="danger-ghost"
            size="sm"
            fullWidth
            onClick={onCancelImport}
          >
            Cancelar importación completa
          </Button>
        </div>
      </div>
    </Modal>
  )
}

export default ModalTitulares
