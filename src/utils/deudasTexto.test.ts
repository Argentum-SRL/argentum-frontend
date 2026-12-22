import { describe, expect, it } from 'vitest'
import type { DeudaResumen, PagoPendiente, ResumenDeudas } from '@/types/deudas'
import { enlaceDeuda, ladoDeDeudas } from './deudasTexto'

const HOY = '2026-12-22'

function deuda(cambios: Partial<DeudaResumen>): DeudaResumen {
  return {
    id: 'd', sentido: 'debes', tipo: 'persona', nombre: 'Juan', moneda: 'ARS', saldo: '1000',
    falta_pagar: null, cantidad_cuotas: null, cuotas_pagas: 0, proximo: null, cuotas_atrasadas: 0,
    dias_atraso: 0, es_estimado: false, costo_mensual: null, ...cambios,
  }
}

function pago(cambios: Partial<PagoPendiente>): PagoPendiente {
  return {
    deuda_id: 'd', nombre: 'Juan', sentido: 'debes', tipo: 'persona', moneda: 'ARS',
    numero_cuota: null, fecha: '2026-12-23', monto: '1000', es_estimado: false, atrasado: false,
    dias_atraso: 0, billetera_id: null, billetera_nombre: null, ...cambios,
  }
}

function resumen(cambios: Partial<ResumenDeudas>): ResumenDeudas {
  return {
    hoy: HOY, debes: [], te_deben: [], total_debes: {}, total_te_deben: {}, pagos_proximos: [],
    con_atraso: 0, ...cambios,
  }
}

describe('Deudas fuera de su pantalla (DT)', () => {
  it('DT.1 sin deudas de ese lado o en esa moneda no se muestra nada', () => {
    const r = resumen({ debes: [deuda({ moneda: 'USD' })], total_debes: { USD: '50' } })
    expect(ladoDeDeudas(r, 'debes', 'ARS')).toBeNull()
    expect(ladoDeDeudas(r, 'te_deben', 'USD')).toBeNull()
    expect(ladoDeDeudas(r, 'debes', 'USD')).toMatchObject({ monto: 50, linea: '1 deuda' })
  })

  it('DT.2 lo vencido primero, de cada lado con sus palabras', () => {
    const vencida = { cuotas_atrasadas: 1, dias_atraso: 3 }
    const r = resumen({
      debes: [deuda(vencida), deuda({ id: 'x' })],
      te_deben: [deuda({ sentido: 'te_deben', ...vencida }), deuda({ sentido: 'te_deben', ...vencida })],
      total_debes: { ARS: '2000' },
      total_te_deben: { ARS: '700' },
      pagos_proximos: [pago({})],
    })
    expect(ladoDeDeudas(r, 'debes', 'ARS')).toEqual({
      monto: 2000, linea: '1 deuda con un pago vencido', atrasada: true,
    })
    expect(ladoDeDeudas(r, 'te_deben', 'ARS')).toEqual({
      monto: 700, linea: '2 personas se pasaron de la fecha', atrasada: true,
    })
  })

  it('DT.3 si nada venció, lo próximo de ese lado y de esa moneda', () => {
    const r = resumen({
      debes: [deuda({})],
      te_deben: [deuda({ sentido: 'te_deben', nombre: 'Ana' })],
      pagos_proximos: [
        pago({ nombre: 'Dólares', moneda: 'USD', fecha: HOY }),
        pago({ nombre: 'Ana', sentido: 'te_deben', fecha: HOY }),
        pago({ nombre: 'Banco Nación' }),
      ],
    })
    expect(ladoDeDeudas(r, 'debes', 'ARS')?.linea).toBe('Banco Nación, mañana')
    expect(ladoDeDeudas(r, 'te_deben', 'ARS')?.linea).toBe('Ana, hoy')
  })

  it('DT.4 sin fechas, cuántas hay', () => {
    const r = resumen({ te_deben: [deuda({ sentido: 'te_deben' }), deuda({ sentido: 'te_deben' })] })
    expect(ladoDeDeudas(r, 'te_deben', 'ARS')?.linea).toBe('2 personas')
  })

  it('DT.5 el enlace lleva a esa deuda', () => {
    expect(enlaceDeuda('abc')).toBe('/app/deudas?deuda=abc')
    expect(enlaceDeuda(null)).toBe('/app/deudas')
  })
})
