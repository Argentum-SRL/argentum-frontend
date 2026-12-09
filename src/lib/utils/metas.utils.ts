import type { Billetera } from '@/types'
import type { Goal, GoalCuenta } from '@/types/goals'
import { formatMonto } from '@/utils/format'
import { cuentasPara, esPlazoFijo } from '@/lib/utils/cuentas.utils'

/** Lo que la meta lleva juntado: sus cuentas más lo aportado por fuera. */
export function ahorradoDeMeta(goal: Goal): number {
  return Number(goal.avance ?? goal.monto_actual ?? 0)
}

export function cuentasDeMeta(goal: Goal): GoalCuenta[] {
  return goal.cuentas ?? []
}

export function tieneCuentas(goal: Goal): boolean {
  return cuentasDeMeta(goal).length > 0
}

export function aportadoFuera(goal: Goal): number {
  return Number(goal.aportado_fuera ?? goal.monto_actual ?? 0)
}

/** Con cuentas, un retiro solo puede sacar lo aportado por fuera. */
export function topeDeRetiro(goal: Goal): number {
  return tieneCuentas(goal) ? aportadoFuera(goal) : Number(goal.monto_actual ?? 0)
}

/** Un plazo fijo no recibe ni manda plata hasta que vence. */
export function cuentasDeMetaParaPase(goal: Goal): GoalCuenta[] {
  return cuentasDeMeta(goal).filter(c => !c.es_plazo_fijo)
}

/** Cuentas del usuario que pueden estar del otro lado de un pase. */
export function cuentasDelOtroLado(
  billeteras: Billetera[],
  goal: Goal,
  tipo: 'aporte' | 'retiro'
): Billetera[] {
  const propias = new Set(cuentasDeMeta(goal).map(c => c.billetera_id))
  return cuentasPara(billeteras, tipo === 'aporte' ? 'pase_origen' : 'pase_destino')
    .filter(b => b.estado === 'activa' && !propias.has(b.id) && !esPlazoFijo(b))
}

/** Aviso al querer eliminar una meta que todavía tiene plata (null si se puede). */
export function textoMetaConPlata(goal: Goal): string | null {
  const fuera = aportadoFuera(goal)
  if (fuera <= 0) return null
  const monto = formatMonto(fuera, goal.moneda as 'ARS' | 'USD')
  if (tieneCuentas(goal)) {
    return `Esta meta todavía tiene ${monto} aportados por fuera de sus cuentas. ` +
      'Retiralos antes de eliminarla.'
  }
  return `Esta meta todavía tiene ${monto} ahorrados. ` +
    'Tenés que retirar el saldo antes de poder eliminarla.'
}
