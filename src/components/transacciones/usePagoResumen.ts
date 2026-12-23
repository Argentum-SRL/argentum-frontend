import { useState, useCallback } from 'react'
import type { DiferenciaPagoTipo, PagoResumen, Transaccion } from '@/types'
import transaccionService from '@/services/transaccion.service'
import { useSimulacionBackend } from '@/hooks/useSimulacionBackend'
import { getErrorMessage } from '@/utils/errorMessages'
import {
  camposPago,
  categoriaDeCompras,
  claveSimulacionPago,
  errorPago,
  llevaDiferencia,
  type CamposPagoPatch,
} from './pagoResumen'

export interface UsePagoResumenOptions {
  transaccion?: Transaccion | null
  pago?: PagoResumen | null
  monto: number | null
  moneda: 'ARS' | 'USD'
  dolaresConPesos: boolean
}

/** Estado y simulación contra el servidor de la diferencia al editar un pago del resumen. */
export function usePagoResumen({
  transaccion,
  pago,
  monto,
  moneda,
  dolaresConPesos,
}: UsePagoResumenOptions) {
  // Solo aplica diferencia y regla dolaresConPesos cuando hay pagoResumen válido
  const pagoActual = pago && (!transaccion || llevaDiferencia(transaccion)) ? pago : null

  const [tipo, setTipo] = useState<DiferenciaPagoTipo>(
    pagoActual?.diferencia_tipo ?? 'cargos_banco',
  )
  const [categoriaId, setCategoriaId] = useState<string | null>(
    categoriaDeCompras(pagoActual).categoriaId,
  )
  const [subcategoriaId, setSubcategoriaId] = useState<string | null>(
    categoriaDeCompras(pagoActual).subcategoriaId,
  )
  const [ultimaDiferencia, setUltimaDiferencia] = useState<number>(
    pagoActual ? Number(pagoActual.diferencia_monto) || 0 : 0,
  )
  const [prevPago, setPrevPago] = useState<PagoResumen | null>(pagoActual)

  // Reinicia la elección cuando llega otro pago del servidor (sin useEffect)
  if (pagoActual !== prevPago) {
    setPrevPago(pagoActual)
    setTipo(pagoActual?.diferencia_tipo ?? 'cargos_banco')
    setCategoriaId(categoriaDeCompras(pagoActual).categoriaId)
    setSubcategoriaId(categoriaDeCompras(pagoActual).subcategoriaId)
    setUltimaDiferencia(pagoActual ? Number(pagoActual.diferencia_monto) || 0 : 0)
  }

  const txId = transaccion?.id ?? ''
  const clave = claveSimulacionPago(pagoActual, txId, monto, moneda)

  const pedir = useCallback(
    (signal: AbortSignal) =>
      transaccionService.getPagoResumen(
        txId,
        { monto_total: Number(monto), moneda },
        signal,
      ),
    [txId, monto, moneda],
  )

  const { datos: simulado, cargando, error: errorRaw } = useSimulacionBackend<PagoResumen>(
    clave,
    pedir,
  )

  const activo = !pagoActual ? null : clave === null ? pagoActual : simulado

  // Conserva la última diferencia resuelta para no parpadear mientras el servidor recalcula
  if (activo) {
    const resuelta = Number(activo.diferencia_monto) || 0
    if (resuelta !== ultimaDiferencia) {
      setUltimaDiferencia(resuelta)
    }
  }

  const diferencia = !pagoActual
    ? 0
    : cargando
      ? ultimaDiferencia
      : activo
        ? Number(activo.diferencia_monto) || 0
        : 0

  const errorMensaje = errorRaw
    ? getErrorMessage(errorRaw, 'No se pudo revisar el pago. Probá de nuevo.')
    : null

  const elegirTipo = useCallback((nuevo: DiferenciaPagoTipo) => {
    setTipo(nuevo)
  }, [])

  const elegirCategoria = useCallback((id: string) => {
    setCategoriaId(id || null)
    setSubcategoriaId(null)
  }, [])

  const elegirSubcategoria = useCallback((id: string) => {
    setSubcategoriaId(id || null)
  }, [])

  const validar = useCallback(() => {
    if (!pagoActual) return null
    return errorPago({
      cargando,
      error: errorMensaje,
      diferencia,
      tipo,
      categoriaId,
      dolaresConPesos,
    })
  }, [pagoActual, cargando, errorMensaje, diferencia, tipo, categoriaId, dolaresConPesos])

  const campos = useCallback(
    (total: number): CamposPagoPatch => {
      if (!pagoActual) return {}
      return camposPago({
        total,
        diferencia,
        tipo,
        categoriaId,
        subcategoriaId,
      })
    },
    [pagoActual, diferencia, tipo, categoriaId, subcategoriaId],
  )

  return {
    diferencia,
    tipo,
    categoriaId,
    subcategoriaId,
    elegirTipo,
    elegirCategoria,
    elegirSubcategoria,
    validar,
    campos,
  }
}
