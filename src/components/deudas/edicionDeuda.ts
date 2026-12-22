// Editar una deuda: valores que se muestran y solo lo que cambió. Funciones puras.

import type { DetalleDeuda, DeudaUpdatePayload } from '@/types/deudas'
import { numeroDe } from './deudaVista'

export interface ValoresEdicion {
  nombre: string
  nota: string
  /** Fecha para devolver (persona) o día en que se descuenta (adelanto). */
  fecha: string
  billeteraId: string
  cuota: number | null
}

export function valoresDeEdicion(detalle: DetalleDeuda): ValoresEdicion {
  const { resumen } = detalle
  const cuota = resumen.tipo === 'prestamo' ? detalle.cuotas[0]?.total : null
  return {
    nombre: resumen.nombre,
    nota: detalle.nota ?? '',
    fecha: (resumen.tipo === 'adelanto_sueldo'
      ? detalle.fecha_primer_vencimiento
      : detalle.fecha_acordada) ?? '',
    billeteraId: detalle.billetera_id ?? '',
    cuota: cuota === null || cuota === undefined ? null : numeroDe(cuota),
  }
}

/** Lo que cambió (null si nada) y la cuota nueva de un préstamo (null si es la misma). */
export function cambiosDeEdicion(
  detalle: DetalleDeuda, valores: ValoresEdicion
): { cambios: DeudaUpdatePayload | null; cuotaReal: number | null } {
  const antes = valoresDeEdicion(detalle)
  const cambios: DeudaUpdatePayload = {}
  const nombre = valores.nombre.trim()
  const nota = valores.nota.trim()
  if (nombre && nombre !== antes.nombre) cambios.nombre = nombre
  if (nota !== antes.nota) cambios.nota = nota || null
  if (valores.fecha !== antes.fecha) {
    if (detalle.resumen.tipo === 'persona') cambios.fecha_acordada = valores.fecha || null
    if (detalle.resumen.tipo === 'adelanto_sueldo' && valores.fecha) {
      cambios.fecha_cobro = valores.fecha
    }
  }
  if (valores.billeteraId && valores.billeteraId !== antes.billeteraId) {
    cambios.billetera_id = valores.billeteraId
  }
  const cuotaReal = detalle.resumen.tipo === 'prestamo' && valores.cuota !== null
    && valores.cuota > 0 && valores.cuota !== antes.cuota
    ? valores.cuota
    : null
  return { cambios: Object.keys(cambios).length > 0 ? cambios : null, cuotaReal }
}
