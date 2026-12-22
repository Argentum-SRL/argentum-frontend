// Montos y fechas de deudas en criollo, y los dos lados que muestra Inicio. Funciones puras: los
// números vienen del servidor (P5). Las usan la pantalla Deudas (deudaVista.ts) y el resto de la app.

import type { MonedaDeuda, MontoApi, PagoPendiente, ResumenDeudas, SentidoDeuda } from '@/types/deudas'
import { formatFecha } from '@/utils/format'

export function numeroDe(valor: MontoApi | null | undefined): number {
  const n = Number(valor ?? 0)
  return Number.isFinite(n) ? n : 0
}

function fechaLocal(iso: string): Date {
  const [anio, mes, dia] = iso.slice(0, 10).split('-').map(Number)
  return new Date(anio, mes - 1, dia)
}

/** Días de una fecha a otra (positivo si la segunda es más adelante). */
export function diasEntre(desde: string, hasta: string): number {
  return Math.round((fechaLocal(hasta).getTime() - fechaLocal(desde).getTime()) / 86_400_000)
}

export function plural(n: number, uno: string, varios: string): string {
  return n === 1 ? `1 ${uno}` : `${n} ${varios}`
}

/** "05/01"; con el año solo si falta (o pasó) casi un año, para que no haya dudas. */
export function fechaCercana(fecha: string, hoy: string): string {
  return formatFecha(fecha, { incluirAnio: Math.abs(diasEntre(hoy, fecha)) > 330 })
}

/** "hoy", "mañana" o "el 05/01". */
export function cuandoEs(fecha: string, hoy: string): string {
  const dias = diasEntre(hoy, fecha)
  if (dias === 0) return 'hoy'
  if (dias === 1) return 'mañana'
  return `el ${fechaCercana(fecha, hoy)}`
}

export interface LadoDeudas {
  monto: number
  linea: string
  atrasada: boolean
}

/** Un lado de las deudas en una moneda: cuánto y lo más urgente. Null si no hay nada. */
export function ladoDeDeudas(
  resumen: ResumenDeudas, sentido: SentidoDeuda, moneda: MonedaDeuda
): LadoDeudas | null {
  const debes = sentido === 'debes'
  const deudas = (debes ? resumen.debes : resumen.te_deben).filter((d) => d.moneda === moneda)
  if (deudas.length === 0) return null
  const monto = numeroDe((debes ? resumen.total_debes : resumen.total_te_deben)[moneda])
  const atrasadas = deudas.filter((d) => d.cuotas_atrasadas > 0).length
  if (atrasadas > 0) {
    return {
      monto,
      linea: debes
        ? plural(atrasadas, 'deuda con un pago vencido', 'deudas con pagos vencidos')
        : plural(atrasadas, 'persona se pasó de la fecha', 'personas se pasaron de la fecha'),
      atrasada: true,
    }
  }
  const proximo = resumen.pagos_proximos.find((p) => p.sentido === sentido && p.moneda === moneda)
  if (proximo) return { monto, linea: lineaDelProximo(proximo, resumen.hoy), atrasada: false }
  return {
    monto,
    linea: debes ? plural(deudas.length, 'deuda', 'deudas') : plural(deudas.length, 'persona', 'personas'),
    atrasada: false,
  }
}

function lineaDelProximo(p: PagoPendiente, hoy: string): string {
  return `${p.nombre}, ${cuandoEs(p.fecha, hoy)}`
}

/** A dónde lleva una deuda desde cualquier pantalla. */
export function enlaceDeuda(id?: string | null): string {
  return id ? `/app/deudas?deuda=${id}` : '/app/deudas'
}
