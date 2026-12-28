import { describe, expect, it } from 'vitest'
import { formatMonto } from '@/utils/format'
import { tarjetasParaComprar, textoArchivar } from './archivarTarjeta'

describe('archivarTarjeta', () => {
  describe('textoArchivar', () => {
    it('devuelve el texto exacto cuando no hay deuda pendiente', () => {
      const esperado =
        '"Visa •••• 1506" no va a aparecer más para compras nuevas. Tus movimientos quedan como están.'
      expect(textoArchivar('Visa •••• 1506', { ars: 0, usd: 0 })).toBe(esperado)
      expect(textoArchivar('Visa •••• 1506', null)).toBe(esperado)
      expect(textoArchivar('Visa •••• 1506')).toBe(esperado)
    })

    it('devuelve el texto exacto cuando hay deuda solo en pesos', () => {
      expect(textoArchivar('Visa •••• 1506', { ars: 45000, usd: 0 })).toBe(
        `Te quedan ${formatMonto(45000, 'ARS')} por pagar en "Visa •••• 1506". Las cuotas siguen contando y las pagás desde acá, como siempre. La tarjeta no va a aparecer más para compras nuevas.`,
      )
    })

    it('devuelve el texto exacto cuando hay deuda solo en dólares', () => {
      expect(textoArchivar('Visa •••• 1506', { ars: 0, usd: 20 })).toBe(
        `Te quedan ${formatMonto(20, 'USD')} por pagar en "Visa •••• 1506". Las cuotas siguen contando y las pagás desde acá, como siempre. La tarjeta no va a aparecer más para compras nuevas.`,
      )
    })

    it('une los montos con " y " cuando hay deuda en pesos y en dólares', () => {
      expect(textoArchivar('Visa •••• 1506', { ars: 45000, usd: 20 })).toBe(
        `Te quedan ${formatMonto(45000, 'ARS')} y ${formatMonto(20, 'USD')} por pagar en "Visa •••• 1506". Las cuotas siguen contando y las pagás desde acá, como siempre. La tarjeta no va a aparecer más para compras nuevas.`,
      )
    })
  })

  describe('tarjetasParaComprar', () => {
    it('filtra las archivadas y conserva las activas en orden', () => {
      const lista = [
        { id: '1', estado: 'activa' as const },
        { id: '2', estado: 'archivada' as const },
        { id: '3', estado: 'activa' as const },
      ]
      expect(tarjetasParaComprar(lista)).toEqual([
        { id: '1', estado: 'activa' },
        { id: '3', estado: 'activa' },
      ])
    })

    it('devuelve vacío si todas están archivadas o no hay tarjetas', () => {
      expect(tarjetasParaComprar([{ id: '1', estado: 'archivada' as const }])).toEqual([])
      expect(tarjetasParaComprar([])).toEqual([])
    })
  })
})
