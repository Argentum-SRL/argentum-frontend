/** Extrae los últimos 4 dígitos del nombre de una tarjeta si termina en 4 dígitos. */
export function ultimos4DesdeNombre(nombre: string): string {
  const limpio = (nombre || '').trim()
  const match = limpio.match(/(?:^|\D)(\d{4})$/)
  return match ? match[1] : ''
}

/**
 * Calcula el nombre a guardar para una tarjeta.
 * Si ultimos4 tiene 4 dígitos devuelve `•••• ${ultimos4}`.
 * Si ultimos4 está vacío y el nombre original no tenía 4 dígitos, conserva nombreOriginal.
 * En cualquier otro caso devuelve null.
 */
export function nombreTarjetaAGuardar(
  ultimos4: string,
  nombreOriginal?: string
): string | null {
  const limpio = (ultimos4 || '').trim()
  if (/^\d{4}$/.test(limpio)) {
    return `•••• ${limpio}`
  }
  if (
    limpio === '' &&
    nombreOriginal &&
    nombreOriginal.trim() !== '' &&
    ultimos4DesdeNombre(nombreOriginal) === ''
  ) {
    return nombreOriginal
  }
  return null
}
