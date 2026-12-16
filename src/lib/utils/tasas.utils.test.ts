import { describe, expect, it } from 'vitest'
import { camposNuevos } from '@/lib/utils/formCuenta.utils'
import {
  sinTasaAutomaticaDePlazoFijo,
  porcentajeTasa,
  preguntaRevisarTasa,
  textoDeTasa,
  textoDiasRendimiento,
  tasaVisible,
  textoTasaAutomatica,
  textoTasaManual,
  textoTasaPlazoFijo,
} from './tasas.utils'

describe('tasas.utils (VE)', () => {
  it('TU.1 porcentaje con coma y hasta 2 decimales', () => {
    expect(porcentajeTasa(18.25)).toBe('18,25%')
    expect(porcentajeTasa(30)).toBe('30%')
    expect(porcentajeTasa(18.251)).toBe('18,25%')
    expect(textoDeTasa(18.251)).toBe('18,25')
    expect(textoDeTasa(20)).toBe('20')
  })

  it('TU.2 tasa automática: hoy o el día del dato', () => {
    expect(textoTasaAutomatica('2026-12-10', '2026-12-10')).toBe(
      'Tasa automática · actualizada hoy'
    )
    expect(textoTasaAutomatica(null, '2026-12-10')).toBe('Tasa automática · actualizada hoy')
    expect(textoTasaAutomatica('2026-12-05', '2026-12-10')).toMatch(
      /^Tasa automática · actualizada el 05\/12/
    )
  })

  it('TU.3 tasa manual, pregunta y plazo fijo', () => {
    expect(textoTasaManual('2026-11-03')).toMatch(/^Tasa que cargaste el 03\/11/)
    expect(textoTasaManual(null)).toBe('Tasa que cargaste vos.')
    expect(preguntaRevisarTasa(30)).toBe('¿Sigue siendo 30% por año?')
    expect(textoTasaPlazoFijo('Galicia', 18.25)).toBe('Tasa de hoy en Galicia: 18,25% por año.')
  })

  it('TU.4 tasa visible: manual, automática vigente o ninguna', () => {
    expect(tasaVisible({ tna: 30, es_efectivo: false }, null)).toBe(30)
    expect(tasaVisible({ tna: null, es_efectivo: false }, { tna: 27, tiene_tna: true })).toBe(27)
    expect(tasaVisible({ tna: null, es_efectivo: false }, { tna: 27, tiene_tna: false })).toBe(null)
    expect(tasaVisible({ tna: null, es_efectivo: true }, { tna: 27, tiene_tna: true })).toBe(null)
  })

  it('TU.5 la tasa del banco escrita sola se va si deja de ser plazo fijo tradicional', () => {
    const pf = { ...camposNuevos('2026-12-10'), tipo: 'inversion' as const, plazoFijo: true }
    const conAuto = { ...pf, tasa: '18,25' }
    expect(sinTasaAutomaticaDePlazoFijo(conAuto, 'ARS', '18,25').tasa).toBe('18,25')
    const sinPf = { ...conAuto, plazoFijo: false }
    expect(sinTasaAutomaticaDePlazoFijo(sinPf, 'ARS', '18,25').tasa).toBe('')
    expect(
      sinTasaAutomaticaDePlazoFijo({ ...conAuto, pfModalidad: 'uva' }, 'ARS', '18,25').tasa
    ).toBe('')
    expect(sinTasaAutomaticaDePlazoFijo(conAuto, 'USD', '18,25').tasa).toBe('')
    const propia = { ...pf, plazoFijo: false, tasa: '30' }
    expect(sinTasaAutomaticaDePlazoFijo(propia, 'ARS', '18,25').tasa).toBe('30')
    expect(sinTasaAutomaticaDePlazoFijo(sinPf, 'ARS', null).tasa).toBe('18,25')
  })

  it('TU.6 lo ganado se muestra como estimado (VF)', () => {
    expect(textoDiasRendimiento(12)).toBe('estimado en 12 días')
    expect(textoDiasRendimiento(1)).toBe('estimado en 1 día')
    expect(textoDiasRendimiento(0)).toBe('estimado en 0 días')
    expect(textoDiasRendimiento(undefined)).toBe('calculando...')
  })
})
