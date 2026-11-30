/**
 * Funciones puras del laboratorio de avisos (fase_j4b2_laboratorio_avisos).
 */

export type TipoAviso =
  | 'success'
  | 'error'
  | 'warning'
  | 'info'
  | 'action'
  | 'show'
  | 'promise'

export interface EntradaCatalogoAviso {
  id: string
  archivo: string
  linea: number
  tipo: string
  titulo: string
  largo: number
}

export interface RectHorizontal {
  left: number
  right: number
  top?: number
  bottom?: number
}

export interface OpcionesAvisoPartidas {
  title: string
  description?: string
}

const TOLERANCIA_CORTE_PX = 1
const MAX_LARGO_CORTO = 30

/**
 * Reemplaza cada {dato} de la plantilla por un ejemplo de peor caso
 * según el nombre de la variable (sin distinguir mayúsculas).
 */
export function textoDeMuestra(plantilla: string): string {
  return plantilla.replace(/\{([^{}]+)\}/g, (_match, rawNombre: string) => {
    const clave = rawNombre.trim().toLowerCase()
    if (clave.includes('email') || clave.includes('mail')) {
      return 'lucia.fernandez@gmail.com'
    }
    if (
      clave.includes('monto') ||
      clave.includes('total') ||
      clave.includes('saldo') ||
      clave.includes('importe') ||
      clave.includes('dif')
    ) {
      return '$ 5.393.731,05'
    }
    if (
      clave.includes('nombre') ||
      clave.includes('billetera') ||
      clave.includes('cuenta') ||
      clave.includes('categoria') ||
      clave.includes('tarjeta')
    ) {
      return 'Mercado Pago Ahorro'
    }
    if (clave.includes('fecha')) {
      return '28/11/2026'
    }
    if (
      clave.includes('cant') ||
      clave.includes('count') ||
      clave === 'n' ||
      clave.includes('cuotas')
    ) {
      return '12'
    }
    return 'dato de ejemplo'
  })
}

/**
 * Indica si el rectángulo del texto se sale de la ventana o de su propio card,
 * admitiendo una tolerancia de 1 px.
 */
export function seCorta(
  rectTitulo: RectHorizontal,
  anchoVentana: number,
  rectCard?: RectHorizontal | null
): boolean {
  const fueraVentana =
    rectTitulo.left < -TOLERANCIA_CORTE_PX ||
    rectTitulo.right > anchoVentana + TOLERANCIA_CORTE_PX
  if (fueraVentana || !rectCard) {
    return fueraVentana
  }
  const cardFueraVentana =
    rectCard.left < -TOLERANCIA_CORTE_PX ||
    rectCard.right > anchoVentana + TOLERANCIA_CORTE_PX
  const fueraCardHorizontal =
    rectTitulo.left < rectCard.left - TOLERANCIA_CORTE_PX ||
    rectTitulo.right > rectCard.right + TOLERANCIA_CORTE_PX
  const fueraCardVertical =
    rectTitulo.top !== undefined &&
    rectTitulo.bottom !== undefined &&
    rectCard.top !== undefined &&
    rectCard.bottom !== undefined &&
    (rectTitulo.top < rectCard.top - TOLERANCIA_CORTE_PX ||
      rectTitulo.bottom > rectCard.bottom + TOLERANCIA_CORTE_PX)
  return cardFueraVentana || fueraCardHorizontal || fueraCardVertical
}

/**
 * Arma las opciones para el modo "Partido" del laboratorio:
 * textos de 30 caracteres o menos quedan en title; los más largos usan un
 * título corto según el tipo y el texto completo en description.
 */
export function opcionesPartidas(
  tipo: string,
  texto: string
): OpcionesAvisoPartidas {
  if (texto.length <= MAX_LARGO_CORTO) {
    return { title: texto }
  }
  switch (tipo) {
    case 'success':
      return { title: 'Hecho.', description: texto }
    case 'error':
      return { title: 'No se pudo.', description: texto }
    case 'warning':
      return { title: 'Revisá esto.', description: texto }
    default:
      return { title: 'Para tener en cuenta.', description: texto }
  }
}

/**
 * Devuelve la carpeta de agrupación para mostrar el catálogo en el panel.
 */
export function grupoDeArchivo(archivo: string): string {
  const partes = archivo.split('/')
  if (partes[0] === 'pages' && partes[1] === 'app' && partes[2]) {
    return `pages/app/${partes[2]}`
  }
  if (partes[0] === 'pages' && partes[1]) {
    return `pages/${partes[1]}`
  }
  if (partes[0] === 'components' && partes[1]) {
    return `components/${partes[1]}`
  }
  return partes.slice(0, 2).join('/') || archivo
}
