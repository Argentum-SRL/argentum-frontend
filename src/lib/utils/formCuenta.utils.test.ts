import { describe, expect, it } from 'vitest'
import type { Billetera } from '@/types'
import {
  camposNuevos,
  datosDeCuenta,
  datosEditados,
  erroresDeCuenta,
  nombrePorDefecto,
  tasaIngresada,
} from './formCuenta.utils'

const hoy = '2026-12-08'
const nuevos = () => camposNuevos(hoy)
const plazo = () => ({
  ...nuevos(),
  tipo: 'inversion' as const,
  plazoFijo: true,
  pfMonto: 500000,
  pfVence: '2027-01-07',
  tasa: '32,5',
})

describe('formulario de cuenta', () => {
  it('la tasa acepta coma y vacío es null', () => {
    expect(tasaIngresada('32,5')).toBe(32.5)
    expect(tasaIngresada('  ')).toBeNull()
    expect(tasaIngresada('abc')).toBeNull()
  })

  it('un apartado exige elegir para qué es', () => {
    expect(erroresDeCuenta({ ...nuevos(), tipo: 'apartado' }, hoy)).toEqual({
      proposito: 'Elegí para qué es.',
    })
  })

  it('plazo fijo completo no tiene errores', () => {
    expect(erroresDeCuenta(plazo(), hoy)).toEqual({})
  })

  it('plazo fijo sin monto, sin tasa y que vence antes de empezar', () => {
    const mal = { ...plazo(), pfMonto: 0, tasa: '', pfVence: hoy }
    expect(erroresDeCuenta(mal, hoy)).toEqual({
      pfMonto: 'Ingresá un monto mayor a 0.',
      tasa: 'Ingresá cuánto rinde por año.',
      pfVence: 'Tiene que vencer después de la fecha de inicio.',
    })
  })

  it('el propósito solo viaja en apartados', () => {
    const c = { ...nuevos(), tipo: 'inversion' as const, proposito: 'ahorro' as const }
    expect(datosDeCuenta(c, 'ARS')).toEqual({
      tipo_cuenta: 'inversion',
      proposito_apartado: null,
    })
  })

  it('en dólares el plazo fijo nunca es UVA', () => {
    const c = { ...plazo(), pfModalidad: 'uva' as const }
    expect(datosDeCuenta(c, 'USD').pf_modalidad).toBe('tradicional')
    expect(datosDeCuenta(c, 'ARS').pf_modalidad).toBe('uva')
  })

  it('al dejar de ser plazo fijo se borran sus datos', () => {
    const original = { moneda: 'ARS', pf_monto: 500000 } as Billetera
    expect(datosEditados(original, nuevos())).toEqual({
      tipo_cuenta: 'dia_a_dia',
      proposito_apartado: null,
      pf_monto: null,
      pf_fecha_constitucion: null,
      pf_fecha_vencimiento: null,
      pf_modalidad: null,
    })
    expect(datosEditados(original, plazo()).tna).toBe(32.5)
  })

  it('nombre por defecto según el tipo', () => {
    expect(nombrePorDefecto(plazo(), 'ARS')).toBe('Plazo fijo')
    expect(nombrePorDefecto({ ...nuevos(), tipo: 'apartado' }, 'ARS')).toBe('Apartado')
    expect(nombrePorDefecto(nuevos(), 'USD')).toBe('Dólares')
  })
})
