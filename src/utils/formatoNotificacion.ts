import type { SileoOptions } from 'sileo'

const REGEX_FIN_ORACION = /([.?!])[ \t]+(?=[A-ZÁÉÍÓÚÑ¿¡])/g

type MetodoAviso = 'show' | 'success' | 'error' | 'warning' | 'info' | 'action'

type InstanciaAvisos = Record<MetodoAviso, (opts: SileoOptions) => string>

const METODOS_AVISO: readonly MetodoAviso[] = [
  'show',
  'success',
  'error',
  'warning',
  'info',
  'action',
]

const instanciasInstaladas = new WeakSet<object>()

/**
 * Inserta un salto de línea limpio entre oraciones consecutivas de una notificación
 * (ej. "No se pudo revisar el saldo. Probá de nuevo." -> dos renglones balanceados),
 * evitando palabras huérfanas sin tocar números ($ 5.393.731,05) ni emails.
 */
export function formatearTextoNotificacion(texto: string): string {
  if (!texto) return texto
  return texto.replace(REGEX_FIN_ORACION, '$1\n')
}

export function formatearOpcionesNotificacion(opts: SileoOptions): SileoOptions {
  if (!opts || typeof opts !== 'object') return opts
  const tituloFormateado =
    typeof opts.title === 'string'
      ? formatearTextoNotificacion(opts.title)
      : opts.title
  const descFormateada =
    typeof opts.description === 'string'
      ? formatearTextoNotificacion(opts.description)
      : opts.description

  if (tituloFormateado === opts.title && descFormateada === opts.description) {
    return opts
  }
  return {
    ...opts,
    title: tituloFormateado,
    description: descFormateada,
  }
}

/**
 * Envuelve de forma idempotente los métodos de disparo de avisos para que todas
 * las notificaciones de la app (estáticas, dinámicas y del laboratorio) separen
 * sus oraciones en renglones limpios.
 */
export function instalarFormatoSileo(instancia: InstanciaAvisos): void {
  if (!instancia || instanciasInstaladas.has(instancia)) return
  instanciasInstaladas.add(instancia)

  for (const metodo of METODOS_AVISO) {
    const original = instancia[metodo]
    if (typeof original !== 'function') continue
    instancia[metodo] = (opts: SileoOptions) =>
      original(formatearOpcionesNotificacion(opts))
  }
}
