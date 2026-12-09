export const EstadoMeta = {
  ACTIVA: 'activa',
  COMPLETADA: 'completada',
  PAUSADA: 'pausada',
} as const

export type EstadoMeta = typeof EstadoMeta[keyof typeof EstadoMeta]

export const TipoMovimientoMeta = {
  APORTE: 'aporte',
  RETIRO: 'retiro',
} as const

export type TipoMovimientoMeta = typeof TipoMovimientoMeta[keyof typeof TipoMovimientoMeta]

export interface Goal {
  id: string
  usuario_id: string
  nombre: string
  monto_objetivo: number
  moneda: string
  monto_actual: number
  fecha_limite: string | null
  color: string | null
  nota: string | null
  estado: EstadoMeta
  fecha_creacion: string
  movimientos?: GoalMovement[]
  restante?: number
  excedente?: number
  avance?: number | null
  aportado_fuera?: number
  cuentas?: GoalCuenta[]
  pregunta_aportes_viejos?: boolean
}

export interface GoalCuenta {
  billetera_id: string
  nombre_visible: string
  moneda: 'ARS' | 'USD'
  saldo_actual: number
  tipo_cuenta: import('@/types').TipoCuenta
  es_plazo_fijo: boolean
}

export interface CuentasParaUnir {
  pregunta_aportes_viejos: boolean
  aportado_fuera: number
  cuentas: GoalCuenta[]
}

export interface PaseMeta {
  tipo: TipoMovimientoMeta
  billetera_id: string
  cuenta_meta_id: string | null
  monto: number
  monto_destino: number | null
  cotizacion: number | null
  fecha: string
}

export interface SimularMovimientoMeta {
  monto_en_moneda_meta: number
  cotizacion: number | null
  monto_actual_despues: number
  porcentaje_despues: number
}

export interface TotalMetasMoneda {
  objetivo: number
  ahorrado: number
}

export type TotalesMetas = Record<string, TotalMetasMoneda>

export interface GoalMovement {
  id: string
  meta_id: string
  tipo: TipoMovimientoMeta
  monto: number
  moneda_movimiento: string
  cotizacion_usada: number | null
  tipo_dolar_usado: string | null
  billetera_id: string
  fecha: string
  fecha_creacion: string
  billetera?: import('@/types').Billetera
}
