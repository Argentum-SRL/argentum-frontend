import { formatMonto } from '@/utils/format'

/**
 * Arma la descripción del confirm al borrar el último control de saldo,
 * usando los saldos calculados por el servidor.
 */
export function descripcionBorradoControl(
  nombreBilletera: string,
  moneda: 'ARS' | 'USD',
  saldoHoy: number,
  saldoDespues: number
): string {
  if (saldoDespues !== saldoHoy) {
    const hoyFmt = formatMonto(saldoHoy, moneda)
    const despuesFmt = formatMonto(saldoDespues, moneda)
    return `El saldo de ${nombreBilletera} pasa de ${hoyFmt} a ${despuesFmt}.`
  }
  return `El saldo de ${nombreBilletera} no cambia.`
}
