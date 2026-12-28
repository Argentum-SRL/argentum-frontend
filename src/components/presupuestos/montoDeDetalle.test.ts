import { describe, expect, it } from 'vitest'
import { formatMonto, formatMontoCorto } from '@/utils/format'
import { montoDeDetalle } from './montoDeDetalle'

describe('montoDeDetalle', () => {
  it.each([5000, 1234.56, 1500000])('un gasto de %d resta', (monto) => {
    expect(montoDeDetalle(monto, 'ARS')).toEqual({
      completo: `-${formatMonto(monto, 'ARS')}`,
      corto: `-${formatMontoCorto(monto, 'ARS')}`,
    })
  })

  it.each([-5000, -1234.56, -1500000])('un reintegro de %d suma, con un solo signo', (monto) => {
    const { completo, corto } = montoDeDetalle(monto, 'USD')
    expect(completo).toBe(`+${formatMonto(-monto, 'USD')}`)
    expect(corto).toBe(`+${formatMontoCorto(-monto, 'USD')}`)
    expect(`${completo}${corto}`).not.toMatch(/[-−]/)
  })

  it('cero va sin signo', () => {
    expect(montoDeDetalle(0, 'ARS')).toEqual({ completo: formatMonto(0, 'ARS'), corto: formatMontoCorto(0, 'ARS') })
  })
})
