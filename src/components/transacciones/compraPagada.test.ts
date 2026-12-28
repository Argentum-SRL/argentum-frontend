import { describe, expect, it } from 'vitest'
import type { PagoQueSobra } from '@/types'
import { formatMonto } from '@/utils/format'
import {
  armarPedido,
  campoMontoPago,
  deMas,
  diferenciaInicial,
  etiquetaOpcionTodo,
  etiquetaPago,
  hayDeMas,
  leyendaDeMas,
  montoPasado,
  montosIniciales,
  textoPagado,
} from './compraPagada'

function pago(cambios: Partial<PagoQueSobra> = {}): PagoQueSobra {
  return {
    pago_id: 'p1',
    fecha: '2026-01-05',
    vencimiento: '2026-01-10',
    tarjeta_nombre: 'Visa •••• 1506',
    moneda: 'ARS',
    monto_total: 160000,
    monto_necesario: 100000,
    en_pesos: null,
    diferencia_tipo: null,
    diferencia_categoria_id: null,
    diferencia_subcategoria_id: null,
    ...cambios,
  }
}

describe('compraPagada', () => {
  describe('textoPagado', () => {
    it('arma el texto exacto para un pago en pesos', () => {
      const p = pago()
      expect(textoPagado([p])).toBe(
        `La pagaste con el resumen que vence el 10/01. Sin esta compra, ese resumen es de ${formatMonto(100000, 'ARS')} y figura un pago de ${formatMonto(160000, 'ARS')}.`,
      )
    })

    it('arma el texto exacto para un pago en dólares', () => {
      const p = pago({
        moneda: 'USD',
        vencimiento: '2026-02-05',
        monto_necesario: 40,
        monto_total: 65,
      })
      expect(textoPagado([p])).toBe(
        `La pagaste con el resumen que vence el 05/02. Sin esta compra, ese resumen es de ${formatMonto(40, 'USD')} y figura un pago de ${formatMonto(65, 'USD')}.`,
      )
    })

    it('arma el texto exacto cuando hubo varios pagos', () => {
      const pagos = [pago({ pago_id: 'p1' }), pago({ pago_id: 'p2', moneda: 'USD', monto_total: 50, monto_necesario: 30 })]
      expect(textoPagado(pagos)).toBe(
        'La pagaste en 2 pagos de la tarjeta. Sin esta compra, alcanza con menos de lo que figura pagado.',
      )
    })
  })

  describe('etiquetas y valores iniciales', () => {
    it('muestra el monto en la opción todo con un pago y texto genérico con varios', () => {
      expect(etiquetaOpcionTodo([pago()])).toBe(`Pagué ${formatMonto(160000, 'ARS')}`)
      expect(etiquetaOpcionTodo([pago({ moneda: 'USD', monto_total: 80 })])).toBe(`Pagué ${formatMonto(80, 'USD')}`)
      expect(etiquetaOpcionTodo([pago({ pago_id: 'p1' }), pago({ pago_id: 'p2' })])).toBe('Pagué todo eso')
    })

    it('etiqueta cada campo según haya uno o varios pagos', () => {
      const p1 = pago({ pago_id: 'p1', fecha: '2026-01-05' })
      const p2 = pago({ pago_id: 'p2', fecha: '2026-02-08' })
      expect(etiquetaPago([p1], p1)).toBe('¿Cuánto pagaste?')
      expect(etiquetaPago([p1, p2], p1)).toBe('Pago del 05/01')
      expect(etiquetaPago([p1, p2], p2)).toBe('Pago del 08/02')
    })

    it('inicializa montos en monto_necesario y diferencia en la guardada o cargos_banco', () => {
      const p1 = pago({ pago_id: 'p1', monto_necesario: 100000 })
      const p2 = pago({ pago_id: 'p2', moneda: 'USD', monto_necesario: 25 })
      expect(montosIniciales([p1, p2])).toEqual({ p1: 100000, p2: 25 })

      expect(diferenciaInicial([p1])).toEqual({
        tipo: 'cargos_banco',
        categoriaId: null,
        subcategoriaId: null,
      })
      expect(
        diferenciaInicial([
          pago({
            diferencia_tipo: 'intereses',
            diferencia_categoria_id: 'cat-banco',
            diferencia_subcategoria_id: 'sub-int',
          }),
        ]),
      ).toEqual({
        tipo: 'intereses',
        categoriaId: null,
        subcategoriaId: null,
      })
      expect(
        diferenciaInicial([
          pago({
            diferencia_tipo: 'compras_no_cargadas',
            diferencia_categoria_id: 'cat-1',
            diferencia_subcategoria_id: 'sub-1',
          }),
        ]),
      ).toEqual({
        tipo: 'compras_no_cargadas',
        categoriaId: 'cat-1',
        subcategoriaId: 'sub-1',
      })
    })
  })

  describe('deMas y leyendaDeMas', () => {
    it('suma max(0, ingresado - monto_necesario) por moneda', () => {
      const pagos = [
        pago({ pago_id: 'p1', moneda: 'ARS', monto_necesario: 100000, monto_total: 160000 }),
        pago({ pago_id: 'p2', moneda: 'ARS', monto_necesario: 50000, monto_total: 70000 }),
        pago({ pago_id: 'p3', moneda: 'USD', monto_necesario: 30, monto_total: 50 }),
      ]
      const sobra = deMas(pagos, { p1: 160000, p2: 40000, p3: 50 })
      expect(sobra).toEqual({ ARS: 60000, USD: 20 })
      expect(hayDeMas(sobra)).toBe(true)
      expect(leyendaDeMas(sobra)).toBe(
        `Quedan ${formatMonto(60000, 'ARS')} y ${formatMonto(20, 'USD')} de más. ¿A qué corresponden?`,
      )
    })

    it('devuelve cero cuando ningún monto supera lo necesario', () => {
      const p = pago({ pago_id: 'p1', monto_necesario: 100000 })
      const sobra = deMas([p], { p1: 100000 })
      expect(sobra).toEqual({ ARS: 0, USD: 0 })
      expect(hayDeMas(sobra)).toBe(false)
    })

    it('arma la leyenda para una sola moneda (pesos o dólares)', () => {
      expect(leyendaDeMas({ ARS: 60000, USD: 0 })).toBe(
        `Quedan ${formatMonto(60000, 'ARS')} de más. ¿A qué corresponden?`,
      )
      expect(leyendaDeMas({ ARS: 0, USD: 15.5 })).toBe(
        `Quedan ${formatMonto(15.5, 'USD')} de más. ¿A qué corresponden?`,
      )
    })
  })

  describe('montoPasado (con error no se muestra lo que queda de más)', () => {
    const pagos = [pago({ pago_id: 'p1', monto_total: 160000 }), pago({ pago_id: 'p2', moneda: 'USD', monto_total: 50 })]

    it.each([
      [{ p1: 160000, p2: 50 }, false],
      [{ p1: 160000.01, p2: 50 }, true],
      [{ p1: 999999, p2: 0 }, true],
      [{ p1: 0, p2: 50.5 }, true],
      [{ p1: null, p2: undefined }, false],
      [{}, false],
    ])('%j', (montos, esperado) => {
      expect(montoPasado(pagos, montos, 'menos')).toBe(esperado)
      expect(montoPasado(pagos, montos, 'todo')).toBe(false)
    })
  })

  describe('armarPedido', () => {
    it('con eleccion todo usa monto_total de cada pago e incluye diferencia_tipo', () => {
      const p = pago({ pago_id: 'p1', monto_total: 160000, monto_necesario: 100000 })
      const res = armarPedido({
        pagos: [p],
        eleccion: 'todo',
        montos: { p1: 0 },
        tipo: 'cargos_banco',
        categoriaId: null,
        subcategoriaId: null,
      })
      expect(res).toEqual({
        ok: true,
        payload: {
          pagos: [{ pago_id: 'p1', monto_total: 160000 }],
          diferencia_tipo: 'cargos_banco',
        },
      })
    })

    it('con eleccion menos sin sobrante omite diferencia_tipo y acepta 0', () => {
      const p = pago({ pago_id: 'p1', monto_total: 160000, monto_necesario: 100000 })
      const resNecesario = armarPedido({
        pagos: [p],
        eleccion: 'menos',
        montos: { p1: 100000 },
        tipo: 'compras_no_cargadas',
        categoriaId: null,
        subcategoriaId: null,
      })
      expect(resNecesario).toEqual({
        ok: true,
        payload: {
          pagos: [{ pago_id: 'p1', monto_total: 100000 }],
        },
      })

      const resCero = armarPedido({
        pagos: [p],
        eleccion: 'menos',
        montos: { p1: 0 },
        tipo: 'cargos_banco',
        categoriaId: null,
        subcategoriaId: null,
      })
      expect(resCero).toEqual({
        ok: true,
        payload: {
          pagos: [{ pago_id: 'p1', monto_total: 0 }],
        },
      })
    })

    it('con eleccion menos y sobrante incluye diferencia_tipo y categoría si es compras_no_cargadas', () => {
      const p = pago({ pago_id: 'p1', moneda: 'USD', monto_total: 80, monto_necesario: 50 })
      const res = armarPedido({
        pagos: [p],
        eleccion: 'menos',
        montos: { p1: 65 },
        tipo: 'compras_no_cargadas',
        categoriaId: 'cat-1',
        subcategoriaId: 'sub-2',
      })
      expect(res).toEqual({
        ok: true,
        payload: {
          pagos: [{ pago_id: 'p1', monto_total: 65 }],
          diferencia_tipo: 'compras_no_cargadas',
          diferencia_categoria_id: 'cat-1',
          diferencia_subcategoria_id: 'sub-2',
        },
      })
    })

    it('valida monto faltante y monto mayor a lo que figura en pesos y dólares', () => {
      const pArs = pago({ pago_id: 'p1', moneda: 'ARS', monto_total: 160000, monto_necesario: 100000 })
      const pUsd = pago({ pago_id: 'p2', moneda: 'USD', monto_total: 80, monto_necesario: 50 })

      const falta = armarPedido({
        pagos: [pArs],
        eleccion: 'menos',
        montos: { p1: null },
        tipo: 'cargos_banco',
        categoriaId: null,
        subcategoriaId: null,
      })
      expect(falta).toEqual({
        ok: false,
        errores: { [campoMontoPago('p1')]: 'Ingresá cuánto pagaste.' },
      })

      const pasado = armarPedido({
        pagos: [pArs, pUsd],
        eleccion: 'menos',
        montos: { p1: 180000, p2: 90 },
        tipo: 'cargos_banco',
        categoriaId: null,
        subcategoriaId: null,
      })
      expect(pasado).toEqual({
        ok: false,
        errores: {
          [campoMontoPago('p1')]: `Figura un pago de ${formatMonto(160000, 'ARS')}: poné ese monto o menos.`,
          [campoMontoPago('p2')]: `Figura un pago de ${formatMonto(80, 'USD')}: poné ese monto o menos.`,
        },
      })
    })

    it('exige categoría cuando queda algo de más y el tipo es compras_no_cargadas', () => {
      const p = pago({ pago_id: 'p1', monto_total: 160000, monto_necesario: 100000 })
      const res = armarPedido({
        pagos: [p],
        eleccion: 'todo',
        montos: {},
        tipo: 'compras_no_cargadas',
        categoriaId: null,
        subcategoriaId: null,
      })
      expect(res).toEqual({
        ok: false,
        errores: {
          diferencia: 'Elegí la categoría de las compras que no cargaste.',
        },
      })
    })
  })
})
