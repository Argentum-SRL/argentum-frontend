// Funciones puras para elegir a dónde vuelve un reintegro de tarjeta (al resumen o a una cuenta).
import type { Billetera } from '@/types'
import { cuentasPara, tipoDeCuenta } from '@/lib/utils/cuentas.utils'

export type DestinoPlata = 'resumen' | 'cuenta'

/** Destino activo del reintegro: manual > guardado > último usado en la tarjeta > resumen. */
export function destinoElegido(
  elegido?: DestinoPlata | null,
  actual?: DestinoPlata | null,
  recordado?: DestinoPlata | null,
): DestinoPlata {
  return elegido ?? actual ?? recordado ?? 'resumen'
}

/** Lo último usado con la tarjeta solo se propone si esa cuenta sirve para esta compra. */
export function destinoRecordado(
  recordado: { destino: DestinoPlata; billetera_id: string | null } | null | undefined,
  cuentas: Pick<Billetera, 'id'>[],
): DestinoPlata | null {
  if (!recordado) return null
  if (recordado.destino === 'cuenta' && !cuentas.some((c) => c.id === recordado.billetera_id)) {
    return 'resumen'
  }
  return recordado.destino
}

/** Cuenta activa para el reintegro: primera candidata presente en `cuentas`, si no la primera, si no null. */
export function cuentaElegida(
  elegida: string | null | undefined,
  actual: string | null | undefined,
  recordada: string | null | undefined,
  cuentas: Pick<Billetera, 'id'>[],
): string | null {
  const ids = new Set(cuentas.map((c) => c.id))
  for (const candidata of [elegida, actual, recordada]) {
    if (candidata && ids.has(candidata)) return candidata
  }
  return cuentas[0]?.id ?? null
}

/** Cuentas activas que pueden recibir el reintegro, sin inversiones. */
export function cuentasDelReintegro(
  billeteras: Billetera[],
  moneda: 'ARS' | 'USD',
  guardadaId?: string | null,
  conPesos = false,
): Billetera[] {
  const elegibles = cuentasPara(billeteras, 'ingreso', guardadaId).filter(
    (b) => b.estado === 'activa' && tipoDeCuenta(b) !== 'inversion',
  )
  const deMoneda = elegibles.filter((b) => b.moneda === moneda)
  if (moneda === 'USD' && conPesos) {
    return [...deMoneda, ...elegibles.filter((b) => b.moneda === 'ARS')]
  }
  return deMoneda
}

/** Indica si una compra en dólares recibe el reintegro en una cuenta en pesos. */
export function esReintegroEnPesos(
  moneda: 'ARS' | 'USD',
  destino: DestinoPlata | null | undefined,
  cuentaId: string | null | undefined,
  cuentas: Pick<Billetera, 'id' | 'moneda'>[],
): boolean {
  if (moneda !== 'USD' || destino !== 'cuenta' || !cuentaId) return false
  const cuenta = cuentas.find((c) => c.id === cuentaId)
  return cuenta?.moneda === 'ARS'
}
