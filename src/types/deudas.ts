// Tipos de la API de deudas (7.1). Los montos llegan como texto decimal: se muestran con
// numeroDe (components/deudas/deudaVista.ts) y nunca se recalculan en el front.

export type MonedaDeuda = 'ARS' | 'USD'
export type SentidoDeuda = 'debes' | 'te_deben'
export type TipoDeuda = 'prestamo' | 'persona' | 'adelanto_sueldo' | 'descubierto'
export type EstadoDeuda = 'activa' | 'saldada' | 'perdonada'
export type MontoApi = string | number

export interface PagoPendiente {
  deuda_id: string
  nombre: string
  sentido: SentidoDeuda
  tipo: TipoDeuda
  moneda: MonedaDeuda
  numero_cuota: number | null
  fecha: string
  monto: MontoApi
  es_estimado: boolean
  atrasado: boolean
  dias_atraso: number
  billetera_id: string | null
  billetera_nombre: string | null
}

export interface DeudaResumen {
  id: string
  sentido: SentidoDeuda
  tipo: TipoDeuda
  nombre: string
  moneda: MonedaDeuda
  saldo: MontoApi
  falta_pagar: MontoApi | null
  cantidad_cuotas: number | null
  cuotas_pagas: number
  proximo: PagoPendiente | null
  cuotas_atrasadas: number
  dias_atraso: number
  es_estimado: boolean
  costo_mensual: MontoApi | null
}

export interface ResumenDeudas {
  hoy: string
  debes: DeudaResumen[]
  te_deben: DeudaResumen[]
  total_debes: Partial<Record<MonedaDeuda, MontoApi>>
  total_te_deben: Partial<Record<MonedaDeuda, MontoApi>>
  pagos_proximos: PagoPendiente[]
  con_atraso: number
}

export interface DeudaCerrada {
  id: string
  sentido: SentidoDeuda
  tipo: TipoDeuda
  nombre: string
  moneda: MonedaDeuda
  estado: EstadoDeuda
  monto: MontoApi
  fecha_cierre: string | null
}

export type EstadoCuota = 'paga' | 'programada' | 'atrasada' | 'pendiente'

export interface CuotaDetalle {
  numero: number
  fecha: string | null
  total: MontoApi
  estado: EstadoCuota
  pagado: MontoApi | null
  dias_atraso: number
}

export interface MovimientoDeuda {
  id: string
  tipo: 'alta' | 'pago' | 'perdon'
  fecha: string
  monto_capital: MontoApi
  monto_costo: MontoApi
  numero_cuota: number | null
  nota: string | null
  automatico: boolean
  futuro: boolean
}

export interface DetalleDeuda {
  resumen: DeudaResumen
  estado: EstadoDeuda
  billetera_id: string | null
  capital: MontoApi | null
  cuota_informada: MontoApi | null
  fecha_inicio: string
  fecha_primer_vencimiento: string | null
  fecha_acordada: string | null
  fecha_cierre: string | null
  nota: string | null
  cuotas: CuotaDetalle[]
  movimientos: MovimientoDeuda[]
}

export interface CuotaEstimada {
  hay_dato: boolean
  cuota: MontoApi | null
}

export type TipoRecordatorio = 'resumen_tarjeta' | 'cuota' | 'factura' | 'deuda' | 'cobro'

export interface Recordatorio {
  id: string
  tipo: TipoRecordatorio
  sentido: 'pagar' | 'cobrar'
  nombre: string
  monto: number
  moneda: MonedaDeuda
  fecha: string
  dias_restantes: number
  atrasado: boolean
  es_estimado: boolean
  cuenta: string | null
  deuda_id: string | null
  numero_cuota: number | null
  deep_link: string
}

export interface RecordatoriosResponse {
  hoy: string
  dias: number
  items: Recordatorio[]
}

// ── Lo que se manda ────────────────────────────────────────────────────────

/** Qué se anota: me prestó alguien, un préstamo en cuotas, un adelanto o le presté a alguien. */
export type ClaseAlta = 'persona' | 'prestamo' | 'adelanto' | 'prestado'

export interface AltaDeudaPayload {
  nombre: string
  monto: number
  moneda: MonedaDeuda
  billetera_id: string | null
  fecha: string
  nota: string | null
  fecha_acordada?: string | null
  fecha_cobro?: string | null
  cuotas?: number
  fecha_primer_vencimiento?: string | null
  cuota?: number | null
}

export interface PagoDeudaPayload {
  monto: number
  fecha: string
  billetera_id: string | null
  numero_cuota?: number | null
}

export interface CancelarDeudaPayload {
  monto: number
  fecha: string
  billetera_id: string | null
}

export interface DeudaUpdatePayload {
  nombre?: string
  nota?: string | null
  fecha_acordada?: string | null
  fecha_cobro?: string
  billetera_id?: string
}

