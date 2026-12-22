import { describe, expect, it } from 'vitest'
import type { CuentaDescubierto } from '@/types/deudas'
import {
  accionesNegativo, consecuencia, OPCIONES_DESCUBIERTO, preguntaDeInicio, primerRenglon,
} from './descubierto'

function cuenta(cambios: Partial<CuentaDescubierto>): CuentaDescubierto {
  return {
    billetera_id: 'b', nombre: 'Santander', moneda: 'ARS', saldo: '-5000', estado: 'pregunta',
    respuesta: null, puede_tener_descubierto: true, deuda_id: null, usado: '0',
    texto: 'Santander quedó en -$5.000.\n¿Tu banco te deja quedar en negativo?', ...cambios,
  }
}

describe('Cuenta en negativo (DN)', () => {
  it('DN.1 una sola pregunta de Sí, No o No sé, sin datos técnicos', () => {
    expect(OPCIONES_DESCUBIERTO.map((o) => o.value)).toEqual(['si', 'no', 'no_se'])
    expect(consecuencia('si')).toContain('estimado')
    expect(consecuencia('no')).toBe(consecuencia('no_se'))
    expect(consecuencia('no')).toContain('falta anotar algo')
  })

  it('DN.2 en Inicio, solo lo que falta contestar y de a una', () => {
    const lista = [
      cuenta({ billetera_id: 'efectivo', estado: 'falta_anotar' }),
      cuenta({ billetera_id: 'uno' }),
      cuenta({ billetera_id: 'dos' }),
    ]
    expect(preguntaDeInicio(lista)?.billetera_id).toBe('uno')
    expect(preguntaDeInicio(lista.slice(0, 1))).toBeNull()
  })

  it('DN.3 qué se puede hacer en cada caso; al día, nada', () => {
    expect(accionesNegativo(cuenta({}))).toEqual(['contestar', 'actualizar'])
    expect(accionesNegativo(cuenta({ estado: 'falta_anotar' }))).toEqual(['actualizar', 'cambiar'])
    expect(accionesNegativo(cuenta({ estado: 'falta_anotar', puede_tener_descubierto: false })))
      .toEqual(['actualizar'])
    expect(accionesNegativo(cuenta({ estado: 'descubierto', usado: '5000' })))
      .toEqual(['ver_deuda', 'cambiar'])
    expect(accionesNegativo(cuenta({ estado: 'descubierto' }))).toEqual(['cambiar'])
    expect(accionesNegativo(cuenta({ estado: 'al_dia' }))).toEqual([])
  })

  it('DN.4 el aviso usa el primer renglón del servidor', () => {
    expect(primerRenglon(cuenta({}).texto)).toBe('Santander quedó en -$5.000.')
  })
})
