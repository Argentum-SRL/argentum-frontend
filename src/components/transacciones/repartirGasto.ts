// Repartir un gasto entre varias personas (7.1 T7b): solo tu parte queda como gasto y la de cada
// una pasa a Te deben. Funciones puras: cuánto es cada parte lo calcula siempre el servidor.
import type { Transaccion } from '@/types'
import type { GastoRepartido, ParteReparto, ResumenDeudas, VistaReparto } from '@/types/deudas'
import { numeroDe } from '@/utils/deudasTexto'
import { formatMonto } from '@/utils/format'

export type ModoReparto = 'iguales' | 'montos'

export interface PersonaReparto {
  id: number
  nombre: string
  monto: number | null
}

export const PERSONAS_MAXIMAS = 20

export interface SituacionGasto {
  tipo: 'ingreso' | 'egreso'
  metodoPago: string
  sinTarjeta: boolean
  tieneReintegro: boolean
  enDolaresConPesos: boolean
  transaccion?: Transaccion | null
}

/** Lo mismo que acepta el servidor: un gasto común pagado desde una cuenta, sin reintegro. */
export function sePuedeRepartir(s: SituacionGasto): boolean {
  if (s.tipo !== 'egreso' || s.metodoPago === 'credito') return false
  if (s.sinTarjeta || s.tieneReintegro || s.enDolaresConPesos) return false
  const t = s.transaccion
  return !t || !(
    t.tarjeta_id || t.suscripcion_id || t.movimiento_meta_id || t.rol_deuda || t.reintegro
    || t.grupo_cuotas_id || t.es_cuota_hija || t.es_padre_cuotas
  )
}

/** Nombres que ya están en Deudas, para no escribirlos de nuevo (los que no se eligieron). */
export function nombresConocidos(
  resumen: ResumenDeudas | null, elegidas: PersonaReparto[]
): string[] {
  if (!resumen) return []
  const usados = new Set(elegidas.map((p) => p.nombre.trim().toLowerCase()))
  const vistos = new Set<string>()
  return [...resumen.te_deben, ...resumen.debes]
    .filter((d) => d.tipo === 'persona')
    .map((d) => d.nombre)
    .filter((nombre) => {
      const clave = nombre.trim().toLowerCase()
      if (usados.has(clave) || vistos.has(clave)) return false
      vistos.add(clave)
      return true
    })
    .slice(0, 6)
}

/** Suma una persona: ocupa el primer renglón vacío o agrega uno. */
export function sumarPersona(personas: PersonaReparto[], nombre: string): PersonaReparto[] {
  const vacia = personas.findIndex((p) => !p.nombre.trim())
  if (vacia >= 0 && nombre) {
    return personas.map((p, i) => (i === vacia ? { ...p, nombre } : p))
  }
  if (personas.length >= PERSONAS_MAXIMAS) return personas
  const id = Math.max(-1, ...personas.map((p) => p.id)) + 1
  return [...personas, { id, nombre, monto: null }]
}

export interface ErroresReparto {
  personas: Record<number, { nombre?: string; monto?: string }>
  hay: boolean
}

export function erroresReparto(personas: PersonaReparto[], modo: ModoReparto): ErroresReparto {
  const salida: ErroresReparto = { personas: {}, hay: false }
  for (const p of personas) {
    const e: { nombre?: string; monto?: string } = {}
    if (!p.nombre.trim()) e.nombre = 'Escribí un nombre.'
    if (modo === 'montos' && (!p.monto || p.monto <= 0)) e.monto = 'Ingresá un monto mayor a 0.'
    if (e.nombre || e.monto) {
      salida.personas[p.id] = e
      salida.hay = true
    }
  }
  return salida
}

export function partesDelPedido(personas: PersonaReparto[], modo: ModoReparto): ParteReparto[] {
  return personas.map((p) => (
    modo === 'montos'
      ? { nombre: p.nombre.trim(), monto: p.monto ?? 0 }
      : { nombre: p.nombre.trim() }
  ))
}

/** Los renglones de cómo queda, con lo que calculó el servidor. */
export function lineasDeVista(
  vista: VistaReparto, partes: ParteReparto[], moneda: 'ARS' | 'USD'
): { nombre: string; monto: string }[] {
  return [
    { nombre: 'Tu parte', monto: formatMonto(numeroDe(vista.mi_parte), moneda) },
    ...partes.map((p, i) => ({
      nombre: p.nombre,
      monto: formatMonto(numeroDe(vista.partes[i]), moneda),
    })),
  ]
}

export function textoRepartido(r: GastoRepartido, moneda: 'ARS' | 'USD'): string {
  return `Gasto repartido. Tu parte: ${formatMonto(numeroDe(r.mi_parte), moneda)}.`
}
