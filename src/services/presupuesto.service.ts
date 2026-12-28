import api from './api'
import type { 
  Presupuesto, 
  PresupuestoCreate, 
  PresupuestoUpdate, 
  PeriodoPresupuesto,
  ResumenPresupuestosResponse,
  SugerenciaRubro,
  Transaccion,
} from '@/types'
import { createKeyedUserCache } from '@/utils/sessionCleanup'
import { nombreArchivoExcel } from '@/utils/excelPresupuestos'

// Cache storage con validación automática por usuario autenticado
const PRESUPUESTOS_TTL = 30 * 1000 // 30 seconds
const presupuestosCache = createKeyedUserCache<Presupuesto[]>(PRESUPUESTOS_TTL)

export const invalidatePresupuestos = () => {
  presupuestosCache.clear()
}

const presupuestoService = {
  getPresupuestos: async (estado?: string, signal?: AbortSignal): Promise<Presupuesto[]> => {
    const key = estado || 'all'
    const cached = presupuestosCache.get(key)
    
    if (cached) {
      return cached
    }

    const response = await api.get<Presupuesto[]>('/presupuestos', { params: { estado }, signal })
    presupuestosCache.set(key, response.data)
    return response.data
  },

  getPresupuesto: async (id: string, signal?: AbortSignal): Promise<Presupuesto> => {
    const response = await api.get<Presupuesto>(`/presupuestos/${id}`, { signal })
    return response.data
  },

  createPresupuesto: async (data: PresupuestoCreate): Promise<Presupuesto> => {
    const response = await api.post<Presupuesto>('/presupuestos', data)
    invalidatePresupuestos()
    return response.data
  },

  updatePresupuesto: async (id: string, data: PresupuestoUpdate): Promise<Presupuesto> => {
    const response = await api.put<Presupuesto>(`/presupuestos/${id}`, data)
    invalidatePresupuestos()
    return response.data
  },

  pausarPresupuesto: async (id: string): Promise<Presupuesto> => {
    const response = await api.post<Presupuesto>(`/presupuestos/${id}/pausar`)
    invalidatePresupuestos()
    return response.data
  },

  reanudarPresupuesto: async (id: string): Promise<Presupuesto> => {
    const response = await api.post<Presupuesto>(`/presupuestos/${id}/reanudar`)
    invalidatePresupuestos()
    return response.data
  },

  renovarPresupuesto: async (id: string): Promise<Presupuesto> => {
    const response = await api.post<Presupuesto>(`/presupuestos/${id}/renovar`)
    invalidatePresupuestos()
    return response.data
  },

  eliminarPresupuesto: async (id: string): Promise<void> => {
    await api.delete(`/presupuestos/${id}`)
    invalidatePresupuestos()
  },

  getTransacciones: async (id: string, signal?: AbortSignal): Promise<Transaccion[]> => {
    const response = await api.get<Transaccion[]>(`/presupuestos/${id}/transacciones`, { signal })
    return response.data
  },

  getHistorial: async (id: string, signal?: AbortSignal): Promise<PeriodoPresupuesto[]> => {
    const response = await api.get<PeriodoPresupuesto[]>(`/presupuestos/${id}/historial`, { signal })
    return response.data
  },

  descargarExcel: async (alcance: '12' | 'todo'): Promise<{ blob: Blob; nombreArchivo: string }> => {
    const response = await api.get<Blob>('/presupuestos/exportar-excel', {
      params: { alcance },
      responseType: 'blob'
    })
    const nombreArchivo = nombreArchivoExcel(
      response.headers['content-disposition'],
      new Date()
    )
    return { blob: response.data, nombreArchivo }
  },

  getResumen: async (signal?: AbortSignal): Promise<ResumenPresupuestosResponse> => {
    const response = await api.get<ResumenPresupuestosResponse>(
      '/presupuestos/resumen',
      { signal }
    )
    return response.data
  },

  getSugerenciaRubro: async (signal?: AbortSignal): Promise<SugerenciaRubro | null> => {
    const response = await api.get<{ sugerencia: SugerenciaRubro | null }>('/presupuestos/sugerencia-rubro', { signal })
    return response.data.sugerencia
  },

  getAlertasPorDefecto: async (signal?: AbortSignal): Promise<number[]> => {
    const response = await api.get<{ alertas_porcentajes: number[] }>(
      '/presupuestos/alertas-por-defecto',
      { signal }
    )
    return response.data.alertas_porcentajes
  },

  subirLimite: async (id: string, monto: number): Promise<Presupuesto> => {
    return presupuestoService.updatePresupuesto(id, { monto })
  }
}

export default presupuestoService
