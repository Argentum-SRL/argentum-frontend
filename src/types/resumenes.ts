// Tipos de resúmenes y totales calculados en el servidor (Bloque 2).

export interface BorradoControlPreview {
  saldo_hoy: number
  saldo_despues: number
  se_puede_borrar: boolean
}

export interface MontoMonedaResumen {
  moneda: 'ARS' | 'USD'
  monto: number
}

export interface ResumenPresupuestosResponse {
  cantidad_cobro_a_cobro: number
  gastado: MontoMonedaResumen[]
  limite: MontoMonedaResumen[]
  porcentaje: number | null
  en_riesgo: number
}

export interface RestoCategoriasItem {
  cantidad: number
  monto: number
  porcentaje: number
}

export interface TotalesBilleterasResponse {
  total_ars: number
  total_usd: number
  cotizacion_usd: number | null
  equivalente_total: number
}

export interface TotalCuotasMoneda {
  cuota_mensual: number
  deuda_pendiente: number
}

export type TotalesGruposCuotas = Record<string, TotalCuotasMoneda>

export interface TotalesTransferenciasResponse {
  total_ars: number
  total_usd: number
}
