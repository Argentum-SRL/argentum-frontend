import type { QuienDevolvio } from '@/types/deudas'

/** Las tres primeras las responde Transacciones; 'me_debian' la anota Deudas (7.1 T7b). */
export type OpcionQueEsEstaPlata =
  | 'me_pagaron'
  | 'parte_de_gasto'
  | 'paso_por_mi_cuenta'
  | 'me_debian'

export const ETIQUETA_QUE_ES: Record<OpcionQueEsEstaPlata, string> = {
  me_pagaron: 'Me pagaron',
  parte_de_gasto: 'Me devolvieron parte de un gasto',
  me_debian: 'Me devolvió plata que me debía',
  paso_por_mi_cuenta: 'Solo pasó por mi cuenta',
}

/** Quién devolvió: una persona de Te deben (deudaId) o un nombre que todavía no estaba. */
export interface EleccionQuien {
  deudaId: string | null
  nombre: string
}

export const SIN_ELEGIR: EleccionQuien = { deudaId: null, nombre: '' }

export function quienDevolvio(eleccion: EleccionQuien): QuienDevolvio | null {
  if (eleccion.deudaId) return { deuda_id: eleccion.deudaId }
  const nombre = eleccion.nombre.trim()
  return nombre ? { nombre } : null
}

export interface ArmarPedidoQueEsParams {
  opcionInicial: OpcionQueEsEstaPlata
  opcion: OpcionQueEsEstaPlata
  gastoId?: string | null
  quien?: EleccionQuien
}

export type ResultadoArmarPedidoQueEs =
  | { accion: 'nada' }
  | { accion: 'error'; mensaje: string }
  | { accion: 'enviar'; payload: { opcion: Exclude<OpcionQueEsEstaPlata, 'me_debian'>; gasto_id?: string } }
  | { accion: 'cobrar'; quien: QuienDevolvio }

export function armarPedidoQueEs(
  paramsOrInicial: ArmarPedidoQueEsParams | OpcionQueEsEstaPlata,
  opcionParam?: OpcionQueEsEstaPlata,
  gastoIdParam?: string | null
): ResultadoArmarPedidoQueEs {
  let opcionInicial: OpcionQueEsEstaPlata
  let opcion: OpcionQueEsEstaPlata
  let gastoId: string | null | undefined
  let quien: EleccionQuien = SIN_ELEGIR

  if (typeof paramsOrInicial === 'object' && paramsOrInicial !== null) {
    opcionInicial = paramsOrInicial.opcionInicial
    opcion = paramsOrInicial.opcion
    gastoId = paramsOrInicial.gastoId
    quien = paramsOrInicial.quien ?? SIN_ELEGIR
  } else {
    opcionInicial = paramsOrInicial
    opcion = opcionParam!
    gastoId = gastoIdParam
  }

  if (opcion === 'me_debian') {
    const elegido = quienDevolvio(quien)
    return elegido
      ? { accion: 'cobrar', quien: elegido }
      : { accion: 'error', mensaje: 'Elegí quién te devolvió la plata.' }
  }

  if (opcion === 'parte_de_gasto') {
    if (!gastoId) {
      return { accion: 'error', mensaje: 'Elegí el gasto.' }
    }
    return {
      accion: 'enviar',
      payload: { opcion: 'parte_de_gasto', gasto_id: gastoId },
    }
  }

  if (opcion === opcionInicial) {
    return { accion: 'nada' }
  }

  return {
    accion: 'enviar',
    payload: { opcion },
  }
}
