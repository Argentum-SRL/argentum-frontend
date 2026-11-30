import { describe, it, expect } from 'vitest'
import type { Billetera } from '@/types'
import { resolverBilleterasTransferencia } from './transferenciaVisual.utils'

const GALICIA: Billetera = {
  id: 'w-galicia',
  nombre: 'Galicia',
  moneda: 'ARS',
  saldo_inicial: 0,
  saldo_actual: 100000,
  es_principal: true,
  es_efectivo: false,
  es_inversion: false,
  estado: 'activa',
  bank_id: 'galicia',
} as Billetera

const EFECTIVO_ARS: Billetera = {
  id: 'w-efectivo',
  nombre: 'Efectivo Pesos',
  moneda: 'ARS',
  saldo_inicial: 0,
  saldo_actual: 50000,
  es_principal: false,
  es_efectivo: true,
  es_inversion: false,
  estado: 'activa',
} as Billetera

const BALANZ: Billetera = {
  id: 'w-balanz',
  nombre: 'Balanz',
  moneda: 'ARS',
  saldo_inicial: 0,
  saldo_actual: 150000,
  es_principal: false,
  es_efectivo: false,
  es_inversion: true,
  estado: 'activa',
  bank_id: 'balanz',
} as Billetera

describe('resolverBilleterasTransferencia', () => {
  it('resuelve origen y destino desde la descripción con flecha (Dashboard)', () => {
    const res = resolverBilleterasTransferencia({
      descripcion: 'Galicia → Efectivo Pesos',
      billetera_nombre: 'Galicia',
      billeteras: [GALICIA, EFECTIVO_ARS, BALANZ],
      moneda: 'ARS',
    })
    expect(res).not.toBeNull()
    expect(res?.origen.nombre).toBe('Galicia')
    expect(res?.origen.logoUrl).toBeTruthy()
    expect(res?.destino.nombre).toBe('Efectivo Pesos')
    expect(res?.destino.initials).toBe('$')
    expect(res?.destino.bg).toBe('#1A3D28')
  })

  it('resuelve transferencia entrante en modo billetera ("De Galicia") con dirección correcta', () => {
    const res = resolverBilleterasTransferencia({
      descripcion: 'De Galicia',
      billetera_nombre: 'Efectivo Pesos',
      billeteraDestino: EFECTIVO_ARS,
      billeteras: [GALICIA, EFECTIVO_ARS],
      sentido: 'entra',
      moneda: 'ARS',
    })
    expect(res).not.toBeNull()
    expect(res?.origen.nombre).toBe('Galicia')
    expect(res?.origen.logoUrl).toBeTruthy()
    expect(res?.destino.nombre).toBe('Efectivo Pesos')
    expect(res?.destino.initials).toBe('$')
  })

  it('resuelve transferencia saliente en modo billetera ("A Balanz")', () => {
    const res = resolverBilleterasTransferencia({
      descripcion: 'A Balanz',
      billetera_nombre: 'Galicia',
      billetera_destino_nombre: 'Balanz',
      billeteraOrigen: GALICIA,
      billeteras: [GALICIA, BALANZ],
      sentido: 'sale',
      moneda: 'ARS',
    })
    expect(res).not.toBeNull()
    expect(res?.origen.nombre).toBe('Galicia')
    expect(res?.destino.nombre).toBe('Balanz')
    expect(res?.destino.logoUrl).toBeTruthy()
  })

  it('devuelve null si no hay datos de origen ni destino', () => {
    const res = resolverBilleterasTransferencia({
      descripcion: 'Transferencia',
    })
    expect(res).toBeNull()
  })
})
