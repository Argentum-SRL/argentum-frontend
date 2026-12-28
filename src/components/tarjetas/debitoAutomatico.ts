// Funciones puras para configurar y mostrar el débito automático de una tarjeta.
import type { Billetera, DebitoAutomaticoConfig, TarjetaCredito } from '@/types'
import { cuentasPara, nombreCuenta } from '@/lib/utils/cuentas.utils'

type TarjetaDebitoCampos = Pick<
  TarjetaCredito,
  | 'billetera_id'
  | 'debito_automatico'
  | 'debito_automatico_monto'
  | 'debito_automatico_billetera_id'
  | 'debito_automatico_dolares'
  | 'debito_automatico_billetera_usd_id'
>

/** Cuentas activas de una moneda que sirven para pagar la tarjeta. */
export function cuentasPagoTarjeta(
  billeteras: Billetera[],
  moneda: 'ARS' | 'USD',
  guardadaId?: string | null,
): Billetera[] {
  return cuentasPara(billeteras, 'pago_tarjeta', guardadaId).filter(
    (b) => b.moneda === moneda && b.estado === 'activa',
  )
}

/** Texto corto del estado del débito automático para mostrar debajo de las fechas. */
export function textoEstado(
  tarjeta: Pick<
    TarjetaCredito,
    | 'billetera_id'
    | 'debito_automatico'
    | 'debito_automatico_monto'
    | 'debito_automatico_billetera_id'
  >,
  billeteras: Billetera[],
): string {
  if (!tarjeta.debito_automatico) {
    return 'Débito automático: apagado'
  }
  const parteMonto =
    tarjeta.debito_automatico_monto === 'minimo' ? 'el mínimo' : 'el total'
  const cuentaId = tarjeta.debito_automatico_billetera_id || tarjeta.billetera_id
  const cuenta = cuentaId ? billeteras.find((b) => b.id === cuentaId) : undefined
  if (!cuenta) {
    return `Se paga sola: ${parteMonto}`
  }
  return `Se paga sola: ${parteMonto}, desde ${nombreCuenta(cuenta)}`
}

/** Configuración inicial al abrir el modal de débito automático. */
export function configInicial(
  tarjeta: TarjetaDebitoCampos,
  billeteras: Billetera[],
): DebitoAutomaticoConfig {
  const cuentasPesos = cuentasPagoTarjeta(
    billeteras,
    'ARS',
    tarjeta.debito_automatico_billetera_id,
  )
  const cuentasDolares = cuentasPagoTarjeta(
    billeteras,
    'USD',
    tarjeta.debito_automatico_billetera_usd_id,
  )

  const billeteraArs =
    cuentasPesos.find((b) => b.id === tarjeta.debito_automatico_billetera_id)?.id ||
    cuentasPesos.find((b) => b.id === tarjeta.billetera_id)?.id ||
    cuentasPesos[0]?.id ||
    null

  const billeteraUsd =
    cuentasDolares.find((b) => b.id === tarjeta.debito_automatico_billetera_usd_id)?.id ||
    cuentasDolares.find((b) => b.id === tarjeta.billetera_id)?.id ||
    cuentasDolares[0]?.id ||
    null

  return {
    debito_automatico: Boolean(tarjeta.debito_automatico),
    debito_automatico_monto: tarjeta.debito_automatico_monto ?? 'total',
    debito_automatico_billetera_id: billeteraArs,
    debito_automatico_dolares: tarjeta.debito_automatico_dolares ?? 'pesos',
    debito_automatico_billetera_usd_id: billeteraUsd,
  }
}

/** Errores de validación antes de guardar la configuración de débito automático. */
export function errorConfig(config: DebitoAutomaticoConfig): Record<string, string> {
  if (!config.debito_automatico) return {}
  const errores: Record<string, string> = {}
  if (!config.debito_automatico_billetera_id) {
    errores.debito_automatico_billetera_id =
      'Elegí de qué cuenta en pesos se paga la tarjeta.'
  }
  if (
    config.debito_automatico_dolares === 'dolares' &&
    !config.debito_automatico_billetera_usd_id
  ) {
    errores.debito_automatico_billetera_usd_id =
      'Elegí de qué cuenta en dólares se paga la tarjeta.'
  }
  return errores
}
