import { describe, expect, it } from 'vitest'
import type { Transaccion } from '@/types'
import type { DetalleDeuda, DeudaResumen, ResumenDeudas } from '@/types/deudas'
import { deQueDeuda, esParteDeDeuda } from './deudaDeTransaccion'
import {
  erroresReparto, lineasDeVista, nombresConocidos, partesDelPedido, PERSONAS_MAXIMAS,
  sePuedeRepartir, sumarPersona, textoRepartido, type PersonaReparto,
} from './repartirGasto'

const GASTO = {
  tipo: 'egreso', metodoPago: 'debito', sinTarjeta: false, tieneReintegro: false,
  enDolaresConPesos: false,
} as const
const tx = (cambios: Partial<Transaccion>) => cambios as Transaccion
const persona = (id: number, nombre: string, monto: number | null = null): PersonaReparto => (
  { id, nombre, monto }
)

describe('Repartir un gasto (RG)', () => {
  it('RG.1 solo un gasto común pagado desde una cuenta', () => {
    expect(sePuedeRepartir(GASTO)).toBe(true)
    expect(sePuedeRepartir({ ...GASTO, metodoPago: 'efectivo', transaccion: tx({}) })).toBe(true)
    for (const no of [
      { tipo: 'ingreso' as const }, { metodoPago: 'credito' }, { sinTarjeta: true },
      { tieneReintegro: true }, { enDolaresConPesos: true },
      { transaccion: tx({ suscripcion_id: 's' }) }, { transaccion: tx({ tarjeta_id: 't' }) },
      { transaccion: tx({ movimiento_meta_id: 'm' }) }, { transaccion: tx({ rol_deuda: 'costo' }) },
      { transaccion: tx({ grupo_cuotas_id: 'g' }) }, { transaccion: tx({ es_cuota_hija: true }) },
    ]) {
      expect(sePuedeRepartir({ ...GASTO, ...no }), JSON.stringify(no)).toBe(false)
    }
  })

  it('RG.2 propone nombres de Deudas sin repetir ni ofrecer los ya elegidos', () => {
    const d = (nombre: string, tipo = 'persona') => ({ nombre, tipo }) as DeudaResumen
    const resumen = {
      te_deben: [d('Juan'), d('Ana')],
      debes: [d('ana '), d('Banco Nación', 'prestamo'), d('Mi viejo')],
    } as ResumenDeudas
    expect(nombresConocidos(resumen, [persona(0, ' juan')])).toEqual(['Ana', 'Mi viejo'])
    expect(nombresConocidos(null, [])).toEqual([])
  })

  it('RG.3 sumar una persona ocupa el renglón vacío; si no hay, agrega otro, con tope', () => {
    expect(sumarPersona([persona(0, '')], 'Ana')).toEqual([persona(0, 'Ana')])
    expect(sumarPersona([persona(4, 'Ana')], 'Leo')).toEqual([persona(4, 'Ana'), persona(5, 'Leo')])
    expect(sumarPersona([persona(0, '')], '')).toHaveLength(2)
    const llena = Array.from({ length: PERSONAS_MAXIMAS }, (_, i) => persona(i, `P${i}`))
    expect(sumarPersona(llena, 'Otra')).toHaveLength(PERSONAS_MAXIMAS)
  })

  it('RG.4 el monto se pide solo con montos distintos', () => {
    const lista = [persona(0, 'Ana'), persona(1, ' ', 10)]
    expect(erroresReparto(lista, 'iguales')).toEqual({
      hay: true, personas: { 1: { nombre: 'Escribí un nombre.' } },
    })
    expect(erroresReparto(lista, 'montos').personas[0]).toEqual({ monto: 'Ingresá un monto mayor a 0.' })
    expect(erroresReparto([persona(0, 'Ana')], 'iguales').hay).toBe(false)
  })

  it('RG.5 en partes iguales nunca manda montos', () => {
    const lista = [persona(0, ' Ana ', 500)]
    expect(partesDelPedido(lista, 'iguales')).toEqual([{ nombre: 'Ana' }])
    expect(partesDelPedido(lista, 'montos')).toEqual([{ nombre: 'Ana', monto: 500 }])
  })

  it('RG.6 cómo queda, con los números del servidor', () => {
    const vista = { mi_parte: '10000.00', partes: ['20000.00'] }
    const lineas = lineasDeVista(vista, [{ nombre: 'Ana' }], 'ARS')
    expect(lineas.map((l) => l.nombre)).toEqual(['Tu parte', 'Ana'])
    expect(lineas[1].monto).toContain('20.000')
    expect(textoRepartido({ transaccion_id: 't', mi_parte: '10000.00', deudas: [] }, 'ARS'))
      .toMatch(/^Gasto repartido\. Tu parte: \$\s?10\.000\.$/)
  })
})

describe('Plata de una deuda en Transacciones (PD)', () => {
  it('PDT.1 las cuatro partes abren la deuda; el interés y el perdón se editan como un gasto', () => {
    for (const rol of ['pedido', 'devuelto', 'prestado', 'cobrado'] as const) {
      expect(esParteDeDeuda(tx({ rol_deuda: rol, movimiento_deuda_id: 'm' }))).toBe(true)
    }
    for (const rol of ['costo', 'perdon', null] as const) {
      expect(esParteDeDeuda(tx({ rol_deuda: rol, movimiento_deuda_id: 'm' }))).toBe(false)
    }
    expect(esParteDeDeuda(null)).toBe(false)
  })

  it('PDT.2 dice de qué deuda es', () => {
    const de = (r: Partial<DeudaResumen>) => deQueDeuda({ resumen: r } as DetalleDeuda)
    expect(de({ tipo: 'persona', sentido: 'te_deben', nombre: 'Juan' })).toBe('Es parte de lo que te debe Juan.')
    expect(de({ tipo: 'persona', sentido: 'debes', nombre: 'Juan' })).toBe('Es parte de lo que le debés a Juan.')
    expect(de({ tipo: 'prestamo', nombre: 'Banco Nación' })).toBe('Es parte del préstamo de Banco Nación.')
    expect(de({ tipo: 'adelanto_sueldo', nombre: 'Galicia' })).toBe('Es parte del adelanto de sueldo de Galicia.')
  })
})
