import type { RestoCategoriasItem } from './resumenes'
import type { CamposDeBilleteraCuenta } from './cuentas'

export type {
  Contenedor,
  ModalidadPlazoFijo,
  PropositoApartado,
  TasaPlazoFijo,
  TipoCuenta,
} from './cuentas'

export interface Usuario {
  id: string
  nombre: string | null
  apellido: string | null
  email: string | null
  telefono: string | null
  foto_url: string | null
  rol: 'usuario' | 'admin'
  is_admin: boolean
  estado: string
  moneda_principal: 'ARS' | 'USD' | null
  moneda_secundaria_activa: boolean
  tipo_dolar: string
  ciclo_tipo: string | null
  ciclo_valor: string | null
  ciclo_ajuste_direccion?: 'anterior' | 'posterior' | null
  onboarding_completo: boolean
  email_verificado: boolean
  telefono_verificado: boolean
  password_configurada: boolean
  auth_provider?: string
  fecha_registro?: string
  password_hash?: string | null
  fecha_nacimiento: string | null
  sexo: 'masculino' | 'femenino' | 'no_binario' | 'prefiero_no_decir' | null
  permiso_lectura_mensajes_en: string | null
  prioridades_consejos?: number[]
  tiene_suscripciones?: boolean
}

export type RespuestaConsejo = 'sirvio' | 'no_sirve' | 'no_avisar'

export interface Consejo {
  id: string
  tipo: string
  texto: string
  accion: 'crear_meta' | 'ver_movimientos' | 'cargar_ingreso' | 'ver_presupuestos' | 'armar_presupuesto' | null
  accion_texto: string | null
  accion_datos: Record<string, unknown> | null
}

// Historial de precios de una suscripción
export interface HistorialSuscripcion {
  id: string
  suscripcion_id: string
  monto: number
  moneda: 'ARS' | 'USD'
  vigente_desde: string
  fecha_creacion: string
}

export interface Suscripcion {
  id: string
  usuario_id: string
  nombre: string
  categoria_id: string | null
  subcategoria_id: string | null
  frecuencia: 'mensual' | 'bimestral' | 'trimestral' | 'semestral' | 'anual'
  proximo_cobro: string
  estado: 'activa' | 'pausada' | 'cancelada'
  billetera_id: string | null
  tarjeta_id: string | null
  fecha_creacion: string
  precio_actual: HistorialSuscripcion | null
  historial_precios: HistorialSuscripcion[]
  costo_mensual_equivalente: number | null
  subcategoria?: Subcategoria | null
  categoria?: Categoria | null
}

export interface TotalMensualSuscripciones {
  total_ars: number
  total_usd: number
}

export interface SuscripcionCreate {
  nombre: string
  categoria_id?: string | null
  subcategoria_id?: string | null
  frecuencia: string
  proximo_cobro: string
  monto: number
  moneda: string
  vigente_desde?: string
  billetera_id?: string | null
  tarjeta_id?: string | null
}

export interface SuscripcionUpdate {
  nombre?: string
  categoria_id?: string | null
  subcategoria_id?: string | null
  frecuencia?: string
  proximo_cobro?: string
  monto?: number
  moneda?: string
  vigente_desde?: string
  billetera_id?: string | null
  tarjeta_id?: string | null
  estado?: string
}

export interface AuthResponse {
  access_token: string | null
  refresh_token: string | null
  token_type: string
  usuario: Usuario | null
  requiere_telefono: boolean
  requiere_datos: boolean
  requiere_verificacion_email: boolean
  requiere_verificacion_telefono: boolean
  requiere_onboarding: boolean
}

export interface CodigoVinculacionResponse {
  codigo: string
  link_whatsapp: string
  mensaje_precargado: string
  expiracion: string
  expira_en_segundos: number
  telefono_bot: string
}

export interface MeResponse {
  usuario: Usuario
}

export interface EstadoOnboarding {
  onboarding_completo: boolean
  pasos_pendientes: string[]
  datos_actuales: {
    nombre: string | null
    apellido: string | null
    moneda_principal: string | null
    moneda_secundaria_activa?: boolean | null
    tipo_dolar?: string | null
    ciclo_tipo: string | null
    ciclo_valor: string | null
    ciclo_ajuste_direccion?: 'anterior' | 'posterior' | null
    fecha_nacimiento: string | null
    sexo: string | null
  }
}

export interface CotizacionDolar {
  tipo: 'oficial' | 'blue' | 'tarjeta' | 'mep'
  nombre: string
  compra: number | null
  venta: number | null
  promedio: number | null
  moneda: string
  fecha_actualizacion: string | null
}

export interface CotizacionesDolarResponse {
  fuente: string
  actualizado_en: string
  cotizaciones: Record<'oficial' | 'blue' | 'tarjeta' | 'mep', CotizacionDolar>
}

export interface EditarDatosPersonalesRequest {
  nombre: string
  apellido: string
  fecha_nacimiento?: string | null
  sexo?: string | null
}

export interface EditarEmailRequest {
  email_nuevo: string
  password_actual?: string
}

export interface EditarPasswordRequest {
  password_actual?: string
  password_nueva: string
  password_nueva_confirmacion: string
}

export interface EditarTelefonoRequest {
  telefono_nuevo: string
  password_actual?: string
}

export interface EditarCicloFinancieroRequest {
  ciclo_tipo: 'dia_fijo' | 'regla'
  ciclo_valor: string
  ciclo_ajuste_direccion?: 'anterior' | 'posterior' | null
}

export interface EditarMonedaRequest {
  moneda_principal: 'ARS' | 'USD'
  moneda_secundaria_activa: boolean
  tipo_dolar?: string
}

export interface MetodosLogin {
  email_password: boolean
  telefono: boolean
  google: boolean
  puede_agregar_password: boolean
  puede_agregar_email: boolean
  puede_agregar_telefono: boolean
}

export interface Billetera extends CamposDeBilleteraCuenta {
  id: string
  nombre: string
  moneda: 'ARS' | 'USD'
  saldo_actual: number
  saldo_inicial: number
  es_principal: boolean
  es_efectivo: boolean
  es_inversion?: boolean
  tna?: number | null
  fecha_ultimo_rendimiento?: string | null
  estado: 'activa' | 'archivada'
  fecha_creacion: string
  fecha_saldo?: string | null
  fecha_saldo_efectiva?: string | null
  tiene_punto_partida?: boolean
  bank_id?: string | null
  nivel_tasa?: string | null
  entidad_efectiva?: string | null
  tiene_transacciones: boolean
}

export interface OpcionTasa {
  clave: string
  tipo: 'cuenta' | 'fci'
  etiqueta: string
  tna: number | null
  tope: number | null
  condiciones: string | null
  fecha_dato: string | null
  vieja: boolean
}

export interface EntidadTasa {
  id: string
  nombre: string
  tipo_fuente: 'cuenta' | 'fci' | null
  clave_base: string | null
  opciones: OpcionTasa[]
}

export interface EstimacionRendimiento {
  entidad_id: string | null
  tna: number | null
  origen: 'manual' | 'automatica' | null
  clave: string | null
  fecha_dato: string | null
  vieja: boolean
  tope: number | null
  por_dia: number | null
  por_mes: number | null
}

export interface RendimientoEstimadoResponse {
  billetera_id: string
  tiene_tna: boolean
  tna: number | null
  saldo_actual: number
  dias_transcurridos: number
  fecha_ultimo_rendimiento: string | null
  rendimiento_estimado: number
  origen_tasa?: 'manual' | 'automatica' | null
  fecha_dato_tasa?: string | null
  tasa_vieja?: boolean
  tope?: number | null
  entidad_id?: string | null
  clave_tasa?: string | null
  etiqueta_tasa?: string | null
  tna_automatica?: number | null
  /** Tasa manual (VE): día en que se cargó o confirmó y si ya pasaron 30 días. */
  fecha_tasa_manual?: string | null
  revisar_tasa?: boolean
}


export interface HuecoRead {
  desde: string
  hasta: string
  dias: number
}

export interface DuplicadoRead {
  fecha: string
  monto: number
  cantidad: number
  descripciones: string[]
}

export interface ControlSaldoPreview {
  billetera_id: string
  moneda: 'ARS' | 'USD'
  saldo_registrado: number
  saldo_declarado: number
  diferencia: number
  rendimiento_propuesto: number | null
  resto_con_rendimiento: number | null
  es_grande: boolean
  salida_semanal_tipica: number | null
  semanas_con_historia: number
  ultimo_movimiento: string | null
  huecos: HuecoRead[]
  posibles_duplicados: DuplicadoRead[]
}

export interface ActualizarSaldoPayload {
  saldo_declarado: number
  rendimiento?: number | null
}

export interface AjusteSaldo {
  id: string
  billetera_id: string
  monto: number
  saldo_anterior: number
  saldo_declarado: number
  fecha: string
  fecha_creacion: string
  se_puede_borrar: boolean
}

export interface CoberturaSaldo {
  mostrar: boolean
  por_cada_100: number | null
  desde: string | null
  hasta: string | null
}

export interface AjustesBilleteraResponse {
  ajustes: AjusteSaldo[]
  cobertura: CoberturaSaldo
}

export interface Categoria {
  id: string
  nombre: string
  tipo: 'ingreso' | 'egreso'
  orden?: number
  icono: string | null
  color: string | null
  estado: 'activa' | 'archivada'
}

export interface Subcategoria {
  id: string
  categoria_id: string
  nombre: string
  orden?: number
  es_sistema?: boolean
  estado: 'activa' | 'archivada'
}

export interface Transaccion {
  id: string
  tipo: 'ingreso' | 'egreso'
  monto: number
  moneda: 'ARS' | 'USD'
  fecha: string
  descripcion: string
  categoria_id: string | null
  subcategoria_id: string | null
  metodo_pago: 'efectivo' | 'debito' | 'transferencia' | 'credito'
  billetera_id: string
  tarjeta_id: string | null
  suscripcion_id?: string | null
  es_cuota_hija: boolean
  es_padre_cuotas: boolean
  grupo_cuotas_id: string | null
  origen: 'manual' | 'ia_wpp' | 'ia_pdf' | 'recurrente'
  estado_verificacion: 'confirmada' | 'pendiente' | null
  fecha_creacion: string
  subcategoria?: Subcategoria
  movimiento_meta_id?: string | null
  monto_original?: number | null
  moneda_original?: 'ARS' | 'USD' | null
  cotizacion_aplicada?: number | null
  tipo_dolar_usado?: string | null
  factura_id?: string | null
  reintegro?: ReintegroInfo | null
  reintegro_de_id?: string | null
  tipo_espejo?: 'reintegro' | 'parte' | null
  /** 7.1: qué parte de una deuda es esta plata (null si no es de una deuda). */
  rol_deuda?: 'pedido' | 'devuelto' | 'prestado' | 'cobrado' | 'costo' | 'perdon' | null
  movimiento_deuda_id?: string | null
  /** Asignación manual o exclusión de presupuestos */
  presupuesto_id?: string | null
  excluir_presupuestos?: boolean
  pago_resumen_vencimiento?: string | null
}

export interface GastoParaVincular {
  id: string
  descripcion: string
  fecha: string
  monto: number
  disponible: number
  categoria_id?: string | null
  subcategoria_id?: string | null
  categoria_nombre?: string | null
  subcategoria_nombre?: string | null
  suscripcion_id?: string | null
}

export interface ReintegroInfo {
  estado: 'pendiente' | 'recibido'
  monto: number
  fecha_recibido: string | null
}

export interface SugerenciaPesosResponse {
  cotizacion: number | null
  percepcion: number
  monto_pesos: number | null
  cotizacion_tarjeta: number | null
  /** "movimiento": el cambio con el que ya se pagó. "dia": el oficial de esa fecha, estimado. */
  origen?: 'movimiento' | 'dia'
}

export interface TransferenciaInterna {
  id: string
  billetera_origen_id: string
  billetera_destino_id: string
  monto: number
  moneda: 'ARS' | 'USD'
  monto_origen?: number | null
  monto_destino?: number | null
  moneda_origen?: 'ARS' | 'USD' | null
  moneda_destino?: 'ARS' | 'USD' | null
  cotizacion?: number | null
  transaccion_comision_id?: string | null
  monto_comision?: number | null
  moneda_comision?: 'ARS' | 'USD' | null
  fecha: string
  notas: string | null
  fecha_creacion: string
}

export interface SimularTransferenciaResponse {
  monto_destino: number
  cotizacion: number
}

export interface Frescura {
  ultima_carga: string | null
  dias_sin_cargar: number | null
  umbral_dias: number
  intervalos: number
  datos_viejos: boolean
}

export interface ResumenCompletoResponse {
  billeteras: Billetera[]
  resumen: DashboardResumen
  cotizacion: CotizacionDolar
  frescura?: Frescura | null
}

export interface DashboardResumen {
  periodo: { fecha_inicio: string; fecha_fin: string; primera_transaccion?: string }
  balance: {
    ars: {
      ingresos: number
      egresos: number
      balance: number
      variacion_vs_ciclo_anterior: number | null
      linea_metas?: string | null
    }
    usd: {
      ingresos: number
      egresos: number
      balance: number
      variacion_vs_ciclo_anterior: number | null
      linea_metas?: string | null
    }
  }
  disponible_real: {
    ars: {
      saldo_billeteras: number
      cuotas_proximo_ciclo: number
      suscripciones_mensuales?: number
      disponible: number
    }
    usd: {
      saldo_billeteras: number
      cuotas_proximo_ciclo: number
      suscripciones_mensuales?: number
      disponible: number
    }
  }
  saldo_disponible?: {
    ars: {
      saldo_total: number | string
      cuotas_pendientes: number | string
      suscripciones_pendientes: number | string
      facturas_pendientes?: number | string
      saldo_disponible: number | string
      total_compromisos: number | string
      compromisos?: CompromisoDisponibleItem[]
    }
    usd: {
      saldo_total: number | string
      cuotas_pendientes: number | string
      suscripciones_pendientes: number | string
      facturas_pendientes?: number | string
      saldo_disponible: number | string
      total_compromisos: number | string
      compromisos?: CompromisoDisponibleItem[]
    }
  }
  gastos_por_categoria?: {
    ars: CategoriaGastoItem[]
    usd: CategoriaGastoItem[]
    total_ars?: number
    total_usd?: number
    resto_ars?: RestoCategoriasItem | null
    resto_usd?: RestoCategoriasItem | null
  }
  ultimos_movimientos: MovimientoDashboard[]
  proximos_pagos: PagoDashboard[]
  frescura?: Frescura | null
}

export interface CompromisoDisponibleItem {
  id: string
  tipo: 'suscripcion' | 'cuota' | 'resumen_tarjeta' | 'factura' | 'deuda' | 'dolares_con_pesos'
  nombre: string
  monto: number | string
  fecha_cobro: string
  monto_usd?: number | string
  cotizacion?: number | string
  percepcion?: number | string
}

export interface CategoriaGastoItem {
  categoria_id: string | null
  categoria_nombre: string
  monto: number
}

export interface MovimientoDashboard {
  id: string
  descripcion: string
  fecha: string
  monto: number
  tipo: string
  moneda: 'ARS' | 'USD'
  sentido?: 'entra' | 'sale' | 'neutro'
  cuenta_como?: 'gasto' | 'ingreso' | 'nada'
  billetera_id?: string | null
  billetera_nombre: string
  billetera_destino_nombre?: string | null
  moneda_destino?: string | null
  categoria_nombre: string | null
  subcategoria_nombre: string | null
  estado_verificacion: 'confirmada' | 'pendiente' | null
  movimiento_meta_id?: string | null
  etiqueta?: string
  aclaracion?: string | null
  cuota_texto?: string | null
  reintegro?: ReintegroInfo | null
  titulo?: string
  iconos?: string[]
  reintegro_de_id?: string | null
  tipo_espejo?: 'reintegro' | 'parte' | null
  cuenta_el?: string | null
  fecha_compra?: string | null
}

export interface PagoDashboard {
  id: string
  nombre: string
  monto: number
  moneda: 'ARS' | 'USD'
  fecha_cobro: string
  dias_restantes: number
  tipo: 'suscripcion' | 'cuota' | 'resumen_tarjeta' | 'factura' | 'deuda'
  tarjeta_id?: string
  color?: string
  red?: string
  billetera_nombre?: string
  billetera_id?: string
  es_vencido?: boolean
  factura_id?: string
  estado_factura?: 'pendiente' | 'vencida' | 'pagada'
  deuda_id?: string | null
  es_estimado?: boolean
}

export interface Factura {
  id: string
  descripcion: string
  monto: number
  moneda: 'ARS' | 'USD'
  fecha_vencimiento: string
  estado: string
  pagada_automaticamente: boolean
  transaccion_id?: string | null
  categoria_id?: string | null
  subcategoria_id?: string | null
  categoria_nombre?: string | null
  subcategoria_nombre?: string | null
  vencida: boolean
}

export interface FinDeMesProgresoCiclo {
  porcentaje: number
  etiqueta_izq: string
  etiqueta_der: string
}

export interface FinDeMesFila {
  id: string
  titulo: string
  estado: 'bien' | 'atencion' | 'neutral'
  texto: string
  notas: string[]
}

export interface FinDeMesTarjeta {
  titulo: string
  monto: string
  subtitulo: string
  linea_riesgo: string | null
  linea_cobro: string | null
  linea_cobertura: string | null
  progreso_ciclo?: FinDeMesProgresoCiclo | null
  filas?: FinDeMesFila[]
}

export interface FinDeMesResponse {
  estado: 'completo' | 'solo_seguro' | 'sin_ingreso' | 'datos_viejos'
  mostrar_tarjeta: boolean
  fin_ciclo: string
  linea_saldo: string
  tarjeta: FinDeMesTarjeta | null
  mostrar_modal_bienvenida: boolean
}

export interface CuotaResumen {
  id: string
  suscripcion_id?: string | null
  descripcion: string
  subcategoria_nombre?: string | null
  numero_cuota: number
  total_cuotas: number
  monto: number
  moneda: 'ARS' | 'USD'
  fecha_vencimiento: string
  pagada: boolean
}

export interface ResumenAnterior {
  mes: string
  fecha_vencimiento: string
  fecha_cierre: string
  total: number
  moneda: string
  pagado: boolean
  cuotas: CuotaResumen[]
  total_ars?: number
  total_usd?: number
  totales_por_moneda?: Record<string, number>
}

export interface ResumenFuturo {
  mes: string
  mes_fecha: string
  total: number
  moneda: 'ARS' | 'USD'
  cantidad_cuotas: number
  cuotas?: CuotaResumen[]
  total_ars?: number
  total_usd?: number
  totales_por_moneda?: Record<string, number>
}

export interface ItemSaldoArrastrado {
  id: string
  fecha_vencimiento_origen: string
  monto_inicial: number
  monto_restante: number
  moneda: 'ARS' | 'USD'
  descripcion: string
}

export interface BloqueResumenMoneda {
  moneda: 'ARS' | 'USD'
  total_cuotas_periodo: number
  total_original_periodo: number
  total_deuda_vencida_anterior: number
  saldo_arrastrado_impago: number
  items_saldo_arrastrado: ItemSaldoArrastrado[]
  total_a_pagar: number
  pago_minimo_estimado: number
  cotizacion_oficial_estimada?: number | null
  porcentaje_percepcion?: number | null
  total_estimado_ars?: number | null
}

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

export interface ResumenDeCompraResponse {
  fecha_cierre: string
  fecha_vencimiento: string
}

export type DiferenciaPagoTipo = 'cargos_banco' | 'intereses' | 'compras_no_cargadas'

export interface PagoResumen {
  monto_total: number
  moneda: 'ARS' | 'USD'
  diferencia_monto: number
  diferencia_tipo: DiferenciaPagoTipo | null
  diferencia_categoria_id: string | null
  diferencia_subcategoria_id: string | null
}

export interface PagoQueSobra {
  pago_id: string
  fecha: string
  vencimiento: string
  tarjeta_nombre: string
  moneda: 'ARS' | 'USD'
  monto_total: number
  monto_necesario: number
  en_pesos: number | null
  diferencia_tipo: DiferenciaPagoTipo | null
  diferencia_categoria_id: string | null
  diferencia_subcategoria_id: string | null
}
export interface EliminarCompraPayload {
  pagos: Array<{ pago_id: string; monto_total: number }>
  diferencia_tipo?: DiferenciaPagoTipo
  diferencia_categoria_id?: string | null
  diferencia_subcategoria_id?: string | null
}
export interface DeudaPendienteTarjeta { ars: number; usd: number }

export interface PagarTarjetaPayload {
  monto?: number
  fecha_pago?: string
  fecha_resumen?: string
  moneda?: 'ARS' | 'USD'
  billetera_id?: string
  pesificar?: boolean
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

export interface ResumenImpago {
  vencimiento: string
  monto: number
  moneda: string
  notificacion_id: string
  mensaje?: string | null
}

export interface ResumenTarjeta {
  fecha_cierre_proximo: string
  fecha_vencimiento_proximo: string
  total_comprometido_resumen_actual: number
  total_comprometido_resumen_siguiente: number
  total_original_resumen_actual?: number
  total_original_resumen_siguiente?: number
  total_deuda_vencida_anterior?: number
  saldo_arrastrado_impago?: number
  items_saldo_arrastrado?: ItemSaldoArrastrado[]
  total_a_pagar_resumen_actual?: number
  pago_minimo_estimado?: number
  pago_minimo_es_estimado?: boolean
  pago_minimo_aclaracion?: string
  total_actual_ars?: number
  total_actual_usd?: number
  total_siguiente_ars?: number
  total_siguiente_usd?: number
  totales_moneda_actual?: Record<string, number>
  totales_moneda_siguiente?: Record<string, number>
  totales_por_moneda?: Record<string, BloqueResumenMoneda>
  cuotas_resumen_actual: CuotaResumen[]
  cuotas_resumen_siguiente: CuotaResumen[]
  resumenes_futuros: ResumenFuturo[]
  resumenes_anteriores?: ResumenAnterior[]
}

export interface TarjetaCredito {
  id: string
  usuario_id: string
  billetera_id: string
  nombre: string
  apodo?: string | null
  red: 'visa' | 'mastercard' | 'amex' | 'naranja' | 'cabal' | 'otro'
  dia_cierre: number
  dia_vencimiento: number
  regla_cierre?: 'dia_fijo' | 'dia_semana'
  semana_cierre?: number | null
  dia_semana_cierre?: number | null
  dias_hasta_vencimiento?: number | null
  proximo_cierre?: string
  proximo_vencimiento?: string
  texto_fechas?: string
  limite_credito: number | null
  moneda: 'ARS' | 'USD'
  percepcion_moneda_extranjera: number
  estado: 'activa' | 'archivada'
  color: string | null
  fecha_creacion: string
  resumen_actual?: ResumenTarjeta
  cuotas_recalculadas?: number
  resumen_impago?: ResumenImpago | null
}

export interface TarjetaCreditoCreate {
  billetera_id: string
  nombre: string
  apodo?: string | null
  red: string
  proximo_cierre?: string
  proximo_vencimiento?: string
  ultimo_cierre?: string | null
  dia_cierre?: number
  dia_vencimiento?: number
  limite_credito?: number
  moneda: string
  percepcion_moneda_extranjera?: number
  color?: string
}

export interface PresupuestoCategoriaResponse {
  categoria_id: string | null
  subcategoria_id: string | null
  nombre: string
  es_subcategoria: boolean
}

export interface PeriodoPresupuesto {
  id: string
  presupuesto_id: string
  fecha_inicio: string
  fecha_fin: string
  monto_limite: number
  monto_usado: number
  restante?: number
  excedido?: number
  superado: boolean
  porcentaje_usado: number
  dias_restantes: number
  monto_propio?: number
  monto_convertido?: number
  monto_sin_cotizacion?: number
  moneda_sin_cotizacion?: 'ARS' | 'USD' | null
}

export interface SugerenciaLimite {
  texto: string
  monto: number
  boton: string
}

export interface SugerenciaRubro {
  categoria_id: string
  categoria: string
  moneda: 'ARS' | 'USD'
  monto: number
  titulo: string
  texto: string
}

export interface SugerenciaPresupuesto {
  nombre: string
  categoria_id: string
  monto: number
  moneda: 'ARS' | 'USD'
}

export interface Presupuesto {
  id: string
  usuario_id: string
  nombre: string
  monto: number
  moneda: 'ARS' | 'USD'
  periodo: 'semanal' | 'quincenal' | 'mensual'
  renovacion: 'automatica' | 'manual'
  estado: 'activo' | 'pausado'
  fecha_creacion: string
  categorias: PresupuestoCategoriaResponse[]
  alertas_porcentajes: number[]
  periodo_actual: PeriodoPresupuesto | null
  proxima_renovacion: string | null
  ritmo_texto?: string | null
  sugerencia_limite?: SugerenciaLimite | null
}

export interface PresupuestoCategoriaInput {
  categoria_id: string | null
  subcategoria_id: string | null
}

export interface PresupuestoCreate {
  nombre: string
  monto: number
  moneda: 'ARS' | 'USD'
  periodo: 'semanal' | 'quincenal' | 'mensual'
  renovacion: 'automatica' | 'manual'
  categorias: PresupuestoCategoriaInput[]
  alertas_porcentajes?: number[]
}

export interface PresupuestoUpdate {
  nombre?: string
  monto?: number
  moneda?: 'ARS' | 'USD'
  periodo?: 'semanal' | 'quincenal' | 'mensual'
  renovacion?: 'automatica' | 'manual'
  categorias?: PresupuestoCategoriaInput[]
  alertas_porcentajes?: number[]
}

export * from './goals'
export * from './resumenes'

export type NivelNotificacion = 'CRITICA' | 'FINANCIERA_IMPORTANTE' | 'FINANCIERA_INFORMATIVA' | 'SOFT'

export type TipoNotificacion =
  | 'CAMBIO_CONTRASENA'
  | 'NUEVO_DISPOSITIVO'
  | 'CAMBIO_EMAIL'
  | 'INTENTOS_LOGIN_FALLIDOS'
  | 'WHATSAPP_NUEVO_VINCULADO'
  | 'CUOTA_VENCE'
  | 'PRESUPUESTO_AGOTADO'
  | 'SALDO_CERO'
  | 'SUSCRIPCION_HOY'
  | 'PRESUPUESTO_LIMITE'
  | 'SUSCRIPCION_PROXIMA'
  | 'RESUMEN_SEMANAL'
  | 'META_ALCANZADA'
  | 'GASTO_INUSUAL'
  | 'INACTIVIDAD'
  | 'FACTURA_VENCE'
  | 'PROYECCION_NEGATIVA'
  | 'AVISO_CUENTA'

export interface Notificacion {
  id: string
  usuario_id: string
  tipo: TipoNotificacion
  nivel: NivelNotificacion
  mensaje: string
  leida: boolean
  canal_web: boolean
  canal_whatsapp: boolean
  canal_email: boolean
  enviada_whatsapp: boolean
  enviada_email: boolean
  grupo_agrupacion?: string | null
  entidad_tipo?: string | null
  entidad_id?: string | null
  deep_link?: string | null
  silenciada_hasta?: string | null
  created_at: string
}

export interface ConfiguracionNotificacion {
  id: string
  usuario_id: string
  cuota_vence_activo?: boolean
  cuota_vence_anticipacion_dias: number
  cuota_vence_web: boolean
  cuota_vence_whatsapp: boolean
  presupuestos_activo?: boolean
  presupuesto_umbral_1: number
  presupuesto_umbral_1_web: boolean
  presupuesto_umbral_1_whatsapp: boolean
  presupuesto_umbral_2_web: boolean
  presupuesto_umbral_2_whatsapp: boolean
  suscripcion_hoy_activo?: boolean
  suscripcion_hoy_web: boolean
  suscripcion_hoy_whatsapp: boolean
  suscripcion_recordatorio_activo: boolean
  suscripcion_recordatorio_dias: number
  suscripcion_recordatorio_web: boolean
  suscripcion_recordatorio_whatsapp: boolean
  meta_alcanzada_activo: boolean
  meta_alcanzada_web: boolean
  meta_alcanzada_whatsapp: boolean
  saldo_cero_activo?: boolean
  saldo_cero_web: boolean
  saldo_cero_whatsapp: boolean
  gasto_inusual_activo: boolean
  gasto_inusual_web: boolean
  gasto_inusual_whatsapp: boolean
  resumen_semanal_activo: boolean
  resumen_semanal_web: boolean
  resumen_semanal_whatsapp: boolean
  inactividad_activo: boolean
  inactividad_dias: number
  inactividad_web: boolean
  inactividad_whatsapp: boolean
  resumen_ciclo_activo?: boolean
  resumen_ciclo_web?: boolean
  resumen_ciclo_whatsapp?: boolean
  proyeccion_negativa_activo?: boolean
  proyeccion_negativa_web?: boolean
  proyeccion_negativa_whatsapp?: boolean
  factura_vence_activo?: boolean
  resumen_impago_activo?: boolean
  reintegro_pendiente_activo?: boolean
  consejos_activo?: boolean
  whatsapp_hora_envio: number
  whatsapp_minuto_envio: number
  updated_at?: string | null
}


// ===== PRESIÓN FINANCIERA FUTURA =====

export interface DetalleTarjetaMes {
  tarjeta_id: string;
  tarjeta_nombre: string;
  total: number;
  moneda: 'ARS' | 'USD';
}

export interface MesPresionFutura {
  anio: number;
  mes: number;
  mes_label: string;
  total: {
    ars: number;
    usd: number;
  };
  tarjetas: DetalleTarjetaMes[];
}

export interface PresionFuturaData {
  meses: MesPresionFutura[];
  total_comprometido: {
    ars: number;
    usd: number;
  };
}

export interface GrupoCuotasResumen {
  id: string
  descripcion: string
  monto_total: number
  total_financiado: number
  cantidad_cuotas: number
  cantidad_pagadas: number
  cantidad_pendientes: number
  monto_cuota: number
  proximo_vencimiento: string | null
  vencimiento_adelanto?: string | null
  total_pagado: number
  total_pendiente: number
  moneda: 'ARS' | 'USD'
  tarjeta_nombre: string | null
  /** VG2: compra en cuotas sin tarjeta y la cuenta de la que salen las cuotas */
  sin_tarjeta?: boolean
  billetera_nombre?: string | null
  billetera_id?: string | null
  fecha_compra: string
  transaccion_padre_id: string
  tiene_interes: boolean
  tasa_interes: number | null
  tna?: number | null
  tea?: number | null
  cft_estimado?: number | null
  estado: 'activo' | 'cancelado' | 'completado'
  categoria_id?: string | null
  subcategoria_id?: string | null
  /** Presupuesto elegido a mano para la compra, o si queda afuera de todos */
  presupuesto_id?: string | null
  excluir_presupuestos?: boolean
  suscripcion_id?: string | null
  reintegro?: ReintegroInfo | null
  precio_contado?: number | null
  detalle_precio_contado?: string | null
}

export interface GrupoCuotasUpdate {
  monto_total_nuevo?: number | null
  descripcion?: string | null
  categoria_id?: string | null
  subcategoria_id?: string | null
  tarjeta_id?: string | null
  billetera_id?: string | null
  fecha_referencia?: string | null
  /** VD: compra sin tarjeta; día en que sale la próxima cuota (las siguientes, una por mes) */
  proxima_cuota?: string | null
  precio_contado?: number | null
  /** Van siempre juntos; sin mandarlos, el presupuesto no cambia */
  presupuesto_id?: string | null
  excluir_presupuestos?: boolean
}

export interface PlanCuotas {
  cantidad_cuotas: number
  monto_cuota: number
  total_financiado: number
  ultima_cuota: number
  recargo: number | null
  recargo_porcentaje: number | null
}

export interface SimularCuotasResponse {
  tasa_tna: number | null
  tna: number | null
  tea: number | null
  cft_estimado: number | null
  planes: PlanCuotas[]
}


// ===== PERFIL FINANCIERO =====

export interface PerfilAccionMeta {
  tipo: string
  texto_boton: string
  nombre: string
  monto: number
  moneda: 'ARS' | 'USD'
}

export interface PerfilFila {
  id: string
  titulo: string
  estado: 'bien' | 'atencion' | 'neutral'
  texto: string
  notas: string[]
  accion: PerfilAccionMeta | null
}

export interface PerfilResumen {
  mostrar: boolean
  moneda: 'ARS' | 'USD'
  titulo: string
  subtitulo: string | null
  resumen: string | null
  aviso: string | null
  filas: PerfilFila[]
  mostrar_modal_bienvenida: boolean
  valores?: Record<string, string>
}

export interface SubcategoriaGasto {
  subcategoria_id: string
  subcategoria_nombre: string
  gasto_actual_ciclo: {
    ars: number
    usd: number
  }
}

// ===== MEMORIA POR COMERCIO =====

export interface MemoriaSugerenciaResponse {
  clave: string | null
  memoria_id: string | null
  categoria_id: string | null
  subcategoria_id: string | null
}

export interface TransaccionAnteriorItem {
  id: string
  fecha: string
  monto: number
  moneda: string
  descripcion: string
  categoria_nombre: string
  subcategoria_nombre: string | null
}

export interface MemoriaComercioGuardarPayload {
  descripcion: string
  tipo: 'egreso' | 'ingreso'
  categoria_id: string
  subcategoria_id?: string | null
}

export interface MemoriaComercioGuardarResponse {
  memoria_id: string
  clave: string
  categoria_id: string
  subcategoria_id: string | null
  cantidad_anteriores: number
  anteriores: TransaccionAnteriorItem[]
}

export interface MemoriaComercioAplicarPayload {
  memoria_id: string
  transaccion_ids: string[]
}

export interface MemoriaComercioAplicarResponse {
  actualizadas: number
  omitidas: number
}

export interface MemoriaComercio {
  id: string
  usuario_id: string
  clave: string
  tipo: string
  categoria_id: string
  categoria_nombre: string
  subcategoria_id?: string | null
  subcategoria_nombre?: string | null
  fecha_creacion: string
  fecha_actualizacion: string
}

export * from './importacion'

export * from './patrones'
export * from './movimiento'

declare module './movimiento' {
  interface MovimientoItem {
    reintegro?: ReintegroInfo | null
    titulo?: string
    iconos?: string[]
  }
  interface MovimientosResponse {
    proximos?: MovimientoItem[]
    proximos_total?: number
  }
}

export * from './tools'

declare module './tools' {
  interface FinancialContext {
    usa_dolares?: boolean
  }
  interface CanAffordRequest {
    moneda?: 'ARS' | 'USD'
  }
  interface CanAffordResult {
    linea_cotizacion?: string | null
    linea_cuentas?: string | null
    linea_reintegro?: string | null
    linea_juntar?: string | null
    moneda?: 'ARS' | 'USD'
  }
}
