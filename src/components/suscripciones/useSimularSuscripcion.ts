import { useEffect, useMemo, useState } from 'react'
import suscripcionService from '@/services/suscripcion.service'
import { formatMontoCorto } from '@/utils/format'

interface SimulacionSuscripcion {
  monto_por_mes: number
  equivalente: { moneda: 'ARS' | 'USD'; monto: number } | null
  cotizacion: number | null
}

/**
 * Simula en el servidor el costo mensual y el equivalente en la moneda
 * del medio de pago seleccionado, con debounce de 400 ms.
 */
export function useSimularSuscripcion(
  open: boolean,
  monto: number | null,
  moneda: 'ARS' | 'USD',
  frecuencia: string,
  medioMoneda?: 'ARS' | 'USD'
) {
  const [simulacion, setSimulacion] = useState<SimulacionSuscripcion | null>(null)

  const puedeSimular = Boolean(open && monto && monto > 0)

  useEffect(() => {
    if (!puedeSimular || !monto) {
      return
    }
    const controller = new AbortController()
    const timer = setTimeout(() => {
      void suscripcionService
        .simular(
          { monto, moneda, frecuencia, moneda_destino: medioMoneda },
          controller.signal
        )
        .then((res) => {
          if (!controller.signal.aborted) setSimulacion(res)
        })
        .catch(() => {
          if (!controller.signal.aborted) setSimulacion(null)
        })
    }, 400)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [puedeSimular, monto, moneda, frecuencia, medioMoneda])

  const simActiva = puedeSimular ? simulacion : null

  const equivalenteEstimado = useMemo(() => {
    if (!simActiva?.equivalente || !medioMoneda || moneda === medioMoneda) {
      return null
    }
    const eq = simActiva.equivalente
    const cotFmt = (simActiva.cotizacion ?? 0).toLocaleString('es-AR', {
      minimumFractionDigits: 2,
    })
    const valFmt = eq.monto.toLocaleString('es-AR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
    if (eq.moneda === 'ARS') {
      return {
        completo: `≈ $ ${valFmt} pesos (cotiz. ${cotFmt})`,
        corto: formatMontoCorto(eq.monto, 'ARS'),
      }
    }
    return {
      completo: `≈ US$ ${valFmt} dólares (cotiz. ${cotFmt})`,
      corto: formatMontoCorto(eq.monto, 'USD'),
    }
  }, [simActiva, medioMoneda, moneda])

  const costoMensual = useMemo(() => {
    if (!monto || simActiva === null) return null
    const val = simActiva.monto_por_mes
    return val % 1 === 0 ? val.toString() : val.toFixed(2)
  }, [monto, simActiva])

  return { equivalenteEstimado, costoMensual }
}
