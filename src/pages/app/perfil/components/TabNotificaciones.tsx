import React, { useRef, useState, useMemo } from 'react'
import {
  Bell,
  CreditCard,
  Activity,
  MessageSquare,
  Save,
  Minus,
  Plus,
} from '@/components/ui/icons'
import { useNotificaciones } from '@/hooks/useNotificaciones'
import { useSonidoAvisos } from '@/hooks/useSonidoAvisos'
import { useViewport } from '@/hooks/useViewport'
import type { ConfiguracionNotificacion } from '@/types'
import {
  TimeInput,
  Button,
  Collapsible,
  IconButton,
  Switch as UiSwitch,
  PerfilNotificacionesSkeleton,
} from '@/components/ui'
import { sileo } from 'sileo'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import fieldStyles from '@/components/ui/Field/Field.module.css'
import perfilStyles from '../PerfilPage.module.css'
import localStyles from './TabNotificaciones.module.css'
import { armarPedidoNotificaciones } from './notificacionesForm'

const defaultNotificationFormState = {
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

type NotificationFormState = typeof defaultNotificationFormState

const buildInitialState = (config: ConfiguracionNotificacion | null): NotificationFormState => {
  if (!config) return defaultNotificationFormState
  return {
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
}

interface StepperProps {
  value: number
  onChange: (val: number) => void
  min: number
  max: number
  step?: number
  formatLabel: (val: number) => string
  ariaLabel: string
}

const Stepper: React.FC<StepperProps> = ({
  value,
  onChange,
  min,
  max,
  step = 1,
  formatLabel,
  ariaLabel,
}) => {
  return (
    <div className={localStyles.stepper} role="group" aria-label={ariaLabel}>
      <IconButton
        variant="ghost"
        size="sm"
        onClick={() => onChange(Math.max(min, value - step))}
        disabled={value <= min}
        aria-label={`Disminuir ${ariaLabel}`}
      >
        <Minus size={14} aria-hidden="true" />
      </IconButton>
      <span className={localStyles.stepperValue}>{formatLabel(value)}</span>
      <IconButton
        variant="ghost"
        size="sm"
        onClick={() => onChange(Math.min(max, value + step))}
        disabled={value >= max}
        aria-label={`Aumentar ${ariaLabel}`}
      >
        <Plus size={14} aria-hidden="true" />
      </IconButton>
    </div>
  )
}

interface SwitchProps {
  checked: boolean
  onChange: () => void
  ariaLabel: string
  disabled?: boolean
}

const Switch: React.FC<SwitchProps> = ({ checked, onChange, ariaLabel, disabled = false }) => (
  <UiSwitch
    checked={checked}
    onChange={() => onChange()}
    disabled={disabled}
    aria-label={ariaLabel}
  />
)

interface NotificacionesFormProps {
  initialConfig: ConfiguracionNotificacion | null
  onSave: (config: NotificationFormState) => Promise<void>
}

const NotificacionesForm: React.FC<NotificacionesFormProps> = ({ initialConfig, onSave }) => {
  const { esCelular } = useViewport()
  const [form, setForm] = useState<NotificationFormState>(() => buildInitialState(initialConfig))
  const [isSaving, setIsSaving] = useState(false)
  const { activo: sonidoActivo, cambiarActivo: cambiarSonidoActivo } = useSonidoAvisos()

  const isDirty = useMemo(() => {
    const initial = buildInitialState(initialConfig)
    return (Object.keys(form) as (keyof NotificationFormState)[]).some(
      (key) => form[key] !== initial[key]
    )
  }, [form, initialConfig])

  const handleToggle = (field: keyof NotificationFormState) => {
    setForm((prev) => ({ ...prev, [field]: !prev[field] }))
  }

  const handleNumber = (field: keyof NotificationFormState, val: number, min: number, max: number) => {
    const safe = Math.max(min, Math.min(max, isNaN(val) ? min : val))
    setForm((prev) => ({ ...prev, [field]: safe }))
  }

  const handleTimeChange = (timeStr: string) => {
    if (!timeStr) return
    const [h, m] = timeStr.split(':').map((v) => parseInt(v, 10))
    if (!isNaN(h) && !isNaN(m)) {
      setForm((prev) => ({
        ...prev,
        whatsapp_hora_envio: Math.max(0, Math.min(23, h)),
        whatsapp_minuto_envio: Math.max(0, Math.min(59, m)),
      }))
    }
  }

  const formatTime = (h: number, m: number) => {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
  }

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const formRef = useRef<HTMLFormElement>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isDirty || isSaving) return

    setFieldErrors({})
    setIsSaving(true)
    try {
      await onSave(form)
      sileo.success({ title: 'Preferencias de notificaciones guardadas.' })
    } catch (err: unknown) {
      console.error(err)
      const campos = erroresPorCampo(err)
      if (Object.keys(campos).length > 0) {
        setFieldErrors(campos)
        enfocarPrimerError(formRef.current, Object.keys(campos))
      } else {
        sileo.error({
          title: 'No se pudieron guardar los cambios. Probá de nuevo.',
        })
      }
    } finally {
      setIsSaving(false)
    }
  }

  const notifFieldError = Object.values(fieldErrors).find(Boolean) || null

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className={localStyles.tabContainer}
    >
      <div className={localStyles.tabForm}>
        {notifFieldError && (
          <p id="notif-field-error" className={fieldStyles.error} role="alert">
            {notifFieldError}
          </p>
        )}
        {/* ── Banner Informativo: Canales Web y WhatsApp ──────────────────── */}
        <div className={localStyles.noticeCard}>
          <div className={localStyles.noticeIconBox}>
            <Bell size={18} />
          </div>
          <div className={localStyles.noticeContent}>
            <h4 className={localStyles.noticeTitle}>
              Alertas en la app y WhatsApp
            </h4>
            <p className={localStyles.noticeDescription}>
              Avisos y alertas en la app web. Resumen mensual al corte de ciclo por WhatsApp.
            </p>
          </div>
        </div>

        {/* ── Sonido en este dispositivo (Ancho Completo) ─────────────────── */}
        <section className={perfilStyles.sectionCard}>
          <div className={perfilStyles.sectionHeader}>
            <div className={perfilStyles.sectionIconWrap} style={{ color: 'var(--info)' }}>
              <Bell size={18} />
            </div>
            <div className={perfilStyles.sectionHeaderText}>
              <h3>Sonido</h3>
            </div>
          </div>

          <div className={localStyles.cardStack}>
            <div className={localStyles.settingRow}>
              <div className={localStyles.settingRowHeader}>
                <div className={localStyles.settingInfo}>
                  <div className={localStyles.settingLabelGroup}>
                    <span className={localStyles.settingLabel}>Sonido de los avisos</span>
                  </div>
                  <span className={localStyles.settingSubtitle}>
                    {esCelular
                      ? 'Suena con avisos nuevos o sin leer.'
                      : 'Suena una campanita cuando llega un aviso o cuando entrás con avisos sin leer.'}
                  </span>
                </div>
                <div className={localStyles.settingActions}>
                  <Switch
                    checked={sonidoActivo}
                    onChange={() => cambiarSonidoActivo(!sonidoActivo)}
                    ariaLabel="Sonido de los avisos"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Grid Principal Superior (2 Columnas Desktop, 1 Mobile) ───────── */}
        <div className={localStyles.mainGrid}>
          {/* Columna 1: Pagos y Presupuestos */}
          <section className={perfilStyles.sectionCard}>
            <div className={perfilStyles.sectionHeader}>
              <div className={perfilStyles.sectionIconWrap} style={{ color: 'var(--info)' }}>
                <CreditCard size={18} />
              </div>
              <div className={perfilStyles.sectionHeaderText}>
                <h3>Pagos y compromisos</h3>
              </div>
            </div>

            <div className={localStyles.cardStack}>
              {/* Row 1: Recordatorios de todo lo que vence (7.1 T5) */}
              <div className={localStyles.settingRow}>
                <div className={localStyles.settingRowHeader}>
                  <div className={localStyles.settingInfo}>
                    <div className={localStyles.settingLabelGroup}>
                      <span className={localStyles.settingLabel}>Recordatorios de lo que vence</span>
                    </div>
                    <span className={localStyles.settingSubtitle}>
                      Tarjetas, cuotas, préstamos y lo que quedaron en devolverte: unos días
                      antes y el mismo día.
                    </span>
                  </div>
                  <div className={localStyles.settingActions}>
                    <Switch
                      checked={form.cuota_vence_activo}
                      onChange={() => handleToggle('cuota_vence_activo')}
                      ariaLabel="Activar recordatorios de lo que vence"
                    />
                  </div>
                </div>

                <Collapsible open={form.cuota_vence_activo}>
                  <div className={localStyles.subPanel}>
                    <span className={localStyles.subLabel}>Anticipación</span>
                    <Stepper
                      value={form.cuota_vence_anticipacion_dias}
                      onChange={(val) => handleNumber('cuota_vence_anticipacion_dias', val, 1, 30)}
                      min={1}
                      max={30}
                      formatLabel={(val) => `${val} ${val === 1 ? 'día antes' : 'días antes'}`}
                      ariaLabel="Anticipación de los recordatorios"
                    />
                  </div>
                </Collapsible>
              </div>

              {/* Row 2: Avisos de presupuestos */}
              <div className={localStyles.settingRow}>
                <div className={localStyles.settingRowHeader}>
                  <div className={localStyles.settingInfo}>
                    <div className={localStyles.settingLabelGroup}>
                      <span className={localStyles.settingLabel}>Avisos de presupuestos</span>
                    </div>
                    <span className={localStyles.settingSubtitle}>
                      Te avisamos cuando un presupuesto llega a sus porcentajes.
                    </span>
                  </div>
                  <div className={localStyles.settingActions}>
                    <Switch
                      checked={form.presupuestos_activo}
                      onChange={() => handleToggle('presupuestos_activo')}
                      ariaLabel="Activar avisos de presupuestos"
                    />
                  </div>
                </div>

                <Collapsible open={form.presupuestos_activo}>
                  <div className={localStyles.subPanel}>
                    <span className={localStyles.subLabel}>
                      En presupuestos nuevos, avisar al
                    </span>
                    <Stepper
                      value={form.presupuesto_umbral_1}
                      onChange={(val) => handleNumber('presupuesto_umbral_1', val, 50, 95)}
                      min={50}
                      max={95}
                      step={5}
                      formatLabel={(val) => `${val}%`}
                      ariaLabel="Porcentaje de umbral de presupuesto"
                    />
                  </div>
                </Collapsible>
              </div>

              {/* Row 3: Suscripciones y Recurrentes */}
              <div className={localStyles.settingRow}>
                <div className={localStyles.settingRowHeader}>
                  <div className={localStyles.settingInfo}>
                    <div className={localStyles.settingLabelGroup}>
                      <span className={localStyles.settingLabel}>Suscripciones y servicios</span>
                    </div>
                    <span className={localStyles.settingSubtitle}>
                      Aviso previo a la renovación de suscripciones y débitos.
                    </span>
                  </div>
                  <div className={localStyles.settingActions}>
                    <Switch
                      checked={form.suscripcion_recordatorio_activo}
                      onChange={() => handleToggle('suscripcion_recordatorio_activo')}
                      ariaLabel="Activar aviso anticipado de suscripciones"
                    />
                  </div>
                </div>

                <Collapsible open={form.suscripcion_recordatorio_activo}>
                  <div className={localStyles.subPanel}>
                    <span className={localStyles.subLabel}>Anticipación</span>
                    <Stepper
                      value={form.suscripcion_recordatorio_dias}
                      onChange={(val) => handleNumber('suscripcion_recordatorio_dias', val, 1, 14)}
                      min={1}
                      max={14}
                      formatLabel={(val) => `${val} ${val === 1 ? 'día antes' : 'días antes'}`}
                      ariaLabel="Anticipación de recordatorio de suscripción"
                    />
                  </div>
                </Collapsible>
              </div>

              {/* Row 4: Cobro de una suscripción */}
              <div className={localStyles.settingRow}>
                <div className={localStyles.settingRowHeader}>
                  <div className={localStyles.settingInfo}>
                    <div className={localStyles.settingLabelGroup}>
                      <span className={localStyles.settingLabel}>Cobro de una suscripción</span>
                    </div>
                    <span className={localStyles.settingSubtitle}>
                      Te avisa el día que se anota sola una de tus suscripciones.
                    </span>
                  </div>
                  <div className={localStyles.settingActions}>
                    <Switch
                      checked={form.suscripcion_hoy_activo}
                      onChange={() => handleToggle('suscripcion_hoy_activo')}
                      ariaLabel="Activar cobro de una suscripción"
                    />
                  </div>
                </div>
              </div>

              {/* Row 5: Facturas por vencer */}
              <div className={localStyles.settingRow}>
                <div className={localStyles.settingRowHeader}>
                  <div className={localStyles.settingInfo}>
                    <div className={localStyles.settingLabelGroup}>
                      <span className={localStyles.settingLabel}>Facturas por vencer</span>
                    </div>
                    <span className={localStyles.settingSubtitle}>
                      Te recuerda las facturas que están por vencer.
                    </span>
                  </div>
                  <div className={localStyles.settingActions}>
                    <Switch
                      checked={form.factura_vence_activo}
                      onChange={() => handleToggle('factura_vence_activo')}
                      ariaLabel="Activar facturas por vencer"
                    />
                  </div>
                </div>
              </div>

              {/* Row 6: Resumen de tarjeta sin pagar */}
              <div className={localStyles.settingRow}>
                <div className={localStyles.settingRowHeader}>
                  <div className={localStyles.settingInfo}>
                    <div className={localStyles.settingLabelGroup}>
                      <span className={localStyles.settingLabel}>
                        Resumen de tarjeta sin pagar
                      </span>
                    </div>
                    <span className={localStyles.settingSubtitle}>
                      Te recuerda si pasó el vencimiento y no anotaste el pago.
                    </span>
                  </div>
                  <div className={localStyles.settingActions}>
                    <Switch
                      checked={form.resumen_impago_activo}
                      onChange={() => handleToggle('resumen_impago_activo')}
                      ariaLabel="Activar resumen de tarjeta sin pagar"
                    />
                  </div>
                </div>
              </div>

              {/* Row 7: Reintegros pendientes */}
              <div className={localStyles.settingRow}>
                <div className={localStyles.settingRowHeader}>
                  <div className={localStyles.settingInfo}>
                    <div className={localStyles.settingLabelGroup}>
                      <span className={localStyles.settingLabel}>Reintegros pendientes</span>
                    </div>
                    <span className={localStyles.settingSubtitle}>
                      Te recuerda los reintegros que todavía no te devolvieron.
                    </span>
                  </div>
                  <div className={localStyles.settingActions}>
                    <Switch
                      checked={form.reintegro_pendiente_activo}
                      onChange={() => handleToggle('reintegro_pendiente_activo')}
                      ariaLabel="Activar reintegros pendientes"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Columna 2: Hábitos y Monitoreo */}
          <section className={perfilStyles.sectionCard}>
            <div className={perfilStyles.sectionHeader}>
              <div className={perfilStyles.sectionIconWrap} style={{ color: 'var(--success)' }}>
                <Activity size={18} />
              </div>
              <div className={perfilStyles.sectionHeaderText}>
                <h3>Monitoreo y hábitos</h3>
              </div>
            </div>

            <div className={localStyles.cardStack}>
              {/* Row 1: Metas de Ahorro Alcanzadas */}
              <div className={localStyles.settingRow}>
                <div className={localStyles.settingRowHeader}>
                  <div className={localStyles.settingInfo}>
                    <div className={localStyles.settingLabelGroup}>
                      <span className={localStyles.settingLabel}>Metas de ahorro cumplidas</span>
                    </div>
                    <span className={localStyles.settingSubtitle}>
                      Aviso al completar el 100% de una meta fijada.
                    </span>
                  </div>
                  <div className={localStyles.settingActions}>
                    <Switch
                      checked={form.meta_alcanzada_activo}
                      onChange={() => handleToggle('meta_alcanzada_activo')}
                      ariaLabel="Activar festejo de meta cumplida"
                    />
                  </div>
                </div>
              </div>

              {/* Row 2: Recordatorio por Inactividad */}
              <div className={localStyles.settingRow}>
                <div className={localStyles.settingRowHeader}>
                  <div className={localStyles.settingInfo}>
                    <div className={localStyles.settingLabelGroup}>
                      <span className={localStyles.settingLabel}>Recordatorio por inactividad</span>
                    </div>
                    <span className={localStyles.settingSubtitle}>
                      Aviso si pasás varios días sin registrar gastos.
                    </span>
                  </div>
                  <div className={localStyles.settingActions}>
                    <Switch
                      checked={form.inactividad_activo}
                      onChange={() => handleToggle('inactividad_activo')}
                      ariaLabel="Activar recordatorio de inactividad"
                    />
                  </div>
                </div>

                <Collapsible open={form.inactividad_activo}>
                  <div className={localStyles.subPanel}>
                    <span className={localStyles.subLabel}>Inactividad</span>
                    <Stepper
                      value={form.inactividad_dias}
                      onChange={(val) => handleNumber('inactividad_dias', val, 3, 30)}
                      min={3}
                      max={30}
                      formatLabel={(val) => `Tras ${val} días`}
                      ariaLabel="Días de inactividad antes del recordatorio"
                    />
                  </div>
                </Collapsible>
              </div>

              {/* Row 4: Resumen Financiero Semanal */}
              <div className={localStyles.settingRow}>
                <div className={localStyles.settingRowHeader}>
                  <div className={localStyles.settingInfo}>
                    <div className={localStyles.settingLabelGroup}>
                      <span className={localStyles.settingLabel}>Resumen semanal</span>
                    </div>
                    <span className={localStyles.settingSubtitle}>
                      Balance semanal de consumos y ahorros en la app.
                    </span>
                  </div>
                  <div className={localStyles.settingActions}>
                    <Switch
                      checked={form.resumen_semanal_activo}
                      onChange={() => handleToggle('resumen_semanal_activo')}
                      ariaLabel="Activar resumen semanal en la app web"
                    />
                  </div>
                </div>
              </div>

              {/* Row 5: Aviso de fin de mes */}
              <div className={localStyles.settingRow}>
                <div className={localStyles.settingRowHeader}>
                  <div className={localStyles.settingInfo}>
                    <div className={localStyles.settingLabelGroup}>
                      <span className={localStyles.settingLabel}>Aviso de fin de mes</span>
                    </div>
                    <span className={localStyles.settingSubtitle}>
                      Te avisa si con lo que tenés y lo que te falta pagar no llegás al próximo
                      cobro.
                    </span>
                  </div>
                  <div className={localStyles.settingActions}>
                    <Switch
                      checked={form.proyeccion_negativa_activo}
                      onChange={() => handleToggle('proyeccion_negativa_activo')}
                      ariaLabel="Activar aviso de fin de mes"
                    />
                  </div>
                </div>
              </div>

              {/* Row 6: Cuenta en cero */}
              <div className={localStyles.settingRow}>
                <div className={localStyles.settingRowHeader}>
                  <div className={localStyles.settingInfo}>
                    <div className={localStyles.settingLabelGroup}>
                      <span className={localStyles.settingLabel}>Cuenta en cero</span>
                    </div>
                    <span className={localStyles.settingSubtitle}>
                      Te avisa cuando una de tus cuentas se queda sin plata.
                    </span>
                  </div>
                  <div className={localStyles.settingActions}>
                    <Switch
                      checked={form.saldo_cero_activo}
                      onChange={() => handleToggle('saldo_cero_activo')}
                      ariaLabel="Activar cuenta en cero"
                    />
                  </div>
                </div>
              </div>

              {/* Row 7: Consejos en el Inicio */}
              <div className={localStyles.settingRow}>
                <div className={localStyles.settingRowHeader}>
                  <div className={localStyles.settingInfo}>
                    <div className={localStyles.settingLabelGroup}>
                      <span className={localStyles.settingLabel}>Consejos en el Inicio</span>
                    </div>
                    <span className={localStyles.settingSubtitle}>
                      Muestra un consejo para vos en el Inicio, como mucho dos por semana.
                    </span>
                  </div>
                  <div className={localStyles.settingActions}>
                    <Switch
                      checked={form.consejos_activo}
                      onChange={() => handleToggle('consejos_activo')}
                      ariaLabel="Activar consejos en el Inicio"
                    />
                  </div>
                </div>
              </div>

              {/* Row 8: Preguntarme por mis cobros */}
              <div className={localStyles.settingRow}>
                <div className={localStyles.settingRowHeader}>
                  <div className={localStyles.settingInfo}>
                    <div className={localStyles.settingLabelGroup}>
                      <span className={localStyles.settingLabel}>Preguntarme por mis cobros</span>
                    </div>
                    <span className={localStyles.settingSubtitle}>
                      ¿Ya cobraste? Te lo pregunto una sola vez por cobro.
                    </span>
                  </div>
                  <div className={localStyles.settingActions}>
                    <Switch
                      checked={form.preguntas_cobro_activo}
                      onChange={() => handleToggle('preguntas_cobro_activo')}
                      ariaLabel="Activar preguntas sobre mis cobros"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* ── Card 3: Reporte Mensual y Alertas de WhatsApp (Ancho Completo) ── */}
        <section className={`${perfilStyles.sectionCard} ${localStyles.bottomSection}`}>
          <div className={perfilStyles.sectionHeader}>
            <div className={perfilStyles.sectionIconWrap} style={{ color: 'var(--success)' }}>
              <MessageSquare size={18} />
            </div>
            <div className={perfilStyles.sectionHeaderText}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h3 style={{ margin: 0 }}>Reporte mensual por WhatsApp</h3>
                <span className={localStyles.badgeHighlight}>Canal exclusivo</span>
              </div>
            </div>
          </div>

          <div className={localStyles.cardStack}>
            {/* Row 1: Resumen mensual al cierre de ciclo */}
            <div className={localStyles.settingRow}>
              <div className={localStyles.settingRowHeader}>
                <div className={localStyles.settingInfo}>
                  <div className={localStyles.settingLabelGroup}>
                    <span className={localStyles.settingLabel}>Resumen de cierre de ciclo</span>
                  </div>
                  <span className={localStyles.settingSubtitle}>
                    Balance mensual enviado a WhatsApp el día de corte.
                  </span>
                </div>
                <div className={localStyles.settingActions}>
                  <Switch
                    checked={form.resumen_ciclo_activo}
                    onChange={() => handleToggle('resumen_ciclo_activo')}
                    ariaLabel="Activar resumen de cierre de ciclo por WhatsApp"
                  />
                </div>
              </div>
            </div>

            {/* Row 2: Horario de entrega de WhatsApp */}
            <div className={localStyles.settingRow}>
              <div className={localStyles.timeScheduleBody}>
                <div className={localStyles.settingInfo}>
                  <div className={localStyles.settingLabelGroup}>
                    <span className={localStyles.settingLabel}>Horario de entrega</span>
                  </div>
                  <span className={localStyles.settingSubtitle}>
                    Hora en que se enviará el resumen a tu chat.
                  </span>
                </div>
                <div className={localStyles.timeInputWrapper}>
                  <TimeInput
                    value={formatTime(form.whatsapp_hora_envio, form.whatsapp_minuto_envio)}
                    onChange={handleTimeChange}
                    ariaLabel="Horario de entrega por WhatsApp"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── BARRA UNIFICADA DE GUARDADO ─────────────────────────────────── */}
        <div className={localStyles.unifiedActionBar}>
          <div className={localStyles.dirtyStatusText}>
            {isDirty ? (
              <>
                <span className={localStyles.dirtyDotAmber} />
                <span>Cambios pendientes</span>
              </>
            ) : (
              <span>Preferencias al día</span>
            )}
          </div>

          <Button
            type="submit"
            variant={isDirty ? 'primary' : 'secondary'}
            size="sm"
            shape="pill"
            disabled={!isDirty}
            loading={isSaving}
            leftIcon={<Save size={15} />}
          >
            Guardar cambios
          </Button>
        </div>
      </div>
    </form>
  )
}

export const TabNotificaciones: React.FC = () => {
  const { config, updateConfig, isLoading } = useNotificaciones()

  const handleSave = async (formValues: NotificationFormState) => {
    await updateConfig(armarPedidoNotificaciones(config, formValues))
  }

  if (isLoading && !config) {
    return <PerfilNotificacionesSkeleton />
  }

  return (
    <NotificacionesForm
      key={config ? 'loaded' : 'loading'}
      initialConfig={config}
      onSave={handleSave}
    />
  )
}
