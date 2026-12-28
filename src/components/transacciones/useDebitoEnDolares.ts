import { useState, useEffect, useRef } from 'react'
import transaccionService from '@/services/transaccion.service'

export interface UseDebitoEnDolaresOptions {
  montoUsd: number | null
  enabled: boolean
  conPercepcion?: boolean
  /** Día del movimiento: vale el dólar de ese día, no el de hoy */
  fecha?: string
  /** Si se edita un movimiento, vale el cambio con el que se pagó */
  transaccionId?: string
  onMontoPesosCalculado?: (monto: number | null) => void
}

export function useDebitoEnDolares({
  montoUsd,
  enabled,
  conPercepcion = true,
  fecha,
  transaccionId,
  onMontoPesosCalculado,
}: UseDebitoEnDolaresOptions) {
  const [cotizacion, setCotizacion] = useState<number | null>(null)
  const [cotizacionTarjeta, setCotizacionTarjeta] = useState<number | null>(null)
  const [percepcion, setPercepcion] = useState<number>(30)
  const [montoPesosSugerido, setMontoPesosSugerido] = useState<number | null>(null)
  const [origen, setOrigen] = useState<'movimiento' | 'dia'>('dia')
  const [loading, setLoading] = useState(false)
  const [sinCotizacion, setSinCotizacion] = useState(false)
  const abortControllerRef = useRef<AbortController | null>(null)

  const onMontoPesosCalculadoRef = useRef(onMontoPesosCalculado)
  useEffect(() => {
    onMontoPesosCalculadoRef.current = onMontoPesosCalculado
  })

  useEffect(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }

    const timeoutId = setTimeout(async () => {
      if (!enabled || !montoUsd || montoUsd <= 0) {
        setCotizacion(null)
        setCotizacionTarjeta(null)
        setMontoPesosSugerido(null)
        setSinCotizacion(false)
        setLoading(false)
        onMontoPesosCalculadoRef.current?.(null)
        return
      }

      setLoading(true)
      const controller = new AbortController()
      abortControllerRef.current = controller

      try {
        const data = await transaccionService.getSugerenciaPesos(
          montoUsd,
          controller.signal,
          conPercepcion,
          fecha,
          transaccionId,
        )
        setOrigen(data.origen ?? 'dia')
        setPercepcion(data.percepcion ?? 30)

        if (data.cotizacion != null && data.monto_pesos != null) {
          setCotizacion(data.cotizacion)
          setCotizacionTarjeta(data.cotizacion_tarjeta ?? null)
          setMontoPesosSugerido(data.monto_pesos)
          setSinCotizacion(false)
          onMontoPesosCalculadoRef.current?.(data.monto_pesos)
        } else {
          setCotizacion(null)
          setCotizacionTarjeta(null)
          setMontoPesosSugerido(null)
          setSinCotizacion(true)
          onMontoPesosCalculadoRef.current?.(null)
        }
      } catch (err: unknown) {
        const isAbort = err instanceof Error && (err.name === 'CanceledError' || err.name === 'AbortError')
        if (!isAbort) {
          setCotizacion(null)
          setCotizacionTarjeta(null)
          setMontoPesosSugerido(null)
          setSinCotizacion(true)
          onMontoPesosCalculadoRef.current?.(null)
        }
      } finally {
        setLoading(false)
      }
    }, (!enabled || !montoUsd || montoUsd <= 0) ? 0 : 400)

    return () => {
      clearTimeout(timeoutId)
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [montoUsd, enabled, conPercepcion, fecha, transaccionId])

  return {
    cotizacion,
    cotizacionTarjeta,
    percepcion,
    montoPesosSugerido,
    origen,
    loading,
    sinCotizacion,
  }
}
