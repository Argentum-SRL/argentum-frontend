import { describe, expect, it } from 'vitest'
import type { AltaCobro, Billetera, Categoria } from '@/types'
import { estadoInicial } from './pasosTransaccion'

function crearBilletera(overrides: Partial<Billetera>): Billetera {
  return {
    id: 'b-1',
    nombre: 'Galicia',
    moneda: 'ARS',
    saldo_actual: 100000,
    saldo_inicial: 0,
    es_principal: true,
    es_efectivo: false,
    estado: 'activa',
    fecha_creacion: '2026-01-01',
    tiene_transacciones: false,
    ...overrides,
  }
}

const CATEGORIAS: Categoria[] = [
  {
    id: 'cat-ing',
    nombre: 'Trabajo',
    tipo: 'ingreso',
    icono: null,
    color: null,
    estado: 'activa',
  },
]

describe('pasosTransaccion — ingresoInicial desde PreguntaCobroCard', () => {
  it('prellena ingreso con cuenta, categoría, fecha y nombre, sin monto', () => {
    const billeteras = [
      crearBilletera({ id: 'b-ars', nombre: 'Galicia', moneda: 'ARS', es_principal: true }),
      crearBilletera({ id: 'b-mp', nombre: 'Mercado Pago', moneda: 'ARS', es_principal: false }),
    ]
    const alta: AltaCobro = {
      categoria_id: 'cat-ing',
      subcategoria_id: 'sub-1',
      moneda: 'ARS',
      billetera_id: 'b-mp',
      fecha: '2026-12-05',
      nombre: 'Trabajo',
      ultima_vez: 'La última vez fueron $950.000',
    }

    const estado = estadoInicial({
      transaccion: null,
      billeteras,
      categorias: CATEGORIAS,
      tipoInicial: 'ingreso',
      ingresoInicial: alta,
    })

    expect(estado.tipo).toBe('ingreso')
    expect(estado.monto).toBeNull()
    expect(estado.moneda).toBe('ARS')
    expect(estado.billeteraId).toBe('b-mp')
    expect(estado.categoriaId).toBe('cat-ing')
    expect(estado.subcategoriaId).toBe('sub-1')
    expect(estado.fecha).toBe('2026-12-05')
    expect(estado.descripcion).toBe('Trabajo')
  })

  it('si la cuenta está archivada o no existe usa la de siempre, y si la categoría no está queda vacía', () => {
    const billeteras = [
      crearBilletera({ id: 'b-principal', nombre: 'Galicia', moneda: 'ARS', es_principal: true, estado: 'activa' }),
      crearBilletera({ id: 'b-archivada', nombre: 'Vieja', moneda: 'ARS', es_principal: false, estado: 'archivada' }),
    ]
    const alta: AltaCobro = {
      categoria_id: 'cat-inexistente',
      subcategoria_id: 'sub-inexistente',
      moneda: 'ARS',
      billetera_id: 'b-archivada',
      fecha: '2026-12-05',
      nombre: 'Alquiler',
      ultima_vez: null,
    }

    const estado = estadoInicial({
      transaccion: null,
      billeteras,
      categorias: CATEGORIAS,
      tipoInicial: 'ingreso',
      ingresoInicial: alta,
    })

    expect(estado.monto).toBeNull()
    expect(estado.billeteraId).toBe('b-principal')
    expect(estado.categoriaId).toBe('')
    expect(estado.subcategoriaId).toBe('')
    expect(estado.descripcion).toBe('Alquiler')
  })
})
