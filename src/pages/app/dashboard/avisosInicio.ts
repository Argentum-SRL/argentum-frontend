// Funciones puras para la campanita de avisos del saludo del Inicio móvil.

export function mostrarPuntito(sinLeer: number): boolean {
  return Number.isFinite(sinLeer) && sinLeer > 0
}

export function etiquetaCampanita(sinLeer: number): string {
  if (!Number.isFinite(sinLeer) || sinLeer <= 0) {
    return 'Notificaciones'
  }
  const cantidad = Math.trunc(sinLeer)
  if (cantidad <= 0) {
    return 'Notificaciones'
  }
  if (cantidad === 1) {
    return 'Notificaciones, 1 sin leer'
  }
  return `Notificaciones, ${cantidad} sin leer`
}
