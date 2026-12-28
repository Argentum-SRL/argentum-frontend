import { montoDesdePorcentaje } from './ayudasEscritura'
import type { DestinoPlata } from './reintegroDestino'
import type { DestinoReintegro } from './reintegroResumen'

export interface EntradaArmarPayloadReintegro {
  tieneReintegro: boolean
  teniaReintegroInicial: boolean
  isCompraRecibidaInicial: boolean
  modoMonto: 'monto' | 'porcentaje' | 'todo'
  montoManual: number | null
  porcentaje: number | null
  montoCompra: number | null
  yaRecibido: boolean
  isEdit: boolean
  fechaCompra: string
  fechaRecibido: string
  hoy: string
  reintegroExistente?: { monto: number; fecha_recibido: string | null } | null
  resumenActual?: DestinoReintegro | null
  resumenElegido?: DestinoReintegro | null
  conDestino?: boolean
  destino?: DestinoPlata | null
  cuentaId?: string | null
  destinoActual?: DestinoPlata | null
  cuentaActual?: string | null
  enPesos?: boolean
  montoPesos?: number | null
  montoPesosActual?: number | null
}

export interface PayloadReintegro {
  monto?: number
  monto_pesos?: number
  recibido: boolean
  fecha_recibido?: string
  resumen?: DestinoReintegro
  destino?: DestinoPlata
  billetera_id?: string
}

export type ResultadoArmarPayloadReintegro =
  | { accion: 'quitar' }
  | { accion: 'nada' }
  | {
      accion: 'guardar'
      payload: PayloadReintegro
    }

/**
 * Determina la acción a tomar y construye el payload para el reintegro de una transacción.
 * Esta función pura replica las reglas de negocio del formulario sin dependencias de React ni servicios.
 */
export function armarPayloadReintegro(
  entrada: EntradaArmarPayloadReintegro
): ResultadoArmarPayloadReintegro {
  const {
    tieneReintegro,
    teniaReintegroInicial,
    isCompraRecibidaInicial,
    modoMonto,
    montoManual,
    porcentaje,
    montoCompra,
    yaRecibido,
    isEdit,
    fechaCompra,
    fechaRecibido,
    hoy,
    reintegroExistente,
    resumenActual,
    resumenElegido,
    conDestino,
    destino,
    cuentaId,
    destinoActual,
    cuentaActual,
    enPesos,
    montoPesos,
    montoPesosActual,
  } = entrada

  if (!tieneReintegro) {
    if (teniaReintegroInicial) {
      return { accion: 'quitar' }
    }
    return { accion: 'nada' }
  }

  const resumenCambiado: DestinoReintegro | null =
    resumenElegido != null && resumenElegido !== resumenActual
      ? resumenElegido
      : null

  // Con 'cuenta' sin cuenta elegible no se manda destino 'cuenta'.
  const destinoValido: DestinoPlata | null =
    conDestino && destino
      ? destino === 'cuenta'
        ? cuentaId
          ? 'cuenta'
          : null
        : 'resumen'
      : null

  const resumenParaEnviar: DestinoReintegro | null =
    conDestino && destino === 'cuenta' ? null : resumenCambiado

  // Si ya era una compra recibida y no se quitó, guarda si cambió resumen, destino, cuenta o pesos
  if (isCompraRecibidaInicial) {
    const destinoBase: DestinoPlata = destinoActual ?? 'resumen'
    const cambioDestino =
      destinoValido !== null && destinoValido !== destinoBase
    const cambioCuenta =
      destinoValido === 'cuenta' &&
      Boolean(cuentaId) &&
      cuentaId !== (cuentaActual ?? null)
    const cambioMontoPesos =
      Boolean(enPesos) && (montoPesos ?? null) !== (montoPesosActual ?? null)

    if (
      (resumenParaEnviar || cambioDestino || cambioCuenta || cambioMontoPesos) &&
      reintegroExistente
    ) {
      if (enPesos && (!montoPesos || montoPesos <= 0)) {
        return { accion: 'nada' }
      }
      const payload: PayloadReintegro = enPesos
        ? {
            monto_pesos: montoPesos!,
            recibido: true,
            fecha_recibido: reintegroExistente.fecha_recibido ?? hoy,
          }
        : {
            monto: reintegroExistente.monto,
            recibido: true,
            fecha_recibido: reintegroExistente.fecha_recibido ?? hoy,
          }
      if (destinoValido) {
        payload.destino = destinoValido
        if (destinoValido === 'cuenta' && cuentaId) {
          payload.billetera_id = cuentaId
        }
      }
      if (resumenParaEnviar) {
        payload.resumen = resumenParaEnviar
      }
      return {
        accion: 'guardar',
        payload,
      }
    }
    return { accion: 'nada' }
  }

  let monto: number | null = null
  if (enPesos) {
    if (!montoPesos || montoPesos <= 0) {
      return { accion: 'nada' }
    }
  } else {
    monto =
      modoMonto === 'todo'
        ? montoCompra
        : modoMonto === 'monto'
          ? montoManual
          : montoCompra && porcentaje && porcentaje > 0
            ? montoDesdePorcentaje(montoCompra, porcentaje)
            : null

    if (!monto || monto <= 0) {
      return { accion: 'nada' }
    }
  }

  let fRecibido: string | undefined = undefined
  if (yaRecibido) {
    if (!isEdit) {
      // Al CREAR con "Sí": fecha_recibido = fecha de la compra (no se muestra campo de fecha)
      fRecibido = fechaCompra
    } else {
      // Al EDITAR una compra pendiente y elegir "Sí": fecha_recibido del DateInput
      fRecibido = fechaRecibido || hoy
    }
  }

  const payload: PayloadReintegro = enPesos
    ? {
        monto_pesos: montoPesos!,
        recibido: yaRecibido,
      }
    : {
        monto: monto!,
        recibido: yaRecibido,
      }

  if (fRecibido !== undefined) {
    payload.fecha_recibido = fRecibido
  }

  if (yaRecibido && destinoValido) {
    payload.destino = destinoValido
    if (destinoValido === 'cuenta' && cuentaId) {
      payload.billetera_id = cuentaId
    }
  }

  // Con "Todavía no" o destino 'cuenta' nunca se envía resumen
  if (yaRecibido && resumenParaEnviar) {
    payload.resumen = resumenParaEnviar
  }

  return {
    accion: 'guardar',
    payload,
  }
}


/** Qué falta o está mal en el monto del reintegro antes de guardarlo; null si está bien. */
export function errorReintegro(reintegro: {
  enPesos: boolean
  montoPesos: number | null
  montoFinal: number | null
  montoCompra: number | null
}): string | null {
  const monto = reintegro.enPesos ? reintegro.montoPesos : reintegro.montoFinal
  if (!monto || monto <= 0) {
    return reintegro.enPesos
      ? 'Ingresá cuántos pesos te devolvieron.'
      : 'Ingresá el monto o el porcentaje del reintegro.'
  }
  if (!reintegro.enPesos && reintegro.montoCompra && monto > Number(reintegro.montoCompra)) {
    return 'El reintegro no puede ser más que la compra.'
  }
  return null
}
