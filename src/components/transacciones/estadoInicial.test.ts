import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import type { Billetera, Transaccion } from '@/types'
import { estadoInicial } from './pasosTransaccion'

const cuenta = (id: string, principal = false) => ({
  id, nombre: id, moneda: 'ARS', estado: 'activa', es_efectivo: false, es_principal: principal,
  es_inversion: false, tipo_cuenta: 'dia_a_dia', saldo_actual: 1000,
}) as unknown as Billetera

const BILLETERAS = [cuenta('principal', true), cuenta('otra')]

describe('Con qué arranca el modal de transacción (EI)', () => {
  it('EI.1 al editar, la cuenta es la del movimiento desde el primer render', () => {
    const tx = {
      tipo: 'egreso', monto: 100, moneda: 'ARS', fecha: '2026-12-21', billetera_id: 'otra',
      metodo_pago: 'debito', descripcion: 'Súper',
    } as Transaccion
    const estado = estadoInicial({ transaccion: tx, billeteras: BILLETERAS })
    expect([estado.billeteraId, estado.monto, estado.descripcion]).toEqual(['otra', 100, 'Súper'])
  })

  it('EI.2 una nueva respeta la cuenta desde donde se abrió; sin cuenta, la principal', () => {
    const nueva = (billeteraInicialId?: string) =>
      estadoInicial({ transaccion: null, billeteras: BILLETERAS, billeteraInicialId }).billeteraId
    expect(nueva('otra')).toBe('otra')
    expect(nueva()).toBe('principal')
  })

  it('EI.3 el modal usa ese estado para arrancar', () => {
    const modal = fs.readFileSync(path.resolve(__dirname, 'TransaccionModal.tsx'), 'utf-8')
    expect(modal).toMatch(/useReducer\(formReducer, \{[^}]*billeteraInicialId[^}]*\}, estadoInicial\)/)
  })
})
