import { useState } from 'react'
import { sileo } from 'sileo'
import { Button, ModalFooter } from '@/components/ui'
import Modal from '@/components/ui/Modal/Modal'
import SegmentedControl from '@/components/ui/SegmentedControl'
import deudasService from '@/services/deudas.service'
import type { CuentaDescubierto, RespuestaDescubierto } from '@/types/deudas'
import { getErrorMessage } from '@/utils/errorMessages'
import {
  consecuencia,
  OPCIONES_DESCUBIERTO,
  PREGUNTA_DESCUBIERTO,
  primerRenglon,
} from './descubierto'
import styles from './Descubierto.module.css'

interface DescubiertoModalProps {
  cuenta: CuentaDescubierto
  onClose: () => void
  onListo: (cuenta: CuentaDescubierto) => void
}

/** Una sola pregunta de Sí, No o No sé: nunca se pide el límite ni la tasa (P2). */
export default function DescubiertoModal({ cuenta, onClose, onListo }: DescubiertoModalProps) {
  const [respuesta, setRespuesta] = useState<RespuestaDescubierto | null>(cuenta.respuesta)
  const [guardando, setGuardando] = useState(false)

  const guardar = async () => {
    if (guardando || respuesta === null) return
    setGuardando(true)
    try {
      const nueva = await deudasService.responderDescubierto(cuenta.billetera_id, respuesta)
      sileo.success({ title: 'Respuesta guardada.' })
      onListo(nueva)
      onClose()
    } catch (err: unknown) {
      sileo.error({ title: getErrorMessage(err, 'No se pudo guardar la respuesta. Probá de nuevo.') })
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal
      isOpen
      onClose={onClose}
      closeOnOverlayClick={!guardando}
      closeOnEscape={!guardando}
      title={PREGUNTA_DESCUBIERTO}
      ariaLabel={PREGUNTA_DESCUBIERTO}
      footer={
        <ModalFooter
          secondary={
            <Button type="button" variant="secondary" fullWidth onClick={onClose} disabled={guardando}>
              Cancelar
            </Button>
          }
          primary={
            <Button
              type="button"
              variant="primary"
              fullWidth
              onClick={() => void guardar()}
              loading={guardando}
              disabled={respuesta === null}
            >
              Guardar
            </Button>
          }
        />
      }
    >
      <div data-modal-stack>
        <p className={styles.parrafo}>{primerRenglon(cuenta.texto)}</p>
        <div data-modal-block>
          <div data-modal-field>
            <SegmentedControl<RespuestaDescubierto | ''>
              options={OPCIONES_DESCUBIERTO}
              value={respuesta ?? ''}
              onChange={(v) => {
                if (v) setRespuesta(v)
              }}
              fullWidth
              size="lg"
              ariaLabel={PREGUNTA_DESCUBIERTO}
            />
            <p className={styles.ayuda}>{consecuencia(respuesta)}</p>
          </div>
        </div>
      </div>
    </Modal>
  )
}
