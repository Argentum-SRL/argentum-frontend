// Una transacción que es parte de una deuda se cambia desde Deudas (7.1 T1 y T7b). Funciones puras.
import type { Transaccion } from '@/types'
import type { DetalleDeuda } from '@/types/deudas'

/** La parte que no es gasto ni ingreso; el interés y el perdón se editan como cualquier gasto. */
const PARTES_DE_DEUDA = ['pedido', 'devuelto', 'prestado', 'cobrado']

export function esParteDeDeuda(t: Transaccion | null | undefined): boolean {
  return Boolean(t?.movimiento_deuda_id && t.rol_deuda && PARTES_DE_DEUDA.includes(t.rol_deuda))
}

export function deQueDeuda(detalle: DetalleDeuda): string {
  const { nombre, tipo, sentido } = detalle.resumen
  if (tipo === 'prestamo') return `Es parte del préstamo de ${nombre}.`
  if (tipo === 'adelanto_sueldo') return `Es parte del adelanto de sueldo de ${nombre}.`
  return sentido === 'te_deben'
    ? `Es parte de lo que te debe ${nombre}.`
    : `Es parte de lo que le debés a ${nombre}.`
}
