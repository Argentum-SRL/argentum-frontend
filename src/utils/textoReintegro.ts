// Texto visible de un reintegro en listas y en el detalle de la compra.
import type { ReintegroInfo } from '@/types'
import { formatFechaCorta, formatMonto } from './format'

/** Arma la leyenda del reintegro respetando si volvió en pesos o en otra moneda. */
export function textoReintegro(
  reintegro: ReintegroInfo,
  monedaMovimiento: 'ARS' | 'USD',
  referencia?: Date,
): string {
  const tienePesos =
    reintegro.monto_pesos != null && reintegro.monto_pesos > 0
  const monto = tienePesos
    ? formatMonto(reintegro.monto_pesos!, 'ARS')
    : formatMonto(reintegro.monto, reintegro.moneda ?? monedaMovimiento)

  if (reintegro.estado === 'recibido') {
    return `Te devolvieron ${monto} el ${formatFechaCorta(reintegro.fecha_recibido, referencia)}`
  }
  return `Reintegro de ${monto} pendiente`
}
