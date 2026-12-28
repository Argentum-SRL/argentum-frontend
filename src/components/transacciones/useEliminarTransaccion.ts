import { useModal } from '@/hooks/useModal'
import { sileo } from 'sileo'
import { getErrorMessage } from '@/utils/errorMessages'
import transaccionService from '@/services/transaccion.service'
import type { Transaccion } from '@/types'
import { useCompraPagada } from './useCompraPagada'

interface UseEliminarTransaccionProps {
  transaccion?: Transaccion | null
  isCuotaHija: boolean
  onSuccess: (tx?: Transaccion | null) => void
  onClose: () => void
}

export function useEliminarTransaccion({
  transaccion,
  isCuotaHija,
  onSuccess,
  onClose,
}: UseEliminarTransaccionProps) {
  const { confirm } = useModal()
  const { preguntarSiEstabaPagada } = useCompraPagada()

  const handleDeleteTransaction = async () => {
    if (!transaccion) return

    if (isCuotaHija) {
      confirm({
        title: '¿Eliminar esta cuota?',
        description: 'Se eliminará únicamente esta cuota pendiente. El resto de las cuotas y la compra se mantendrán intactas.',
        variant: 'danger',
        confirmLabel: 'Eliminar cuota',
        onConfirm: async () => {
          try {
            await transaccionService.deleteCuotaIndividual(transaccion.id)
            sileo.success({ title: 'Cuota eliminada.' })
            onSuccess()
            onClose()
          } catch (e) {
            console.error(e)
                        sileo.error({
              title: getErrorMessage(e, 'No se pudo eliminar la cuota. Probá de nuevo.'),
            })
          }
        },
      })
      return
    }

    if (transaccion.es_padre_cuotas && transaccion.tarjeta_id) {
      if (await preguntarSiEstabaPagada(transaccion.id, onSuccess, onClose)) {
        return
      }
    }

    confirm({
      title: '¿Eliminás esta transacción?',
      description: transaccion.tarjeta_id
        ? 'Se va a borrar para siempre y no hay forma de recuperarla.'
        : 'Se va a borrar para siempre y se ajustará el saldo si corresponde.',
      variant: 'danger',
      confirmLabel: 'Eliminar',
      onConfirm: async () => {
        try {
          await transaccionService.deleteTransaccion(transaccion.id)
          sileo.success({ title: 'Transacción eliminada.' })
          onSuccess()
          onClose()
        } catch (e) {
          console.error(e)
                    sileo.error({
            title: getErrorMessage(e, 'No se pudo eliminar la transacción. Probá de nuevo.'),
          })
        }
      },
    })
  }

  return { handleDeleteTransaction }
}

