import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import type { AnalisisDeudas, ProyeccionPlanActivo } from '@/services/analisis.service'
import {
  cantidadMovimientos, netoVisible, origenDelPlan, textoPlanesEnCurso, textoPlanesQueTerminan,
} from './deudasAnalisis'
import LineaDeudas from './LineaDeudas'

const DEUDAS: AnalisisDeudas = {
  lineas: [
    { rol: 'prestado', etiqueta: 'Prestaste', monto: -20000, cantidad_movimientos: 1 },
    { rol: 'cobrado', etiqueta: 'Te devolvieron', monto: 5000, cantidad_movimientos: 2 },
  ],
  neto: -15000,
  aclaracion: 'No es gasto ni ingreso: es plata prestada o devuelta.',
}

const pintar = (deudas: AnalisisDeudas | null) => renderToStaticMarkup(
  React.createElement(MemoryRouter, null,
    React.createElement(LineaDeudas, { deudas, monedaVisual: 'ARS' }))
)

describe('Deudas en Análisis (DA)', () => {
  it('DA.1 cada línea con su signo, el total y la aclaración', () => {
    const html = pintar(DEUDAS)
    expect(html).toContain('Prestaste')
    expect(html).toMatch(/-\$\s?20\.000/)
    expect(html).toMatch(/\+\$\s?5\.000/)
    expect(html).toMatch(/-\$\s?15\.000/)
    expect(html).toContain('1 movimiento<')
    expect(html).toContain('2 movimientos')
    expect(html).toContain(DEUDAS.aclaracion)
    expect(html).toContain('href="/app/deudas"')
  })

  it('DA.2 sin deudas en el período no aparece nada', () => {
    expect(pintar(null)).toBe('')
    expect(pintar({ ...DEUDAS, lineas: [] })).toBe('')
  })

  it('DA.3 con una sola línea el total sobra', () => {
    expect(netoVisible(DEUDAS)).toBe(true)
    expect(netoVisible({ ...DEUDAS, lineas: DEUDAS.lineas.slice(0, 1) })).toBe(false)
    expect([cantidadMovimientos(1), cantidadMovimientos(2)]).toEqual(['1 movimiento', '2 movimientos'])
  })

  it('DA.4 la proyección no llama compra a un préstamo', () => {
    expect(textoPlanesEnCurso(3, false)).toBe('3 compras en cuotas')
    expect(textoPlanesEnCurso(3, true)).toBe('3 planes en cuotas')
    expect(textoPlanesEnCurso(1, true)).toBe('1 plan en cuotas')
    expect(textoPlanesQueTerminan(1, false)).toBe('1 compra')
    expect(textoPlanesQueTerminan(2, true)).toBe('2 planes')
    const plan = { tarjeta_nombre: 'Galicia' } as ProyeccionPlanActivo
    expect(origenDelPlan(plan)).toBe('Galicia')
    expect(origenDelPlan({ ...plan, es_deuda: true })).toBe('Préstamo, Galicia')
    expect(origenDelPlan({ ...plan, es_deuda: true, es_estimado: true })).toBe('Préstamo, Galicia, estimado')
  })
})
