import { useCallback, useEffect, useRef, useState } from 'react'
import { getErrorMessage, isRequestCanceled } from '@/utils/errorMessages'

const ESPERA_MS = 400

interface Consulta<T> {
  datos: T | null
  /** Lo que se ve es de un pedido anterior: ya viene lo nuevo. */
  cargando: boolean
  error: string | null
  reintentar: () => void
}

/**
 * Pide datos al servidor cada vez que cambia la clave, esperando a que la persona termine de
 * escribir. Mientras llega lo nuevo se sigue viendo lo anterior. Sin clave, no pide nada.
 */
export function useConsulta<T>(
  clave: string,
  pedir: (signal: AbortSignal) => Promise<T>,
  mensajeError: string
): Consulta<T> {
  const [respuesta, setRespuesta] = useState<{ clave: string; datos: T } | null>(null)
  const [fallo, setFallo] = useState<{ clave: string; mensaje: string } | null>(null)
  const [intento, setIntento] = useState(0)
  const pedirRef = useRef(pedir)
  const primeraRef = useRef(true)

  useEffect(() => {
    pedirRef.current = pedir
  })

  useEffect(() => {
    if (!clave) return
    const controller = new AbortController()
    const espera = window.setTimeout(async () => {
      primeraRef.current = false
      try {
        const datos = await pedirRef.current(controller.signal)
        if (controller.signal.aborted) return
        setRespuesta({ clave, datos })
        setFallo(null)
      } catch (err: unknown) {
        if (isRequestCanceled(err, controller.signal)) return
        setFallo({ clave, mensaje: getErrorMessage(err, mensajeError) })
      }
    }, primeraRef.current ? 0 : ESPERA_MS)
    return () => {
      window.clearTimeout(espera)
      controller.abort()
    }
  }, [clave, intento, mensajeError])

  const reintentar = useCallback(() => {
    setFallo(null)
    setIntento((n) => n + 1)
  }, [])

  const error = fallo && fallo.clave === clave ? fallo.mensaje : null
  return {
    datos: respuesta?.datos ?? null,
    cargando: Boolean(clave) && respuesta?.clave !== clave && !error,
    error,
    reintentar,
  }
}
