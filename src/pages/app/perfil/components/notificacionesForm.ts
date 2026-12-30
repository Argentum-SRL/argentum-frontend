import type { ConfiguracionNotificacion } from '@/types'

export interface NotificationFormState {
  cuota_vence_activo: boolean
  cuota_vence_anticipacion_dias: number
  cuota_vence_web: boolean
  cuota_vence_whatsapp: boolean
  presupuestos_activo: boolean
  presupuesto_umbral_1: number
  presupuesto_umbral_1_web: boolean
  presupuesto_umbral_1_whatsapp: boolean
  presupuesto_umbral_2_web: boolean
  presupuesto_umbral_2_whatsapp: boolean
  suscripcion_hoy_activo: boolean
  suscripcion_hoy_web: boolean
  suscripcion_hoy_whatsapp: boolean
  suscripcion_recordatorio_activo: boolean
  suscripcion_recordatorio_dias: number
  suscripcion_recordatorio_web: boolean
  suscripcion_recordatorio_whatsapp: boolean
  meta_alcanzada_activo: boolean
  meta_alcanzada_web: boolean
  meta_alcanzada_whatsapp: boolean
  saldo_cero_activo: boolean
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
  resumen_ciclo_activo: boolean
  resumen_ciclo_whatsapp: boolean
  proyeccion_negativa_activo: boolean
  factura_vence_activo: boolean
  resumen_impago_activo: boolean
  reintegro_pendiente_activo: boolean
  consejos_activo: boolean
  preguntas_cobro_activo: boolean
  whatsapp_hora_envio: number
  whatsapp_minuto_envio: number
}

export const ESTADO_NOTIFICACIONES_POR_DEFECTO: NotificationFormState = {
  cuota_vence_activo: true,
  cuota_vence_anticipacion_dias: 2,
  cuota_vence_web: true,
  cuota_vence_whatsapp: false,
  presupuestos_activo: true,
  presupuesto_umbral_1: 80,
  presupuesto_umbral_1_web: true,
  presupuesto_umbral_1_whatsapp: false,
  presupuesto_umbral_2_web: true,
  presupuesto_umbral_2_whatsapp: false,
  suscripcion_hoy_activo: true,
  suscripcion_hoy_web: true,
  suscripcion_hoy_whatsapp: false,
  suscripcion_recordatorio_activo: true,
  suscripcion_recordatorio_dias: 3,
  suscripcion_recordatorio_web: true,
  suscripcion_recordatorio_whatsapp: false,
  meta_alcanzada_activo: true,
  meta_alcanzada_web: true,
  meta_alcanzada_whatsapp: false,
  saldo_cero_activo: true,
  saldo_cero_web: true,
  saldo_cero_whatsapp: false,
  gasto_inusual_activo: true,
  gasto_inusual_web: true,
  gasto_inusual_whatsapp: false,
  resumen_semanal_activo: false,
  resumen_semanal_web: true,
  resumen_semanal_whatsapp: false,
  inactividad_activo: false,
  inactividad_dias: 7,
  inactividad_web: true,
  inactividad_whatsapp: false,
  resumen_ciclo_activo: true,
  resumen_ciclo_whatsapp: true,
  proyeccion_negativa_activo: true,
  factura_vence_activo: true,
  resumen_impago_activo: true,
  reintegro_pendiente_activo: true,
  consejos_activo: true,
  preguntas_cobro_activo: true,
  whatsapp_hora_envio: 9,
  whatsapp_minuto_envio: 0,
}

// Arma el pedido de guardado conservando los campos del servidor que no tienen interruptor visible.
export function armarPedidoNotificaciones(
  config: ConfiguracionNotificacion | null,
  cambios?: Partial<NotificationFormState>,
): NotificationFormState {
  if (!config) {
    return { ...ESTADO_NOTIFICACIONES_POR_DEFECTO, ...cambios }
  }
  const base: NotificationFormState = {
    cuota_vence_activo: Boolean(
      config.cuota_vence_activo ?? config.cuota_vence_web ?? true,
    ),
    cuota_vence_anticipacion_dias: config.cuota_vence_anticipacion_dias ?? 2,
    cuota_vence_web: Boolean(config.cuota_vence_web),
    cuota_vence_whatsapp: Boolean(config.cuota_vence_whatsapp),
    presupuestos_activo: Boolean(config.presupuestos_activo ?? true),
    presupuesto_umbral_1: config.presupuesto_umbral_1 ?? 80,
    presupuesto_umbral_1_web: Boolean(config.presupuesto_umbral_1_web),
    presupuesto_umbral_1_whatsapp: Boolean(config.presupuesto_umbral_1_whatsapp),
    presupuesto_umbral_2_web: Boolean(config.presupuesto_umbral_2_web),
    presupuesto_umbral_2_whatsapp: Boolean(config.presupuesto_umbral_2_whatsapp),
    suscripcion_hoy_activo: Boolean(config.suscripcion_hoy_activo ?? true),
    suscripcion_hoy_web: Boolean(config.suscripcion_hoy_web),
    suscripcion_hoy_whatsapp: Boolean(config.suscripcion_hoy_whatsapp),
    suscripcion_recordatorio_activo: Boolean(config.suscripcion_recordatorio_activo),
    suscripcion_recordatorio_dias: config.suscripcion_recordatorio_dias ?? 3,
    suscripcion_recordatorio_web: Boolean(config.suscripcion_recordatorio_web),
    suscripcion_recordatorio_whatsapp: Boolean(config.suscripcion_recordatorio_whatsapp),
    meta_alcanzada_activo: Boolean(config.meta_alcanzada_activo),
    meta_alcanzada_web: Boolean(config.meta_alcanzada_web),
    meta_alcanzada_whatsapp: Boolean(config.meta_alcanzada_whatsapp),
    saldo_cero_activo: Boolean(config.saldo_cero_activo ?? true),
    saldo_cero_web: Boolean(config.saldo_cero_web),
    saldo_cero_whatsapp: Boolean(config.saldo_cero_whatsapp),
    gasto_inusual_activo: Boolean(config.gasto_inusual_activo),
    gasto_inusual_web: Boolean(config.gasto_inusual_web),
    gasto_inusual_whatsapp: Boolean(config.gasto_inusual_whatsapp),
    resumen_semanal_activo: Boolean(config.resumen_semanal_activo),
    resumen_semanal_web: Boolean(config.resumen_semanal_web),
    resumen_semanal_whatsapp: Boolean(config.resumen_semanal_whatsapp),
    inactividad_activo: Boolean(config.inactividad_activo),
    inactividad_dias: config.inactividad_dias ?? 7,
    inactividad_web: Boolean(config.inactividad_web),
    inactividad_whatsapp: Boolean(config.inactividad_whatsapp),
    resumen_ciclo_activo: Boolean(config.resumen_ciclo_activo ?? true),
    resumen_ciclo_whatsapp: Boolean(config.resumen_ciclo_whatsapp ?? true),
    proyeccion_negativa_activo: Boolean(config.proyeccion_negativa_activo ?? true),
    factura_vence_activo: Boolean(config.factura_vence_activo ?? true),
    resumen_impago_activo: Boolean(config.resumen_impago_activo ?? true),
    reintegro_pendiente_activo: Boolean(config.reintegro_pendiente_activo ?? true),
    consejos_activo: Boolean(config.consejos_activo ?? true),
    preguntas_cobro_activo: Boolean(config.preguntas_cobro_activo ?? true),
    whatsapp_hora_envio: config.whatsapp_hora_envio ?? 9,
    whatsapp_minuto_envio: config.whatsapp_minuto_envio ?? 0,
  }
  return { ...base, ...cambios }
}
