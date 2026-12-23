import type { DiferenciaPagoTipo, PagoResumen, Transaccion } from '@/types'

/** Indica si una transacción corresponde al pago de un resumen de tarjeta. */
export function esPagoResumen(
  tx?: Pick<Transaccion, 'pago_resumen_vencimiento'> | null,
): boolean {
  return Boolean(tx?.pago_resumen_vencimiento)
}

/** Indica si un pago del resumen usa la lógica de diferencia (los hechos en dólares con pesos no la llevan). */
export function llevaDiferencia(
  tx?: Pick<Transaccion, 'pago_resumen_vencimiento' | 'moneda_original'> | null,
): boolean {
  return esPagoResumen(tx) && !tx?.moneda_original
}

/** Clave de simulación para consultar al servidor cómo quedaría la diferencia al cambiar monto o moneda. */
export function claveSimulacionPago(
  pago: PagoResumen | null,
  id: string | null | undefined,
  monto: number | null,
  moneda: 'ARS' | 'USD',
): string | null {
  if (!pago || !id) return null
  if (monto === null || !Number.isFinite(monto) || monto <= 0) return null
  if (monto === Number(pago.monto_total) && moneda === pago.moneda) return null
  return `${id}|${monto}|${moneda}`
}

export interface DatosErrorPago {
  cargando: boolean
  error: string | null
  diferencia: number
  tipo: DiferenciaPagoTipo
  categoriaId: string | null
  dolaresConPesos: boolean
}

export interface ErrorCampoPago {
  campo: 'billetera_id' | 'monto' | 'diferencia'
  mensaje: string
}

/** Validaciones de edición de un pago del resumen, en orden de prioridad. */
export function errorPago({
  cargando,
  error,
  diferencia,
  tipo,
  categoriaId,
  dolaresConPesos,
}: DatosErrorPago): ErrorCampoPago | null {
  if (dolaresConPesos) {
    return {
      campo: 'billetera_id',
      mensaje: 'Para pagar dólares con pesos, borrá el pago y cargalo de nuevo.',
    }
  }
  if (cargando) {
    return {
      campo: 'monto',
      mensaje: 'Esperá un segundo: falta ver cuánto se debía.',
    }
  }
  if (error) {
    return { campo: 'monto', mensaje: error }
  }
  if (diferencia > 0 && tipo === 'compras_no_cargadas' && !categoriaId) {
    return {
      campo: 'diferencia',
      mensaje: 'Elegí la categoría de las compras que no cargaste.',
    }
  }
  return null
}

export interface DatosCamposPago {
  total: number
  diferencia: number
  tipo: DiferenciaPagoTipo
  categoriaId: string | null
  subcategoriaId: string | null
}

export interface CamposPagoPatch {
  monto_total_pago?: number
  diferencia_tipo?: DiferenciaPagoTipo | null
  diferencia_categoria_id?: string | null
  diferencia_subcategoria_id?: string | null
}

/** Categoría ya elegida para las compras que no se cargaron. La de los cargos o intereses no cuenta: se elige de nuevo. */
export function categoriaDeCompras(pago: PagoResumen | null): { categoriaId: string | null; subcategoriaId: string | null } {
  if (pago?.diferencia_tipo !== 'compras_no_cargadas') return { categoriaId: null, subcategoriaId: null }
  return {
    categoriaId: pago.diferencia_categoria_id ?? null,
    subcategoriaId: pago.diferencia_subcategoria_id ?? null,
  }
}

/** Campos adicionales para el PATCH al guardar la edición de un pago del resumen. */
export function camposPago({
  total,
  diferencia,
  tipo,
  categoriaId,
  subcategoriaId,
}: DatosCamposPago): CamposPagoPatch {
  if (diferencia > 0) {
    if (tipo === 'compras_no_cargadas') {
      return {
        monto_total_pago: total,
        diferencia_tipo: tipo,
        diferencia_categoria_id: categoriaId || null,
        diferencia_subcategoria_id: subcategoriaId || null,
      }
    }
    return {
      monto_total_pago: total,
      diferencia_tipo: tipo,
    }
  }
  return { monto_total_pago: total }
}
