import { describe, expect, it } from 'vitest'
import type { Billetera } from '@/types'
import { cuentaElegida, cuentasDelReintegro, destinoElegido, destinoRecordado, esReintegroEnPesos } from './reintegroDestino'
import { armarPayloadReintegro, type EntradaArmarPayloadReintegro } from './reintegroPayload'

const cuentas = [{ id: 'mp' }, { id: 'galicia' }]

describe('a dónde volvió un reintegro de tarjeta', () => {
  it('manda lo elegido, después lo guardado, después lo último usado', () => {
    expect(destinoElegido()).toBe('resumen')
    expect(destinoElegido(null, null, 'cuenta')).toBe('cuenta')
    expect(destinoElegido(null, 'resumen', 'cuenta')).toBe('resumen')
    expect(destinoElegido('cuenta', 'resumen', 'resumen')).toBe('cuenta')
  })

  it('lo recordado solo vale si esa cuenta sirve para la compra', () => {
    expect(destinoRecordado(null, cuentas)).toBeNull()
    expect(destinoRecordado({ destino: 'resumen', billetera_id: null }, cuentas)).toBe('resumen')
    expect(destinoRecordado({ destino: 'cuenta', billetera_id: 'mp' }, cuentas)).toBe('cuenta')
    expect(destinoRecordado({ destino: 'cuenta', billetera_id: 'otra moneda' }, cuentas)).toBe('resumen')
  })

  it('elige la cuenta', () => {
    expect(cuentaElegida('galicia', 'mp', 'mp', cuentas)).toBe('galicia')
    expect(cuentaElegida(null, 'galicia', 'mp', cuentas)).toBe('galicia')
    expect(cuentaElegida(null, null, 'archivada', cuentas)).toBe('mp')
    expect(cuentaElegida(null, null, null, [])).toBeNull()
  })

  it('ofrece cuentas activas de la moneda de la compra, sin inversiones', () => {
    const b = (id: string, cambios = {}) => ({ id, nombre: id, moneda: 'ARS', estado: 'activa', es_efectivo: false, es_inversion: false, ...cambios }) as Billetera
    const todas = [b('mp'), b('efectivo', { es_efectivo: true }), b('usd', { moneda: 'USD' }), b('vieja', { estado: 'archivada' }), b('fci', { es_inversion: true })]
    expect(cuentasDelReintegro(todas, 'ARS').map((x) => x.id)).toEqual(['mp', 'efectivo'])
    expect(cuentasDelReintegro(todas, 'USD').map((x) => x.id)).toEqual(['usd'])
    // Una compra en dólares con tarjeta también puede volver en pesos
    expect(cuentasDelReintegro(todas, 'USD', null, true).map((x) => x.id)).toEqual(['usd', 'mp', 'efectivo'])
    expect(cuentasDelReintegro(todas, 'ARS', null, true).map((x) => x.id)).toEqual(['mp', 'efectivo'])
  })

  it('vuelve en pesos solo una compra en dólares a una cuenta en pesos', () => {
    const lista = [{ id: 'mp', moneda: 'ARS' as const }, { id: 'usd', moneda: 'USD' as const }]
    expect(esReintegroEnPesos('USD', 'cuenta', 'mp', lista)).toBe(true)
    expect(esReintegroEnPesos('USD', 'cuenta', 'usd', lista)).toBe(false)
    expect(esReintegroEnPesos('USD', 'resumen', 'mp', lista)).toBe(false)
    expect(esReintegroEnPesos('USD', 'cuenta', null, lista)).toBe(false)
    expect(esReintegroEnPesos('ARS', 'cuenta', 'mp', lista)).toBe(false)
  })
})

describe('lo que se manda al guardar', () => {
  const nuevo: EntradaArmarPayloadReintegro = {
    tieneReintegro: true, teniaReintegroInicial: false, isCompraRecibidaInicial: false, modoMonto: 'monto', montoManual: 5000,
    porcentaje: null, montoCompra: null, yaRecibido: true, isEdit: true, fechaCompra: '2026-10-20', fechaRecibido: '2026-10-25', hoy: '2026-10-27',
  }
  const base = { monto: 5000, recibido: true, fecha_recibido: '2026-10-25' }
  const cargado: EntradaArmarPayloadReintegro = {
    ...nuevo, teniaReintegroInicial: true, isCompraRecibidaInicial: true, conDestino: true, reintegroExistente: { monto: 5000, fecha_recibido: '2026-10-25' },
  }

  it.each<[string, Partial<EntradaArmarPayloadReintegro>, object]>([
    ['sin tarjeta no manda destino', { destino: 'cuenta', cuentaId: 'mp' }, base],
    ['al resumen', { conDestino: true, destino: 'resumen', cuentaId: 'mp' }, { ...base, destino: 'resumen' }],
    ['a una cuenta', { conDestino: true, destino: 'cuenta', cuentaId: 'mp' }, { ...base, destino: 'cuenta', billetera_id: 'mp' }],
    ['a una cuenta sin tener ninguna', { conDestino: true, destino: 'cuenta', cuentaId: null }, base],
    ['todavía no llegó', { conDestino: true, destino: 'cuenta', cuentaId: 'mp', yaRecibido: false }, { monto: 5000, recibido: false }],
  ])('%s', (_, cambios, payload) => {
    expect(armarPayloadReintegro({ ...nuevo, ...cambios })).toEqual({ accion: 'guardar', payload })
  })

  it('uno ya cargado se guarda solo si cambió algo', () => {
    expect(armarPayloadReintegro({ ...cargado, destino: 'resumen', destinoActual: 'resumen' })).toEqual({ accion: 'nada' })
    expect(armarPayloadReintegro({ ...cargado, destino: 'cuenta', cuentaId: 'mp', destinoActual: 'cuenta', cuentaActual: 'mp' })).toEqual({ accion: 'nada' })
    expect(armarPayloadReintegro({ ...cargado, destino: 'cuenta', cuentaId: 'galicia', destinoActual: 'cuenta', cuentaActual: 'mp' })).toEqual({
      accion: 'guardar', payload: { ...base, destino: 'cuenta', billetera_id: 'galicia' },
    })
    expect(armarPayloadReintegro({ ...cargado, destino: 'resumen', cuentaId: 'mp', destinoActual: 'cuenta', cuentaActual: 'mp' })).toEqual({
      accion: 'guardar', payload: { ...base, destino: 'resumen' },
    })
  })
})
