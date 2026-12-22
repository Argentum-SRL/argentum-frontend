import { describe, expect, it } from 'vitest'
import type { CuotaDetalle, DetalleDeuda, DeudaResumen, MovimientoDeuda, Recordatorio } from '@/types/deudas'
import {
  agruparRecordatorios,
  avanceCuotas,
  cerradasDe,
  cuandoEs,
  cuotasCercanas,
  etiquetaSaldo,
  etiquetaTipo,
  lineaCerrada,
  lineaCuota,
  lineaDeuda,
  lineaRecordatorio,
  movimientosVisibles,
  numeroDe,
  ordenarDeudas,
  pestanaDeudas,
  textoMovimiento,
  tituloRecordatorio,
} from './deudaVista'

const HOY = '2026-12-21'
const plano = (s: string) => s.replace(/\u00a0/g, ' ')

function deuda(extra: Partial<DeudaResumen> = {}): DeudaResumen {
  return {
    id: 'd1', sentido: 'debes', tipo: 'persona', nombre: 'Juan', moneda: 'ARS', saldo: '20000.00',
    falta_pagar: null, cantidad_cuotas: null, cuotas_pagas: 0, proximo: null, cuotas_atrasadas: 0,
    dias_atraso: 0, es_estimado: false, costo_mensual: null, ...extra,
  }
}

function proximo(fecha: string, numero: number | null = null): DeudaResumen['proximo'] {
  return {
    deuda_id: 'd1', nombre: 'Juan', sentido: 'debes', tipo: 'persona', moneda: 'ARS',
    numero_cuota: numero, fecha, monto: '1000', es_estimado: false, atrasado: false,
    dias_atraso: 0, billetera_id: null, billetera_nombre: null,
  }
}

function recordatorio(extra: Partial<Recordatorio> = {}): Recordatorio {
  return {
    id: 'r', tipo: 'deuda', sentido: 'pagar', nombre: 'Cuota 3 de Banco Nación', monto: 1000,
    moneda: 'ARS', fecha: '2026-12-26', dias_restantes: 5, atrasado: false, es_estimado: false,
    cuenta: null, deuda_id: 'd1', numero_cuota: 3, deep_link: '/app/deudas', ...extra,
  }
}

function cuota(numero: number, estado: CuotaDetalle['estado'], extra: Partial<CuotaDetalle> = {}): CuotaDetalle {
  return { numero, fecha: '2027-01-10', total: '1000', estado, pagado: null, dias_atraso: 0, ...extra }
}

function movimiento(extra: Partial<MovimientoDeuda> = {}): MovimientoDeuda {
  return {
    id: 'm', tipo: 'alta', fecha: '2026-12-01', monto_capital: '20000', monto_costo: '0',
    numero_cuota: null, nota: null, automatico: false, futuro: false, ...extra,
  }
}

function detalle(resumen: DeudaResumen, extra: Partial<DetalleDeuda> = {}): DetalleDeuda {
  return {
    resumen, estado: 'activa', billetera_id: null, capital: null, cuota_informada: null,
    fecha_inicio: '2026-12-01', fecha_primer_vencimiento: null, fecha_acordada: null,
    fecha_cierre: null, nota: null, cuotas: [], movimientos: [], ...extra,
  }
}

describe('Deudas: textos y orden (DV)', () => {
  it('DV.1 montos del servidor y pestaña de la dirección', () => {
    expect([numeroDe('1500.50'), numeroDe(null), numeroDe('x'), numeroDe(7)]).toEqual([1500.5, 0, 0, 7])
    expect([null, 'te_deben', 'recordatorios', 'otra'].map(pestanaDeudas)).toEqual([
      'debes', 'te_deben', 'recordatorios', 'debes',
    ])
  })

  it('DV.2 fechas en criollo, con el año solo si está lejos', () => {
    expect(cuandoEs(HOY, HOY)).toBe('hoy')
    expect(cuandoEs('2026-12-22', HOY)).toBe('mañana')
    expect(cuandoEs('2027-01-05', HOY)).toBe('el 05/01')
    expect(cuandoEs('2028-01-05', HOY)).toBe('el 05/01/2028')
  })

  it('DV.3 una deuda con una persona, de los dos lados y con o sin fecha', () => {
    expect(lineaDeuda(deuda(), HOY).texto).toBe('Sin fecha para devolver')
    expect(lineaDeuda(deuda({ proximo: proximo('2027-01-05') }), HOY)).toEqual({
      texto: 'Quedaste en devolverle el 05/01', atrasada: false,
    })
    const vencida = deuda({ sentido: 'te_deben', cuotas_atrasadas: 1, dias_atraso: 1 })
    expect(lineaDeuda(vencida, HOY)).toEqual({ texto: 'Quedó en devolverte hace 1 día', atrasada: true })
    expect([etiquetaSaldo(deuda()), etiquetaSaldo(vencida)]).toEqual(['Le debés', 'Te debe'])
    expect([etiquetaTipo(deuda()), etiquetaTipo(vencida)]).toEqual(['Le debés', 'Te debe'])
  })

  it('DV.4 préstamo, adelanto y descubierto', () => {
    const prestamo = deuda({
      tipo: 'prestamo', cantidad_cuotas: 12, cuotas_pagas: 4, proximo: proximo('2027-01-10', 5),
    })
    expect(lineaDeuda(prestamo, HOY).texto).toBe('Cuota 5 de 12, vence el 10/01')
    expect(lineaDeuda({ ...prestamo, cuotas_atrasadas: 1, dias_atraso: 6 }, HOY).texto)
      .toBe('La cuota 5 venció hace 6 días')
    expect(lineaDeuda({ ...prestamo, cuotas_atrasadas: 2, dias_atraso: 36 }, HOY).texto)
      .toBe('2 cuotas sin pagar, la primera hace 36 días')
    expect(avanceCuotas(prestamo)).toBe(33)
    expect(avanceCuotas(deuda())).toBeNull()
    const adelanto = deuda({ tipo: 'adelanto_sueldo', cantidad_cuotas: 1, proximo: proximo('2026-12-25', 1) })
    expect(lineaDeuda(adelanto, HOY).texto).toBe('Adelanto de sueldo, se descuenta el 25/12')
    expect(avanceCuotas(adelanto)).toBeNull()
    const descubierto = deuda({ tipo: 'descubierto', costo_mensual: '5400' })
    expect(plano(lineaDeuda(descubierto, HOY).texto))
      .toBe('Descubierto: te cuesta unos $ 5.400 por mes (estimado)')
    expect(lineaDeuda({ ...descubierto, costo_mensual: null }, HOY).texto)
      .toBe('Descubierto: baja solo cuando entra plata')
  })

  it('DV.5 lo atrasado primero, después lo que vence antes y al final lo que no tiene fecha', () => {
    const lista = [
      deuda({ id: 'sin' }),
      deuda({ id: 'vieja', dias_atraso: 40 }),
      deuda({ id: 'enero', proximo: proximo('2027-01-05') }),
      deuda({ id: 'atrasada', dias_atraso: 6, proximo: proximo('2026-12-15') }),
      deuda({ id: 'pronto', proximo: proximo('2026-12-25') }),
    ]
    expect(ordenarDeudas(lista).map((d) => d.id)).toEqual([
      'vieja', 'atrasada', 'pronto', 'enero', 'sin',
    ])
    expect(lista[0].id).toBe('sin')
  })

  it('DV.6 recordatorios agrupados por cuándo vencen', () => {
    const items = [-3, 0, 1, 7, 8].map((dias, i) => recordatorio({ id: `r${i}`, dias_restantes: dias }))
    expect(agruparRecordatorios(items).map((g) => [g.titulo, g.items.length])).toEqual([
      ['Ya venció', 1], ['Hoy', 1], ['Próximos 7 días', 2], ['Más adelante', 1],
    ])
    expect(agruparRecordatorios([])).toEqual([])
  })

  it('DV.7 el renglón de un recordatorio', () => {
    expect(tituloRecordatorio(recordatorio({ tipo: 'cobro', nombre: 'Ana' }))).toBe('Ana te devuelve')
    expect(tituloRecordatorio(recordatorio())).toBe('Cuota 3 de Banco Nación')
    expect(lineaRecordatorio(recordatorio({ cuenta: 'Galicia' }), HOY)).toBe('Vence el 26/12 · Galicia')
    expect(lineaRecordatorio(recordatorio({ dias_restantes: 0 }), HOY)).toBe('Vence hoy')
    expect(lineaRecordatorio(recordatorio({ dias_restantes: 1 }), HOY)).toBe('Vence mañana')
    expect(lineaRecordatorio(recordatorio({ dias_restantes: -5, fecha: '2026-12-16' }), HOY))
      .toBe('Venció hace 5 días')
  })

  it('DV.8 cuotas: atrasadas y las 3 que siguen; estados', () => {
    const cuotas = [
      cuota(1, 'paga', { fecha: '2026-11-10' }), cuota(2, 'atrasada', { dias_atraso: 6 }),
      ...[3, 4, 5, 6].map((n) => cuota(n, 'programada')),
    ]
    expect(cuotasCercanas(cuotas).map((c) => c.numero)).toEqual([2, 3, 4, 5])
    expect(cuotas.slice(0, 3).map((c) => lineaCuota(c, HOY))).toEqual([
      'Pagada el 10/11', 'Venció hace 6 días', 'Vence el 10/01',
    ])
  })

  it('DV.9 lo anotado: sin lo automático ni lo futuro; la única alta no se borra', () => {
    const teDeben = deuda({ sentido: 'te_deben' })
    const uno = detalle(teDeben, {
      movimientos: [movimiento(), movimiento({ id: 'p', tipo: 'pago', monto_capital: '5000' })],
    })
    expect(movimientosVisibles(uno).map((v) => [v.mov.id, v.sePuedeBorrar, v.monto])).toEqual([
      ['p', true, 5000], ['m', false, 20000],
    ])
    const dos = detalle(teDeben, { movimientos: [movimiento(), movimiento({ id: 'm2' })] })
    expect(movimientosVisibles(dos).every((v) => v.sePuedeBorrar)).toBe(true)
    const prestamo = detalle(deuda({ tipo: 'prestamo' }), {
      cuotas: [cuota(1, 'paga', { pagado: '42416.18' })],
      movimientos: [
        movimiento({ id: 'auto', tipo: 'pago', numero_cuota: 2, automatico: true }),
        movimiento({ id: 'fut', tipo: 'pago', numero_cuota: 3, futuro: true }),
        movimiento({ id: 'c1', tipo: 'pago', numero_cuota: 1, monto_capital: '29005', monto_costo: '13411' }),
        movimiento({ id: 'fin', tipo: 'pago', monto_capital: '1000', monto_costo: '50' }),
      ],
    })
    expect(movimientosVisibles(prestamo).map((v) => [v.mov.id, v.monto, plano(v.interes ?? '')])).toEqual([
      ['fin', 1000, 'y $ 50 de interés'], ['c1', 42416.18, '$ 13.411 de interés'],
    ])
  })

  it('DV.10 cómo se llama cada movimiento', () => {
    const textos = (d: DetalleDeuda) => [
      movimiento(), movimiento({ tipo: 'pago' }), movimiento({ tipo: 'perdon' }),
    ].map((m) => textoMovimiento(m, d))
    expect(textos(detalle(deuda()))).toEqual(['Te prestó', 'Le devolviste', 'Te la perdonaron'])
    expect(textos(detalle(deuda({ sentido: 'te_deben' })))).toEqual([
      'Le prestaste', 'Te devolvió', 'La perdonaste',
    ])
    const prestamo = detalle(deuda({ tipo: 'prestamo' }))
    expect(textos(prestamo).slice(0, 2)).toEqual(['Te dieron la plata', 'Lo cancelaste antes'])
    expect(textoMovimiento(movimiento({ tipo: 'pago', numero_cuota: 4 }), prestamo))
      .toBe('Pagaste la cuota 4')
  })

  it('DV.11 las cerradas van en su pestaña', () => {
    const base = { tipo: 'persona', moneda: 'ARS', monto: '1', fecha_cierre: '2026-12-20' } as const
    const lista = [
      { ...base, id: 'a', nombre: 'A', sentido: 'debes', estado: 'saldada' } as const,
      { ...base, id: 'b', nombre: 'B', sentido: 'te_deben', estado: 'perdonada' } as const,
    ]
    expect(cerradasDe(lista, 'te_deben').map((c) => c.id)).toEqual(['b'])
    expect(lista.map((c) => lineaCerrada(c, HOY))).toEqual(['Saldada el 20/12', 'Perdonada el 20/12'])
  })
})
