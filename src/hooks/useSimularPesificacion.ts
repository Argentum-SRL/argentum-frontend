import tarjetaService from '@/services/tarjeta.service'
import type { SimularPesificacionResponse } from '@/types'
import { useSimulacionBackend } from './useSimulacionBackend'

export interface UseSimularPesificacionOptions {
  tarjetaId?: string | null
  fechaResumen?: string
  montoUsd?: number | null
  fechaPago?: string
  enabled?: boolean
}

export function useSimularPesificacion({
  tarjetaId,
  fechaResumen,
  montoUsd,
  fechaPago,
  enabled = true,
}: UseSimularPesificacionOptions) {
  const esInvalido =
    !enabled ||
    !tarjetaId ||
    montoUsd === undefined ||
    montoUsd === null ||
    montoUsd <= 0

  const clave = esInvalido
    ? null
    : `${tarjetaId}:${fechaResumen ?? ''}:${montoUsd}:${fechaPago ?? ''}`

  const { datos: simulacion, cargando, error } = useSimulacionBackend<SimularPesificacionResponse>(
    clave,
    (signal) =>
      tarjetaService.simularPesificacion(
        tarjetaId as string,
        {
          fechaResumen,
          montoUsd: montoUsd as number,
          fechaPago,
        },
        signal
      )
  )

  return {
    simulacion,
    cargando,
    error,
  }
}

export default useSimularPesificacion

