import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../../../../..')
const TAB_PATH = path.resolve(__dirname, 'TabNotificaciones.tsx')
const TYPES_PATH = path.join(ROOT, 'src/types/index.ts')

const CAMPOS_N4: Array<{ campo: string; ariaLabel: string }> = [
  {
    campo: 'cuota_vence_activo',
    ariaLabel: 'Activar recordatorio de vencimiento de tarjetas y cuotas',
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
})
