import { describe, expect, it } from 'vitest'
import { posicionLineaSaldo, textoLineaSaldo } from './lineaSaldo'

describe('lineaSaldo (Parte H)', () => {
  it('LS.1 sin fecha_saldo o sin movimientos devuelve null', () => {
    expect(posicionLineaSaldo([{ fecha: '2026-11-15' }], null)).toBeNull()
    expect(posicionLineaSaldo([{ fecha: '2026-11-15' }], undefined)).toBeNull()
    expect(posicionLineaSaldo([], '2026-11-12')).toBeNull()
  })

  it('LS.2 cuando todos los movimientos son posteriores (o mismo día), va al final', () => {
    const movs = [
      { fecha: '2026-11-20' },
      { fecha: '2026-11-15' },
      { fecha: '2026-11-12' },
    ]
    expect(posicionLineaSaldo(movs, '2026-11-12')).toBe(3)
  })

  it('LS.3 cuando todos los movimientos son anteriores, va al principio (índice 0)', () => {
    const movs = [
      { fecha: '2026-11-11' },
      { fecha: '2026-11-05' },
    ]
    expect(posicionLineaSaldo(movs, '2026-11-12')).toBe(0)
  })

  it('LS.4 con mezcla ubica la línea entre el último posterior y el primero anterior', () => {
    const movs = [
      { fecha: '2026-11-18' },
      { fecha: '2026-11-12' },
      { fecha: '2026-11-11' },
      { fecha: '2026-11-01' },
    ]
    expect(posicionLineaSaldo(movs, '2026-11-12')).toBe(2)
    expect(textoLineaSaldo('2026-11-12')).toBe('Saldo cargado el 12/11')
    expect(textoLineaSaldo('2026-09-05')).toBe('Saldo cargado el 5/09')
  })

  it('LS.5 todos posteriores con hayMas true devuelve null', () => {
    const movs = [
      { fecha: '2026-06-20' },
      { fecha: '2026-06-10' },
      { fecha: '2026-05-25' },
    ]
    expect(posicionLineaSaldo(movs, '2026-05-25', true)).toBeNull()
  })

  it('LS.6 todos posteriores con hayMas false va al final', () => {
    const movs = [
      { fecha: '2026-06-20' },
      { fecha: '2026-06-10' },
      { fecha: '2026-05-25' },
    ]
    expect(posicionLineaSaldo(movs, '2026-05-25', false)).toBe(3)
  })

  it('LS.7 mezcla con hayMas true ubica entre el último posterior y el primero anterior', () => {
    const movs = [
      { fecha: '2026-11-18' },
      { fecha: '2026-11-12' },
      { fecha: '2026-11-11' },
      { fecha: '2026-11-01' },
    ]
    expect(posicionLineaSaldo(movs, '2026-11-12', true)).toBe(2)
  })
})
