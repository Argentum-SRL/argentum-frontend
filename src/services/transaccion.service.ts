import api, { encabezadoClave } from './api'
import type {
  Transaccion,
  SugerenciaPesosResponse,
  GastoParaVincular,
  PagoResumen,
  PagoQueSobra,
  EliminarCompraPayload,
  DiferenciaPagoTipo,
} from '@/types'
import type { DestinoReintegro, OpcionesResumenReintegro } from '@/utils/reintegroResumen'
import { invalidateBilleteras } from './billetera.service'
import { invalidateResumen } from './dashboard.service'
import { invalidatePresupuestos } from './presupuesto.service'
import { sileo } from 'sileo'

export interface TransaccionFilters {
  billetera_id?: string
  tipo?: 'ingreso' | 'egreso'
  fecha_desde?: string
  fecha_hasta?: string
  categoria_id?: string
  categoria_ids?: string[]
  subcategoria_id?: string
  moneda?: string
  estado_verificacion?: string
  busqueda?: string
  es_cuota_hija?: boolean
  skip?: number
  limit?: number
}

export type ActualizarTransaccion = Partial<Transaccion> & {
  monto_total_pago?: number
  diferencia_tipo?: DiferenciaPagoTipo | null
  diferencia_categoria_id?: string | null
  diferencia_subcategoria_id?: string | null
}

const transaccionService = {
  getTransacciones: async (filters: TransaccionFilters = {}, signal?: AbortSignal) => {
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([key, value]) => {
      if (key === 'categoria_ids') {
        if (Array.isArray(value) && value.length > 0) {
          params.append('categoria_ids', value.join(','))
        }
        return
      }
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, value.toString())
      }
    })
    const response = await api.get<Transaccion[]>(`/transacciones?${params.toString()}`, { signal })
    return response.data
  },

  getTransaccion: async (id: string) => {
    const response = await api.get<Transaccion>(`/transacciones/${id}`)
    return response.data
  },

  getPagoResumen: async (
    id: string,
    params?: { monto_total?: number; moneda?: 'ARS' | 'USD' },
    signal?: AbortSignal
  ) => {
    const response = await api.get<PagoResumen>(`/transacciones/${id}/pago`, {
      params,
      signal,
    })
    return response.data
  },

  getPendientesIA: async (signal?: AbortSignal) => {
    const response = await api.get<Transaccion[]>('/transacciones/pendientes', { signal })
    return response.data
  },

  getSugerenciaPesos: async (
    montoUsd: number,
    signal?: AbortSignal,
    conPercepcion: boolean = true,
    fecha?: string,
    transaccionId?: string,
  ) => {
    const response = await api.get<SugerenciaPesosResponse>('/transacciones/sugerencia-pesos', {
      params: {
        monto_usd: montoUsd,
        ...(conPercepcion ? {} : { con_percepcion: false }),
        ...(fecha ? { fecha } : {}),
        ...(transaccionId ? { transaccion_id: transaccionId } : {}),
      },
      signal,
    })
    return response.data
  },

  createTransaccion: async (
    data: Partial<Transaccion> & { info_cuotas?: { cantidad_cuotas?: number }; primer_vencimiento_manual?: string },
    clave?: string,
  ) => {
    const response = await api.post<Transaccion>('/transacciones', data, encabezadoClave(clave))
    invalidateBilleteras()
    invalidateResumen()
    invalidatePresupuestos()
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('argentum:transaccion-creada', { detail: response.data }))
    }
    const cuotas = data?.info_cuotas?.cantidad_cuotas
    if (cuotas && Number(cuotas) > 1) {
      setTimeout(() => {
        sileo.info({
          title: 'Vas a ver cada cuota en Transacciones cuando vence la tarjeta.',
          duration: 6000,
        })
      }, 700)
    }
    return response.data
  },

  updateTransaccion: async (id: string, data: ActualizarTransaccion) => {
    const response = await api.patch<Transaccion>(`/transacciones/${id}`, data)
    invalidateBilleteras()
    invalidateResumen()
    invalidatePresupuestos()
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('argentum:transaccion-creada', { detail: response.data }))
    }
    return response.data
  },

  deleteTransaccion: async (id: string) => {
    await api.delete(`/transacciones/${id}`)
    invalidateBilleteras()
    invalidateResumen()
    invalidatePresupuestos()
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('argentum:transaccion-creada', { detail: null }))
    }
  },

  deleteCuotaIndividual: async (id: string) => {
    await api.delete(`/transacciones/${id}/cuota`)
    invalidateBilleteras()
    invalidateResumen()
    invalidatePresupuestos()
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('argentum:transaccion-creada', { detail: null }))
    }
  },

  getPagosQueSobran: async (id: string, signal?: AbortSignal) => {
    const response = await api.get<{ pagos: PagoQueSobra[] }>(
      `/transacciones/${id}/pagos-que-sobran`,
      { signal }
    )
    return response.data
  },

  eliminarCompra: async (id: string, payload: EliminarCompraPayload, clave?: string) => {
    const response = await api.post<{ pagos_corregidos: number }>(
      `/transacciones/${id}/eliminar-compra`,
      payload,
      encabezadoClave(clave)
    )
    invalidateBilleteras()
    invalidateResumen()
    invalidatePresupuestos()
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('argentum:transaccion-creada', { detail: null }))
    }
    return response.data
  },

  confirmarIA: async (id: string) => {
    const response = await api.post<Transaccion>(`/transacciones/${id}/confirmar`)
    invalidateBilleteras()
    invalidateResumen()
    invalidatePresupuestos()
    return response.data
  },

  getResumenReintegro: async (id: string, signal?: AbortSignal) => {
    const response = await api.get<OpcionesResumenReintegro>(
      `/transacciones/${id}/reintegro/resumen`,
      { signal }
    )
    return response.data
  },

  setReintegro: async (
    id: string,
    data: {
      monto?: number
      monto_pesos?: number
      recibido: boolean
      fecha_recibido?: string
      resumen?: DestinoReintegro
      destino?: 'resumen' | 'cuenta'
      billetera_id?: string
    }
  ) => {
    const response = await api.put<Transaccion>(`/transacciones/${id}/reintegro`, data)
    invalidateBilleteras()
    invalidateResumen()
    invalidatePresupuestos()
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('argentum:transaccion-creada', { detail: response.data }))
    }
    return response.data
  },

  quitarReintegro: async (id: string) => {
    const response = await api.delete<Transaccion>(`/transacciones/${id}/reintegro`)
    invalidateBilleteras()
    invalidateResumen()
    invalidatePresupuestos()
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('argentum:transaccion-creada', { detail: response.data }))
    }
    return response.data
  },

  getGastosParaVincular: async (
    params: { moneda: 'ARS' | 'USD'; fecha: string; monto: number },
    signal?: AbortSignal
  ) => {
    const response = await api.get<GastoParaVincular[]>('/transacciones/gastos-para-vincular', {
      params,
      signal,
    })
    return response.data
  },

  responderQueEsEstaPlata: async (
    id: string,
    payload: { opcion: 'me_pagaron' | 'parte_de_gasto' | 'paso_por_mi_cuenta'; gasto_id?: string | null },
    clave?: string
  ) => {
    const response = await api.post<Transaccion>(
      `/transacciones/${id}/que-es-esta-plata`,
      payload,
      encabezadoClave(clave)
    )
    invalidateBilleteras()
    invalidateResumen()
    invalidatePresupuestos()
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('argentum:transaccion-creada', { detail: response.data }))
    }
    return response.data
  }
}

export const getPagoResumen = transaccionService.getPagoResumen
export const getPagosQueSobran = transaccionService.getPagosQueSobran
export const eliminarCompra = transaccionService.eliminarCompra
export const getResumenReintegro = transaccionService.getResumenReintegro
export const setReintegro = transaccionService.setReintegro
export const quitarReintegro = transaccionService.quitarReintegro
export const getGastosParaVincular = transaccionService.getGastosParaVincular
export const responderQueEsEstaPlata = transaccionService.responderQueEsEstaPlata

export default transaccionService
