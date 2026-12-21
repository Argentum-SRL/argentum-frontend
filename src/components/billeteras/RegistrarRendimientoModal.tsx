import { useState, useRef, useEffect } from 'react'
import { esPunteroFino } from '@/utils/foco'
import { TrendingUp, Lightbulb } from '@/components/ui/icons'
import type { Billetera } from '@/types'
import Modal from '@/components/ui/Modal/Modal'
import { Button, IconButton, ModalFooter } from '@/components/ui'
import MontoInput from '@/components/ui/MontoInput/MontoInput'
import billeteraService from '@/services/billetera.service'
import { nuevaClaveOperacion } from '@/services/api'
import { formatMonto } from '@/utils/format'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import { sileo } from 'sileo'
import styles from './BankPickerModal.module.css'
import { nombreCuenta } from '@/lib/utils/cuentas.utils'

interface RegistrarRendimientoModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: (updatedBilletera: Billetera) => void
  billetera: Billetera | null
  rendimientoEstimado?: number | null
}

export default function RegistrarRendimientoModal({
  isOpen,
  onClose,
  onSuccess,
  billetera,
  rendimientoEstimado,
}: RegistrarRendimientoModalProps) {
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen)
  const [prevRendimiento, setPrevRendimiento] = useState(rendimientoEstimado)

  const [monto, setMonto] = useState<number | null>(
    rendimientoEstimado != null && rendimientoEstimado > 0 ? rendimientoEstimado : null
  )
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const formRef = useRef<HTMLFormElement>(null)
  const claveOperacionRef = useRef<string>('')

  useEffect(() => {
    if (isOpen) {
      claveOperacionRef.current = nuevaClaveOperacion()
    }
  }, [isOpen])

  if (prevIsOpen !== isOpen || prevRendimiento !== rendimientoEstimado) {
    setPrevIsOpen(isOpen)
    setPrevRendimiento(rendimientoEstimado)
    if (isOpen) {
      setMonto(
        rendimientoEstimado != null && rendimientoEstimado > 0 ? rendimientoEstimado : null
      )
      setIsSubmitting(false)
      setFieldErrors({})
    }
  }

  if (!isOpen || !billetera) return null

  const isValid = monto !== null && !isNaN(monto) && monto > 0

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return
    if (!isValid || monto === null) {
      setFieldErrors({ monto: 'Ingresá un monto mayor a 0.' })
      enfocarPrimerError(formRef.current, ['monto', 'rendimiento-monto'])
      return
    }

    setFieldErrors({})
    setIsSubmitting(true)
    try {
      const updated = await billeteraService.confirmarRendimiento(
        billetera.id,
        { monto },
        claveOperacionRef.current
      )
      claveOperacionRef.current = nuevaClaveOperacion()
      sileo.success({ title: 'Rendimiento guardado.' })
      onSuccess(updated)
      onClose()
    } catch (err: unknown) {
      const campos = erroresPorCampo(err)
      if (Object.keys(campos).length > 0) {
        setFieldErrors(campos)
        enfocarPrimerError(formRef.current, [
          ...Object.keys(campos),
          'rendimiento-monto',
        ])
      } else {
        sileo.error({
          title: getErrorMessage(
            err,
            'No se pudo guardar el rendimiento. Probá de nuevo.'
          ),
        })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      closeOnOverlayClick={!isSubmitting}
      closeOnEscape={!isSubmitting}
      showHeader={false}
      noPadding
      autoHeight
      ariaLabel="Registrar rendimiento"
      footer={
        <ModalFooter
          secondary={
            <Button
              type="button"
              variant="secondary"
              fullWidth
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
          }
          primary={
            <Button
              type="submit"
              form="registrar-rendimiento-form"
              variant="primary"
              fullWidth
              loading={isSubmitting}
              disabled={!isValid}
            >
              Confirmar rendimiento
            </Button>
          }
        />
      }
    >
      <form
        id="registrar-rendimiento-form"
        ref={formRef}
        onSubmit={handleSubmit}
        noValidate
        className={styles.formContainer}
        data-modal-frame
      >
        <div className={styles.formBody}>
          <div className={styles.formHeader}>
            <div className={`${styles.bankPreview} ${styles.bankPreviewNoMargin}`}>
              <div className={`${styles.pickerLogoCircle} ${styles.size36}`} style={{ background: 'var(--success-bg)', color: 'var(--success)' }}>
                <TrendingUp size={20} strokeWidth={2.5} />
              </div>
              <div className={styles.bankPreviewInfo}>
                <p className={styles.bankPreviewNombre}>Registrar Rendimiento</p>
                <p className={styles.bankPreviewTipo}>{nombreCuenta(billetera)}</p>
              </div>
            </div>

            <IconButton
              variant="close"
              size="md"
              onClick={onClose}
              disabled={isSubmitting}
              aria-label="Cerrar"
            />
          </div>

          <div className={styles.formFields} data-modal-stack>
            <div data-modal-block>
              <div className={styles.formField} data-modal-field>
                <MontoInput
                  id="rendimiento-monto"
                  name="monto"
                  label="Monto a acreditar"
                  value={monto}
                  onChange={(v) => {
                    setMonto(v)
                    if (fieldErrors.monto) setFieldErrors({})
                  }}
                  moneda={billetera.moneda}
                  error={fieldErrors.monto || null}
                  allowDecimals
                  placeholder="0"
                  autoFocus={esPunteroFino()}
                />
                {rendimientoEstimado != null && (
                  <span className={styles.montoHint}>
                    Estimado según la tasa por año:{' '}
                    <strong>
                      +{formatMonto(rendimientoEstimado, billetera.moneda)}
                    </strong>
                  </span>
                )}
              </div>
            </div>

            <div className={styles.warningBox} style={{ background: 'var(--success-bg)', borderColor: 'var(--success-border)' }}>
              <span className={styles.warningIcon} style={{ color: 'var(--success)' }} aria-hidden="true">
                <Lightbulb size={15} strokeWidth={2} />
              </span>
              <p className={styles.warningText} style={{ color: 'var(--text-2)' }}>
                Al confirmar, el monto se acreditará directamente en el saldo de la billetera y comenzará un nuevo período de devengamiento.
              </p>
            </div>
          </div>
        </div>
      </form>
    </Modal>
  )
}
