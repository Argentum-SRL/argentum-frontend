export interface ConFecha {
  fecha: string
}

function normalizarFechaIso(fecha: string | null | undefined): string | null {
  if (!fecha) return null
  const iso = fecha.trim().slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso : null
}

/**
 * Calcula el índice donde insertar la línea separadora de "Saldo cargado"
 * dentro de una lista ordenada de más nuevo a más viejo.
 *
 * Un movimiento del mismo día que fechaSaldo cuenta como posterior
 * (igual que saldo_billetera_service.movimiento_anterior_al_saldo: f_date < f_pp).
 */
export function posicionLineaSaldo<T extends ConFecha>(
  movimientos: readonly T[],
  fechaSaldo: string | null | undefined,
  hayMas = false
): number | null {
  const corte = normalizarFechaIso(fechaSaldo)
  if (!corte || movimientos.length === 0) return null

  for (let i = 0; i < movimientos.length; i++) {
    const fechaMov = normalizarFechaIso(movimientos[i]?.fecha)
    if (fechaMov && fechaMov < corte) {
      return i
    }
  }
  return hayMas ? null : movimientos.length
}

/**
 * Formatea el texto de la línea separadora según REGLAS_TEXTOS_WEB C5:
 * día sin cero inicial y mes con dos dígitos, sin año.
 * Ejemplo: "2026-11-12" -> "Saldo cargado el 12/11", "2026-09-05" -> "Saldo cargado el 5/09".
 */
export function textoLineaSaldo(fecha: string): string {
  const iso = normalizarFechaIso(fecha)
  if (!iso) return 'Saldo cargado'
  const [, mesStr, diaStr] = iso.split('-')
  const dia = Number(diaStr)
  const mes = mesStr.padStart(2, '0')
  return `Saldo cargado el ${dia}/${mes}`
}
