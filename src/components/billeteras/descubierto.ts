// La pregunta del descubierto y qué se hace con una cuenta en negativo (7.1 T3 y T7b). Funciones
// puras: el estado y los textos con montos vienen del servidor.
import type { CuentaDescubierto, RespuestaDescubierto } from '@/types/deudas'

export const PREGUNTA_DESCUBIERTO = '¿Tu banco te deja quedar en negativo?'

export const OPCIONES_DESCUBIERTO: { value: RespuestaDescubierto; label: string }[] = [
  { value: 'si', label: 'Sí' },
  { value: 'no', label: 'No' },
  { value: 'no_se', label: 'No sé' },
]

/** Qué pasa con cada respuesta, para que elegir no asuste. */
export function consecuencia(respuesta: RespuestaDescubierto | null): string {
  if (respuesta === 'si') {
    return 'Lo que uses va a aparecer en Debés, con lo que cuesta por mes (estimado).'
  }
  if (respuesta === null) return 'Se puede cambiar cuando quieras desde la cuenta.'
  return 'Entonces seguramente falta anotar algo. Podés poner el saldo real cuando quieras.'
}

/** Primer renglón del servidor: "{cuenta} quedó en {saldo}." */
export function primerRenglon(texto: string): string {
  return texto.split('\n')[0]
}

/** En Inicio va una sola pregunta por vez (al contestarla aparece la siguiente, si hay). */
export function preguntaDeInicio(cuentas: CuentaDescubierto[]): CuentaDescubierto | null {
  return cuentas.find((c) => c.estado === 'pregunta') ?? null
}

export type AccionNegativo = 'contestar' | 'actualizar' | 'cambiar' | 'ver_deuda'

/** Qué se puede hacer desde el detalle de la cuenta, según cómo está. */
export function accionesNegativo(cuenta: CuentaDescubierto): AccionNegativo[] {
  if (cuenta.estado === 'pregunta') return ['contestar', 'actualizar']
  if (cuenta.estado === 'falta_anotar') {
    return cuenta.puede_tener_descubierto ? ['actualizar', 'cambiar'] : ['actualizar']
  }
  if (cuenta.estado === 'descubierto') {
    return Number(cuenta.usado) > 0 ? ['ver_deuda', 'cambiar'] : ['cambiar']
  }
  return []
}

export const TEXTO_ACCION: Record<AccionNegativo, string> = {
  contestar: 'Contestar',
  actualizar: 'Actualizar saldo',
  cambiar: 'Cambiar respuesta',
  ver_deuda: 'Ver en Deudas',
}
