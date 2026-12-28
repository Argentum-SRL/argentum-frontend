import type { ResumenImpago } from '@/types'

/**
 * Identifica el aviso que se está mostrando. Lleva la moneda porque pesos y dólares se pagan
 * por separado: al pagar los pesos, el mismo aviso sigue por los dólares y se tiene que ver.
 */
export function claveAvisoImpago(impago: ResumenImpago | null | undefined): string | null {
  return impago ? `${impago.notificacion_id}|${impago.moneda}` : null
}
