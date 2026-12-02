import { getErrorMessage } from './errorMessages'
import { problemasTextoWeb } from './reglasTextoWeb'

function aceptarSiCumple(msg: string, porDefecto: string): string {
  return problemasTextoWeb(msg).length === 0 ? msg : porDefecto
}

function extraerMensajeDeObjeto(data: unknown): string | null {
  if (!data || typeof data !== 'object') return null
  const obj = data as Record<string, unknown>
  const errObj = obj.error
  if (errObj && typeof errObj === 'object') {
    const msg = (errObj as Record<string, unknown>).message
    if (typeof msg === 'string' && msg.trim().length > 0) {
      return msg
    }
  }
  if (typeof obj.detail === 'string' && obj.detail.trim().length > 0) {
    return obj.detail
  }
  return null
}

// Lee el motivo de error desde un Blob JSON o un objeto de respuesta; si no, usa getErrorMessage.
export async function leerErrorDescarga(
  err: unknown,
  porDefecto: string,
): Promise<string> {
  const errObj = err as { response?: { data?: unknown } } | null | undefined
  const data = errObj?.response?.data

  if (typeof Blob !== 'undefined' && data instanceof Blob) {
    try {
      const texto = await data.text()
      const json: unknown = JSON.parse(texto)
      const msg = extraerMensajeDeObjeto(json)
      if (msg) return aceptarSiCumple(msg, porDefecto)
    } catch {
      // Si el Blob no contiene JSON válido, cae al fallback estándar.
    }
    return getErrorMessage(err, porDefecto)
  }

  if (data && typeof data === 'object') {
    const msg = extraerMensajeDeObjeto(data)
    if (msg) return aceptarSiCumple(msg, porDefecto)
  }

  return getErrorMessage(err, porDefecto)
}
