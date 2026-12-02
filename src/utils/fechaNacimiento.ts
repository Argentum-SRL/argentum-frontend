import { format, isValid, parse } from 'date-fns'

// Formatos de fecha usados por DateInput
const FORMATO_COMPLETO = 'dd/MM/yyyy'
const FORMATO_CORTO = 'dd/MM'
const FORMATO_ANIO_CORTO = 'dd/MM/yy'

export const ERRORES_FECHA_NACIMIENTO = {
  VACIA: 'Completá tu fecha de nacimiento.',
  SIN_ANIO: 'Poné también el año.',
  INEXISTENTE: 'Esa fecha no existe. Revisala.',
  FUTURA: 'La fecha no puede ser posterior a hoy.',
  MENOR_DE_EDAD: 'Tenés que ser mayor de 18 años para usar Argentum.',
  ANIO_MUY_ANTIGUO: 'Revisá el año de nacimiento.',
} as const

/**
 * Devuelve el placeholder visible del campo de fecha según si exige año completo.
 */
export function placeholderDateInput(
  pedirAnio = false,
  placeholder?: string,
): string {
  if (placeholder !== undefined) return placeholder
  return pedirAnio ? 'DD/MM/AAAA' : 'DD/MM'
}

/**
 * Formatea una fecha para mostrarla en el input de DateInput.
 * Con pedirAnio siempre muestra el año completo (DD/MM/AAAA).
 */
export function formatearFechaDateInput(
  fecha: Date,
  anioActual: number,
  pedirAnio = false,
): string {
  if (pedirAnio) {
    return format(fecha, FORMATO_COMPLETO)
  }
  return fecha.getFullYear() === anioActual
    ? format(fecha, FORMATO_CORTO)
    : format(fecha, FORMATO_ANIO_CORTO)
}

/**
 * Parsea lo escrito en DateInput.
 * Con pedirAnio nunca completa el año por su cuenta: solo acepta DD/MM/AAAA.
 */
export function parsearTextoDateInput(
  formatted: string,
  anioActual: number,
  pedirAnio = false,
): Date | null {
  if (formatted.length === 5) {
    if (pedirAnio) return null
    const candidate = parse(
      `${formatted}/${anioActual}`,
      FORMATO_COMPLETO,
      new Date(),
    )
    return isValid(candidate) ? candidate : null
  }
  if (formatted.length === 8) {
    if (pedirAnio) return null
    const candidate = parse(formatted, FORMATO_ANIO_CORTO, new Date())
    return isValid(candidate) ? candidate : null
  }
  if (formatted.length === 10) {
    const candidate = parse(formatted, FORMATO_COMPLETO, new Date())
    return isValid(candidate) ? candidate : null
  }
  return null
}

/**
 * Valida una fecha de nacimiento (en formato DD/MM/AAAA o AAAA-MM-DD).
 * Devuelve el mensaje de error listo para mostrar o null si es correcta.
 */
export function validarFechaNacimiento(
  entrada: string,
  hoy: Date = new Date(),
): string | null {
  const limpia = entrada.trim()
  if (!limpia) {
    return ERRORES_FECHA_NACIMIENTO.VACIA
  }

  // Día y mes sin año completo de 4 dígitos
  if (
    /^\d{1,2}\/\d{1,2}\/?$/.test(limpia) ||
    /^\d{1,2}\/\d{1,2}\/\d{1,3}$/.test(limpia)
  ) {
    return ERRORES_FECHA_NACIMIENTO.SIN_ANIO
  }

  let dia: number
  let mes: number
  let anio: number

  const matchDmA = limpia.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  const matchIso = limpia.match(/^(\d{4})-(\d{2})-(\d{2})$/)

  if (matchDmA) {
    dia = parseInt(matchDmA[1], 10)
    mes = parseInt(matchDmA[2], 10)
    anio = parseInt(matchDmA[3], 10)
  } else if (matchIso) {
    anio = parseInt(matchIso[1], 10)
    mes = parseInt(matchIso[2], 10)
    dia = parseInt(matchIso[3], 10)
  } else {
    return ERRORES_FECHA_NACIMIENTO.INEXISTENTE
  }

  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) {
    return ERRORES_FECHA_NACIMIENTO.INEXISTENTE
  }

  const fecha = new Date(anio, mes - 1, dia)
  if (
    fecha.getFullYear() !== anio ||
    fecha.getMonth() !== mes - 1 ||
    fecha.getDate() !== dia
  ) {
    return ERRORES_FECHA_NACIMIENTO.INEXISTENTE
  }

  const hoySinHora = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())
  if (fecha > hoySinHora) {
    return ERRORES_FECHA_NACIMIENTO.FUTURA
  }

  let edad = hoySinHora.getFullYear() - anio
  const difMes = hoySinHora.getMonth() + 1 - mes
  if (difMes < 0 || (difMes === 0 && hoySinHora.getDate() < dia)) {
    edad--
  }

  if (edad < 18) {
    return ERRORES_FECHA_NACIMIENTO.MENOR_DE_EDAD
  }
  if (edad > 120) {
    return ERRORES_FECHA_NACIMIENTO.ANIO_MUY_ANTIGUO
  }

  return null
}
