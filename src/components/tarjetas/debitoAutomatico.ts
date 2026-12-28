// Funciones puras para configurar y mostrar el débito automático de una tarjeta.
import type {
  Billetera,
  DebitoAutomaticoConfig,
  RespuestaVencidos,
  TarjetaCredito,
  TarjetaCreditoCreate,
  VencidoSinPagar,
} from '@/types'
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

/** Aviso cuando hay deuda ya vencida que el débito automático no paga. */
export function textoVencidoAMano(
  tarjeta: Pick<TarjetaCredito, 'debito_automatico'>,
  vencidoAMano?: boolean,
): string | null {
  if (!tarjeta.debito_automatico || !vencidoAMano) {
    return null
  }
  return 'Lo que ya venció lo pagás vos.'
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

/** Indica si conviene consultar por resúmenes ya vencidos sin pagar. */
export function hayQuePreguntarVencidos(
  tarjeta: Pick<TarjetaCredito, 'debito_automatico' | 'debito_automatico_dolares'>,
  config: Pick<DebitoAutomaticoConfig, 'debito_automatico' | 'debito_automatico_dolares'>,
): boolean {
  if (!config.debito_automatico) return false
  if (!tarjeta.debito_automatico) return true
  return (
    tarjeta.debito_automatico_dolares === 'no' &&
    config.debito_automatico_dolares !== 'no'
  )
}

/** Arma el cuerpo para guardar la configuración de débito automático. */
export function payloadDebito(
  config: DebitoAutomaticoConfig,
  preguntar: boolean,
  vencidos: VencidoSinPagar[],
  respuesta: RespuestaVencidos | null,
): Partial<TarjetaCreditoCreate> {
  if (!config.debito_automatico) {
    return { debito_automatico: false }
  }
  if (preguntar && vencidos.length > 0) {
    return {
      ...config,
      debito_automatico_vencidos: respuesta ?? 'pendientes',
    }
  }
  return { ...config }
}

export interface TextosVencidos {
  pregunta: string
  siCobrado: string
  ayudaCobrados: string
  ayudaPendientes: string
}

/** Textos en singular o plural para la pregunta sobre resúmenes ya vencidos. */
export function textosVencidos(cantidad: number): TextosVencidos {
  if (cantidad === 1) {
    return {
      pregunta: '¿El banco ya te cobró este resumen?',
      siCobrado: 'Sí, ya me lo cobró',
      ayudaCobrados:
        'Lo anotamos como pagado en su día. Si te cobraron otro monto, corregís el pago.',
      ayudaPendientes:
        'Queda como deuda hasta que lo marques como pagado.',
    }
  }
  return {
    pregunta: '¿El banco ya te cobró estos resúmenes?',
    siCobrado: 'Sí, ya me los cobró',
    ayudaCobrados:
      'Los anotamos como pagados, cada uno en su día. Si te cobraron otro monto, corregís el pago.',
    ayudaPendientes:
      'Quedan como deuda hasta que los marques como pagados.',
  }
}
