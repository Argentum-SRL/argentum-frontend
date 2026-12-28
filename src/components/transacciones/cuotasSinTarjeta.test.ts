/**
 * VG2: compras en cuotas sin tarjeta en la web (Mercado Crédito, cuotas sin tarjeta de Naranja X,
 * Ualá y parecidos). Cada cuota sale sola de la cuenta elegida el día que vence (decisión D-CST).
 */
import { describe, it, expect, vi } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import fs from 'node:fs'
import path from 'node:path'
import { calcularPasos, initialState, type FormState } from './pasosTransaccion'
import {
  armarPayloadTransaccion,
  errorPlanCuotas,
  primerVencimientoEfectivo,
  sumarUnMes,
} from './payloadTransaccion'
import CalculoCuotasResumen from './CalculoCuotasResumen'
import CuotasSinTarjetaSwitch, {
  SUBTITULO_CUOTAS_SIN_TARJETA_APAGADO,
  SUBTITULO_CUOTAS_SIN_TARJETA_PRENDIDO,
  TITULO_CUOTAS_SIN_TARJETA,
} from './CuotasSinTarjetaSwitch'

// El plan (cuota y total) lo calcula el servidor; acá se usa uno fijo
vi.mock('@/hooks/useSimularCuotas', () => ({
  useSimularCuotas: () => ({
    simulacion: {
      planes: [1, 3, 4, 6, 12].map((n) => ({
        cantidad_cuotas: n,
        monto_cuota: 160000 / n,
        total_financiado: 160000,
        ultima_cuota: 160000 / n,
        recargo: null,
        recargo_porcentaje: null,
      })),
    },
    error: null,
  }),
}))

const SRC = path.resolve(process.cwd(), 'src')
const leer = (rel: string) => fs.readFileSync(path.join(SRC, rel), 'utf-8')

const ESTADO: FormState = {
  ...initialState,
  tipo: 'egreso',
  monto: 160000,
  moneda: 'ARS',
  descripcion: ' Zapatillas ',
  categoriaId: 'cat',
  subcategoriaId: '',
  billeteraId: 'mp',
  fecha: '2026-12-10',
  metodoPago: 'debito',
  cantidadCuotas: 4,
  cuotaInicial: 1,
  tasaInteres: 0,
  proximoResumen: true,
}

const BASE = {
  estado: ESTADO,
  isEdit: false,
  isCuotaHija: false,
  esSinTarjeta: true,
  esDebitoUsdEnPesos: false,
  billeteraId: 'mp',
  precioContado: null,
}

describe('VG2: pasos del modal', () => {
  it('CW.1: sin tarjeta suma el paso Plan de cuotas; débito común no', () => {
    expect(calcularPasos({ metodoPago: 'debito', tipo: 'egreso', sinTarjeta: true })).toEqual([1, 2, 3])
    expect(calcularPasos({ metodoPago: 'debito', tipo: 'egreso' })).toEqual([1, 3])
    expect(calcularPasos({ metodoPago: 'credito', tipo: 'egreso' })).toEqual([1, 2, 3])
  })

  it('CW.2: el estado inicial arranca sin cuotas sin tarjeta y sin fecha elegida', () => {
    expect(initialState.sinTarjeta).toBe(false)
    expect(initialState.primerVencimiento).toBe('')
  })
})

describe('VG2: fecha de la primera cuota', () => {
  it('CW.3: un mes después, y si el día no existe, el último del mes', () => {
    expect(sumarUnMes('2026-12-10')).toBe('2027-01-10')
    expect(sumarUnMes('2027-01-31')).toBe('2027-02-28')
    expect(sumarUnMes('2028-01-31')).toBe('2028-02-29')
    expect(sumarUnMes('2026-12-31')).toBe('2027-01-31')
    expect(sumarUnMes('2026-08-31T00:00:00')).toBe('2026-09-30')
  })

  it('CW.4: la elegida a mano manda; si no hay, un mes después de la compra', () => {
    expect(primerVencimientoEfectivo('', '2026-12-10')).toBe('2027-01-10')
    expect(primerVencimientoEfectivo('2027-01-15', '2026-12-10')).toBe('2027-01-15')
  })
})

describe('VG2: lo que se manda al servidor', () => {
  it('CW.5: sin tarjeta manda compra en cuotas desde la cuenta, sin tarjeta y con la fecha de la primera', () => {
    const p = armarPayloadTransaccion(BASE)
    expect(p).toMatchObject({
      tipo: 'egreso',
      monto: 160000,
      descripcion: 'Zapatillas',
      billetera_id: 'mp',
      metodo_pago: 'debito',
      tarjeta_id: null,
      es_padre_cuotas: true,
      primer_vencimiento_manual: '2027-01-10',
      origen: 'manual',
    })
    expect(p).toHaveProperty('info_cuotas', {
      cantidad_cuotas: 4,
      cuota_inicial: 1,
      tiene_interes: false,
      tasa_interes: 0,
      monto_total: 160000,
      precio_contado: null,
      proximo_resumen: false,
    })
  })

  it('CW.6: si ya venía pagando, manda la cuota inicial y la fecha elegida', () => {
    const p = armarPayloadTransaccion({
      ...BASE,
      estado: { ...ESTADO, cuotaInicial: 3, primerVencimiento: '2027-01-05' },
    })
    expect(p).toMatchObject({ primer_vencimiento_manual: '2027-01-05' })
    expect(p).toHaveProperty('info_cuotas.cuota_inicial', 3)
  })

  it('CW.7: con tarjeta sigue igual (sin fecha manual, con próximo resumen)', () => {
    const p = armarPayloadTransaccion({
      ...BASE,
      esSinTarjeta: false,
      estado: { ...ESTADO, metodoPago: 'credito', tarjetaId: 't1' },
    })
    expect(p).toMatchObject({ metodo_pago: 'credito', tarjeta_id: 't1', es_padre_cuotas: true })
    expect(p).toHaveProperty('primer_vencimiento_manual', undefined)
    expect(p).toHaveProperty('info_cuotas.proximo_resumen', true)
  })

  it('CW.8: un débito común no manda cuotas; editar tampoco', () => {
    const comun = armarPayloadTransaccion({ ...BASE, esSinTarjeta: false })
    expect(comun).toHaveProperty('es_padre_cuotas', undefined)
    expect(comun).toHaveProperty('info_cuotas', undefined)
    expect(comun).toHaveProperty('primer_vencimiento_manual', undefined)
    const edicion = armarPayloadTransaccion({ ...BASE, isEdit: true })
    expect(edicion).toHaveProperty('es_padre_cuotas', undefined)
    expect(edicion).toHaveProperty('origen', undefined)
  })

  it('CW.9: una cuota ya anotada solo cambia descripción, categoría y presupuesto', () => {
    expect(armarPayloadTransaccion({ ...BASE, isCuotaHija: true })).toEqual({
      descripcion: 'Zapatillas',
      categoria_id: 'cat',
      subcategoria_id: null,
      presupuesto_id: null,
      excluir_presupuestos: false,
    })
  })

  it('CW.10: el plan de cuotas se controla igual con o sin tarjeta', () => {
    expect(errorPlanCuotas(4, 1, 0)).toBeNull()
    expect(errorPlanCuotas(0, 1, 0)?.campo).toBe('cantidad_cuotas')
    expect(errorPlanCuotas(121, 1, 0)?.campo).toBe('cantidad_cuotas')
    expect(errorPlanCuotas(4, 5, 0)?.campo).toBe('cuota_inicial')
    expect(errorPlanCuotas(4, 1, 3001)?.mensaje).toBe('La tasa tiene que ser entre 0% y 3.000% por año.')
  })
})

const CALCULO = {
  cantidadCuotas: 4,
  cuotaInicial: 1,
  tasaInteres: 0,
  proximoResumen: false,
  monto: 160000,
  moneda: 'ARS' as const,
  precioContado: null,
  onPrecioContadoChange: () => {},
  resumenCompra: null,
  loadingResumenCompra: false,
  errorResumenCompra: false,
  vencimientoDDMM: '',
  onFieldChange: () => {},
  sinTarjeta: true,
  cuentaNombre: 'Mercado Pago',
  primerVencimiento: '2027-01-10',
}

describe('VG2: pantalla del plan de cuotas sin tarjeta', () => {
  it('CW.11: dice de qué cuenta salen y cuándo sale la primera; no habla de resúmenes', () => {
    const html = renderToStaticMarkup(React.createElement(CalculoCuotasResumen, CALCULO))
    expect(html).toContain('¿Cuándo sale la primera cuota?')
    expect(html).toContain('Salen solas de <strong>Mercado Pago</strong>; la primera, el <strong>10/01</strong>.')
    expect(html).toContain('Marcalo si ya pagaste algunas de estas cuotas.')
    expect(html).not.toContain('resumen')
  })

  it('CW.12: si ya venía pagando, pregunta por la próxima cuota y dice cuántas quedan', () => {
    const html = renderToStaticMarkup(
      React.createElement(CalculoCuotasResumen, { ...CALCULO, cuotaInicial: 3, primerVencimiento: '2027-01-05' })
    )
    expect(html).toContain('¿Cuándo sale la cuota 3?')
    expect(html).toContain('¿Cuál es la próxima cuota?')
    expect(html).toContain('La próxima es la cuota 3 de 4')
    expect(html).toContain('Te quedan por pagar <strong>2 de 4 cuotas</strong>')
    expect(html).toContain('la próxima, el <strong>05/01</strong>.')
  })

  it('CW.13: un solo pago sin tarjeta dice cuándo sale', () => {
    const html = renderToStaticMarkup(React.createElement(CalculoCuotasResumen, { ...CALCULO, cantidadCuotas: 1 }))
    expect(html).toContain('¿Cuándo sale el pago?')
    expect(html).toContain('Sale solo de <strong>Mercado Pago</strong> el <strong>10/01</strong>.')
  })

  it('CW.14: con tarjeta no aparece la fecha de la primera cuota', () => {
    const html = renderToStaticMarkup(
      React.createElement(CalculoCuotasResumen, { ...CALCULO, sinTarjeta: false })
    )
    expect(html).not.toContain('¿Cuándo sale')
    expect(html).toContain('Marcalo si ya pagaste cuotas en resúmenes anteriores.')
  })

  it('CW.15: el interruptor del paso 1 dice para qué es', () => {
    const apagado = renderToStaticMarkup(
      React.createElement(CuotasSinTarjetaSwitch, { activo: false, onToggle: () => {} })
    )
    expect(apagado).toContain(TITULO_CUOTAS_SIN_TARJETA)
    expect(apagado).toContain(SUBTITULO_CUOTAS_SIN_TARJETA_APAGADO)
    expect(apagado).toContain('aria-checked="false"')
    const prendido = renderToStaticMarkup(
      React.createElement(CuotasSinTarjetaSwitch, { activo: true, onToggle: () => {} })
    )
    expect(prendido).toContain(SUBTITULO_CUOTAS_SIN_TARJETA_PRENDIDO)
    expect(prendido).toContain('aria-checked="true"')
  })
})

describe('VG2: cobertura del resto de la web', () => {
  it('CW.16: el modal muestra el interruptor, la cuenta de las cuotas y el plan sin tarjeta', () => {
    const src = leer('components/transacciones/TransaccionModal.tsx')
    expect(src).toContain('{puedeSinTarjeta && (')
    expect(src).toContain("'¿De qué cuenta salen las cuotas?'")
    expect(src).toContain("{(metodoPago === 'credito' || esSinTarjeta) && (")
    expect(src).toContain('sinTarjeta: esSinTarjeta,')
    expect(leer('components/transacciones/cuentasDeTransaccion.ts'))
      .toContain("if (tipo === 'egreso' && moneda === 'USD' && !sinTarjeta) {")
  })

  it('CW.17: la lista de compras en cuotas muestra la cuenta cuando no hay tarjeta', () => {
    const src = leer('components/transacciones/GruposCuotasTab.tsx')
    expect(src).toContain('const origenNombre = grupo.tarjeta_nombre || grupo.billetera_nombre')
    expect(src.match(/\{origenNombre && \(/g)?.length).toBe(2)
    expect(src).toContain('payload.billetera_id = editCuentaId')
    expect(src).toContain('if (!editingGrupo.sin_tarjeta && editFechaTouched && editFechaReferencia) {')
  })

  it('CW.18: el detalle sin tarjeta muestra la cuenta y no ofrece adelantar al próximo resumen', () => {
    const src = leer('components/transacciones/GrupoCuotasDetalleModal.tsx')
    expect(src).toContain('const tieneTarjeta = !sinTarjeta && Boolean(')
    expect(src).toContain('{sinTarjeta && selectedGrupo.billetera_nombre && (')
  })

  it('CW.19: editar sin tarjeta elige la cuenta y no pide tarjeta ni fecha de compra', () => {
    const src = leer('components/transacciones/GrupoCuotasEditarModal.tsx')
    expect(src).toContain('Cuenta de la que salen las cuotas')
    expect(src).toContain('} else if (!sinTarjeta && !editTarjetaId && tarjetasCarousel.length > 0) {')
    expect(src.match(/\{!sinTarjeta && \(/g)?.length).toBe(2)
  })

  it('CW.20: los pagos próximos del inicio dicen de qué cuenta sale la cuota', () => {
    const src = leer('pages/app/dashboard/DashboardPage.tsx')
    expect(src).toContain("{p.tipo === 'cuota' && p.billetera_nombre ? (")
    expect(src).toContain('{`• ${p.billetera_nombre}`}')
  })
})
