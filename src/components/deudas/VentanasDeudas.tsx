import type { Billetera } from '@/types'
import type { DetalleDeuda } from '@/types/deudas'
import DeudaDetalleModal from './DeudaDetalleModal'
import EditarDeudaModal from './EditarDeudaModal'
import FaltaPlataModal from './FaltaPlataModal'
import NuevaDeudaModal from './NuevaDeudaModal'
import PagoDeudaModal from './PagoDeudaModal'
import PerdonarDeudaModal from './PerdonarDeudaModal'
import PlanSalidaModal from './PlanSalidaModal'
import type { ModoPago } from './pagoDeuda'

/** Un solo modal de deudas abierto por vez. */
export type VentanaDeudas =
  | { tipo: 'nueva' }
  | { tipo: 'plan' }
  | { tipo: 'falta_plata' }
  | { tipo: 'detalle'; id: string }
  | { tipo: 'pago'; detalle: DetalleDeuda; modo: ModoPago; cuota?: number | null }
  | { tipo: 'editar'; detalle: DetalleDeuda }
  | { tipo: 'perdonar'; detalle: DetalleDeuda }

interface VentanasDeudasProps {
  modal: VentanaDeudas | null
  /** En Te deben, "Nueva" va directo a lo que prestaste. */
  enTeDeben: boolean
  hoy: string
  billeteras: Billetera[]
  onAbrir: (modal: VentanaDeudas) => void
  onClose: () => void
  onCambio: () => void
}

export default function VentanasDeudas({
  modal, enTeDeben, hoy, billeteras, onAbrir, onClose, onCambio,
}: VentanasDeudasProps) {
  if (!modal) return null
  if (modal.tipo === 'nueva') {
    return (
      <NuevaDeudaModal
        claseInicial={enTeDeben ? 'prestado' : null}
        billeteras={billeteras}
        onClose={onClose}
        onSuccess={onCambio}
      />
    )
  }
  if (modal.tipo === 'plan') {
    return <PlanSalidaModal onClose={onClose} onDetalle={(id) => onAbrir({ tipo: 'detalle', id })} />
  }
  if (modal.tipo === 'falta_plata') {
    return <FaltaPlataModal onClose={onClose} onAnotar={() => onAbrir({ tipo: 'nueva' })} />
  }
  if (modal.tipo === 'detalle') {
    return (
      <DeudaDetalleModal
        key={modal.id}
        deudaId={modal.id}
        hoy={hoy}
        onClose={onClose}
        onCambio={onCambio}
        onPagar={(detalle, modo, cuota) => onAbrir({ tipo: 'pago', detalle, modo, cuota })}
        onEditar={(detalle) => onAbrir({ tipo: 'editar', detalle })}
        onPerdonar={(detalle) => onAbrir({ tipo: 'perdonar', detalle })}
      />
    )
  }
  if (modal.tipo === 'pago') {
    return (
      <PagoDeudaModal
        detalle={modal.detalle}
        modo={modal.modo}
        numeroCuota={modal.cuota}
        billeteras={billeteras}
        onClose={onClose}
        onSuccess={onCambio}
      />
    )
  }
  if (modal.tipo === 'editar') {
    return (
      <EditarDeudaModal
        detalle={modal.detalle}
        billeteras={billeteras}
        onClose={onClose}
        onSuccess={onCambio}
      />
    )
  }
  return <PerdonarDeudaModal detalle={modal.detalle} onClose={onClose} onSuccess={onCambio} />
}
