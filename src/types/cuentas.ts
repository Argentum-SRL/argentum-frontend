import type { Billetera } from '.'

export type TipoCuenta = 'dia_a_dia' | 'apartado' | 'inversion'
export type PropositoApartado = 'ahorro' | 'gastos_mes'
export type ModalidadPlazoFijo = 'tradicional' | 'uva'

/** Lo que cada cuenta suma a una billetera: dónde está y para qué sirve. */
export interface CamposDeBilleteraCuenta {
  nombre_visible?: string | null
  contenedor_id?: string | null
  tipo_cuenta?: TipoCuenta
  proposito_apartado?: PropositoApartado | null
  principal_de_moneda?: boolean
  orden_en_contenedor?: number
  tope_tasa?: number | null
  pf_monto?: number | null
  pf_fecha_constitucion?: string | null
  pf_fecha_vencimiento?: string | null
  pf_modalidad?: ModalidadPlazoFijo | null
}

/** La billetera que ve la persona: agrupa cuentas y suma por moneda, sin convertir. */
export interface Contenedor {
  id: string
  nombre: string
  entidad_id: string | null
  es_efectivo: boolean
  orden: number
  origen: string
  aviso_union_pendiente: boolean
  estado: 'activa' | 'archivada'
  puede_separar: boolean
  total_ars: number
  total_usd: number
  cuentas: Billetera[]
}
