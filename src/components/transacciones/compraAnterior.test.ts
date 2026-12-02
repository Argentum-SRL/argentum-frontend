import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  SUBTITULO_COMPRA_ANTERIOR_APAGADO,
  ajustarCuotaPorCantidad,
  calcularCuotaAlAlternarCompraAnterior,
  calcularCuotaAlMover,
  normalizarCuotaAlSalir,
  parsearBorradorCuotaActual,
  textoCuotasPagadas,
} from './compraAnterior'

describe('Compra anterior en cuotas (Parte Z)', () => {
  it('CZ.1 prender el interruptor con 6 cuotas da 2; apagarlo da 1', () => {
    expect(calcularCuotaAlAlternarCompraAnterior(false, 6)).toBe(2)
    expect(calcularCuotaAlAlternarCompraAnterior(true, 6)).toBe(1)
  })

  it('CZ.2 el selector no baja de 2 ni pasa de la cantidad de cuotas', () => {
    // Botones stepper
    expect(calcularCuotaAlMover(2, -1, 6)).toBe(2)
    expect(calcularCuotaAlMover(3, -1, 6)).toBe(2)
    expect(calcularCuotaAlMover(6, 1, 6)).toBe(6)
    expect(calcularCuotaAlMover(5, 1, 6)).toBe(6)

    // Escritura en el campo
    expect(parsearBorradorCuotaActual('', 6)).toEqual({ digits: '', valida: null })
    expect(parsearBorradorCuotaActual('0', 6)).toEqual({ digits: '0', valida: null })
    expect(parsearBorradorCuotaActual('1', 6)).toEqual({ digits: '1', valida: null })
    expect(parsearBorradorCuotaActual('4', 6)).toEqual({ digits: '4', valida: 4 })
    expect(parsearBorradorCuotaActual('99', 6)).toEqual({ digits: '99', valida: null })

    // Al salir del campo con "", "0", "1" o "99" con 6 cuotas -> 2, 2, 2, 6
    expect(normalizarCuotaAlSalir('', 6)).toBe(2)
    expect(normalizarCuotaAlSalir('0', 6)).toBe(2)
    expect(normalizarCuotaAlSalir('1', 6)).toBe(2)
    expect(normalizarCuotaAlSalir('99', 6)).toBe(6)
  })

  it('CZ.3 bajar a 1 cuota da 1; bajar de 12 a 6 con cuota actual 9 da 6', () => {
    expect(ajustarCuotaPorCantidad(1, 3)).toBe(1)
    expect(ajustarCuotaPorCantidad(6, 9)).toBe(6)
    expect(ajustarCuotaPorCantidad(6, 4)).toBe(4)
  })

  it('CZ.4 textos exactos del aviso y del subtítulo apagado', () => {
    expect(textoCuotasPagadas(2)).toBe('La cuota 1 queda marcada como pagada.')
    expect(textoCuotasPagadas(4)).toBe('Las cuotas 1 a 3 quedan marcadas como pagadas.')
    expect(SUBTITULO_COMPRA_ANTERIOR_APAGADO).toBe(
      'Marcalo si ya pagaste cuotas en resúmenes anteriores.',
    )
  })

  it('CZ.5 estático: TransaccionModal.tsx tiene 1.300 líneas o menos', () => {
    const ruta = path.resolve(__dirname, 'TransaccionModal.tsx')
    const lineas = readFileSync(ruta, 'utf-8').split(/\r?\n/).length
    expect(lineas).toBeLessThanOrEqual(1300)
  })
})
