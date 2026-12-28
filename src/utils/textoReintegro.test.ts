import { describe, expect, it } from 'vitest'
import { armarPayloadReintegro, errorReintegro, type EntradaArmarPayloadReintegro } from './reintegroPayload'
import { textoReintegro } from './textoReintegro'

const hoy = new Date(2026, 11, 28)

describe('texto del reintegro', () => {
  it('dice los pesos que volvieron, o los dólares de la compra', () => {
    const base = { estado: 'recibido' as const, monto: 20, fecha_recibido: '2026-12-10', moneda: 'USD' as const }
    expect(textoReintegro({ ...base, monto_pesos: 26000 }, 'USD', hoy)).toMatch(/^Te devolvieron \$\s?26\.000 el /)
    // La compra se pagó con pesos y su fila está en pesos: el reintegro sigue en dólares
    expect(textoReintegro(base, 'ARS', hoy)).toMatch(/US\$\s?20/)
    expect(textoReintegro({ estado: 'pendiente', monto: 500, fecha_recibido: null }, 'ARS')).toMatch(/^Reintegro de \$\s?500 pendiente$/)
  })
})

describe('reintegro en pesos de una compra en dólares', () => {
  const nuevo: EntradaArmarPayloadReintegro = {
    tieneReintegro: true, teniaReintegroInicial: false, isCompraRecibidaInicial: false, modoMonto: 'monto', montoManual: null,
    porcentaje: null, montoCompra: 100, yaRecibido: true, isEdit: false, fechaCompra: '2026-12-01', fechaRecibido: '', hoy: '2026-12-28',
    conDestino: true, destino: 'cuenta', cuentaId: 'mp', enPesos: true, montoPesos: 26000,
  }
  const recibido: EntradaArmarPayloadReintegro = {
    ...nuevo, teniaReintegroInicial: true, isCompraRecibidaInicial: true, isEdit: true, destinoActual: 'cuenta', cuentaActual: 'mp',
    montoPesosActual: 26000, reintegroExistente: { monto: 20, fecha_recibido: '2026-12-10' },
  }

  it('manda los pesos y no los dólares', () => {
    expect(armarPayloadReintegro(nuevo)).toEqual({
      accion: 'guardar',
      payload: { monto_pesos: 26000, recibido: true, fecha_recibido: '2026-12-01', destino: 'cuenta', billetera_id: 'mp' },
    })
    expect(armarPayloadReintegro({ ...nuevo, montoPesos: null })).toEqual({ accion: 'nada' })
  })

  it('pide los pesos cuando vuelve en pesos y los dólares cuando no', () => {
    const base = { enPesos: true, montoPesos: null, montoFinal: 20, montoCompra: 100 }
    expect(errorReintegro(base)).toBe('Ingresá cuántos pesos te devolvieron.')
    expect(errorReintegro({ ...base, montoPesos: 26000 })).toBeNull()
    expect(errorReintegro({ ...base, enPesos: false })).toBeNull()
    expect(errorReintegro({ ...base, enPesos: false, montoFinal: 100.01 })).toBe('El reintegro no puede ser más que la compra.')
    expect(errorReintegro({ ...base, enPesos: false, montoFinal: null })).toBe('Ingresá el monto o el porcentaje del reintegro.')
  })

  it('ya recibido: guarda solo si cambió algo', () => {
    expect(armarPayloadReintegro(recibido)).toEqual({ accion: 'nada' })
    expect(armarPayloadReintegro({ ...recibido, montoPesos: 13000 })).toMatchObject({ accion: 'guardar', payload: { monto_pesos: 13000 } })
    const alResumen = armarPayloadReintegro({ ...recibido, destino: 'resumen', enPesos: false })
    expect(alResumen).toMatchObject({ accion: 'guardar', payload: { monto: 20, destino: 'resumen' } })
    expect(alResumen).not.toHaveProperty('payload.monto_pesos')
  })
})
