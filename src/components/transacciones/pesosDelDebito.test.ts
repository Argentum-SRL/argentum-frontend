import { describe, expect, it } from 'vitest'
import type { Billetera, Transaccion } from '@/types'
import { estadoInicial, formReducer, initialState, pesosDelDebito, type FormState } from './pasosTransaccion'

const banco = { id: 'banco', nombre: 'Banco', moneda: 'ARS', estado: 'activa', es_efectivo: false } as unknown as Billetera
const pagado = {
  tipo: 'egreso', monto: 30000, moneda: 'ARS', moneda_original: 'USD', monto_original: '20.00',
  fecha: '2026-12-10', billetera_id: 'banco', metodo_pago: 'debito', descripcion: 'Pago resumen',
} as unknown as Transaccion

const abrir = (tx: Transaccion) => estadoInicial({ transaccion: tx, billeteras: [banco] })
const dolares = (estado: FormState, monto: number | null) =>
  formReducer(estado, { type: 'SET_FIELD', field: 'monto', value: monto })
const pesos = (estado: FormState, monto: number | null) =>
  formReducer(estado, { type: 'SET_FIELD', field: 'montoPesosDebito', value: monto })

describe('Pesos de un gasto en dólares', () => {
  it('al editar arranca con los pesos que se pagaron', () => {
    expect(pesosDelDebito(abrir(pagado))).toBe(30000)
  })

  it('cambiar US$ 20 por US$ 30 pide calcular los pesos de nuevo', () => {
    expect(pesosDelDebito(dolares(abrir(pagado), 30))).toBeNull()
  })

  it('volver a US$ 20 recupera los pesos que se pagaron', () => {
    expect(pesosDelDebito(dolares(dolares(abrir(pagado), 30), 20))).toBe(30000)
  })

  it('los pesos calculados o escritos valen para el monto nuevo', () => {
    expect(pesosDelDebito(pesos(dolares(abrir(pagado), 30), 45000))).toBe(45000)
  })

  it('cambiar otra cosa no toca los pesos', () => {
    const otra = formReducer(abrir(pagado), { type: 'SET_FIELD', field: 'fecha', value: '2026-12-12' })
    expect(pesosDelDebito(otra)).toBe(30000)
  })

  it('en un gasto nuevo también se recalculan si se vuelve atrás y se cambia el monto', () => {
    const cargado = pesos(dolares(initialState, 10), 15000)
    expect(pesosDelDebito(cargado)).toBe(15000)
    expect(pesosDelDebito(dolares(cargado, 12.5))).toBeNull()
  })

  it('un gasto en pesos no tiene débito en dólares', () => {
    expect(pesosDelDebito(abrir({ ...pagado, moneda_original: null, monto_original: null } as unknown as Transaccion))).toBeNull()
  })
})
