/**
 * Normaliza un monto pegado desde portapapeles (formato argentino e inglés)
 * devolviendo una cadena sin separadores de miles y con coma decimal si corresponde.
 */
export function parsearMontoPegado(raw: string, allowDecimals: boolean): string {
  const soloNum = raw.replace(/[^0-9.,]/g, '')
  if (!soloNum) return ''

  const tienePunto = soloNum.includes('.')
  const tieneComa = soloNum.includes(',')

  let intPart: string
  let decPart = ''

  if (tienePunto && tieneComa) {
    // El último separador marca los decimales; los anteriores son separadores de miles
    const ultimoSep = Math.max(soloNum.lastIndexOf('.'), soloNum.lastIndexOf(','))
    intPart = soloNum.slice(0, ultimoSep).replace(/[.,]/g, '')
    decPart = soloNum.slice(ultimoSep + 1).replace(/[.,]/g, '').slice(0, 2)
  } else if (tieneComa) {
    // Primera coma como decimal (máximo 2 decimales)
    const primeraComa = soloNum.indexOf(',')
    intPart = soloNum.slice(0, primeraComa).replace(/,/g, '')
    decPart = soloNum.slice(primeraComa + 1).replace(/,/g, '').slice(0, 2)
  } else if (tienePunto) {
    const puntos = (soloNum.match(/\./g) ?? []).length
    if (puntos === 1) {
      const [izq, der] = soloNum.split('.')
      if (der.length >= 1 && der.length <= 2) {
        // Un único punto seguido de 1 o 2 dígitos al final se interpreta como decimal
        intPart = izq
        decPart = der
      } else {
        // Grupo de 3 dígitos (o punto final sin decimales): separador de miles
        intPart = soloNum.replace(/\./g, '')
      }
    } else {
      // Múltiples puntos: separadores de miles
      intPart = soloNum.replace(/\./g, '')
    }
  } else {
    intPart = soloNum
  }

  if (!allowDecimals) {
    return intPart
  }
  if (decPart) {
    return `${intPart || '0'},${decPart}`
  }
  return intPart
}
