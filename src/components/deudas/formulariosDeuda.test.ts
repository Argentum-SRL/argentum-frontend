import { describe, expect, it } from 'vitest'
import type { Billetera } from '@/types'
import type { DetalleDeuda } from '@/types/deudas'
import { cambiosDeEdicion, valoresDeEdicion } from './edicionDeuda'
import {
  TEXTOS_ALTA,
  ayudaFechaPactada,
  cantidadDeCuotas,
  cuentaElegida,
  cuentasDeDeuda,
  erroresAlta,
  payloadAlta,
  valoresIniciales,
  type ValoresAlta,
} from './formDeuda'
import { datosDelPago } from './pagoDeuda'

const HOY = '2026-12-21'
const valores = (extra: Partial<ValoresAlta> = {}): ValoresAlta => ({
  ...valoresIniciales(HOY), nombre: ' Juan ', monto: 20000, billeteraId: 'b1', ...extra,
})

const cuenta = (extra: Partial<Billetera>): Billetera => ({
  id: 'x', nombre: 'X', moneda: 'ARS', estado: 'activa', saldo_actual: 0, tipo_cuenta: 'dia_a_dia',
  ...extra,
} as Billetera)

const detalle = (
  resumen: Partial<DetalleDeuda['resumen']>, extra: Partial<DetalleDeuda> = {}
): DetalleDeuda => ({
  resumen: {
    id: 'd', sentido: 'debes', tipo: 'persona', nombre: 'Juan', moneda: 'ARS', saldo: '20000.00',
    falta_pagar: null, cantidad_cuotas: null, cuotas_pagas: 0, proximo: null, cuotas_atrasadas: 0,
    dias_atraso: 0, es_estimado: false, costo_mensual: null, ...resumen,
  },
  estado: 'activa', billetera_id: 'b1', capital: null, cuota_informada: null,
  fecha_inicio: '2026-12-01', fecha_primer_vencimiento: null, fecha_acordada: '2027-01-05',
  fecha_cierre: null, nota: null, cuotas: [], movimientos: [], ...extra,
})

const CUOTAS: DetalleDeuda['cuotas'] = [
  { numero: 1, fecha: '2026-11-15', total: '42416.18', estado: 'atrasada', pagado: null, dias_atraso: 36 },
  { numero: 2, fecha: '2026-12-15', total: '42078.63', estado: 'atrasada', pagado: null, dias_atraso: 6 },
]

describe('Deudas: formularios (FD)', () => {
  it('FD.1 cantidad de cuotas de 1 a 120', () => {
    expect(['12', '0', '121', '', '1a', ' 120 '].map(cantidadDeCuotas)).toEqual([
      12, null, null, null, null, 120,
    ])
  })

  it('FD.2 lo que falta se dice con el texto del servidor', () => {
    expect(erroresAlta('persona', valores(), HOY)).toEqual({})
    expect(erroresAlta('prestamo', { ...valoresIniciales(HOY), conCuenta: false }, HOY)).toEqual({
      nombre: 'Escribí con quién es la deuda.',
      monto: 'Ingresá un monto mayor a 0.',
      cuotas: 'Elegí entre 1 y 120 cuotas.',
    })
    expect(erroresAlta('persona', valores({ fecha: '2026-12-22' }), HOY).fecha)
      .toBe('Elegí una fecha de hoy o anterior.')
    expect(erroresAlta('persona', valores({ billeteraId: '' }), HOY).billeteraId).toBe('Elegí una cuenta.')
  })

  it('FD.3 fechas pactadas: nunca antes de la plata; el adelanto, siempre después', () => {
    const antes = valores({ cuotas: '3', fechaPactada: '2026-12-20' })
    const mismoDia = valores({ cuotas: '3', fechaPactada: HOY })
    expect(erroresAlta('prestamo', antes, HOY).fechaPactada)
      .toBe('La primera cuota no puede vencer antes de que te den la plata.')
    expect(erroresAlta('prestado', antes, HOY).fechaPactada).toBe('Elegí una fecha posterior al préstamo.')
    expect(erroresAlta('prestado', mismoDia, HOY).fechaPactada).toBeUndefined()
    expect(erroresAlta('adelanto', mismoDia, HOY).fechaPactada)
      .toBe('Elegí una fecha de cobro posterior al adelanto.')
  })

  it('FD.4 cada clase manda lo suyo y nunca una tasa', () => {
    expect(payloadAlta('persona', valores({ nota: ' ' }))).toEqual({
      nombre: 'Juan', monto: 20000, moneda: 'ARS', billetera_id: 'b1', fecha: HOY, nota: null,
      fecha_acordada: null,
    })
    expect(payloadAlta('prestado', valores({ conCuenta: false, fechaPactada: '2027-01-05' })))
      .toMatchObject({ billetera_id: null, fecha_acordada: '2027-01-05' })
    expect(payloadAlta('prestamo', valores({ cuotas: '12', moneda: 'USD' }))).toMatchObject({
      cuotas: 12, moneda: 'USD', fecha_primer_vencimiento: null, cuota: null,
    })
    expect(payloadAlta('adelanto', valores({ moneda: 'USD', fechaPactada: '2027-01-01' })))
      .toMatchObject({ moneda: 'ARS', fecha_cobro: '2027-01-01' })
    for (const clase of ['persona', 'prestamo', 'adelanto', 'prestado'] as const) {
      expect(Object.keys(payloadAlta(clase, valores())).join()).not.toMatch(/tna|tasa/)
      expect(TEXTOS_ALTA[clase].titulo.length).toBeGreaterThan(0)
      expect(ayudaFechaPactada(clase)).toMatch(/vacía/)
    }
  })

  it('FD.5 cuentas: activas, de la moneda y sin inversiones; la elegida o la primera', () => {
    const lista = [
      cuenta({ id: 'inv', tipo_cuenta: 'inversion' }), cuenta({ id: 'usd', moneda: 'USD' }),
      cuenta({ id: 'arch', estado: 'archivada' }), cuenta({ id: 'a', saldo_actual: 5 }),
      cuenta({ id: 'p', es_principal: true }),
    ]
    const pesos = cuentasDeDeuda(lista, 'ARS')
    expect(pesos.map((b) => b.id)).toEqual(['p', 'a'])
    expect(cuentaElegida(pesos, 'a')).toBe('a')
    expect(cuentaElegida(pesos, 'usd')).toBe('p')
    expect(cuentaElegida([], 'a')).toBe('')
  })

  it('FD.6 devolver o cobrar propone lo que falta', () => {
    const debes = datosDelPago(detalle({}), 'pago', null)
    expect([debes.titulo, debes.sugerido, debes.numeroCuota]).toEqual(['Le devolví a Juan', 20000, null])
    const cobro = datosDelPago(detalle({ sentido: 'te_deben' }), 'pago', null)
    expect([cobro.titulo, cobro.preguntaCuenta]).toEqual([
      'Juan me devolvió', '¿Entró a una de tus cuentas?',
    ])
    expect(datosDelPago(detalle({ saldo: '-5.00' }), 'pago', null).sugerido).toBeNull()
  })

  it('FD.7 cuota: la primera atrasada o la elegida; cancelar propone lo que falta', () => {
    const prestamo = detalle({ tipo: 'prestamo', saldo: '200000' }, { cuotas: CUOTAS })
    const primera = datosDelPago(prestamo, 'pago', null)
    expect([primera.titulo, primera.sugerido, primera.numeroCuota]).toEqual([
      'Pagar la cuota 1', 42416.18, 1,
    ])
    expect(datosDelPago(prestamo, 'pago', 2).numeroCuota).toBe(2)
    const cancelar = datosDelPago(prestamo, 'cancelar', null)
    expect([cancelar.titulo, cancelar.sugerido]).toEqual(['Cancelar antes', 200000])
  })

  it('FD.8 editar manda solo lo que cambió', () => {
    const persona = detalle({})
    const v = valoresDeEdicion(persona)
    expect(cambiosDeEdicion(persona, v)).toEqual({ cambios: null, cuotaReal: null })
    expect(cambiosDeEdicion(persona, { ...v, nombre: 'Juan Pérez', fecha: '', billeteraId: 'b2' })).toEqual({
      cambios: { nombre: 'Juan Pérez', fecha_acordada: null, billetera_id: 'b2' }, cuotaReal: null,
    })
    const prestamo = detalle({ tipo: 'prestamo' }, { cuotas: CUOTAS })
    const vp = valoresDeEdicion(prestamo)
    expect(vp.cuota).toBe(42416.18)
    expect(cambiosDeEdicion(prestamo, vp)).toEqual({ cambios: null, cuotaReal: null })
    expect(cambiosDeEdicion(prestamo, { ...vp, cuota: 45000 })).toEqual({ cambios: null, cuotaReal: 45000 })
    const adelanto = detalle({ tipo: 'adelanto_sueldo' }, { fecha_primer_vencimiento: '2026-12-25' })
    const va = valoresDeEdicion(adelanto)
    expect(cambiosDeEdicion(adelanto, { ...va, fecha: '2026-12-28' }).cambios).toEqual({
      fecha_cobro: '2026-12-28',
    })
    expect(cambiosDeEdicion(adelanto, { ...va, fecha: '' }).cambios).toBeNull()
  })
})
