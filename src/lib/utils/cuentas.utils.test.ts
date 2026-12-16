import { describe, expect, it } from 'vitest'
import type { Billetera, Contenedor } from '@/types'
import {
  admiteUso,
  cuentasPara,
  detalleDeCuenta,
  hermanasDe,
  nombreCuenta,
  nombreEnBilletera,
  tarjetasPorBilletera,
} from './cuentas.utils'
import { bancoDeCuenta, sortBilleteras } from './billeteras.utils'

function cuenta(id: string, extra: Partial<Billetera> = {}): Billetera {
  return {
    id,
    nombre: id,
    moneda: 'ARS',
    saldo_actual: 100,
    estado: 'activa',
    es_efectivo: false,
    es_principal: false,
    tipo_cuenta: 'dia_a_dia',
    contenedor_id: 'mp',
    ...extra,
  } as Billetera
}

const diaADia = cuenta('Pesos')
const ahorro = cuenta('Vacaciones', { tipo_cuenta: 'apartado', proposito_apartado: 'ahorro' })
const gastos = cuenta('Super', { tipo_cuenta: 'apartado', proposito_apartado: 'gastos_mes' })
const inversion = cuenta('Rinde', { tipo_cuenta: 'inversion' })
const pfVigente = cuenta('PF', {
  tipo_cuenta: 'inversion',
  pf_monto: 1000,
  pf_fecha_vencimiento: '2027-01-10',
})
const todas = [diaADia, ahorro, gastos, inversion, pfVigente]
const ids = (lista: Billetera[]) => lista.map(b => b.id)

describe('para qué sirve cada cuenta', () => {
  it('gasto y pago de tarjeta: nunca inversión ni plazo fijo', () => {
    expect(ids(cuentasPara(todas, 'gasto'))).toEqual(['Pesos', 'Vacaciones', 'Super'])
    expect(ids(cuentasPara(todas, 'pago_tarjeta'))).toEqual(['Pesos', 'Vacaciones', 'Super'])
  })

  it('tarjeta: día a día o apartado para gastos del mes', () => {
    expect(ids(cuentasPara(todas, 'tarjeta'))).toEqual(['Pesos', 'Super'])
  })

  it('la cuenta ya guardada no desaparece de la lista', () => {
    expect(ids(cuentasPara(todas, 'tarjeta', 'Rinde'))).toEqual(['Pesos', 'Super', 'Rinde'])
  })

  it('plazo fijo: solo manda plata, y recién cuando venció', () => {
    expect(admiteUso(pfVigente, 'pase_origen', '2027-01-09')).toBe(false)
    expect(admiteUso(pfVigente, 'pase_origen', '2027-01-10')).toBe(true)
    expect(admiteUso(pfVigente, 'pase_destino', '2027-01-10')).toBe(false)
    expect(admiteUso(pfVigente, 'ingreso', '2027-01-10')).toBe(false)
  })
})

describe('nombres', () => {
  it('usa el nombre visible y el efectivo dice su moneda', () => {
    expect(nombreCuenta(cuenta('x', { nombre_visible: 'Mercado Pago · Vacaciones' }))).toBe(
      'Mercado Pago · Vacaciones'
    )
    expect(nombreCuenta(cuenta('x', { es_efectivo: true, moneda: 'USD' }))).toBe(
      'Efectivo Dólares'
    )
  })

  it('dentro de su billetera, la cuenta que se llama igual dice la moneda', () => {
    expect(nombreEnBilletera(cuenta('Mercado Pago'), 'Mercado Pago')).toBe('Pesos')
    expect(nombreEnBilletera(cuenta('Vacaciones'), 'Mercado Pago')).toBe('Vacaciones')
  })

  it('detalle corto de cada tipo', () => {
    const fecha = (iso: string) => iso
    expect(detalleDeCuenta(diaADia, fecha)).toBe('Día a día · Pesos')
    expect(detalleDeCuenta(ahorro, fecha)).toBe('Para ahorrar')
    expect(detalleDeCuenta(gastos, fecha)).toBe('Para gastos del mes')
    expect(detalleDeCuenta(inversion, fecha)).toBe('Inversión · Pesos')
    expect(detalleDeCuenta({ ...pfVigente, pf_fecha_vencimiento: '2999-01-01' }, fecha)).toBe(
      'Vence el 2999-01-01'
    )
  })
})

describe('una tarjeta por billetera', () => {
  const contenedor = { id: 'mp', nombre: 'Mercado Pago' } as Contenedor

  it('agrupa las cuentas de la misma billetera en la primera', () => {
    const sola = cuenta('Galicia', { contenedor_id: 'ga' })
    const tarjetas = tarjetasPorBilletera([diaADia, ahorro, sola], [contenedor])
    expect(tarjetas.map(t => [t.cuenta.id, t.contenedor?.id])).toEqual([
      ['Pesos', 'mp'],
      ['Galicia', undefined],
    ])
  })

  it('sin datos de la billetera, cada cuenta va sola', () => {
    expect(tarjetasPorBilletera([diaADia, ahorro], [])).toHaveLength(2)
  })

  it('el orden pone primero el día a día, después apartados e inversiones', () => {
    expect(ids(sortBilleteras([inversion, ahorro, diaADia]))).toEqual([
      'Pesos',
      'Vacaciones',
      'Rinde',
    ])
  })

  it('hermanas: otras de día a día, misma moneda y billetera, activas', () => {
    const otra = cuenta('Otra')
    const dolares = cuenta('Dol', { moneda: 'USD' })
    const archivada = cuenta('Vieja', { estado: 'archivada' } as Partial<Billetera>)
    expect(ids(hermanasDe(diaADia, [diaADia, otra, dolares, archivada, ahorro]))).toEqual([
      'Otra',
    ])
  })
})

describe('banco de la cuenta', () => {
  it('lo toma de su billetera aunque la cuenta se llame distinto', () => {
    expect(bancoDeCuenta(cuenta('Viaje', { entidad_efectiva: 'galicia' }))?.id).toBe('galicia')
  })

  it('el efectivo no tiene banco', () => {
    const efectivo = cuenta('x', { es_efectivo: true, entidad_efectiva: 'galicia' })
    expect(bancoDeCuenta(efectivo)).toBeUndefined()
  })
})
