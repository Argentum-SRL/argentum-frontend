import { describe, expect, it } from 'vitest'
import type { Billetera } from '@/types'
import type { Goal, GoalCuenta } from '@/types/goals'
import {
  ahorradoDeMeta,
  cuentasDelOtroLado,
  cuentasDeMetaParaPase,
  textoMetaConPlata,
  topeDeRetiro,
} from './metas.utils'

const cuenta = (id: string, es_plazo_fijo = false): GoalCuenta => ({
  billetera_id: id,
  nombre_visible: id,
  moneda: 'ARS',
  saldo_actual: 100,
  tipo_cuenta: 'apartado',
  es_plazo_fijo,
})

const meta = (extra: Partial<Goal>): Goal =>
  ({ moneda: 'ARS', monto_actual: 1000, monto_objetivo: 5000, ...extra }) as Goal

const sinCuentas = meta({ avance: 1000, aportado_fuera: 1000, cuentas: [] })
const conCuentas = meta({ avance: 3200, aportado_fuera: 200, cuentas: [cuenta('a')] })

describe('metas con cuentas', () => {
  it('lo ahorrado es el avance; sin dato del dólar, el monto actual', () => {
    expect(ahorradoDeMeta(conCuentas)).toBe(3200)
    expect(ahorradoDeMeta(meta({ avance: null }))).toBe(1000)
  })

  it('con cuentas solo se retira lo aportado por fuera', () => {
    expect(topeDeRetiro(sinCuentas)).toBe(1000)
    expect(topeDeRetiro(conCuentas)).toBe(200)
  })

  it('se puede eliminar cuando no queda plata por fuera', () => {
    expect(textoMetaConPlata(meta({ aportado_fuera: 0, cuentas: [cuenta('a')] }))).toBeNull()
    expect(textoMetaConPlata(conCuentas)).toContain('aportados por fuera de sus cuentas')
    expect(textoMetaConPlata(sinCuentas)).toContain('ahorrados')
  })

  it('un plazo fijo de la meta no entra en los pases', () => {
    const m = meta({ cuentas: [cuenta('a'), cuenta('pf', true)] })
    expect(cuentasDeMetaParaPase(m).map(c => c.billetera_id)).toEqual(['a'])
  })

  it('del otro lado no van las cuentas de la meta, ni plazos fijos, ni archivadas', () => {
    const b = (id: string, extra: Partial<Billetera> = {}) =>
      ({ id, moneda: 'ARS', estado: 'activa', tipo_cuenta: 'dia_a_dia', ...extra }) as Billetera
    const lista = [
      b('a'),
      b('libre'),
      b('pf', { pf_monto: 1, pf_fecha_vencimiento: '2000-01-01' }),
      b('vieja', { estado: 'archivada' } as Partial<Billetera>),
    ]
    expect(cuentasDelOtroLado(lista, conCuentas, 'aporte').map(x => x.id)).toEqual(['libre'])
    expect(cuentasDelOtroLado(lista, conCuentas, 'retiro').map(x => x.id)).toEqual(['libre'])
  })
})
