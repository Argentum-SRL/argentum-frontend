interface FastApiValidationItem {
  loc?: Array<string | number>
  msg?: string
  type?: string
}

interface ErrorConResponse {
  response?: {
    status?: number
    data?: {
      detail?: unknown
    }
  }
  detail?: unknown
}

const MENSAJE_FALLBACK = 'Revisá este dato.'

const MAPA_PYDANTIC: Array<{ patron: RegExp; mensaje: string }> = [
  {
    patron: /field required|none is not an allowed value|\bmissing\b/i,
    mensaje: 'Completá este campo.',
  },
  {
    patron: /greater than 0|greater than or equal to 1|gt=0/i,
    mensaje: 'Ingresá un monto mayor a 0.',
  },
  {
    patron: /valid (number|integer|decimal|float)|not a valid (float|integer)/i,
    mensaje: 'Ingresá un número.',
  },
  {
    patron: /parse string as a number|float_parsing|int_parsing/i,
    mensaje: 'Ingresá un número.',
  },
  {
    patron: /at most \d+ character|string_too_long|too_long|max_length/i,
    mensaje: 'Es demasiado largo.',
  },
  {
    patron: /valid date|valid datetime|invalid date|date_parsing|date_from_datetime/i,
    mensaje: 'Elegí una fecha.',
  },
]

function traducirMensajePydantic(msg: string, tipo?: string): string {
  const texto = `${msg} ${tipo ?? ''}`.trim()
  for (const regla of MAPA_PYDANTIC) {
    if (regla.patron.test(texto)) {
      return regla.mensaje
    }
  }
  return MENSAJE_FALLBACK
}

/**
 * Lee una respuesta 422 de FastAPI (detail como array de { loc, msg })
 * y devuelve un diccionario { campo: mensajeEnEspanol }.
 * Si detail es un string (400/409) o no es un 422 con lista, devuelve {}.
 */
export function erroresPorCampo(error: unknown): Record<string, string> {
  if (!error || typeof error !== 'object') return {}
  const err = error as ErrorConResponse
  const status = err.response?.status
  if (status !== undefined && status !== 422) return {}

  const detail = err.response?.data?.detail ?? err.detail
  if (!Array.isArray(detail)) return {}

  const resultado: Record<string, string> = {}
  for (const item of detail as FastApiValidationItem[]) {
    if (!item || typeof item !== 'object') continue
    if (!Array.isArray(item.loc) || item.loc.length === 0) continue
    const campo = String(item.loc[item.loc.length - 1])
    if (!campo || resultado[campo]) continue
    const msg = typeof item.msg === 'string' ? item.msg : ''
    const tipo = typeof item.type === 'string' ? item.type : undefined
    resultado[campo] = traducirMensajePydantic(msg, tipo)
  }
  return resultado
}

/**
 * Enfoca el primer campo con error siguiendo el orden real del DOM
 * dentro del contenedor del formulario.
 */
export function enfocarPrimerError(
  form: HTMLElement | null,
  campos: string[]
): boolean {
  if (!form || campos.length === 0) return false
  const buscados = new Set(campos.filter(Boolean))
  if (buscados.size === 0) return false

  const selector = 'input, select, textarea, button, [tabindex], [data-field]'
  const nodos = form.querySelectorAll<HTMLElement>(selector)
  for (const nodo of Array.from(nodos)) {
    const claves = [
      nodo.getAttribute?.('data-field'),
      nodo.getAttribute?.('name'),
      nodo.getAttribute?.('id'),
    ].filter((v): v is string => Boolean(v))

    if (claves.some((clave) => buscados.has(clave))) {
      nodo.focus()
      return true
    }
  }
  return false
}
