import { conSigno, formatMontoCorto } from '@/utils/format'

/** Lo gastado resta ("-$ 5.000") y lo que devolvieron suma ("+$ 5.000"), igual que en Transacciones. */
export function montoDeDetalle(monto: number, moneda: 'ARS' | 'USD'): { completo: string; corto: string } {
  const signo = monto < 0 ? '+' : monto > 0 ? '-' : ''
  return {
    completo: conSigno(-monto, moneda),
    corto: `${signo}${formatMontoCorto(Math.abs(monto), moneda)}`,
  }
}
