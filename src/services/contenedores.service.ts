import api from './api'
import type { Contenedor } from '@/types'
import billeteraService, { invalidateBilleteras } from './billetera.service'
import type { EditPayload } from '@/components/billeteras/EditBilleteraModal'

const base = '/contenedores'

const contenedoresService = {
  list: async (signal?: AbortSignal): Promise<Contenedor[]> => {
    const { data } = await api.get<Contenedor[]>(base, { signal })
    return data
  },

  renombrar: async (id: string, nombre: string): Promise<Contenedor> => {
    const { data } = await api.patch<Contenedor>(`${base}/${id}`, { nombre })
    invalidateBilleteras()
    return data
  },

  elegirPrincipal: async (id: string, billeteraId: string): Promise<Contenedor> => {
    const { data } = await api.post<Contenedor>(`${base}/${id}/principal`, {
      billetera_id: billeteraId,
    })
    invalidateBilleteras()
    return data
  },

  separar: async (id: string): Promise<Contenedor[]> => {
    const { data } = await api.post<Contenedor[]>(`${base}/${id}/separar`)
    invalidateBilleteras()
    return data
  },

  avisoVisto: async (id: string): Promise<Contenedor> => {
    const { data } = await api.post<Contenedor>(`${base}/${id}/aviso-visto`)
    return data
  },

  archivar: async (id: string): Promise<Contenedor> => {
    const { data } = await api.post<Contenedor>(`${base}/${id}/archivar`)
    invalidateBilleteras()
    return data
  },
}

/** Guarda la cuenta y, si se eligió, la deja como la que se usa sin nombrarla. */
export async function guardarCuenta(billeteraId: string, cambios: EditPayload) {
  const { principal_en, ...datos } = cambios
  await billeteraService.update(billeteraId, datos)
  if (principal_en) await contenedoresService.elegirPrincipal(principal_en, billeteraId)
}

export default contenedoresService
