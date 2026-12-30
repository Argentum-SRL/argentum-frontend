import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ConfiguracionNotificacion } from '@/types'
import { armarPedidoNotificaciones } from './notificacionesForm'

const ROOT = path.resolve(__dirname, '../../../../..')
const TAB_PATH = path.resolve(__dirname, 'TabNotificaciones.tsx')
const TYPES_PATH = path.join(ROOT, 'src/types/index.ts')

const CAMPOS_N4: Array<{ campo: string; ariaLabel: string }> = [
  {
    campo: 'cuota_vence_activo',
    ariaLabel: 'Activar recordatorios de lo que vence',
  },
  {
    campo: 'presupuestos_activo',
    ariaLabel: 'Activar avisos de presupuestos',
  },
  {
    campo: 'proyeccion_negativa_activo',
    ariaLabel: 'Activar aviso de fin de mes',
  },
  {
    campo: 'saldo_cero_activo',
    ariaLabel: 'Activar cuenta en cero',
  },
  {
    campo: 'suscripcion_hoy_activo',
    ariaLabel: 'Activar cobro de una suscripción',
  },
  {
    campo: 'factura_vence_activo',
    ariaLabel: 'Activar facturas por vencer',
  },
  {
    campo: 'resumen_impago_activo',
    ariaLabel: 'Activar resumen de tarjeta sin pagar',
  },
  {
    campo: 'reintegro_pendiente_activo',
    ariaLabel: 'Activar reintegros pendientes',
  },
  {
    campo: 'consejos_activo',
    ariaLabel: 'Activar consejos en el Inicio',
  },
  {
    campo: 'preguntas_cobro_activo',
    ariaLabel: 'Activar preguntas sobre mis cobros',
  },
]

describe('TabNotificaciones — avisos apagables (N4)', () => {
  it('NT.1: hay un Switch por cada uno de los 7 campos de N4 con su ariaLabel exacto', () => {
    const src = fs.readFileSync(TAB_PATH, 'utf-8')
    const switches = src.match(/<Switch[\s\S]*?\/>/g) ?? []

    for (const { campo, ariaLabel } of CAMPOS_N4) {
      const encontrado = switches.some(
        (bloque) =>
          bloque.includes(`checked={form.${campo}}`) &&
          bloque.includes(`handleToggle('${campo}')`) &&
          bloque.includes(`ariaLabel="${ariaLabel}"`),
      )
      expect(
        encontrado,
        `Falta Switch para ${campo} con ariaLabel "${ariaLabel}"`,
      ).toBe(true)
    }
    expect(src).not.toContain('presupuesto_umbral_1_activo')
  })

  it('NT.2: los 7 campos están en el tipo de configuración y en el armado del payload', () => {
    const srcTab = fs.readFileSync(TAB_PATH, 'utf-8')
    const srcTypes = fs.readFileSync(TYPES_PATH, 'utf-8')

    const matchTipo = srcTypes.match(
      /export interface ConfiguracionNotificacion\s*\{[\s\S]*?\n\}/,
    )
    expect(matchTipo, 'Debe existir ConfiguracionNotificacion en types/index.ts').not.toBeNull()
    const bloqueTipo = matchTipo![0]

    const matchDefault = srcTab.match(
      /const defaultNotificationFormState\s*=\s*\{[\s\S]*?\n\}/,
    )
    expect(matchDefault).not.toBeNull()
    const bloqueDefault = matchDefault![0]

    const matchInitial = srcTab.match(
      /const buildInitialState[\s\S]*?\n\}/,
    )
    expect(matchInitial).not.toBeNull()
    const bloqueInitial = matchInitial![0]

    for (const { campo } of CAMPOS_N4) {
      expect(bloqueTipo, `${campo} en ConfiguracionNotificacion`).toContain(campo)
      expect(bloqueDefault, `${campo} en defaultNotificationFormState`).toContain(`${campo}: true`)
      expect(bloqueInitial, `${campo} en buildInitialState`).toContain(`config.${campo}`)
    }
  })

  it('NT.3: los recordatorios salen 2 días antes si la persona no eligió (7.1 T5), y se respeta lo elegido', () => {
    expect(armarPedidoNotificaciones(null).cuota_vence_anticipacion_dias).toBe(2)
    expect(
      armarPedidoNotificaciones({ cuota_vence_anticipacion_dias: 5 } as ConfiguracionNotificacion)
        .cuota_vence_anticipacion_dias
    ).toBe(5)
    const src = fs.readFileSync(TAB_PATH, 'utf-8')
    expect(src).toContain('cuota_vence_anticipacion_dias: 2,')
    expect(src).toContain('cuota_vence_anticipacion_dias ?? 2')
    expect(src).toContain('Recordatorios de lo que vence')
    expect(src).not.toContain('Vencimiento de tarjetas y cuotas')
  })

  it('GI.1: no muestra Gastos fuera de lo común ni su toggle', () => {
    const src = fs.readFileSync(TAB_PATH, 'utf-8')
    expect(src).not.toContain('Gastos fuera de lo común')
    expect(src).not.toContain("handleToggle('gasto_inusual_activo')")
  })

  it('GI.2: al guardar sin tocar nada conserva gasto_inusual_activo del servidor', () => {
    const base: ConfiguracionNotificacion = {
      id: 'cfg-1',
      usuario_id: 'usr-1',
      cuota_vence_activo: true,
      cuota_vence_anticipacion_dias: 3,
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
      gasto_inusual_activo: false,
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
      whatsapp_hora_envio: 9,
      whatsapp_minuto_envio: 0,
    }
    const conFalse = armarPedidoNotificaciones({ ...base, gasto_inusual_activo: false })
    const conTrue = armarPedidoNotificaciones({ ...base, gasto_inusual_activo: true })
    expect(conFalse.gasto_inusual_activo).toBe(false)
    expect(conTrue.gasto_inusual_activo).toBe(true)
  })
})
