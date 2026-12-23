import { formatFechaCorta } from '@/utils/format'

export type DestinoReintegro = 'pagado' | 'siguiente'

export interface OpcionesResumenReintegro {
  donde: DestinoReintegro | null
  vencimiento_pagado: string | null
  vencimiento_siguiente: string | null
}

export interface EntradaTextosResumenReintegro {
  opciones: OpcionesResumenReintegro
  destino: DestinoReintegro
  yaCargado: boolean
  referencia?: Date
}

export interface TextosResumenReintegro {
  texto: string
  diferencia: string | null
  aviso: string | null
}

/**
 * Resuelve el destino activo del selector de resumen para un reintegro.
 * Si no hay opciones o falta el vencimiento del resumen pagado, no corresponde elegir.
 */
export function destinoActual(
  opciones: OpcionesResumenReintegro | null | undefined,
  elegido?: DestinoReintegro | null
): DestinoReintegro | null {
  if (!opciones || !opciones.vencimiento_pagado) return null
  return elegido ?? opciones.donde ?? 'siguiente'
}

/**
 * Devuelve los textos explicativos y el aviso que acompañan la elección del resumen.
 */
export function textosResumenReintegro({
  opciones,
  destino,
  yaCargado,
  referencia,
}: EntradaTextosResumenReintegro): TextosResumenReintegro {
  const fechaPagado = formatFechaCorta(opciones.vencimiento_pagado, referencia)
  const fechaSiguiente = opciones.vencimiento_siguiente
    ? formatFechaCorta(opciones.vencimiento_siguiente, referencia)
    : ''

  if (destino === 'pagado') {
    return {
      texto: `Queda en el resumen del ${fechaPagado}, que ya pagaste. No se descuenta de nuevo.`,
      diferencia: yaCargado
        ? null
        : 'Si cambia el monto, la diferencia no pasa a otro resumen.',
      aviso: null,
    }
  }

  return {
    texto:
      yaCargado && fechaSiguiente
        ? `Se descuenta en el resumen del ${fechaSiguiente}.`
        : 'Se descuenta en un resumen posterior, según cuándo te llegó.',
    diferencia: null,
    aviso: `Elegilo solo si el banco te cobró el resumen del ${fechaPagado} sin el descuento. Si no, se descuenta dos veces.`,
  }
}
