import { useCallback, useEffect, useState } from 'react'
import deudasService from '@/services/deudas.service'
import { getErrorMessage, isRequestCanceled } from '@/utils/errorMessages'
import type { ResumenDeudas } from '@/types/deudas'

export interface EstadoResumenDeudas {
  resumen: ResumenDeudas | null
  cargando: boolean
  error: string | null
  recargar: () => Promise<void>
}

/**
 * Puerta pública de deudas en el front (P5): cualquier pantalla que muestre lo que la persona
 * debe o le deben lee el resumen único de acá, nunca los componentes internos de deudas.
 */
export function useResumenDeudas(): EstadoResumenDeudas {
  const [resumen, setResumen] = useState<ResumenDeudas | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const cargar = useCallback(async (signal?: AbortSignal) => {
    try {
      const data = await deudasService.getResumen(signal)
      if (signal?.aborted) return
      setResumen(data)
      setError(null)
    } catch (err) {
      if (isRequestCanceled(err, signal)) return
      setError(getErrorMessage(err, 'No se pudieron cargar tus deudas. Probá de nuevo.'))
    } finally {
      if (!signal?.aborted) setCargando(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const inicio = window.setTimeout(() => void cargar(controller.signal), 0)
    return () => {
      window.clearTimeout(inicio)
      controller.abort()
    }
  }, [cargar])

  const recargar = useCallback(() => cargar(), [cargar])

  return { resumen, cargando, error, recargar }
}

export default useResumenDeudas
