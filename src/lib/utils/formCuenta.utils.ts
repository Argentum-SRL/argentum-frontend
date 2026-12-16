// Formulario de una cuenta: valores iniciales, validaciones y lo que se manda al servidor.
// Las mismas reglas las vuelve a controlar el servidor.

import type { Billetera, ModalidadPlazoFijo, TipoCuenta } from '@/types'
import type { DatosDeCuenta } from '@/services/billetera.service'
import { esPlazoFijo, tipoDeCuenta } from './cuentas.utils'

export interface CamposCuenta {
  tipo: TipoCuenta
  plazoFijo: boolean
  pfMonto: number | null
  pfInicio: string
  pfVence: string
  pfModalidad: ModalidadPlazoFijo
  tasa: string
}

export type ErroresCuenta = Partial<
  Record<'pfMonto' | 'tasa' | 'pfInicio' | 'pfVence', string>
>

export function camposNuevos(hoy: string): CamposCuenta {
  return {
    tipo: 'dia_a_dia',
    plazoFijo: false,
    pfMonto: null,
    pfInicio: hoy,
    pfVence: '',
    pfModalidad: 'tradicional',
    tasa: '',
  }
}

export function camposDe(b: Billetera): CamposCuenta {
  return {
    tipo: tipoDeCuenta(b),
    plazoFijo: esPlazoFijo(b),
    pfMonto: b.pf_monto ?? null,
    pfInicio: b.pf_fecha_constitucion ?? '',
    pfVence: b.pf_fecha_vencimiento ?? '',
    pfModalidad: b.pf_modalidad ?? 'tradicional',
    tasa: b.tna != null ? String(b.tna) : '',
  }
}

/** Número escrito en el campo de la tasa; null si está vacío o no es un número. */
export function tasaIngresada(texto: string): number | null {
  const limpio = texto.trim().replace(',', '.')
  if (limpio === '') return null
  const n = Number(limpio)
  return Number.isFinite(n) ? n : null
}

/** Mismos textos y topes que el servidor (VD). */
export const TEXTO_TASA_FUERA_DE_RANGO = 'La tasa tiene que ser entre 0% y 1.000% por año.'
export const TEXTO_PLAZO_MINIMO = 'El plazo fijo tiene que ser de 30 días o más.'
export const TEXTO_PLAZO_MAXIMO = 'El vencimiento no puede ser más de 10 años después del inicio.'
const PLAZO_MINIMO_DIAS = 30
const PLAZO_MAXIMO_ANIOS = 10

/** Días entre dos fechas AAAA-MM-DD (sin horario, para que no influya el cambio de hora). */
export function diasEntre(desde: string, hasta: string): number {
  const [a1, m1, d1] = desde.split('-').map(Number)
  const [a2, m2, d2] = hasta.split('-').map(Number)
  return Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a1, m1 - 1, d1)) / 86_400_000)
}

/** La misma fecha N años después (29/02 pasa a 28/02 si ese año no es bisiesto). */
export function sumarAnios(iso: string, anios: number): string {
  const [a, m, d] = iso.split('-').map(Number)
  const ultimo = new Date(Date.UTC(a + anios, m, 0)).getUTCDate()
  const dd = String(Math.min(d, ultimo)).padStart(2, '0')
  return `${a + anios}-${String(m).padStart(2, '0')}-${dd}`
}

/**
 * Errores de los campos de una cuenta. Al editar un plazo fijo, `original` trae sus fechas:
 * si no cambian, el plazo de 30 días a 10 años no se controla (no se traban los ya cargados).
 */
export function erroresDeCuenta(
  c: CamposCuenta,
  hoy: string,
  original?: Pick<CamposCuenta, 'pfInicio' | 'pfVence'>
): ErroresCuenta {
  const errores: ErroresCuenta = {}
  const tasa = tasaIngresada(c.tasa)
  if (c.tasa.trim() !== '' && (tasa === null || tasa < 0 || tasa > 1000)) {
    errores.tasa = TEXTO_TASA_FUERA_DE_RANGO
  }
  if (!c.plazoFijo) return errores

  if (c.pfMonto === null || c.pfMonto <= 0) errores.pfMonto = 'Ingresá un monto mayor a 0.'
  if (c.tasa.trim() === '') errores.tasa = 'Ingresá cuánto rinde por año.'
  if (!c.pfInicio) errores.pfInicio = 'Elegí cuándo empezó.'
  else if (c.pfInicio > hoy) errores.pfInicio = 'La fecha de inicio no puede ser futura.'
  if (!c.pfVence) errores.pfVence = 'Elegí cuándo vence.'
  else if (c.pfInicio && c.pfVence <= c.pfInicio) {
    errores.pfVence = 'Tiene que vencer después de la fecha de inicio.'
  } else if (c.pfInicio) {
    const sinCambios =
      original !== undefined && original.pfInicio === c.pfInicio && original.pfVence === c.pfVence
    if (!sinCambios && diasEntre(c.pfInicio, c.pfVence) < PLAZO_MINIMO_DIAS) {
      errores.pfVence = TEXTO_PLAZO_MINIMO
    } else if (!sinCambios && c.pfVence > sumarAnios(c.pfInicio, PLAZO_MAXIMO_ANIOS)) {
      errores.pfVence = TEXTO_PLAZO_MAXIMO
    }
  }
  return errores
}

/** Tipo y datos del plazo fijo, listos para mandar (para qué es un apartado lo deduce la app). */
export function datosDeCuenta(c: CamposCuenta, moneda: 'ARS' | 'USD'): DatosDeCuenta {
  const datos: DatosDeCuenta = { tipo_cuenta: c.tipo }
  if (!c.plazoFijo) return datos
  return {
    ...datos,
    pf_monto: c.pfMonto,
    pf_fecha_constitucion: c.pfInicio,
    pf_fecha_vencimiento: c.pfVence,
    // El plazo fijo UVA es solo en pesos.
    pf_modalidad: moneda === 'USD' ? 'tradicional' : c.pfModalidad,
  }
}

/** Lo que se manda al editar: si dejó de ser plazo fijo, se borran sus datos. */
export function datosEditados(
  original: Billetera,
  c: CamposCuenta
): DatosDeCuenta & { tna?: number | null } {
  const datos = datosDeCuenta(c, original.moneda)
  if (c.plazoFijo) return { ...datos, tna: tasaIngresada(c.tasa) }
  if (!esPlazoFijo(original)) return datos
  return {
    ...datos,
    pf_monto: null,
    pf_fecha_constitucion: null,
    pf_fecha_vencimiento: null,
    pf_modalidad: null,
  }
}

/** Nombre que lleva la cuenta si la persona no escribe uno. */
export function nombrePorDefecto(c: CamposCuenta, moneda: 'ARS' | 'USD'): string {
  if (c.plazoFijo) return 'Plazo fijo'
  if (c.tipo === 'apartado') return 'Apartado'
  if (c.tipo === 'inversion') return 'Inversión'
  return moneda === 'USD' ? 'Dólares' : 'Pesos'
}
