import { useCallback, useRef } from 'react'
import { sileo } from 'sileo'
import { useModal } from '@/hooks/useModal'
import tarjetaService from '@/services/tarjeta.service'
import type { DeudaPendienteTarjeta, TarjetaCredito } from '@/types'
import { getErrorMessage } from '@/utils/errorMessages'
import { textoArchivar } from './archivarTarjeta'

/** Acciones para archivar (consultando deuda pendiente) y reactivar una tarjeta de crédito. */
export function useArchivarTarjeta(onRecargar: () => Promise<void> | void) {
  const { confirm } = useModal()
  const consultandoRef = useRef(false)
  const reactivandoRef = useRef(false)

  const archivar = useCallback(
    async (tarjeta: TarjetaCredito) => {
      if (consultandoRef.current) return
      consultandoRef.current = true
      let deuda: DeudaPendienteTarjeta | null
      try {
        deuda = await tarjetaService.getDeudaPendiente(tarjeta.id)
      } catch {
        deuda = null
      } finally {
        consultandoRef.current = false
      }

      confirm({
        title: '¿Archivás esta tarjeta?',
        description: textoArchivar(tarjeta.nombre, deuda),
        variant: 'warning',
        confirmLabel: 'Archivar',
        onConfirm: async () => {
          try {
            await tarjetaService.archivarTarjeta(tarjeta.id)
            sileo.success({ title: 'Tarjeta archivada.' })
            await onRecargar()
          } catch (err: unknown) {
            sileo.error({
              title: getErrorMessage(err, 'No se pudo archivar la tarjeta. Probá de nuevo.'),
            })
          }
        },
      })
    },
    [confirm, onRecargar],
  )

  const reactivar = useCallback(
    async (tarjeta: TarjetaCredito) => {
      if (reactivandoRef.current) return
      reactivandoRef.current = true
      try {
        await tarjetaService.desarchivarTarjeta(tarjeta.id)
        sileo.success({ title: 'Tarjeta reactivada.' })
        await onRecargar()
      } catch (err: unknown) {
        sileo.error({
          title: getErrorMessage(err, 'No se pudo reactivar la tarjeta. Probá de nuevo.'),
        })
      } finally {
        reactivandoRef.current = false
      }
    },
    [onRecargar],
  )

  return { archivar, reactivar }
}
