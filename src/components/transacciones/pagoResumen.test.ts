import { describe, expect, it } from 'vitest'
import type { PagoResumen } from '@/types'
import {
  camposPago,
  categoriaDeCompras,
  claveSimulacionPago,
  errorPago,
  esPagoResumen,
  llevaDiferencia,
} from './pagoResumen'

const PAGO_BASE: PagoResumen = {
  monto_total: 15000,
  moneda: 'ARS',
  diferencia_monto: 5000,
  diferencia_tipo: 'cargos_banco',
  diferencia_categoria_id: null,
  diferencia_subcategoria_id: null,
}

describe('pagoResumen', () => {
  describe('esPagoResumen', () => {
    it('devuelve true si pago_resumen_vencimiento tiene fecha', () => {
      expect(esPagoResumen({ pago_resumen_vencimiento: '2026-12-10' })).toBe(true)
    })

    it('devuelve false si pago_resumen_vencimiento es nulo, vacío o falta la transacción', () => {
      expect(esPagoResumen({ pago_resumen_vencimiento: null })).toBe(false)
      expect(esPagoResumen({ pago_resumen_vencimiento: undefined })).toBe(false)
      expect(esPagoResumen({ pago_resumen_vencimiento: '' })).toBe(false)
      expect(esPagoResumen(null)).toBe(false)
      expect(esPagoResumen(undefined)).toBe(false)
    })
  })

  describe('llevaDiferencia', () => {
    it('devuelve true si es pago del resumen y no tiene moneda_original', () => {
      expect(llevaDiferencia({ pago_resumen_vencimiento: '2026-12-10', moneda_original: null })).toBe(true)
      expect(llevaDiferencia({ pago_resumen_vencimiento: '2026-12-10' })).toBe(true)
    })

    it('devuelve false si es pago del resumen hecho en pesos para dólares (tiene moneda_original)', () => {
      const txDolaresConPesos = {
        pago_resumen_vencimiento: '2026-12-10',
        moneda_original: 'USD' as const,
      }
      expect(esPagoResumen(txDolaresConPesos)).toBe(true)
      expect(llevaDiferencia(txDolaresConPesos)).toBe(false)
    })

    it('devuelve false si no es pago del resumen o falta la transacción', () => {
      expect(llevaDiferencia({ pago_resumen_vencimiento: null, moneda_original: null })).toBe(false)
      expect(llevaDiferencia(null)).toBe(false)
      expect(llevaDiferencia(undefined)).toBe(false)
    })
  })

  describe('categoriaDeCompras', () => {
    const guardada = { diferencia_categoria_id: 'cat-1', diferencia_subcategoria_id: 'sub-1' }

    it('trae la categoría guardada solo si la diferencia eran compras', () => {
      expect(categoriaDeCompras({ ...PAGO_BASE, ...guardada, diferencia_tipo: 'compras_no_cargadas' }))
        .toEqual({ categoriaId: 'cat-1', subcategoriaId: 'sub-1' })
    })

    it('empieza vacía si eran cargos o intereses, o si no había diferencia', () => {
      const vacia = { categoriaId: null, subcategoriaId: null }
      expect(categoriaDeCompras({ ...PAGO_BASE, ...guardada, diferencia_tipo: 'cargos_banco' })).toEqual(vacia)
      expect(categoriaDeCompras({ ...PAGO_BASE, ...guardada, diferencia_tipo: 'intereses' })).toEqual(vacia)
      expect(categoriaDeCompras(null)).toEqual(vacia)
    })
  })

  describe('claveSimulacionPago', () => {
    it('devuelve null si falta pago o id', () => {
      expect(claveSimulacionPago(null, 'tx-1', 20000, 'ARS')).toBeNull()
      expect(claveSimulacionPago(PAGO_BASE, null, 20000, 'ARS')).toBeNull()
      expect(claveSimulacionPago(PAGO_BASE, '', 20000, 'ARS')).toBeNull()
    })

    it('devuelve null si monto no es mayor a 0', () => {
      expect(claveSimulacionPago(PAGO_BASE, 'tx-1', null, 'ARS')).toBeNull()
      expect(claveSimulacionPago(PAGO_BASE, 'tx-1', 0, 'ARS')).toBeNull()
      expect(claveSimulacionPago(PAGO_BASE, 'tx-1', -100, 'ARS')).toBeNull()
      expect(claveSimulacionPago(PAGO_BASE, 'tx-1', Number.NaN, 'ARS')).toBeNull()
    })

    it('devuelve null si monto y moneda coinciden con pago', () => {
      expect(claveSimulacionPago(PAGO_BASE, 'tx-1', 15000, 'ARS')).toBeNull()
      const pagoConString = {
        ...PAGO_BASE,
        monto_total: '15000.00' as unknown as number,
      }
      expect(claveSimulacionPago(pagoConString, 'tx-1', 15000, 'ARS')).toBeNull()
    })

    it('arma la clave cuando cambia el monto o la moneda', () => {
      expect(claveSimulacionPago(PAGO_BASE, 'tx-1', 18000, 'ARS')).toBe('tx-1|18000|ARS')
      expect(claveSimulacionPago(PAGO_BASE, 'tx-1', 15000, 'USD')).toBe('tx-1|15000|USD')
    })
  })

  describe('errorPago', () => {
    const baseOk = {
      cargando: false,
      error: null,
      diferencia: 0,
      tipo: 'cargos_banco' as const,
      categoriaId: null,
      dolaresConPesos: false,
    }

    it('devuelve null cuando no hay errores', () => {
      expect(errorPago(baseOk)).toBeNull()
      expect(errorPago({ ...baseOk, diferencia: 5000, tipo: 'cargos_banco' })).toBeNull()
      expect(errorPago({ ...baseOk, diferencia: 5000, tipo: 'intereses' })).toBeNull()
      expect(
        errorPago({
          ...baseOk,
          diferencia: 5000,
          tipo: 'compras_no_cargadas',
          categoriaId: 'cat-1',
        }),
      ).toBeNull()
      expect(
        errorPago({
          ...baseOk,
          diferencia: 0,
          tipo: 'compras_no_cargadas',
          categoriaId: null,
        }),
      ).toBeNull()
    })

    it('prioriza dolaresConPesos sobre el resto', () => {
      expect(
        errorPago({
          cargando: true,
          error: 'Error del servidor.',
          diferencia: 5000,
          tipo: 'compras_no_cargadas',
          categoriaId: null,
          dolaresConPesos: true,
        }),
      ).toEqual({
        campo: 'billetera_id',
        mensaje: 'Para pagar dólares con pesos, borrá el pago y cargalo de nuevo.',
      })
    })

    it('prioriza cargando sobre error y categoría faltante', () => {
      expect(
        errorPago({
          cargando: true,
          error: 'Error del servidor.',
          diferencia: 5000,
          tipo: 'compras_no_cargadas',
          categoriaId: null,
          dolaresConPesos: false,
        }),
      ).toEqual({
        campo: 'monto',
        mensaje: 'Esperá un segundo: falta ver cuánto se debía.',
      })
    })

    it('prioriza error del servidor sobre categoría faltante', () => {
      expect(
        errorPago({
          cargando: false,
          error: 'No se pudo revisar el pago.',
          diferencia: 5000,
          tipo: 'compras_no_cargadas',
          categoriaId: null,
          dolaresConPesos: false,
        }),
      ).toEqual({
        campo: 'monto',
        mensaje: 'No se pudo revisar el pago.',
      })
    })

    it('exige categoría cuando hay diferencia y se elige compras_no_cargadas', () => {
      expect(
        errorPago({
          ...baseOk,
          diferencia: 2500,
          tipo: 'compras_no_cargadas',
          categoriaId: null,
        }),
      ).toEqual({
        campo: 'diferencia',
        mensaje: 'Elegí la categoría de las compras que no cargaste.',
      })
      expect(
        errorPago({
          ...baseOk,
          diferencia: 2500,
          tipo: 'compras_no_cargadas',
          categoriaId: '',
        }),
      ).toEqual({
        campo: 'diferencia',
        mensaje: 'Elegí la categoría de las compras que no cargaste.',
      })
    })
  })

  describe('camposPago', () => {
    it('devuelve solo monto_total_pago cuando no hay diferencia', () => {
      expect(
        camposPago({
          total: 10000,
          diferencia: 0,
          tipo: 'compras_no_cargadas',
          categoriaId: 'cat-1',
          subcategoriaId: 'sub-1',
        }),
      ).toEqual({ monto_total_pago: 10000 })
    })

    it('incluye diferencia_tipo para cargos_banco e intereses cuando diferencia > 0', () => {
      expect(
        camposPago({
          total: 15000,
          diferencia: 5000,
          tipo: 'cargos_banco',
          categoriaId: 'cat-1',
          subcategoriaId: 'sub-1',
        }),
      ).toEqual({
        monto_total_pago: 15000,
        diferencia_tipo: 'cargos_banco',
      })

      expect(
        camposPago({
          total: 15000,
          diferencia: 5000,
          tipo: 'intereses',
          categoriaId: null,
          subcategoriaId: null,
        }),
      ).toEqual({
        monto_total_pago: 15000,
        diferencia_tipo: 'intereses',
      })
    })

    it('incluye categoría y subcategoría (o null) para compras_no_cargadas', () => {
      expect(
        camposPago({
          total: 15000,
          diferencia: 5000,
          tipo: 'compras_no_cargadas',
          categoriaId: 'cat-1',
          subcategoriaId: 'sub-1',
        }),
      ).toEqual({
        monto_total_pago: 15000,
        diferencia_tipo: 'compras_no_cargadas',
        diferencia_categoria_id: 'cat-1',
        diferencia_subcategoria_id: 'sub-1',
      })

      expect(
        camposPago({
          total: 15000,
          diferencia: 5000,
          tipo: 'compras_no_cargadas',
          categoriaId: 'cat-1',
          subcategoriaId: null,
        }),
      ).toEqual({
        monto_total_pago: 15000,
        diferencia_tipo: 'compras_no_cargadas',
        diferencia_categoria_id: 'cat-1',
        diferencia_subcategoria_id: null,
      })

      expect(
        camposPago({
          total: 15000,
          diferencia: 5000,
          tipo: 'compras_no_cargadas',
          categoriaId: 'cat-1',
          subcategoriaId: '',
        }),
      ).toEqual({
        monto_total_pago: 15000,
        diferencia_tipo: 'compras_no_cargadas',
        diferencia_categoria_id: 'cat-1',
        diferencia_subcategoria_id: null,
      })
    })
  })
})
