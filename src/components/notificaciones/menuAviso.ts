/**
 * Decide si el menú contextual de un aviso debe abrirse hacia arriba
 * para no quedar recortado contra el borde inferior de la ventana.
 */
export function abrirMenuHaciaArriba(
  espacioAbajo: number,
  espacioArriba: number,
  altoMenu: number,
): boolean {
  return espacioAbajo < altoMenu && espacioArriba > espacioAbajo
}

export interface RectBotonMenu {
  top: number
  bottom: number
  right: number
}

export interface PosicionMenuAviso {
  top: number
  left: number
  arriba: boolean
}

/**
 * Calcula las coordenadas fijas en ventana para el menú de un aviso
 * (tres puntos en celular o silenciar en computadora), evitando recortes.
 */
export function posicionMenuAviso(
  boton: RectBotonMenu,
  altoMenu: number,
  anchoMenu: number,
  anchoVentana: number,
  altoVentana: number,
  margen = 8,
): PosicionMenuAviso {
  const arriba = abrirMenuHaciaArriba(
    altoVentana - boton.bottom - margen,
    boton.top - margen,
    altoMenu,
  )
  const topInicial = arriba ? boton.top - 4 - altoMenu : boton.bottom + 4
  const top = Math.max(margen, Math.min(topInicial, altoVentana - margen - altoMenu))
  const leftInicial = boton.right - anchoMenu
  const left = Math.max(margen, Math.min(leftInicial, anchoVentana - margen - anchoMenu))
  return { top, left, arriba }
}
