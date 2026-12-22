import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const leer = (rel: string) => readFileSync(path.resolve(__dirname, '../..', rel), 'utf-8')

// Cada selector de la app filtra las cuentas según para qué se van a usar
const SELECTORES: [string, RegExp][] = [
  ['components/transacciones/TransaccionModal.tsx', /cuentasPara\(billeteras, tipo ===/],
  ['components/transacciones/pasosTransaccion.ts', /admiteUso\(b, uso\)/],
  ['components/transacciones/GruposCuotasTab.tsx', /'pago_tarjeta'/],
  ['components/suscripciones/SuscripcionModal.tsx', /cuentasPara\(bancarias, 'gasto'/],
  ['components/tarjetas/TarjetaModal.tsx', /cuentasPara\(propias, 'tarjeta'/],
  ['components/tarjetas/PagarResumenModal.tsx', /'pago_tarjeta'/],
  ['components/facturas/FacturaPanel.tsx', /admiteUso\(b, 'gasto'\)/],
  ['components/transferencias/TransferenciaModal.tsx', /'pase_origen'[\s\S]*'pase_destino'/],
  ['components/goals/GoalContributionModal.tsx', /cuentasPara\(billeteras, 'aporte'/],
  ['components/goals/PaseMetaModal.tsx', /cuentasDelOtroLado\(billeteras, goal, tipo\)/],
  ['components/deudas/formDeuda.ts', /cuentasPara\(billeteras, 'gasto'\)/],
  ['components/tools/importacion/ModalBilleteraUSD.tsx', /'pago_tarjeta'/],
  ['components/tools/importacion/SeleccionTarjetaYBilletera.tsx', /'pago_tarjeta'/],
]

describe('selectores de cuenta', () => {
  it.each(SELECTORES)('%s elige cuentas que sirven para eso', (archivo, patron) => {
    expect(leer(archivo)).toMatch(patron)
  })

  it('las metas muestran el avance con sus cuentas en todas las vistas', () => {
    for (const archivo of [
      'components/goals/GoalCard.tsx',
      'components/goals/GoalDetailModal.tsx',
      'pages/app/metas/GoalsBarChart.tsx',
      'components/layout/AppLayout/SearchModal.tsx',
    ]) {
      expect(leer(archivo), archivo).toContain('ahorradoDeMeta(')
    }
  })

  it('el detalle de la meta muestra sus cuentas y lo que se movió en ellas', () => {
    const detalle = leer('components/goals/GoalDetailModal.tsx')
    expect(detalle).toContain('<MetaCuentasBloque')
    expect(detalle).toContain('<MovimientosDeCuentas')
  })
})
