// Reglas de la web para el plazo fijo vencido (paso V6, decisiones 3A y 4A).
// Los topes y textos son los mismos que controla el servidor.
import type { AvisoCuenta, PlazoFijoVencido } from '@/types/plazosFijos'
import { formatMonto } from '@/utils/format'
import { tasaIngresada } from '@/lib/utils/formCuenta.utils'

export const DIAS_MINIMO = 30
export const DIAS_MAXIMO = 3650
export const TEXTO_DIAS_RENOVAR = 'El plazo fijo va de 30 días a 10 años. Elegí otro plazo.'
export const TEXTO_TASA_RENOVAR = 'La tasa tiene que ser entre 0% y 1.000% por año.'
export const TEXTO_ELEGI_META = 'Elegí si la plata sigue siendo para la meta.'

export type QueHizo = 'renovar' | 'volvio'

/** Título de la tarjeta: "Venció tu plazo fijo de Galicia." */
export function tituloVencido(pf: PlazoFijoVencido): string {
  return `Venció tu plazo fijo de ${pf.billetera_nombre}.`
}

/** Tasa que se propone al renovar: la de hoy del banco o, si no hay, la de antes. */
export function tasaPropuesta(pf: PlazoFijoVencido): string {
  const t = pf.tna_hoy ?? pf.tna
  return t == null ? '' : String(Number(t)).replace('.', ',')
}

/** Errores de renovar (días enteros de 30 a 3.650 y tasa de 0 a 1.000). */
export function erroresRenovar(dias: string, tasa: string): { dias?: string; tasa?: string } {
  const errores: { dias?: string; tasa?: string } = {}
  const d = Number(dias.trim())
  if (!Number.isInteger(d) || d < DIAS_MINIMO || d > DIAS_MAXIMO) {
    errores.dias = TEXTO_DIAS_RENOVAR
  }
  const t = tasaIngresada(tasa)
  if (t === null || t < 0 || t > 1000) {
    errores.tasa = TEXTO_TASA_RENOVAR
  }
  return errores
}

/** A qué cuenta va la plata si volvió (4A: si sigue para la meta, a su apartado). */
export function textoDestino(pf: PlazoFijoVencido, sigueParaMeta: boolean | null): string {
  const total = formatMonto(Number(pf.total), pf.moneda)
  if (pf.meta_nombre && sigueParaMeta) {
    return `Pasan ${total} a un apartado de ${pf.billetera_nombre} para tu meta ${pf.meta_nombre}.`
  }
  const moneda = pf.moneda === 'USD' ? 'Dólares' : 'Pesos'
  const destino = pf.cuenta_destino ?? `${pf.billetera_nombre} · ${moneda}`
  return `Pasan ${total} a ${destino}.`
}

/** Falta elegir Sí o No cuando el plazo fijo es de una meta. */
export function faltaElegirMeta(pf: PlazoFijoVencido, sigueParaMeta: boolean | null): boolean {
  return pf.meta_nombre !== null && sigueParaMeta === null
}

/** Avisos de esa cuenta (16A), en el orden en que los manda el servidor. */
export function avisosDe(avisos: AvisoCuenta[], billeteraId: string): AvisoCuenta[] {
  return avisos.filter((a) => a.billetera_id === billeteraId)
}
