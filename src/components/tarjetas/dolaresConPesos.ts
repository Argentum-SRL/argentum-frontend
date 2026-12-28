// Funciones puras para pagar la parte en dólares de un resumen con pesos.
import type { SimularPesificacionResponse } from '@/types'
import { formatMonto } from '@/utils/format'

export type ModoPagoDolares = 'dolares' | 'pesificar'

/** Fecha de hoy en formato ISO local (YYYY-MM-DD). */
export function hoyLocal(ahora: Date = new Date()): string {
  const mes = String(ahora.getMonth() + 1).padStart(2, '0')
  const dia = String(ahora.getDate()).padStart(2, '0')
  return `${ahora.getFullYear()}-${mes}-${dia}`
}

/** Modo inicial al abrir el pago en dólares según preferencia guardada y cuentas activas. */
export function modoInicial(
  pagaCon: 'pesos' | 'dolares' | null | undefined,
  hayPesos: boolean,
  hayDolares: boolean,
): ModoPagoDolares {
  if (pagaCon === 'pesos' && hayPesos) return 'pesificar'
  if (pagaCon === 'dolares' && hayDolares) return 'dolares'
  return hayPesos ? 'pesificar' : 'dolares'
}

/** Indica si la simulación trajo un estimado utilizable para confirmar sin escribir monto. */
export function hayEstimado(
  simulacion: SimularPesificacionResponse | null | undefined,
  error?: unknown,
): boolean {
  return Boolean(
    !error &&
      simulacion &&
      simulacion.cotizacion_disponible &&
      simulacion.total_estimado_ars != null
  )
}

export interface TextoEstimadoInput {
  totalPesos: number | null
  simulacion: SimularPesificacionResponse | null
  cargando: boolean
  error?: unknown
}

/** Texto de ayuda debajo del campo "¿Cuánto te salió en pesos?". */
export function textoEstimado({
  totalPesos,
  simulacion,
  cargando,
  error,
}: TextoEstimadoInput): string {
  if (totalPesos !== null && totalPesos > 0) {
    return 'Contá todo lo que salió de tu cuenta, con los impuestos.'
  }
  if (cargando) {
    return 'Calculando el estimado…'
  }
  if (hayEstimado(simulacion, error)) {
    const total = formatMonto(simulacion!.total_estimado_ars!, 'ARS')
    return `Si no lo sabés, dejalo vacío: queda estimado en ${total}. Después lo podés corregir.`
  }
  return 'Poné cuánto te salió: no tenemos el dólar de ese día.'
}
