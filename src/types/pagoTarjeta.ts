import type { DiferenciaPagoTipo } from './index'

export interface SimularPesificacionResponse {
  fecha_cierre: string
  monto_usd: number
  cotizacion_oficial?: number | null
  cotizacion_disponible: boolean
  porcentaje_percepcion: number
  monto_convertido_ars?: number | null
  monto_percepcion_ars?: number | null
  total_estimado_ars?: number | null
}

export interface PagarTarjetaPayload {
  monto?: number
  fecha_pago?: string
  fecha_resumen?: string
  moneda?: 'ARS' | 'USD'
  billetera_id?: string
  pesificar?: boolean
  /** Todo lo que salió de la cuenta en pesos al pagar dólares con pesos. */
  total_pesos?: number
  cotizacion_personalizada?: number
  monto_pesos_personalizado?: number
  monto_percepcion_personalizado?: number
  diferencia_tipo?: DiferenciaPagoTipo
  diferencia_categoria_id?: string | null
  diferencia_subcategoria_id?: string | null
}

export interface ResultadoPagoTarjeta {
  id: string
  usuario_id: string
  tipo: string
  monto: number
  moneda: string
  fecha: string
  descripcion: string
  categoria_id?: string | null
  subcategoria_id?: string | null
  metodo_pago?: string | null
  billetera_id?: string | null
  tarjeta_id?: string | null
  suscripcion_id?: string | null
  estado_verificacion?: string | null
  fecha_creacion?: string | null
  cuotas_pagadas_count: number
  moneda_pagada: string
  monto_pagado: number
  saldo_arrastrado_generado?: number | null
  monto_diferencia?: number | null
}

/** Configuración de pago automático de una tarjeta de crédito. */
export interface DebitoAutomaticoConfig {
  debito_automatico: boolean
  debito_automatico_monto: 'total' | 'minimo'
  debito_automatico_billetera_id: string | null
  debito_automatico_dolares: 'pesos' | 'dolares' | 'no'
  debito_automatico_billetera_usd_id: string | null
}

/** Resumen vencido sin pagar de una tarjeta al prender o ampliar el débito automático. */
export interface VencidoSinPagar {
  vencimiento: string
  moneda: 'ARS' | 'USD'
  monto: number
}

export type RespuestaVencidos = 'cobrados' | 'pendientes'
