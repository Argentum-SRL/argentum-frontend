import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const SRC = resolve(__dirname, '..')
const leer = (rel: string) => readFileSync(resolve(SRC, rel), 'utf8')

describe('La web no hace cuentas de plata (Parte W)', () => {
  it('W1 GoalContributionModal simula en servidor sin cuentas de moneda/saldo', () => {
    const code = leer('components/goals/GoalContributionModal.tsx')
    expect(code).not.toContain('(goal.monto_actual || 0) + delta')
    expect(code).not.toContain('monto * cotizacion_usada')
    expect(code).not.toContain('monto / cotizacion_usada')
    expect(code).toContain('.simularMovimiento(')
  })

  it('W2 PresupuestoDetailModal y BudgetCard usan restante y excedido del servidor', () => {
    const det = leer('components/presupuestos/PresupuestoDetailModal.tsx')
    const card = leer('pages/app/presupuestos/BudgetCard.tsx')
    for (const code of [det, card]) {
      expect(code).not.toContain('limite - gastado')
      expect(code).not.toContain('gastado - limite')
      expect(code).toContain('p?.restante')
      expect(code).toContain('p?.excedido')
    }
  })

  it('W3 SuscripcionModal simula en el servidor sin cotizValor ni DIVISORES', () => {
    const modal = leer('components/suscripciones/SuscripcionModal.tsx')
    const hook = leer('components/suscripciones/useSimularSuscripcion.ts')
    expect(modal).not.toContain('monto * cotizValor')
    expect(modal).not.toContain('monto / cotizValor')
    expect(modal).not.toContain('DIVISORES[frecuencia]')
    expect(hook).toContain('.simular(')
  })

  it('W4 PresionFuturaCard usa totales del servidor y pasa tarjetaId', () => {
    const code = leer('components/tarjetas/PresionFuturaCard.tsx')
    expect(code).not.toContain('acc + (t.total || 0)')
    expect(code).not.toContain('acc + m.total.ars')
    expect(code).not.toContain('acc + m.total.usd')
    expect(code).toContain('getPresionFutura(meses, controller.signal, tarjetaId)')
  })

  it('W5 GruposCuotasTab usa totales por moneda del servidor', () => {
    const code = leer('components/transacciones/GruposCuotasTab.tsx')
    expect(code).not.toContain('cuotaMensualARS +=')
    expect(code).not.toContain('cuotaMensualUSD +=')
    expect(code).not.toContain('deudaPendienteARS +=')
    expect(code).not.toContain('deudaPendienteUSD +=')
    expect(code).toContain('grupoCuotasService.getTotales')
  })

  it('W6 useTransferenciasFilters pide los totales filtrados al servidor', () => {
    const code = leer('components/transferencias/useTransferenciasFilters.ts')
    expect(code).not.toContain('ars += monto')
    expect(code).not.toContain('usd += monto')
    expect(code).toContain('.getTotales(')
  })

  it('W7 BilleterasPage usa /billeteras/totales y calcularTotales fue borrada', () => {
    const utils = leer('lib/utils/billeteras.utils.ts')
    const page = leer('pages/app/billeteras/BilleterasPage.tsx')
    expect(utils).not.toContain('calcularTotales')
    expect(utils).not.toContain('acc + Number(b.saldo_actual)')
    expect(utils).not.toContain('totalARS + totalUSD * cotizacionUSD')
    expect(page).toContain('billeteraService.getTotales')
  })

  it('W8 DashboardPage usa total y resto de categorías del servidor', () => {
    const code = leer('pages/app/dashboard/DashboardPage.tsx')
    expect(code).not.toContain('acc + Number(curr.monto)')
    expect(code).toContain('total_ars')
    expect(code).toContain('resto_ars')
  })

  it('W9 LoQueSeRepite textos.ts no suma monto_mensual en la web', () => {
    const textos = leer('pages/app/lo-que-se-repite/textos.ts')
    const page = leer('pages/app/lo-que-se-repite/LoQueSeRepitePage.tsx')
    expect(textos).not.toContain('(sumasPorMoneda[monedaNorm] || 0) + monto')
    expect(page).toContain('armarTotalSeccion(totales?.ingresos)')
  })

  it('W10 MetasPage usa /goals/totales y no hace reduce de objetivos ni ahorrado', () => {
    const code = leer('pages/app/metas/MetasPage.tsx')
    expect(code).not.toContain('acc + Number(g.monto_actual)')
    expect(code).not.toContain('acc + Number(g.monto_objetivo)')
    expect(code).toContain('goalsService.getTotales')
  })

  it('W12 TransaccionesPage usa balance del servidor sin fallback de resta', () => {
    const code = leer('pages/app/transacciones/TransaccionesPage.tsx')
    expect(code).not.toContain('totalIngresos - totalGastos')
  })

  it('W13 exportPdf.service.ts exige totalesServidor y no acumula movimientos', () => {
    const code = leer('services/exportPdf.service.ts')
    expect(code).not.toContain('ingARS += monto')
    expect(code).not.toContain('egrARS += monto')
    expect(code).not.toContain('ingUSD += monto')
    expect(code).not.toContain('egrUSD += monto')
    expect(code).not.toContain('totalesServidor?:')
    expect(code).toContain('totalesServidor:')
  })

  it('W15.1 componentes de metas usan restante y excedente del servidor', () => {
    const card = leer('components/goals/GoalCard.tsx')
    const det = leer('components/goals/GoalDetailModal.tsx')
    const chart = leer('pages/app/metas/GoalsBarChart.tsx')
    expect(card).not.toContain('objetivo - actual')
    expect(det).not.toContain('objetivo - actual')
    expect(det).not.toContain('actual - objetivo')
    expect(chart).not.toContain('objetivo - actual')
  })
})
