import { describe, it, expect } from 'vitest'
import {
  destinoActual,
  textosResumenReintegro,
  type OpcionesResumenReintegro,
} from './reintegroResumen'

describe('reintegroResumen', () => {
  const referencia = new Date(2026, 11, 23)
  const opcionesConSiguiente: OpcionesResumenReintegro = {
    donde: 'pagado',
    vencimiento_pagado: '2026-12-10',
    vencimiento_siguiente: '2027-01-10',
  }

  describe('destinoActual', () => {
    it('devuelve null si no hay opciones', () => {
      expect(destinoActual(null, null)).toBeNull()
      expect(destinoActual(undefined, 'pagado')).toBeNull()
    })

    it('devuelve null si vencimiento_pagado es null', () => {
      expect(
        destinoActual(
          { donde: null, vencimiento_pagado: null, vencimiento_siguiente: null },
          'pagado'
        )
      ).toBeNull()
    })

    it('prioriza elegido sobre donde', () => {
      expect(destinoActual(opcionesConSiguiente, 'siguiente')).toBe('siguiente')
      expect(
        destinoActual({ ...opcionesConSiguiente, donde: 'siguiente' }, 'pagado')
      ).toBe('pagado')
    })

    it('usa donde si elegido es null', () => {
      expect(destinoActual(opcionesConSiguiente, null)).toBe('pagado')
      expect(
        destinoActual({ ...opcionesConSiguiente, donde: 'siguiente' }, null)
      ).toBe('siguiente')
    })

    it('cae en siguiente si elegido y donde son null', () => {
      expect(
        destinoActual({ ...opcionesConSiguiente, donde: null }, null)
      ).toBe('siguiente')
    })
  })

  describe('textosResumenReintegro', () => {
    it('destino pagado con reintegro ya cargado', () => {
      expect(
        textosResumenReintegro({
          opciones: opcionesConSiguiente,
          destino: 'pagado',
          yaCargado: true,
          referencia,
        })
      ).toEqual({
        texto: 'Queda en el resumen del 10/12, que ya pagaste. No se descuenta de nuevo.',
        diferencia: null,
        aviso: null,
      })
    })

    it('destino pagado con formulario sin cargar', () => {
      expect(
        textosResumenReintegro({
          opciones: opcionesConSiguiente,
          destino: 'pagado',
          yaCargado: false,
          referencia,
        })
      ).toEqual({
        texto: 'Queda en el resumen del 10/12, que ya pagaste. No se descuenta de nuevo.',
        diferencia: 'Si cambia el monto, la diferencia no pasa a otro resumen.',
        aviso: null,
      })
    })

    it('destino siguiente ya cargado con vencimiento de 2027 (sale con año)', () => {
      expect(
        textosResumenReintegro({
          opciones: opcionesConSiguiente,
          destino: 'siguiente',
          yaCargado: true,
          referencia,
        })
      ).toEqual({
        texto: 'Se descuenta en el resumen del 10/01/2027.',
        diferencia: null,
        aviso: 'Elegilo solo si el banco te cobró el resumen del 10/12 sin el descuento. Si no, se descuenta dos veces.',
      })
    })

    it('destino siguiente ya cargado sin vencimiento siguiente', () => {
      expect(
        textosResumenReintegro({
          opciones: { ...opcionesConSiguiente, vencimiento_siguiente: null },
          destino: 'siguiente',
          yaCargado: true,
          referencia,
        })
      ).toEqual({
        texto: 'Se descuenta en un resumen posterior, según cuándo te llegó.',
        diferencia: null,
        aviso: 'Elegilo solo si el banco te cobró el resumen del 10/12 sin el descuento. Si no, se descuenta dos veces.',
      })
    })

    it('destino siguiente sin cargar aunque exista vencimiento siguiente', () => {
      expect(
        textosResumenReintegro({
          opciones: opcionesConSiguiente,
          destino: 'siguiente',
          yaCargado: false,
          referencia,
        })
      ).toEqual({
        texto: 'Se descuenta en un resumen posterior, según cuándo te llegó.',
        diferencia: null,
        aviso: 'Elegilo solo si el banco te cobró el resumen del 10/12 sin el descuento. Si no, se descuenta dos veces.',
      })
    })

    it('muestra el año en vencimiento_pagado si corresponde a 2027', () => {
      expect(
        textosResumenReintegro({
          opciones: {
            donde: 'pagado',
            vencimiento_pagado: '2027-01-10',
            vencimiento_siguiente: '2027-02-10',
          },
          destino: 'pagado',
          yaCargado: true,
          referencia,
        })
      ).toEqual({
        texto: 'Queda en el resumen del 10/01/2027, que ya pagaste. No se descuenta de nuevo.',
        diferencia: null,
        aviso: null,
      })
    })
  })
})
