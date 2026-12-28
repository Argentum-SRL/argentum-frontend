import { describe, expect, it } from 'vitest'
import type { ResumenImpago } from '@/types'
import { claveAvisoImpago } from './avisoImpago'

const aviso = (cambios: Partial<ResumenImpago> = {}): ResumenImpago => ({
  vencimiento: '2026-12-20', monto: 50000, moneda: 'ARS', notificacion_id: 'n1', ...cambios,
})

describe('claveAvisoImpago', () => {
  it('sin aviso no hay clave', () => {
    expect(claveAvisoImpago(null)).toBeNull()
    expect(claveAvisoImpago(undefined)).toBeNull()
  })

  it('el mismo aviso sigue oculto aunque cambie el monto o el texto', () => {
    expect(claveAvisoImpago(aviso({ monto: 60000, mensaje: 'x' }))).toBe(claveAvisoImpago(aviso()))
  })

  it('al pagar los pesos, el aviso por los dólares se vuelve a ver', () => {
    expect(claveAvisoImpago(aviso({ monto: 200, moneda: 'USD' }))).not.toBe(claveAvisoImpago(aviso()))
  })

  it('el aviso de otro resumen no queda oculto', () => {
    expect(claveAvisoImpago(aviso({ notificacion_id: 'n2' }))).not.toBe(claveAvisoImpago(aviso()))
  })
})
