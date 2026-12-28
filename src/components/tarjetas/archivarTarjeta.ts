// Funciones puras para archivar tarjetas (con o sin deuda pendiente) y filtrar las disponibles para comprar.
import type { DeudaPendienteTarjeta, TarjetaCredito } from '@/types'
import { formatMonto } from '@/utils/format'

function avisoSuscripciones(suscripciones?: string[]): string {
  const nombres = (suscripciones ?? []).map((s) => s.trim()).filter(Boolean)
  if (nombres.length === 0) return ''
  if (nombres.length === 1) {
    return ` ${nombres[0]} se sigue cobrando con esta tarjeta.`
  }
  const lista = `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`
  return ` ${lista} se siguen cobrando con esta tarjeta.`
}

/** Texto de confirmación al archivar una tarjeta, según si todavía tiene cuotas o resúmenes por pagar. */
export function textoArchivar(
  nombre: string,
  deuda?: DeudaPendienteTarjeta | null,
): string {
  const ars = Number(deuda?.ars ?? 0)
  const usd = Number(deuda?.usd ?? 0)
  const partes: string[] = []
  if (ars > 0) partes.push(formatMonto(ars, 'ARS'))
  if (usd > 0) partes.push(formatMonto(usd, 'USD'))
  const avisoSubs = avisoSuscripciones(deuda?.suscripciones)

  if (partes.length === 0) {
    return `"${nombre}" no va a aparecer más para compras nuevas. Tus movimientos quedan como están.${avisoSubs}`
  }

  return (
    `Te quedan ${partes.join(' y ')} por pagar en "${nombre}". ` +
    'Las cuotas siguen contando y las pagás desde acá, como siempre. ' +
    `La tarjeta no va a aparecer más para compras nuevas.${avisoSubs}`
  )
}

/** Devuelve solo las tarjetas que se pueden elegir para compras nuevas (excluye las archivadas). */
export function tarjetasParaComprar<T extends Pick<TarjetaCredito, 'estado'>>(
  tarjetas: T[],
): T[] {
  return tarjetas.filter((t) => t.estado !== 'archivada')
}
