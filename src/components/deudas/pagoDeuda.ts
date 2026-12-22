// Qué se pregunta y qué se propone al anotar un pago de una deuda. Funciones puras.

import type { DetalleDeuda } from '@/types/deudas'
import { numeroDe } from './deudaVista'

export type ModoPago = 'pago' | 'cancelar'

export interface DatosDelPago {
  titulo: string
  etiquetaMonto: string
  ayuda: string
  preguntaCuenta: string
  etiquetaCuenta: string
  /** Monto que viene puesto: lo que falta, según el servidor. */
  sugerido: number | null
  numeroCuota: number | null
}

export function datosDelPago(
  detalle: DetalleDeuda, modo: ModoPago, numeroCuota: number | null
): DatosDelPago {
  const { resumen } = detalle
  const saldo = numeroDe(resumen.saldo)
  const falta = saldo > 0 ? saldo : null
  const sale = {
    preguntaCuenta: '¿Salió de una de tus cuentas?',
    etiquetaCuenta: '¿De qué cuenta salió?',
  }

  if (modo === 'cancelar') {
    return {
      ...sale,
      titulo: 'Cancelar antes',
      etiquetaMonto: '¿Cuánto pagaste para cancelarlo?',
      ayuda: 'Viene puesto lo que falta devolver. Si el banco te cobró otra cosa, cambialo. No salen más cuotas.',
      sugerido: falta,
      numeroCuota: null,
    }
  }
  if (resumen.tipo === 'persona') {
    if (resumen.sentido === 'te_deben') {
      return {
        titulo: `${resumen.nombre} me devolvió`,
        etiquetaMonto: '¿Cuánto te devolvió?',
        ayuda: 'No cuenta como ingreso. Si fue una parte, poné solo eso.',
        preguntaCuenta: '¿Entró a una de tus cuentas?',
        etiquetaCuenta: '¿A qué cuenta entró?',
        sugerido: falta,
        numeroCuota: null,
      }
    }
    return {
      ...sale,
      titulo: `Le devolví a ${resumen.nombre}`,
      etiquetaMonto: '¿Cuánto le devolviste?',
      ayuda: 'No cuenta como gasto. Si fue una parte, poné solo eso.',
      sugerido: falta,
      numeroCuota: null,
    }
  }
  const cuota = detalle.cuotas.find((c) => (
    numeroCuota !== null ? c.numero === numeroCuota : c.estado === 'atrasada'
  ))
  return {
    ...sale,
    titulo: cuota && resumen.tipo === 'prestamo' ? `Pagar la cuota ${cuota.numero}` : 'Anotar el pago',
    etiquetaMonto: '¿Cuánto pagaste?',
    ayuda: 'Si te cobraron de más por el atraso, poné el total: la diferencia queda como interés.',
    sugerido: cuota ? numeroDe(cuota.total) : null,
    numeroCuota: cuota?.numero ?? null,
  }
}
