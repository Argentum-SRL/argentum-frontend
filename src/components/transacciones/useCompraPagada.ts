import { useCallback, useRef } from 'react'
import { useModal } from '@/hooks/useModal'
import transaccionService from '@/services/transaccion.service'

/**
 * Consulta si una compra con tarjeta ya entró en pagos del resumen antes de borrarla.
 * Si hay pagos con sobrante, abre CompraPagadaModal y devuelve true; si no hay o falla, devuelve false.
 * Mientras consulta, ignora un segundo toque para no abrir dos modales.
 */
export function useCompraPagada() {
  const { open } = useModal()
  const consultandoRef = useRef(false)

  const preguntarSiEstabaPagada = useCallback(
    async (
      compraId: string,
      onSuccess: () => Promise<void> | void,
      antesDeAbrir?: () => void,
    ): Promise<boolean> => {
      if (consultandoRef.current) return true
      consultandoRef.current = true
      try {
        const res = await transaccionService.getPagosQueSobran(compraId)
        if (res.pagos && res.pagos.length > 0) {
          antesDeAbrir?.()
          open('compraPagada', {
            data: {
              compraId,
              pagos: res.pagos,
              onSuccess,
            },
          })
          return true
        }
        return false
      } catch {
        return false
      } finally {
        consultandoRef.current = false
      }
    },
    [open],
  )

  return { preguntarSiEstabaPagada }
}
