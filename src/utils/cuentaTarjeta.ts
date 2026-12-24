/** "2027-01-10" -> "10/01": día sin cero, mes con dos dígitos y sin año (REGLAS_TEXTOS_WEB C5). */
function diaMes(iso: string): string {
  const [, mes, dia] = iso.slice(0, 10).split('-')
  return `${Number(dia)}/${mes}`
}

interface FechasCompraTarjeta {
  cuenta_el?: string | null
  fecha_compra?: string | null
  etiqueta?: string
}

/**
 * Aviso de una compra con tarjeta en un pago: hasta que vence el resumen se ve el día de la
 * compra y todavía no suma ("Cuenta el 10/01"); después se ve el día que cuenta ("Compra del
 * 24/12"). Devuelve null si no hay nada para avisar.
 */
export function textoCuandoCuenta(mov: FechasCompraTarjeta): string | null {
  if (mov.etiqueta === 'Por confirmar') return null
  if (mov.cuenta_el) return `Cuenta el ${diaMes(mov.cuenta_el)}`
  if (mov.fecha_compra) return `Compra del ${diaMes(mov.fecha_compra)}`
  return null
}
