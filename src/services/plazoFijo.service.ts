import api, { encabezadoClave } from './api'
import { invalidateBilleteras } from './billetera.service'
import type { AvisoCuenta, PlazoFijoResultado, PlazoFijoVencido } from '@/types/plazosFijos'

// Plazo fijo vencido y avisos de cuentas (paso V6). Renovar y volver mueven plata:
// llevan la clave de operación (Idempotency-Key) como el resto de las operaciones.
const plazoFijoService = {
  getVencidos: async (signal?: AbortSignal): Promise<PlazoFijoVencido[]> => {
    const { data } = await api.get<PlazoFijoVencido[]>('/plazos-fijos/vencidos', { signal })
    return data
  },

  renovar: async (
    id: string,
    payload: { dias?: number | null; tna?: number | null },
    clave?: string,
  ): Promise<PlazoFijoResultado> => {
    const { data } = await api.post<PlazoFijoResultado>(
      `/plazos-fijos/${id}/renovar`,
      payload,
      encabezadoClave(clave),
    )
    invalidateBilleteras()
    return data
  },

  volvio: async (
    id: string,
    payload: { total?: number | null; sigue_para_meta?: boolean | null },
    clave?: string,
  ): Promise<PlazoFijoResultado> => {
    const { data } = await api.post<PlazoFijoResultado>(
      `/plazos-fijos/${id}/volvio`,
      payload,
      encabezadoClave(clave),
    )
    invalidateBilleteras()
    return data
  },

  getAvisosCuentas: async (signal?: AbortSignal): Promise<AvisoCuenta[]> => {
    const { data } = await api.get<AvisoCuenta[]>('/avisos-cuentas', { signal })
    return data
  },
}

export default plazoFijoService
