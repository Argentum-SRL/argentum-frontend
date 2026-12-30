// Lógica pura de PreguntaCobroCard (sin React).
import type { PreguntaCobro, RespuestaPreguntaCobroIn } from '@/types/cobros'

export function alternarMarcado(marcados: string[], valor: string): string[] {
  return marcados.includes(valor)
    ? marcados.filter((v) => v !== valor)
    : [...marcados, valor]
}

export function esBotonNinguno(valor: string): boolean {
  const norm = valor.trim().toLowerCase()
  return norm === 'ninguno' || norm === 'no'
}

export function puedeEnviarRespuesta(
  pregunta: Pick<PreguntaCobro, 'varias'>,
  botonValor: string,
  marcados: string[],
): boolean {
  if (!pregunta.varias) return true
  if (esBotonNinguno(botonValor)) return true
  return marcados.length > 0
}

export function armarRespuestaPregunta(
  pregunta: Pick<PreguntaCobro, 'varias'>,
  botonValor: string,
  marcados: string[],
): RespuestaPreguntaCobroIn {
  if (!pregunta.varias || esBotonNinguno(botonValor)) {
    return { respuesta: botonValor, marcados: [] }
  }
  return { respuesta: botonValor, marcados: [...marcados] }
}

export function esErrorPreguntaCerrada(err: unknown): boolean {
  const status = (err as { response?: { status?: number } })?.response?.status
  return status === 404 || status === 409
}
