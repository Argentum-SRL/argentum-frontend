import api, { encabezadoClave } from './api'
import type {
  CuentasParaUnir,
  Goal,
  GoalMovement,
  PaseMeta,
  SimularMovimientoMeta,
  TotalesMetas,
} from '@/types/goals'
import { invalidateBilleteras } from './billetera.service'
import { invalidateResumen } from './dashboard.service'
import { invalidatePresupuestos } from './presupuesto.service'

const goalsService = {
  getGoals: async (activas_solo?: boolean, signal?: AbortSignal): Promise<Goal[]> => {
    const response = await api.get<Goal[]>('/goals', { params: { activas_solo }, signal })
    return response.data
  },

  getTotales: async (signal?: AbortSignal): Promise<TotalesMetas> => {
    const response = await api.get<TotalesMetas>('/goals/totales', { signal })
    return response.data
  },

  simularMovimiento: async (
    id: string,
    params: {
      monto: number
      billetera_id: string
      tipo: 'aporte' | 'retiro'
      cotizacion_usada?: number
    },
    signal?: AbortSignal
  ): Promise<SimularMovimientoMeta> => {
    const response = await api.get<SimularMovimientoMeta>(
      `/goals/${id}/simular-movimiento`,
      { params, signal }
    )
    return response.data
  },

  getGoal: async (id: string, signal?: AbortSignal): Promise<Goal> => {
    const response = await api.get<Goal>(`/goals/${id}`, { signal })
    return response.data
  },

  createGoal: async (data: Partial<Goal>): Promise<Goal> => {
    const response = await api.post<Goal>('/goals', data)
    return response.data
  },

  updateGoal: async (id: string, data: Partial<Goal>): Promise<Goal> => {
    const response = await api.patch<Goal>(`/goals/${id}`, data)
    return response.data
  },

  deleteGoal: async (id: string): Promise<void> => {
    await api.delete(`/goals/${id}`)
  },

  addMovement: async (id: string, data: Partial<GoalMovement>, clave?: string): Promise<GoalMovement> => {
    const response = await api.post<GoalMovement>(`/goals/${id}/movimientos`, data, encabezadoClave(clave))
    invalidateBilleteras()
    invalidateResumen()
    invalidatePresupuestos()
    return response.data
  },

  deleteMovement: async (id: string, movementId: string): Promise<void> => {
    await api.delete(`/goals/${id}/movimientos/${movementId}`)
    invalidateBilleteras()
    invalidateResumen()
    invalidatePresupuestos()
  },

  getCuentasParaUnir: async (id: string): Promise<CuentasParaUnir> => {
    const response = await api.get<CuentasParaUnir>(`/goals/${id}/cuentas-para-unir`)
    return response.data
  },

  unirCuenta: async (
    id: string,
    billeteraId: string,
    plataYaEnCuenta: boolean | null
  ): Promise<Goal> => {
    const response = await api.post<Goal>(`/goals/${id}/cuentas`, {
      billetera_id: billeteraId,
      plata_ya_en_cuenta: plataYaEnCuenta,
    })
    return response.data
  },

  separarCuenta: async (id: string, billeteraId: string): Promise<Goal> => {
    const response = await api.delete<Goal>(`/goals/${id}/cuentas/${billeteraId}`)
    return response.data
  },

  pase: async (id: string, data: PaseMeta, clave?: string): Promise<Goal> => {
    const response = await api.post<Goal>(`/goals/${id}/pase`, data, encabezadoClave(clave))
    invalidateBilleteras()
    invalidateResumen()
    return response.data
  }
}

export default goalsService
