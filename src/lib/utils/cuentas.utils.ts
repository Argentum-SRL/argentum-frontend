// Reglas de cuentas dentro de una billetera: nombre visible y para qué sirve cada una.
// Espejo de las reglas del servidor; ninguna cuenta de plata se hace acá.

import type { Billetera, Contenedor, TipoCuenta } from '@/types'

export type UsoCuenta =
  | 'gasto'
  | 'ingreso'
  | 'tarjeta'
  | 'pago_tarjeta'
  | 'pase_origen'
  | 'pase_destino'
  | 'aporte'

export function tipoDeCuenta(b: Billetera): TipoCuenta {
  return b.tipo_cuenta ?? (b.es_inversion ? 'inversion' : 'dia_a_dia')
}

export function esPlazoFijo(b: Billetera): boolean {
  return b.pf_monto != null
}

function hoyIso(): string {
  const d = new Date()
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  return `${d.getFullYear()}-${mes}-${String(d.getDate()).padStart(2, '0')}`
}

export function plazoFijoVencido(b: Billetera, hoy: string = hoyIso()): boolean {
  return esPlazoFijo(b) && Boolean(b.pf_fecha_vencimiento) && b.pf_fecha_vencimiento! <= hoy
}

/** Nombre completo de la cuenta, como se muestra en toda la app. */
export function nombreCuenta(b: Billetera): string {
  if (b.es_efectivo) return `Efectivo ${b.moneda === 'ARS' ? 'Pesos' : 'Dólares'}`
  return b.nombre_visible || b.nombre
}

/** Nombre corto de la cuenta cuando ya se está viendo su billetera. */
export function nombreEnBilletera(b: Billetera, billetera?: string): string {
  const moneda = b.moneda === 'ARS' ? 'Pesos' : 'Dólares'
  if (b.es_efectivo) return moneda
  // La primera cuenta suele llamarse como la billetera: ahí alcanza con la moneda.
  const igual = b.nombre.trim().toLowerCase() === billetera?.trim().toLowerCase()
  return igual ? moneda : b.nombre
}

/** Qué cuentas se pueden elegir según para qué se van a usar. */
export function admiteUso(b: Billetera, uso: UsoCuenta, hoy?: string): boolean {
  if (esPlazoFijo(b)) return uso === 'pase_origen' && plazoFijoVencido(b, hoy)
  const tipo = tipoDeCuenta(b)
  if (uso === 'gasto' || uso === 'pago_tarjeta') return tipo !== 'inversion'
  if (uso === 'tarjeta') {
    return tipo === 'dia_a_dia' || (tipo === 'apartado' && b.proposito_apartado === 'gastos_mes')
  }
  return true
}

/** Cuentas elegibles; la que ya estaba guardada no desaparece de la lista. */
export function cuentasPara(
  cuentas: Billetera[],
  uso: UsoCuenta,
  guardadaId?: string | null
): Billetera[] {
  return cuentas.filter((b) => b.id === guardadaId || admiteUso(b, uso))
}

/** Otras cuentas del día a día, de la misma moneda, en la misma billetera. */
export function hermanasDe(cuenta: Billetera, todas: Billetera[]): Billetera[] {
  if (!cuenta.contenedor_id) return []
  return todas.filter(
    (b) =>
      b.id !== cuenta.id &&
      b.contenedor_id === cuenta.contenedor_id &&
      b.moneda === cuenta.moneda &&
      b.estado === 'activa' &&
      tipoDeCuenta(b) === 'dia_a_dia'
  )
}

/** VD: aviso inmediato cuando el nombre ya lo usa otra cuenta de la misma billetera. */
export const TEXTO_NOMBRE_REPETIDO = 'Ya tenés otra cuenta con ese nombre en esta billetera.'

/**
 * Misma comparación de nombres que el servidor (normalizar_texto): sin tildes, sin mayúsculas,
 * sin espacios de más, "/" sin espacios alrededor y " y " como un espacio.
 */
export function normalizarNombreCuenta(nombre: string): string {
  return nombre
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .toLowerCase()
    .trim()
    .replace(/\s*\/\s*/g, '/')
    .replace(/\s+y\s+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** True si otra cuenta de la lista (sin contar la que se edita) ya usa ese nombre. */
export function nombreRepetido(nombre: string, cuentas: Billetera[], excluirId?: string): boolean {
  const buscado = normalizarNombreCuenta(nombre)
  if (!buscado) return false
  return cuentas.some((b) => b.id !== excluirId && normalizarNombreCuenta(b.nombre) === buscado)
}

/** Orden por tipo: primero el día a día, que es lo único que se elige solo. */
export function rangoDeTipo(b: Billetera): number {
  const tipo = tipoDeCuenta(b)
  if (tipo === 'dia_a_dia') return 0
  return tipo === 'apartado' ? 1 : 2
}

/** Línea corta que explica la cuenta dentro de su billetera. */
export function detalleDeCuenta(b: Billetera, fecha: (iso: string) => string): string {
  const moneda = b.moneda === 'ARS' ? 'Pesos' : 'Dólares'
  if (esPlazoFijo(b)) {
    const vence = b.pf_fecha_vencimiento
    if (!vence) return 'Plazo fijo'
    return plazoFijoVencido(b) ? `Venció el ${fecha(vence)}` : `Vence el ${fecha(vence)}`
  }
  const tipo = tipoDeCuenta(b)
  if (tipo === 'apartado') {
    return b.proposito_apartado === 'gastos_mes' ? 'Para gastos del mes' : 'Para ahorrar'
  }
  return tipo === 'inversion' ? `Inversión · ${moneda}` : `Día a día · ${moneda}`
}

export interface TarjetaDeBilletera {
  cuenta: Billetera
  contenedor?: Contenedor
}

/**
 * Una tarjeta por billetera. Las cuentas vienen ordenadas: la primera de cada
 * billetera la representa. Sin datos de la billetera, cada cuenta va sola.
 */
export function tarjetasPorBilletera(
  cuentas: Billetera[],
  contenedores: Contenedor[]
): TarjetaDeBilletera[] {
  const porId = new Map(contenedores.map((c) => [c.id, c]))
  const vistas = new Set<string>()
  const tarjetas: TarjetaDeBilletera[] = []
  for (const cuenta of cuentas) {
    const contenedor = cuenta.contenedor_id ? porId.get(cuenta.contenedor_id) : undefined
    const clave = contenedor?.id ?? cuenta.id
    if (vistas.has(clave)) continue
    vistas.add(clave)
    tarjetas.push({ cuenta, contenedor })
  }
  return tarjetas
}
