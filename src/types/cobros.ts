// Tipos del contrato de /cobros y preguntas de cobro (paso sueldos_s6).

export type FormaCobro =
  | 'mes'
  | 'quincena'
  | 'semana'
  | 'cada_14'
  | 'dia_o_trabajo'
  | 'sin_fecha'

export type AjusteCobro = 'anterior' | 'posterior'
export type MonedaCobro = 'ARS' | 'USD'
export type EstadoCobro = 'activo' | 'terminado' | 'no_es_fijo'
export type OrigenCobro = 'persona' | 'app'
export type ModoMes = 'fijo' | 'cobro'
export type OpcionMes = 'cuando_cobro' | 'el_que_mas_paga' | 'siempre'
export type TipoPreguntaCobro = 'cobro' | 'cambio_monto' | 'cambio_fecha' | 'ofrecer_modo'

export interface OpcionCobro {
  valor: string
  texto: string
}

export interface OpcionFormaCobro extends OpcionCobro {
  puede_arrancar: boolean
}

export interface OpcionesCobros {
  formas: OpcionFormaCobro[]
  dias_habiles: OpcionCobro[]
  dias_semana: OpcionCobro[]
  ajustes: OpcionCobro[]
  mes: OpcionCobro[]
}

export interface ParteCobro {
  id: string
  nombre: string
  texto: string
}

export interface Cobro {
  id: string
  nombre: string
  texto: string
  detalle: string
  origen: OrigenCobro
  forma: FormaCobro
  regla: string | null
  ajuste: AjusteCobro | null
  desde_dia: number | null
  hasta_dia: number | null
  dia_semana: number | null
  moneda: MonedaCobro
  arranca_mes: boolean
  puede_arrancar: boolean
  estado: EstadoCobro
  monto_texto: string | null
  partes: ParteCobro[]
}

/** El día fijo de hoy o, si el mes arranca al cobrar, el que tenía antes. */
export interface DiaSiempre {
  ciclo_tipo: 'dia_fijo' | 'regla'
  ciclo_valor: string
  ciclo_ajuste_direccion: AjusteCobro | null
  texto: string
}

export interface CobrosResponse {
  mes_modo: ModoMes
  mes_texto: string
  aviso_deja_de_arrancar: string
  dia_siempre: DiaSiempre
  cobros: Cobro[]
  terminados: Cobro[]
  opciones: OpcionesCobros
}

export interface CobroDicho {
  nombre?: string | null
  forma: FormaCobro
  regla?: string | null
  ajuste?: AjusteCobro | null
  desde_dia?: number | null
  hasta_dia?: number | null
  dia_semana?: number | null
  moneda?: MonedaCobro
  arranca_mes?: boolean
}

export interface CobroPatch {
  nombre?: string | null
  forma?: FormaCobro
  regla?: string | null
  ajuste?: AjusteCobro | null
  desde_dia?: number | null
  hasta_dia?: number | null
  dia_semana?: number | null
  estado?: EstadoCobro
  arranca_mes?: boolean
  mes_dia?: number
}

export interface VistaPreviaCobrosRequest {
  cobros: CobroDicho[]
  mes: OpcionMes | null
  ciclo_tipo?: 'dia_fijo' | 'regla' | null
  ciclo_valor?: string | null
  ciclo_ajuste_direccion?: AjusteCobro | null
}

export interface VistaPreviaCobrosResponse {
  texto: string
}

export interface PreguntaCobro {
  id: string
  tipo: TipoPreguntaCobro
  texto: string
  detalle: string | null
  botones: OpcionCobro[]
  varias: boolean
  opciones: OpcionCobro[]
}

export interface RespuestaPreguntaCobroIn {
  respuesta: string
  marcados: string[]
}

export interface AltaCobro {
  categoria_id: string | null
  subcategoria_id: string | null
  moneda: MonedaCobro
  billetera_id: string | null
  fecha: string
  nombre: string
  ultima_vez: string | null
}

export interface RespuestaPreguntaCobroOut {
  alta: AltaCobro | null
  terminado: string | null
}

export interface OnboardingCicloCobrosRequest {
  cobros?: CobroDicho[]
  mes?: OpcionMes | null
  saltear?: boolean
  ciclo_tipo?: 'dia_fijo' | 'regla' | string
  ciclo_valor?: string
  ciclo_ajuste_direccion?: AjusteCobro | string | null
}
