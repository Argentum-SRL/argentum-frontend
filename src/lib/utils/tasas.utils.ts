// Textos de la tasa de una cuenta (VE, decisión D-TNA): automática, manual y la de
// plazo fijo que se propone. Funciones puras: la pantalla solo las muestra.

import type { Billetera, RendimientoEstimadoResponse } from '@/types'
import type { CamposCuenta } from '@/lib/utils/formCuenta.utils'
import { formatFechaCorta } from '@/utils/format'

/** 18.25 -> "18,25%" (hasta 2 decimales, como la escribe el banco). */
export function porcentajeTasa(tna: number): string {
  const texto = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 }).format(tna)
  return `${texto}%`
}

/** 18.251 -> "18,25": como se escribe en el campo de la tasa. */
export function textoDeTasa(tna: number): string {
  return new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2, useGrouping: false }).format(
    tna
  )
}

/** "Tasa automática · actualizada hoy" o "· actualizada el 05/12". */
export function textoTasaAutomatica(fechaDato: string | null | undefined, hoy: string): string {
  if (!fechaDato || fechaDato === hoy) return 'Tasa automática · actualizada hoy'
  return `Tasa automática · actualizada el ${formatFechaCorta(fechaDato)}`
}

/** "estimado en 12 días": lo ganado es un estimado hasta que se confirma (VF, D-REN). */
export function textoDiasRendimiento(dias: number | null | undefined): string {
  if (dias == null) return 'calculando...'
  return `estimado en ${dias} día${dias === 1 ? '' : 's'}`
}

/** "Tasa que cargaste el 05/12." o, sin fecha, "Tasa que cargaste vos." */
export function textoTasaManual(fecha: string | null | undefined): string {
  if (!fecha) return 'Tasa que cargaste vos.'
  return `Tasa que cargaste el ${formatFechaCorta(fecha)}.`
}

/** "¿Sigue siendo 30% por año?" */
export function preguntaRevisarTasa(tna: number): string {
  return `¿Sigue siendo ${porcentajeTasa(tna)} por año?`
}

/** "Tasa de hoy en Galicia: 18,25% por año." */
export function textoTasaPlazoFijo(entidad: string, tna: number): string {
  return `Tasa de hoy en ${entidad}: ${porcentajeTasa(tna)} por año.`
}

/** La tasa que se muestra: la manual o, si no hay, la automática vigente. */
export function tasaVisible(
  billetera: Pick<Billetera, 'tna' | 'es_efectivo'>,
  rendimiento: Pick<RendimientoEstimadoResponse, 'tna' | 'tiene_tna'> | null
): number | null {
  if (billetera.es_efectivo) return null
  if (billetera.tna != null) return billetera.tna
  if (rendimiento?.tiene_tna && rendimiento.tna != null) return rendimiento.tna
  return null
}

/**
 * La tasa del banco que se escribió sola en un plazo fijo se borra si la cuenta deja de ser
 * plazo fijo tradicional en pesos; la que escribió la persona queda como está.
 */
export function sinTasaAutomaticaDePlazoFijo(
  campos: CamposCuenta,
  moneda: 'ARS' | 'USD',
  tasaAutomatica: string | null
): CamposCuenta {
  const sigue = campos.plazoFijo && campos.pfModalidad === 'tradicional' && moneda === 'ARS'
  if (sigue || tasaAutomatica === null || campos.tasa !== tasaAutomatica) return campos
  return { ...campos, tasa: '' }
}
