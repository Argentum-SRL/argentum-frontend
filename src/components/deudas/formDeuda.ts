// Formularios de deudas: qué se pide, qué falta y qué se manda. Funciones puras.
// Nunca se piden tasas ni datos técnicos (P2): alcanza con el monto y la cantidad de cuotas.
// Los textos son los mismos que devuelve el servidor (app/services/deudas/errores.py).

import type { Billetera } from '@/types'
import type { AltaDeudaPayload, ClaseAlta, MonedaDeuda } from '@/types/deudas'
import { sortBilleteras } from '@/lib/utils/billeteras.utils'
import { cuentasPara } from '@/lib/utils/cuentas.utils'

export interface ValoresAlta {
  nombre: string
  monto: number | null
  moneda: MonedaDeuda
  cuotas: string
  cuotaReal: number | null
  /** La plata entró o salió de una cuenta; si no, solo se anota la deuda. */
  conCuenta: boolean
  billeteraId: string
  fecha: string
  /** Fecha para devolver, primera cuota o día de cobro, según la clase. */
  fechaPactada: string
  nota: string
}

/** Cuentas que pueden mover plata de una deuda: activas, de esa moneda y sin inversiones. */
export function cuentasDeDeuda(billeteras: Billetera[], moneda: MonedaDeuda): Billetera[] {
  return sortBilleteras(
    cuentasPara(billeteras, 'gasto').filter((b) => b.estado === 'activa' && b.moneda === moneda)
  )
}

/** La cuenta elegida si sirve para esa moneda; si no, la primera (vacío si no hay ninguna). */
export function cuentaElegida(cuentas: Billetera[], id: string): string {
  return cuentas.some((b) => b.id === id) ? id : (cuentas[0]?.id ?? '')
}

export type ErroresAlta = Partial<Record<keyof ValoresAlta, string>>

export const CUOTAS_MAXIMAS = 120

export function valoresIniciales(hoy: string, moneda: MonedaDeuda = 'ARS'): ValoresAlta {
  return {
    nombre: '',
    monto: null,
    moneda,
    cuotas: '',
    cuotaReal: null,
    conCuenta: true,
    billeteraId: '',
    fecha: hoy,
    fechaPactada: '',
    nota: '',
  }
}

export interface TextosClase {
  titulo: string
  opcion: string
  detalle: string
  nombre: string
  ejemplo: string
  monto: string
  cuenta: string
  sinCuenta: string
  fecha: string
  fechaPactada: string
}

export const TEXTOS_ALTA: Record<ClaseAlta, TextosClase> = {
  persona: {
    titulo: 'Me prestó alguien',
    opcion: 'Me prestó alguien',
    detalle: 'Familia, amigos o conocidos',
    nombre: '¿Quién te prestó?',
    ejemplo: 'Mi viejo, Juan',
    monto: '¿Cuánto te prestó?',
    cuenta: '¿La plata entró a una de tus cuentas?',
    sinCuenta: 'Se anota lo que debés sin cambiar ningún saldo.',
    fecha: '¿Cuándo te la prestó?',
    fechaPactada: '¿Cuándo quedaste en devolverla?',
  },
  prestamo: {
    titulo: 'Saqué un préstamo',
    opcion: 'Saqué un préstamo',
    detalle: 'De un banco, una billetera o una financiera, en cuotas',
    nombre: '¿De quién es el préstamo?',
    ejemplo: 'Banco Nación, Mercado Pago',
    monto: '¿Cuánto te dieron?',
    cuenta: '¿La plata entró a una de tus cuentas?',
    sinCuenta: 'Se anota el préstamo sin cambiar ningún saldo.',
    fecha: '¿Cuándo te lo dieron?',
    fechaPactada: '¿Cuándo vence la primera cuota?',
  },
  adelanto: {
    titulo: 'Pedí un adelanto de sueldo',
    opcion: 'Pedí un adelanto de sueldo',
    detalle: 'Se descuenta solo cuando cobrás',
    nombre: '¿Qué banco te lo dio?',
    ejemplo: 'Galicia, Banco Provincia',
    monto: '¿Cuánto te adelantaron?',
    cuenta: '¿La plata entró a una de tus cuentas?',
    sinCuenta: 'Se anota el adelanto sin cambiar ningún saldo.',
    fecha: '¿Cuándo te lo dieron?',
    fechaPactada: '¿Qué día te lo descuentan?',
  },
  prestado: {
    titulo: 'Le presté a alguien',
    opcion: 'Le presté a alguien',
    detalle: 'No cuenta como gasto: queda en Te deben',
    nombre: '¿A quién le prestaste?',
    ejemplo: 'Juan, mi hermana',
    monto: '¿Cuánto le prestaste?',
    cuenta: '¿La plata salió de una de tus cuentas?',
    sinCuenta: 'Se anota lo que te deben sin cambiar ningún saldo.',
    fecha: '¿Cuándo se la prestaste?',
    fechaPactada: '¿Cuándo quedó en devolvértela?',
  },
}

/** Ayuda debajo de la fecha pactada: siempre se puede dejar vacía. */
export function ayudaFechaPactada(clase: ClaseAlta): string {
  if (clase === 'prestamo') return 'Si la dejás vacía, un mes después de que te lo dieron.'
  if (clase === 'adelanto') return 'Si la dejás vacía, el día en que empieza tu próximo mes.'
  return 'Con una fecha, Argentum te avisa antes. Podés dejarla vacía.'
}

export function cantidadDeCuotas(texto: string): number | null {
  const limpio = texto.trim()
  if (!/^\d{1,3}$/.test(limpio)) return null
  const n = Number(limpio)
  return n >= 1 && n <= CUOTAS_MAXIMAS ? n : null
}

export function erroresAlta(clase: ClaseAlta, v: ValoresAlta, hoy: string): ErroresAlta {
  const errores: ErroresAlta = {}
  if (!v.nombre.trim()) errores.nombre = 'Escribí con quién es la deuda.'
  if (!v.monto || v.monto <= 0) errores.monto = 'Ingresá un monto mayor a 0.'
  if (clase === 'prestamo') {
    if (cantidadDeCuotas(v.cuotas) === null) errores.cuotas = 'Elegí entre 1 y 120 cuotas.'
    if (v.cuotaReal !== null && v.cuotaReal <= 0) errores.cuotaReal = 'Ingresá un monto mayor a 0.'
  }
  if (!v.fecha) errores.fecha = 'Elegí una fecha.'
  else if (v.fecha > hoy) errores.fecha = 'Elegí una fecha de hoy o anterior.'
  if (v.fechaPactada && v.fecha) {
    if (clase === 'adelanto' && v.fechaPactada <= v.fecha) {
      errores.fechaPactada = 'Elegí una fecha de cobro posterior al adelanto.'
    } else if (v.fechaPactada < v.fecha) {
      errores.fechaPactada = clase === 'prestamo'
        ? 'La primera cuota no puede vencer antes de que te den la plata.'
        : 'Elegí una fecha posterior al préstamo.'
    }
  }
  if (v.conCuenta && !v.billeteraId) errores.billeteraId = 'Elegí una cuenta.'
  return errores
}

export function payloadAlta(clase: ClaseAlta, v: ValoresAlta): AltaDeudaPayload {
  const base: AltaDeudaPayload = {
    nombre: v.nombre.trim(),
    monto: v.monto ?? 0,
    moneda: clase === 'adelanto' ? 'ARS' : v.moneda,
    billetera_id: v.conCuenta && v.billeteraId ? v.billeteraId : null,
    fecha: v.fecha,
    nota: v.nota.trim() || null,
  }
  const pactada = v.fechaPactada || null
  if (clase === 'prestamo') {
    return {
      ...base,
      cuotas: cantidadDeCuotas(v.cuotas) ?? 0,
      fecha_primer_vencimiento: pactada,
      cuota: v.cuotaReal,
    }
  }
  if (clase === 'adelanto') return { ...base, fecha_cobro: pactada }
  return { ...base, fecha_acordada: pactada }
}
