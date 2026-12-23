import type { Billetera, Transaccion } from '@/types'
import { sortBilleteras } from '@/lib/utils/billeteras.utils'
import type { FormState, MetodoPagoKey } from './pasosTransaccion'

export interface OpcionesCuentasParaElegir {
  billeterasMoneda: Billetera[]
  utiles: Billetera[]
  metodoPago: MetodoPagoKey
  tipo: FormState['tipo']
  moneda: FormState['moneda']
  sinTarjeta: boolean
  guardada?: Billetera | null
  metodoGuardado?: MetodoPagoKey | null
}

/** Devuelve la cuenta en pesos de un movimiento en dólares hecho con pesos, o null si no aplica. */
export function cuentaEnPesosDeUnMovimientoEnDolares(
  transaccion: Pick<
    Transaccion,
    'moneda' | 'moneda_original' | 'monto_original' | 'billetera_id'
  > | null | undefined,
  billeteras: Billetera[],
): Billetera | null {
  if (!transaccion) return null
  if (
    transaccion.moneda !== 'ARS' ||
    transaccion.moneda_original !== 'USD' ||
    !(Number(transaccion.monto_original) > 0)
  ) {
    return null
  }
  const cuenta = billeteras.find((b) => b.id === transaccion.billetera_id)
  return cuenta && cuenta.moneda === 'ARS' ? cuenta : null
}

/** Filtra y ordena las cuentas visibles en el carrusel según método de pago, moneda y cuenta guardada. */
export function cuentasParaElegir({
  billeterasMoneda,
  utiles,
  metodoPago,
  tipo,
  moneda,
  sinTarjeta,
  guardada = null,
  metodoGuardado = null,
}: OpcionesCuentasParaElegir): Billetera[] {
  let filtered = billeterasMoneda
  if (metodoPago === 'efectivo') {
    filtered = filtered.filter((b) => b.es_efectivo)
  } else if (metodoPago === 'debito' || metodoPago === 'transferencia') {
    filtered = filtered.filter((b) => !b.es_efectivo)
    if (tipo === 'egreso' && moneda === 'USD' && !sinTarjeta) {
      const enPesos = utiles.filter((b) => b.moneda === 'ARS' && !b.es_efectivo)
      filtered = [...filtered, ...enPesos]
    }
  }

  // Conserva la cuenta en pesos con que se guardó un movimiento en dólares (incluido efectivo)
  if (
    guardada &&
    tipo === 'egreso' &&
    moneda === 'USD' &&
    !sinTarjeta &&
    metodoPago !== 'credito' &&
    !filtered.some((b) => b.id === guardada.id)
  ) {
    const metodoCorresponde = guardada.es_efectivo
      ? metodoPago === 'efectivo' || metodoPago === 'debito' || metodoPago === metodoGuardado
      : metodoPago === 'debito' || metodoPago === 'transferencia' || metodoPago === metodoGuardado
    if (metodoCorresponde) {
      filtered = [...filtered, guardada]
    }
  }

  return sortBilleteras(filtered, moneda)
}
