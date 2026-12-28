import { describe, expect, it } from 'vitest'
import type { Billetera } from '@/types'
import {
  cuentaEnPesosDeUnMovimientoEnDolares,
  cuentasParaElegir,
} from './cuentasDeTransaccion'

function crearBilletera(overrides: Partial<Billetera> & { id: string; nombre: string }): Billetera {
  return {
    moneda: 'ARS',
    saldo_actual: 1000,
    saldo_inicial: 0,
    es_principal: false,
    es_efectivo: false,
    estado: 'activa',
    fecha_creacion: '2026-01-01T00:00:00Z',
    tiene_transacciones: false,
    ...overrides,
  }
}

const BANCO_ARS = crearBilletera({
  id: 'banco-ars',
  nombre: 'Galicia',
  moneda: 'ARS',
  saldo_actual: 50000,
  es_principal: true,
})

const BANCO_ARS_2 = crearBilletera({
  id: 'banco-ars-2',
  nombre: 'Mercado Pago',
  moneda: 'ARS',
  saldo_actual: 20000,
})

const EFECTIVO_ARS = crearBilletera({
  id: 'efectivo-ars',
  nombre: 'Efectivo',
  moneda: 'ARS',
  saldo_actual: 15000,
  es_efectivo: true,
})

const BANCO_USD = crearBilletera({
  id: 'banco-usd',
  nombre: 'Galicia USD',
  moneda: 'USD',
  saldo_actual: 500,
})

const EFECTIVO_USD = crearBilletera({
  id: 'efectivo-usd',
  nombre: 'Efectivo',
  moneda: 'USD',
  saldo_actual: 200,
  es_efectivo: true,
})

const TODAS: Billetera[] = [BANCO_ARS, BANCO_ARS_2, EFECTIVO_ARS, BANCO_USD, EFECTIVO_USD]
const EN_PESOS: Billetera[] = [BANCO_ARS, BANCO_ARS_2, EFECTIVO_ARS]
const EN_DOLARES: Billetera[] = [BANCO_USD, EFECTIVO_USD]

describe('cuentasDeTransaccion', () => {
  describe('cuentaEnPesosDeUnMovimientoEnDolares', () => {
    it('devuelve la cuenta en pesos (efectivo o banco) para un movimiento en dólares hecho con pesos', () => {
      expect(
        cuentaEnPesosDeUnMovimientoEnDolares(
          {
            moneda: 'ARS',
            moneda_original: 'USD',
            monto_original: 100,
            billetera_id: EFECTIVO_ARS.id,
          },
          TODAS,
        ),
      ).toEqual(EFECTIVO_ARS)

      expect(
        cuentaEnPesosDeUnMovimientoEnDolares(
          {
            moneda: 'ARS',
            moneda_original: 'USD',
            monto_original: 50,
            billetera_id: BANCO_ARS.id,
          },
          TODAS,
        ),
      ).toEqual(BANCO_ARS)
    })

    it('devuelve null si falta la transacción o no es en dólares pagado con pesos', () => {
      expect(cuentaEnPesosDeUnMovimientoEnDolares(null, TODAS)).toBeNull()
      expect(cuentaEnPesosDeUnMovimientoEnDolares(undefined, TODAS)).toBeNull()
      expect(
        cuentaEnPesosDeUnMovimientoEnDolares(
          {
            moneda: 'USD',
            moneda_original: 'USD',
            monto_original: 100,
            billetera_id: BANCO_USD.id,
          },
          TODAS,
        ),
      ).toBeNull()
      expect(
        cuentaEnPesosDeUnMovimientoEnDolares(
          {
            moneda: 'ARS',
            moneda_original: null,
            monto_original: null,
            billetera_id: EFECTIVO_ARS.id,
          },
          TODAS,
        ),
      ).toBeNull()
      expect(
        cuentaEnPesosDeUnMovimientoEnDolares(
          {
            moneda: 'ARS',
            moneda_original: 'ARS',
            monto_original: 100,
            billetera_id: EFECTIVO_ARS.id,
          },
          TODAS,
        ),
      ).toBeNull()
      expect(
        cuentaEnPesosDeUnMovimientoEnDolares(
          {
            moneda: 'ARS',
            moneda_original: 'USD',
            monto_original: 0,
            billetera_id: EFECTIVO_ARS.id,
          },
          TODAS,
        ),
      ).toBeNull()
      expect(
        cuentaEnPesosDeUnMovimientoEnDolares(
          {
            moneda: 'ARS',
            moneda_original: 'USD',
            monto_original: -10,
            billetera_id: EFECTIVO_ARS.id,
          },
          TODAS,
        ),
      ).toBeNull()
    })

    it('devuelve null si la billetera no existe o no es en pesos', () => {
      expect(
        cuentaEnPesosDeUnMovimientoEnDolares(
          {
            moneda: 'ARS',
            moneda_original: 'USD',
            monto_original: 100,
            billetera_id: 'inexistente',
          },
          TODAS,
        ),
      ).toBeNull()
      expect(
        cuentaEnPesosDeUnMovimientoEnDolares(
          {
            moneda: 'ARS',
            moneda_original: 'USD',
            monto_original: 100,
            billetera_id: BANCO_USD.id,
          },
          TODAS,
        ),
      ).toBeNull()
    })
  })

  describe('cuentasParaElegir', () => {
    it('mantiene el comportamiento común en pesos para débito y efectivo', () => {
      const debitoArs = cuentasParaElegir({
        billeterasMoneda: EN_PESOS,
        utiles: TODAS,
        metodoPago: 'debito',
        tipo: 'egreso',
        moneda: 'ARS',
        sinTarjeta: false,
        guardada: null,
      })
      expect(debitoArs.map((b) => b.id)).toEqual([BANCO_ARS.id, BANCO_ARS_2.id])

      const efectivoArs = cuentasParaElegir({
        billeterasMoneda: EN_PESOS,
        utiles: TODAS,
        metodoPago: 'efectivo',
        tipo: 'egreso',
        moneda: 'ARS',
        sinTarjeta: false,
        guardada: null,
      })
      expect(efectivoArs.map((b) => b.id)).toEqual([EFECTIVO_ARS.id])
    })

    it('en dólares sin cuenta guardada incluye bancos en pesos para débito pero nunca efectivo en pesos', () => {
      const debitoUsd = cuentasParaElegir({
        billeterasMoneda: EN_DOLARES,
        utiles: TODAS,
        metodoPago: 'debito',
        tipo: 'egreso',
        moneda: 'USD',
        sinTarjeta: false,
        guardada: null,
      })
      expect(debitoUsd.map((b) => b.id)).toEqual([BANCO_ARS.id, BANCO_ARS_2.id, BANCO_USD.id])

      const efectivoUsdNuevo = cuentasParaElegir({
        billeterasMoneda: EN_DOLARES,
        utiles: TODAS,
        metodoPago: 'efectivo',
        tipo: 'egreso',
        moneda: 'USD',
        sinTarjeta: false,
        guardada: null,
      })
      expect(efectivoUsdNuevo.map((b) => b.id)).toEqual([EFECTIVO_USD.id])
    })

    it('incluye la cuenta de efectivo en pesos guardada con método efectivo y con método débito', () => {
      const conEfectivo = cuentasParaElegir({
        billeterasMoneda: EN_DOLARES,
        utiles: TODAS,
        metodoPago: 'efectivo',
        tipo: 'egreso',
        moneda: 'USD',
        sinTarjeta: false,
        guardada: EFECTIVO_ARS,
      })
      expect(conEfectivo.map((b) => b.id)).toContain(EFECTIVO_ARS.id)
      expect(conEfectivo.map((b) => b.id)).toContain(EFECTIVO_USD.id)

      const conDebito = cuentasParaElegir({
        billeterasMoneda: EN_DOLARES,
        utiles: TODAS,
        metodoPago: 'debito',
        tipo: 'egreso',
        moneda: 'USD',
        sinTarjeta: false,
        guardada: EFECTIVO_ARS,
      })
      expect(conDebito.map((b) => b.id)).toContain(EFECTIVO_ARS.id)
      expect(conDebito.map((b) => b.id)).toContain(BANCO_USD.id)
    })

    it('conserva efectivo en pesos cuando no hay efectivo en dólares', () => {
      const sinEfectivoUsd = cuentasParaElegir({
        billeterasMoneda: [BANCO_USD],
        utiles: [BANCO_USD, EFECTIVO_ARS],
        metodoPago: 'efectivo',
        tipo: 'egreso',
        moneda: 'USD',
        sinTarjeta: false,
        guardada: EFECTIVO_ARS,
      })
      expect(sinEfectivoUsd.map((b) => b.id)).toEqual([EFECTIVO_ARS.id])
    })

    it('no agrega efectivo en pesos al pasar a pesos con débito, ni en ingreso, sinTarjeta o crédito', () => {
      const enPesosConDebito = cuentasParaElegir({
        billeterasMoneda: EN_PESOS,
        utiles: TODAS,
        metodoPago: 'debito',
        tipo: 'egreso',
        moneda: 'ARS',
        sinTarjeta: false,
        guardada: EFECTIVO_ARS,
      })
      expect(enPesosConDebito.map((b) => b.id)).not.toContain(EFECTIVO_ARS.id)

      const sinTarjeta = cuentasParaElegir({
        billeterasMoneda: EN_DOLARES,
        utiles: TODAS,
        metodoPago: 'debito',
        tipo: 'egreso',
        moneda: 'USD',
        sinTarjeta: true,
        guardada: EFECTIVO_ARS,
      })
      expect(sinTarjeta.map((b) => b.id)).toEqual([BANCO_USD.id])

      const ingreso = cuentasParaElegir({
        billeterasMoneda: EN_DOLARES,
        utiles: TODAS,
        metodoPago: 'efectivo',
        tipo: 'ingreso',
        moneda: 'USD',
        sinTarjeta: false,
        guardada: EFECTIVO_ARS,
      })
      expect(ingreso.map((b) => b.id)).toEqual([EFECTIVO_USD.id])
    })

    it('no duplica una cuenta bancaria en pesos guardada que ya figura en la lista', () => {
      const lista = cuentasParaElegir({
        billeterasMoneda: EN_DOLARES,
        utiles: TODAS,
        metodoPago: 'debito',
        tipo: 'egreso',
        moneda: 'USD',
        sinTarjeta: false,
        guardada: BANCO_ARS,
      })
      expect(lista.filter((b) => b.id === BANCO_ARS.id)).toHaveLength(1)
    })

    it('acepta transferencia si la cuenta de efectivo en pesos se guardó con transferencia', () => {
      const sinMetodoGuardado = cuentasParaElegir({
        billeterasMoneda: EN_DOLARES,
        utiles: TODAS,
        metodoPago: 'transferencia',
        tipo: 'egreso',
        moneda: 'USD',
        sinTarjeta: false,
        guardada: EFECTIVO_ARS,
      })
      expect(sinMetodoGuardado.map((b) => b.id)).not.toContain(EFECTIVO_ARS.id)

      const conMetodoGuardado = cuentasParaElegir({
        billeterasMoneda: EN_DOLARES,
        utiles: TODAS,
        metodoPago: 'transferencia',
        tipo: 'egreso',
        moneda: 'USD',
        sinTarjeta: false,
        guardada: EFECTIVO_ARS,
        metodoGuardado: 'transferencia',
      })
      expect(conMetodoGuardado.map((b) => b.id)).toContain(EFECTIVO_ARS.id)
    })
  })
})
