export const TEXTO_SIN_CONEXION =
  'Sin conexión. Lo que guardes ahora no se va a enviar.'
export const TEXTO_VOLVIO_CONEXION = 'Volvió la conexión.'

export function textoConexion(
  online: boolean,
  recienVolvio: boolean
): string | null {
  if (!online) return TEXTO_SIN_CONEXION
  if (recienVolvio) return TEXTO_VOLVIO_CONEXION
  return null
}
