import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { sileo } from 'sileo'
import { Button, ModalFooter, Skeleton } from '@/components/ui'
import { RotateCcw } from '@/components/ui/icons'
import Modal from '@/components/ui/Modal/Modal'
import { useModal } from '@/hooks/useModal'
import deudasService from '@/services/deudas.service'
import type { Transaccion } from '@/types'
import type { DetalleDeuda } from '@/types/deudas'
import { enlaceDeuda } from '@/utils/deudasTexto'
import { getErrorMessage, isRequestCanceled } from '@/utils/errorMessages'
import { formatFechaCorta, formatMonto } from '@/utils/format'
import { deQueDeuda } from './deudaDeTransaccion'
import styles from './DeudaDeTransaccionModal.module.css'

interface DeudaDeTransaccionModalProps {
  transaccion: Transaccion
  onClose: () => void
  onSuccess?: () => void
}

/** Plata de una deuda tocada desde Transacciones: dice de cuál es y lleva a esa deuda. */
export default function DeudaDeTransaccionModal({
  transaccion, onClose, onSuccess,
}: DeudaDeTransaccionModalProps) {
  const navigate = useNavigate()
  const { confirm } = useModal()
  const movimientoId = transaccion.movimiento_deuda_id
  const [detalle, setDetalle] = useState<DetalleDeuda | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!movimientoId) return
    const controller = new AbortController()
    deudasService
      .getPorMovimiento(movimientoId, controller.signal)
      .then((d) => {
        if (!controller.signal.aborted) setDetalle(d)
      })
      .catch((err: unknown) => {
        if (isRequestCanceled(err, controller.signal)) return
        setError(getErrorMessage(err, 'No se pudo cargar la deuda. Probá de nuevo.'))
      })
    return () => controller.abort()
  }, [movimientoId])

  const deshacer = () => {
    confirm({
      title: '¿No era de una deuda?',
      description: 'Vuelve a contar como ingreso y la deuda queda como estaba antes.',
      confirmLabel: 'Pasar a ingreso',
      onConfirm: async () => {
        try {
          await deudasService.deshacerCobro(transaccion.id)
          sileo.success({ title: 'La plata volvió a ser un ingreso.' })
          onSuccess?.()
          onClose()
        } catch (err: unknown) {
          sileo.error({
            title: getErrorMessage(err, 'No se pudo cambiar la transacción. Probá de nuevo.'),
          })
        }
      },
    })
  }

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={transaccion.descripcion?.trim() || 'Movimiento de una deuda'}
      ariaLabel="Movimiento de una deuda"
      footer={
        <ModalFooter
          secondary={
            <Button type="button" variant="secondary" fullWidth onClick={onClose}>Cerrar</Button>
          }
          primary={
            <Button
              type="button"
              variant="primary"
              fullWidth
              disabled={!detalle}
              onClick={() => {
                onClose()
                navigate(enlaceDeuda(detalle?.resumen.id))
              }}
            >
              Ver la deuda
            </Button>
          }
        />
      }
    >
      <div data-modal-stack>
        <p className={styles.monto}>
          {formatMonto(Math.abs(transaccion.monto), transaccion.moneda)}
          <span className={styles.fecha}>{formatFechaCorta(transaccion.fecha)}</span>
        </p>
        {error ? (
          <p className={styles.error} role="alert">{error}</p>
        ) : detalle ? (
          <p className={styles.texto}>
            {deQueDeuda(detalle)} No cuenta como gasto ni ingreso. Para cambiarlo o borrarlo, abrí la deuda.
          </p>
        ) : (
          <div role="status" aria-label="Cargando la deuda...">
            <Skeleton variant="rounded" width="100%" height={42} borderRadius={12} />
          </div>
        )}
        {transaccion.rol_deuda === 'cobrado' && detalle && (
          <button type="button" className={styles.accion} onClick={deshacer}>
            <RotateCcw size={15} aria-hidden="true" />
            <span>No era de una deuda</span>
          </button>
        )}
      </div>
    </Modal>
  )
}
