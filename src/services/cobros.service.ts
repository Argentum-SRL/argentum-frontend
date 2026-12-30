import api from './api'
import type {
  CobroDicho,
  CobroPatch,
  CobrosResponse,
  PreguntaCobro,
  RespuestaPreguntaCobroIn,
  RespuestaPreguntaCobroOut,
  VistaPreviaCobrosRequest,
  VistaPreviaCobrosResponse,
} from '@/types/cobros'

const cobrosService = {
  getCobros: async (signal?: AbortSignal): Promise<CobrosResponse> => {
    const { data } = await api.get<CobrosResponse>('/cobros', { signal })
    return data
  },

  agregarCobro: async (payload: CobroDicho): Promise<CobrosResponse> => {
    const { data } = await api.post<CobrosResponse>('/cobros', payload)
    return data
  },

  editarCobro: async (id: string, payload: CobroPatch): Promise<CobrosResponse> => {
    const { data } = await api.patch<CobrosResponse>(`/cobros/${id}`, payload)
    return data
  },

  juntarCobros: async (ids: string[]): Promise<CobrosResponse> => {
    const { data } = await api.post<CobrosResponse>('/cobros/juntar', { ids })
    return data
  },

  separarCobro: async (id: string): Promise<CobrosResponse> => {
    const { data } = await api.post<CobrosResponse>(`/cobros/${id}/separar`)
    return data
  },

  vistaPrevia: async (
    payload: VistaPreviaCobrosRequest,
    signal?: AbortSignal,
  ): Promise<VistaPreviaCobrosResponse> => {
    const { data } = await api.post<VistaPreviaCobrosResponse>(
      '/cobros/vista-previa',
      payload,
      { signal },
    )
    return data
  },

  getPregunta: async (signal?: AbortSignal): Promise<PreguntaCobro | null> => {
    const { data } = await api.get<PreguntaCobro | null>('/cobros/pregunta', { signal })
    return data ?? null
  },

  responderPregunta: async (
    id: string,
    payload: RespuestaPreguntaCobroIn,
  ): Promise<RespuestaPreguntaCobroOut> => {
    const { data } = await api.post<RespuestaPreguntaCobroOut>(
      `/cobros/pregunta/${id}`,
      payload,
    )
    return data
  },
}

export default cobrosService
