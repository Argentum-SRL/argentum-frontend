import { useState, useEffect } from 'react'
// Canónico R11: este wrapper delega en modales que usan @/components/ui/Modal
import { Modal, Skeleton } from '@/components/ui'
import TransaccionModal, { type TransaccionModalProps } from './TransaccionModal'
import QueEsEstaPlataModal from './QueEsEstaPlataModal'
import DeudaDeTransaccionModal from './DeudaDeTransaccionModal'
import { esParteDeDeuda } from './deudaDeTransaccion'
import { llevaDiferencia } from './pagoResumen'
import transaccionService from '@/services/transaccion.service'
import type { PagoResumen, Transaccion } from '@/types'

export type TransaccionModalEntradaProps = TransaccionModalProps

function CargandoMovimientoModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title="Cargando movimiento..."
      size="md"
    >
      <div
        role="status"
        aria-label="Cargando movimiento..."
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--modal-field-gap)',
        }}
      >
        <Skeleton variant="rounded" width="100%" height={44} borderRadius={12} />
        <Skeleton variant="rounded" width="100%" height={44} borderRadius={12} />
        <Skeleton variant="rounded" width="75%" height={44} borderRadius={12} />
        <Skeleton variant="rounded" width="100%" height={44} borderRadius={12} />
      </div>
    </Modal>
  )
}

export function TransaccionModalEntrada(props: TransaccionModalEntradaProps) {
  const { open, transaccion } = props

  const isEspejoParte = Boolean(
    transaccion?.reintegro_de_id && transaccion?.tipo_espejo === 'parte'
  )
  const isEspejoReintegro = Boolean(
    transaccion?.reintegro_de_id && transaccion?.tipo_espejo !== 'parte'
  )
  const isPagoResumen = Boolean(
    transaccion &&
      !esParteDeDeuda(transaccion) &&
      !isEspejoParte &&
      !isEspejoReintegro &&
      llevaDiferencia(transaccion)
  )

  const [compraPadre, setCompraPadre] = useState<Transaccion | null>(null)
  const [cargandoCompra, setCargandoCompra] = useState<boolean>(false)

  const [prevTargetId, setPrevTargetId] = useState<string | null>(null)
  const currentTargetId = open && isEspejoReintegro ? (transaccion?.reintegro_de_id ?? null) : null
  if (currentTargetId !== prevTargetId) {
    setPrevTargetId(currentTargetId)
    setCargandoCompra(Boolean(currentTargetId))
    setCompraPadre(null)
  }

  useEffect(() => {
    if (currentTargetId) {
      let active = true
      transaccionService
        .getTransaccion(currentTargetId)
        .then((compra) => {
          if (active) {
            setCompraPadre(compra)
            setCargandoCompra(false)
          }
        })
        .catch((err) => {
          console.error(err)
          if (active) setCargandoCompra(false)
        })
      return () => {
        active = false
      }
    }
  }, [currentTargetId])

  // Pago del resumen: consulta total y diferencia antes de abrir el modal de edición
  const [pagoEstado, setPagoEstado] = useState<{
    pago: PagoResumen
    tx: Transaccion
  } | null>(null)
  const [cargandoPago, setCargandoPago] = useState<boolean>(false)

  const [prevPagoId, setPrevPagoId] = useState<string | null>(null)
  const currentPagoId = open && isPagoResumen ? (transaccion?.id ?? null) : null
  if (currentPagoId !== prevPagoId) {
    setPrevPagoId(currentPagoId)
    setCargandoPago(Boolean(currentPagoId))
    setPagoEstado(null)
  }

  useEffect(() => {
    if (currentPagoId && transaccion) {
      let active = true
      transaccionService
        .getPagoResumen(currentPagoId)
        .then((pago) => {
          if (active) {
            setPagoEstado({
              pago,
              tx: { ...transaccion, monto: Number(pago.monto_total) },
            })
            setCargandoPago(false)
          }
        })
        .catch((err) => {
          console.error(err)
          if (active) setCargandoPago(false)
        })
      return () => {
        active = false
      }
    }
  }, [currentPagoId, transaccion])

  if (!open) return null

  // Caso 0 (7.1 T7b): plata de una deuda, que se cambia desde Deudas
  if (transaccion && esParteDeDeuda(transaccion)) {
    return (
      <DeudaDeTransaccionModal
        transaccion={transaccion}
        onClose={props.onClose}
        onSuccess={() => props.onSuccess?.()}
      />
    )
  }

  // Caso 1: Espejo con tipo_espejo "parte"
  if (isEspejoParte && transaccion) {
    return (
      <QueEsEstaPlataModal
        open={open}
        onClose={props.onClose}
        transaccion={transaccion}
        onSuccess={(tx) => props.onSuccess?.(tx ?? undefined)}
      />
    )
  }

  // Caso 2: Espejo "reintegro" (o sin tipo)
  if (isEspejoReintegro) {
    if (cargandoCompra) {
      return <CargandoMovimientoModal open={open} onClose={props.onClose} />
    }
    if (!compraPadre) {
      return null
    }
    return <TransaccionModal {...props} transaccion={compraPadre} />
  }

  // Caso 3: Pago del resumen de tarjeta
  if (isPagoResumen) {
    if (cargandoPago) {
      return <CargandoMovimientoModal open={open} onClose={props.onClose} />
    }
    if (pagoEstado) {
      return (
        <TransaccionModal
          {...props}
          transaccion={pagoEstado.tx}
          pagoResumen={pagoEstado.pago}
        />
      )
    }
  }

  // Caso 4: Sin reintegro_de_id (o si falló getPagoResumen) -> TransaccionModal igual que hoy
  return <TransaccionModal {...props} />
}

export default TransaccionModalEntrada

