// Formulario de una cuenta: valores iniciales, validaciones y lo que se manda al servidor.
// Las mismas reglas las vuelve a controlar el servidor.

import type { Billetera, ModalidadPlazoFijo, PropositoApartado, TipoCuenta } from '@/types'
import type { DatosDeCuenta } from '@/services/billetera.service'
import { esPlazoFijo, tipoDeCuenta } from './cuentas.utils'

export interface CamposCuenta {
  tipo: TipoCuenta
  proposito: PropositoApartado | null
  plazoFijo: boolean
  pfMonto: number | null
  pfInicio: string
  pfVence: string
  pfModalidad: ModalidadPlazoFijo
  tasa: string
}

export type ErroresCuenta = Partial<
  Record<'proposito' | 'pfMonto' | 'tasa' | 'pfInicio' | 'pfVence', string>
>

export function camposNuevos(hoy: string): CamposCuenta {
  return {
    tipo: 'dia_a_dia',
    proposito: null,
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
    proposito: b.proposito_apartado ?? null,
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

export function erroresDeCuenta(c: CamposCuenta, hoy: string): ErroresCuenta {
  const errores: ErroresCuenta = {}
  if (c.tipo === 'apartado' && !c.proposito) errores.proposito = 'Elegí para qué es.'

  const tasa = tasaIngresada(c.tasa)
  if (c.tasa.trim() !== '' && (tasa === null || tasa < 0 || tasa > 1000)) {
    errores.tasa = 'Ingresá un número entre 0 y 1000.'
  }
  if (!c.plazoFijo) return errores

  if (c.pfMonto === null || c.pfMonto <= 0) errores.pfMonto = 'Ingresá un monto mayor a 0.'
  if (c.tasa.trim() === '') errores.tasa = 'Ingresá cuánto rinde por año.'
  if (!c.pfInicio) errores.pfInicio = 'Elegí cuándo empezó.'
  else if (c.pfInicio > hoy) errores.pfInicio = 'La fecha de inicio no puede ser futura.'
  if (!c.pfVence) errores.pfVence = 'Elegí cuándo vence.'
  else if (c.pfInicio && c.pfVence <= c.pfInicio) {
    errores.pfVence = 'Tiene que vencer después de la fecha de inicio.'
  }
  return errores
}

/** Tipo, para qué es y datos del plazo fijo, listos para mandar. */
export function datosDeCuenta(c: CamposCuenta, moneda: 'ARS' | 'USD'): DatosDeCuenta {
  const datos: DatosDeCuenta = {
    tipo_cuenta: c.tipo,
    proposito_apartado: c.tipo === 'apartado' ? c.proposito : null,
  }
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
