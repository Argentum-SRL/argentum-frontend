import { describe, expect, it } from 'vitest'
import type { Billetera, TarjetaCredito } from '@/types'
import { nombreCuenta } from '@/lib/utils/cuentas.utils'
import {
  configInicial, cuentasPagoTarjeta, errorConfig, hayQuePreguntarVencidos, payloadDebito, textoEstado, textosVencidos, textoVencidoAMano,
} from './debitoAutomatico'

function cuenta(id: string, cambios: Partial<Billetera> = {}): Billetera {
  return {
    id, nombre: id, moneda: 'ARS', estado: 'activa', es_efectivo: false, es_inversion: false, saldo_actual: 1000, ...cambios,
  } as Billetera
}

const galicia = cuenta('Galicia')
const nacion = cuenta('Nación')
const dolares = cuenta('Caja en dólares', { moneda: 'USD' })
const vieja = cuenta('Cuenta vieja', { estado: 'archivada' } as Partial<Billetera>)
const todas = [galicia, nacion, dolares, vieja]
const visa = { billetera_id: 'Nación' } as TarjetaCredito

describe('débito automático de la tarjeta', () => {
  it('ofrece solo cuentas activas de esa moneda', () => {
    expect(cuentasPagoTarjeta(todas, 'ARS').map((b) => b.id)).toEqual(['Galicia', 'Nación'])
    expect(cuentasPagoTarjeta(todas, 'USD').map((b) => b.id)).toEqual(['Caja en dólares'])
  })

  it('arranca apagado, por el total y desde la cuenta de la tarjeta', () => {
    expect(configInicial(visa, todas)).toEqual({
      debito_automatico: false,
      debito_automatico_monto: 'total',
      debito_automatico_billetera_id: 'Nación',
      debito_automatico_dolares: 'pesos',
      debito_automatico_billetera_usd_id: 'Caja en dólares',
    })
  })

  it('respeta lo guardado, y si esa cuenta ya no está propone otra', () => {
    const guardada = { ...visa, debito_automatico: true, debito_automatico_monto: 'minimo' as const, debito_automatico_dolares: 'no' as const }
    expect(configInicial({ ...guardada, debito_automatico_billetera_id: 'Galicia' }, todas)).toMatchObject({
      debito_automatico: true, debito_automatico_monto: 'minimo', debito_automatico_billetera_id: 'Galicia', debito_automatico_dolares: 'no',
    })
    expect(configInicial({ ...guardada, debito_automatico_billetera_id: 'Cuenta vieja' }, todas).debito_automatico_billetera_id).toBe('Nación')
    expect(configInicial(visa, [vieja]).debito_automatico_billetera_id).toBeNull()
  })

  it('solo pide la cuenta que hace falta', () => {
    const base = { ...configInicial(visa, todas), debito_automatico: true }
    expect(errorConfig(base)).toEqual({})
    expect(errorConfig({ ...base, debito_automatico: false, debito_automatico_billetera_id: null })).toEqual({})
    expect(errorConfig({ ...base, debito_automatico_billetera_id: null })).toEqual({
      debito_automatico_billetera_id: 'Elegí de qué cuenta en pesos se paga la tarjeta.',
    })
    expect(errorConfig({ ...base, debito_automatico_billetera_usd_id: null })).toEqual({})
    expect(errorConfig({ ...base, debito_automatico_dolares: 'dolares', debito_automatico_billetera_usd_id: null })).toEqual({
      debito_automatico_billetera_usd_id: 'Elegí de qué cuenta en dólares se paga la tarjeta.',
    })
  })

  it('dice cómo está', () => {
    expect(textoEstado(visa, todas)).toBe('Débito automático: apagado')
    const prendida = { ...visa, debito_automatico: true, debito_automatico_billetera_id: 'Galicia' }
    expect(textoEstado(prendida, todas)).toBe(`Se paga sola: el total, desde ${nombreCuenta(galicia)}`)
    expect(textoEstado({ ...prendida, debito_automatico_monto: 'minimo' }, todas)).toBe(`Se paga sola: el mínimo, desde ${nombreCuenta(galicia)}`)
    expect(textoEstado(prendida, [])).toBe('Se paga sola: el total')
  })

  it('aclara que lo que ya venció se paga a mano', () => {
    expect(textoVencidoAMano({ debito_automatico: true }, true)).toBe('Lo que ya venció lo pagás vos.')
    expect(textoVencidoAMano({ debito_automatico: true }, false)).toBeNull()
    expect(textoVencidoAMano({ debito_automatico: true })).toBeNull()
    expect(textoVencidoAMano({ debito_automatico: false }, true)).toBeNull()
  })
})

describe('resúmenes que ya habían vencido', () => {
  const prendida = { debito_automatico: true, debito_automatico_dolares: 'pesos' as const }

  it('pregunta al prenderlo o al empezar a anotar los dólares', () => {
    expect(hayQuePreguntarVencidos({ debito_automatico: false }, prendida)).toBe(true)
    expect(hayQuePreguntarVencidos({}, prendida)).toBe(true)
    expect(hayQuePreguntarVencidos({ ...prendida, debito_automatico_dolares: 'no' }, prendida)).toBe(true)
    expect(hayQuePreguntarVencidos(prendida, { ...prendida, debito_automatico_dolares: 'dolares' })).toBe(false)
    expect(hayQuePreguntarVencidos(prendida, { ...prendida, debito_automatico_dolares: 'no' })).toBe(false)
    expect(hayQuePreguntarVencidos({ debito_automatico: false }, { ...prendida, debito_automatico: false })).toBe(false)
  })

  it('solo dice que los cobraron si la persona lo dijo', () => {
    const config = { ...configInicial(visa, todas), debito_automatico: true }
    const vencidos = [{ vencimiento: '2026-11-10', moneda: 'ARS' as const, monto: 50000 }]
    expect(payloadDebito(config, true, vencidos, 'cobrados').debito_automatico_vencidos).toBe('cobrados')
    expect(payloadDebito(config, true, vencidos, null).debito_automatico_vencidos).toBe('pendientes')
    expect(payloadDebito(config, true, [], 'cobrados')).toEqual(config)
    expect(payloadDebito(config, false, vencidos, 'cobrados')).toEqual(config)
    expect(payloadDebito({ ...config, debito_automatico: false }, true, vencidos, 'cobrados')).toEqual({ debito_automatico: false })
  })

  it('habla de uno o de varios', () => {
    expect(textosVencidos(1).pregunta).toBe('¿El banco ya te cobró este resumen?')
    expect(textosVencidos(2).pregunta).toBe('¿El banco ya te cobró estos resúmenes?')
  })
})
