import { describe, expect, it } from 'vitest'
import { cambiosMontoYPresupuesto } from './cambiosGrupoCuotas'

const grupo = { monto_total: 90000, presupuesto_id: null, excluir_presupuestos: false }
const enViaje = { ...grupo, presupuesto_id: 'viaje' }
const afuera = { ...grupo, excluir_presupuestos: true }

describe('cambiosMontoYPresupuesto', () => {
  it('no manda nada si no cambió nada', () => {
    expect(cambiosMontoYPresupuesto(grupo, 90000, { id: '', excluir: false })).toEqual({})
    expect(cambiosMontoYPresupuesto(enViaje, 90000, { id: 'viaje', excluir: false })).toEqual({})
    expect(cambiosMontoYPresupuesto(afuera, 90000, { id: '', excluir: true })).toEqual({})
    expect(cambiosMontoYPresupuesto({ monto_total: 90000 }, 90000, { id: '', excluir: false })).toEqual({})
  })

  it('manda el monto solo si cambió', () => {
    expect(cambiosMontoYPresupuesto(grupo, 80000.5, { id: '', excluir: false })).toEqual({ monto_total_nuevo: 80000.5 })
  })

  it('compara bien un monto que llega como texto', () => {
    const texto = { ...grupo, monto_total: '90000.00' as unknown as number }
    expect(cambiosMontoYPresupuesto(texto, 90000, { id: '', excluir: false })).toEqual({})
  })

  it.each([
    ['elegir uno', grupo, { id: 'viaje', excluir: false }, 'viaje', false],
    ['cambiar de uno a otro', enViaje, { id: 'casa', excluir: false }, 'casa', false],
    ['volver al automático', enViaje, { id: '', excluir: false }, null, false],
    ['dejarla afuera', enViaje, { id: '', excluir: true }, null, true],
    ['volver a contarla', afuera, { id: '', excluir: false }, null, false],
  ])('%s manda los dos datos juntos', (_, antes, elegido, id, excluir) => {
    expect(cambiosMontoYPresupuesto(antes, 90000, elegido)).toEqual({ presupuesto_id: id, excluir_presupuestos: excluir })
  })
})
