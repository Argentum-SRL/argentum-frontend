import React, { useState } from 'react'
import { sileo } from 'sileo'
import {
  Button,
  DateInput,
  Modal,
  ModalFooter,
  TextoConAyuda,
} from '@/components/ui'
import { AYUDAS } from '@/data/ayudas'
import tarjetaService from '@/services/tarjeta.service'
import { getErrorMessage } from '@/utils/errorMessages'
import { armarPedidoFechasResumen, normalizarFechaIso } from './fechasResumen'
import styles from './FechasResumenModal.module.css'

export interface FechasResumenModalProps {
  isOpen: boolean
  onClose: () => void
  tarjetaId: string
  cierreActual: string
  vencimientoActual: string
  onGuardado: () => void
}

const FechasResumenModal: React.FC<FechasResumenModalProps> = ({
  isOpen,
  onClose,
  tarjetaId,
  cierreActual,
  vencimientoActual,
  onGuardado,
}) => {
  const [fechaCierre, setFechaCierre] = useState(() =>
    normalizarFechaIso(cierreActual),
  )
  const [fechaVencimiento, setFechaVencimiento] = useState(() =>
    normalizarFechaIso(vencimientoActual),
  )
  const [guardando, setGuardando] = useState(false)

  // Reinicia los campos cada vez que el modal se abre para un resumen.
  const claveApertura = isOpen ? `${cierreActual}|${vencimientoActual}` : ''
  const [clavePrevia, setClavePrevia] = useState(claveApertura)
  if (claveApertura !== clavePrevia) {
    setClavePrevia(claveApertura)
    if (isOpen) {
      setFechaCierre(normalizarFechaIso(cierreActual))
      setFechaVencimiento(normalizarFechaIso(vencimientoActual))
      setGuardando(false)
    }
  }

  const handleClose = () => {
    if (!guardando) {
      onClose()
    }
  }

  const puedeGuardar = Boolean(fechaCierre && fechaVencimiento)

  const handleGuardar = async () => {
    if (!puedeGuardar || guardando) return
    setGuardando(true)
    try {
      const pedido = armarPedidoFechasResumen(
        vencimientoActual,
        fechaCierre,
        fechaVencimiento,
      )
      await tarjetaService.actualizarFechasResumen(tarjetaId, pedido)
      sileo.success({ title: 'Fechas del resumen actualizadas.' })
      onClose()
      onGuardado()
    } catch (err: unknown) {
      sileo.error({
        title: getErrorMessage(
          err,
          'No se pudieron cambiar las fechas. Probá de nuevo.',
        ),
      })
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      size="sm"
      closeOnOverlayClick={!guardando}
      closeOnEscape={!guardando}
      title={
        <span>
          <TextoConAyuda
            texto="Fechas de este resumen"
            ayuda={AYUDAS.cierreVencimiento}
          />
        </span>
      }
      footer={
        <ModalFooter
          secondary={
            <Button
              variant="secondary"
              fullWidth
              onClick={handleClose}
              disabled={guardando}
            >
              Cancelar
            </Button>
          }
          primary={
            <Button
              variant="primary"
              fullWidth
              onClick={() => void handleGuardar()}
              disabled={guardando || !puedeGuardar}
            >
              {guardando ? 'Guardando…' : 'Guardar'}
            </Button>
          }
        />
      }
    >
      <div data-modal-stack>
        <div data-modal-block>
          <p className={styles.descripcion}>
            Cambia solo este resumen. Si tu banco cambió las fechas para
            siempre, editá la tarjeta.
          </p>
          <div className={styles.campos}>
            <div data-modal-field>
              <DateInput
                id="fechas-resumen-cierre"
                label="Cierre"
                value={fechaCierre}
                onChange={setFechaCierre}
                disabled={guardando}
              />
            </div>
            <div data-modal-field>
              <DateInput
                id="fechas-resumen-vencimiento"
                label="Vencimiento"
                value={fechaVencimiento}
                onChange={setFechaVencimiento}
                disabled={guardando}
              />
            </div>
          </div>
        </div>
      </div>
    </Modal>
  )
}

export default FechasResumenModal
