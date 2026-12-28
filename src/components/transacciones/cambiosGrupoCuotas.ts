import type { GrupoCuotasResumen, GrupoCuotasUpdate } from '@/types'

/**
 * Al editar una compra en cuotas, el monto y el presupuesto se mandan solo si cambiaron: así una compra
 * ya pagada (que no admite otro monto) igual deja corregir lo demás, y no se pisa el total con interés.
 */
export function cambiosMontoYPresupuesto(
  grupo: Pick<GrupoCuotasResumen, 'monto_total' | 'presupuesto_id' | 'excluir_presupuestos'>,
  monto: number,
  presupuesto: { id: string; excluir: boolean },
): Pick<GrupoCuotasUpdate, 'monto_total_nuevo' | 'presupuesto_id' | 'excluir_presupuestos'> {
  const cambios: ReturnType<typeof cambiosMontoYPresupuesto> = {}
  if (monto !== Number(grupo.monto_total)) {
    cambios.monto_total_nuevo = monto
  }
  if (
    presupuesto.id !== (grupo.presupuesto_id || '') ||
    presupuesto.excluir !== Boolean(grupo.excluir_presupuestos)
  ) {
    cambios.presupuesto_id = presupuesto.excluir ? null : presupuesto.id || null
    cambios.excluir_presupuestos = presupuesto.excluir
  }
  return cambios
}
