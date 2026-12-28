import type { Transaccion, Billetera } from '@/types'
import { sortBilleteras } from '@/lib/utils/billeteras.utils'
import { admiteUso } from '@/lib/utils/cuentas.utils'

export type PasoNumero = 1 | 2 | 3 | 4 | 5

export interface ParametrosPasos {
  metodoPago: 'debito' | 'efectivo' | 'credito' | 'transferencia'
  tipo: 'ingreso' | 'egreso'
  isCuotaHija?: boolean
  tieneReintegro?: boolean
  esDebitoUsdEnPesos?: boolean
  /** VG2: compra en cuotas sin tarjeta (Mercado Crédito y parecidos) */
  sinTarjeta?: boolean
}

export interface PasoItem {
  step: PasoNumero
  key: string
}

export const PASO_KEYS: Record<number, string> = {
  1: 'origen',
  2: 'cuotas',
  3: 'detalles',
  4: 'reintegro',
  5: 'usd_debito',
}

/**
 * Función pura que calcula la secuencia ordenada de números de paso activos
 * según método de pago, tipo, condición de cuota hija, reintegro y débito USD en pesos.
 */
export function calcularPasos({
  metodoPago,
  tipo,
  isCuotaHija = false,
  tieneReintegro = false,
  esDebitoUsdEnPesos = false,
  sinTarjeta = false,
}: ParametrosPasos): number[] {
  const pasos: number[] = [1]
  if (metodoPago === 'credito' || sinTarjeta) {
    pasos.push(2)
  }
  pasos.push(3)
  if (tipo === 'egreso' && !isCuotaHija && tieneReintegro) {
    pasos.push(4)
  }
  if (esDebitoUsdEnPesos) {
    pasos.push(5)
  }
  return pasos
}

export function calcularPasosConClaves(params: ParametrosPasos): PasoItem[] {
  const pasos = calcularPasos(params)
  return pasos.map((s) => ({
    step: s as PasoNumero,
    key: PASO_KEYS[s] || `step_${s}`,
  }))
}

export interface FormState {
  step: 1 | 2 | 3 | 4 | 5
  slideDirection: 'forward' | 'back'
  tipo: 'ingreso' | 'egreso'
  monto: number | null
  moneda: 'ARS' | 'USD'
  descripcion: string
  categoriaId: string
  subcategoriaId: string
  billeteraId: string
  tarjetaId: string
  fecha: string
  metodoPago: 'debito' | 'efectivo' | 'credito' | 'transferencia'
  cantidadCuotas: number
  cuotaInicial: number
  proximoResumen: boolean
  tasaInteres: number
  isSubmitting: boolean
  montoPesosDebito: number | null
  /** VG2: compra en cuotas sin tarjeta; las cuotas salen solas de la cuenta elegida */
  sinTarjeta: boolean
  /** VG2: fecha de la primera cuota sin tarjeta elegida a mano ('' = un mes después de la compra) */
  primerVencimiento: string
  /** Asignación manual a un presupuesto puntual ('' = automático por categoría) */
  presupuestoId: string
  /** True si el movimiento se excluye explícitamente de todos los presupuestos */
  excluirPresupuestos: boolean
}

export type FormAction =
  | {
      type: 'RESET'
      transaccion: Transaccion | null
      billeteras: Billetera[]
      billeteraInicialId?: string
      tipoInicial?: 'egreso' | 'ingreso'
    }
  | { type: 'SET_STEP'; step: 1 | 2 | 3 | 4 | 5; direction: 'forward' | 'back' }
  | { [K in keyof FormState]: { type: 'SET_FIELD'; field: K; value: FormState[K] } }[keyof FormState]

export function todayLocal(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const initialState: FormState = {
  step: 1,
  slideDirection: 'forward',
  tipo: 'egreso',
  monto: null,
  moneda: 'ARS',
  descripcion: '',
  categoriaId: '',
  subcategoriaId: '',
  billeteraId: '',
  tarjetaId: '',
  fecha: todayLocal(),
  metodoPago: 'debito',
  cantidadCuotas: 1,
  cuotaInicial: 1,
  proximoResumen: false,
  tasaInteres: 0,
  isSubmitting: false,
  montoPesosDebito: null,
  sinTarjeta: false,
  primerVencimiento: '',
  presupuestoId: '',
  excluirPresupuestos: false,
}

/**
 * Estado del primer render: ya con el movimiento o la cuenta pedida. Si arrancara vacío, la
 * elección automática pondría la cuenta principal y al guardar el movimiento cambiaría de cuenta.
 */
export function estadoInicial(datos: Omit<Extract<FormAction, { type: 'RESET' }>, 'type'>): FormState {
  return formReducer(initialState, { type: 'RESET', ...datos })
}

export function formReducer(state: FormState, action: FormAction): FormState {
  switch (action.type) {
    case 'RESET':
      if (action.transaccion) {
        const wallet = action.billeteras.find(b => b.id === action.transaccion?.billetera_id)
        let metodoDeducido: 'debito' | 'efectivo' | 'credito' | 'transferencia' = 
          action.transaccion.metodo_pago || (
            action.transaccion.tarjeta_id
              ? 'credito'
              : wallet?.es_efectivo
                ? 'efectivo'
                : (action.transaccion.tipo === 'ingreso' ? 'transferencia' : 'debito')
          )
        if (action.transaccion.tipo === 'ingreso' && (metodoDeducido === 'debito' || metodoDeducido === 'credito')) {
          metodoDeducido = wallet?.es_efectivo ? 'efectivo' : 'transferencia'
        }
        const esDebitoOriginalUSD = action.transaccion.moneda === 'ARS' && action.transaccion.moneda_original === 'USD' && Number(action.transaccion.monto_original) > 0
        const monedaInicial = esDebitoOriginalUSD ? 'USD' : action.transaccion.moneda
        const montoInicial = esDebitoOriginalUSD ? Number(action.transaccion.monto_original) : action.transaccion.monto
        const pesosInicial = esDebitoOriginalUSD ? Number(action.transaccion.monto) : null
        return {
          ...initialState,
          tipo: action.transaccion.tipo,
          monto: montoInicial,
          moneda: monedaInicial,
          descripcion: action.transaccion.descripcion || '',
          categoriaId: action.transaccion.categoria_id || '',
          subcategoriaId: action.transaccion.subcategoria_id || '',
          billeteraId: action.transaccion.billetera_id,
          tarjetaId: action.transaccion.tarjeta_id || '',
          fecha: action.transaccion.fecha.split('T')[0],
          metodoPago: metodoDeducido,
          montoPesosDebito: pesosInicial,
          presupuestoId: action.transaccion.presupuesto_id || '',
          excluirPresupuestos: Boolean(action.transaccion.excluir_presupuestos),
        }
      } else {
        const tipoInicialVal = action.tipoInicial || 'egreso'
        const uso = tipoInicialVal === 'ingreso' ? 'ingreso' : 'gasto'
        const activas = action.billeteras.filter(b => b.estado === 'activa' && admiteUso(b, uso))
        const sorted = sortBilleteras(activas)

        const chosenWallet = action.billeteraInicialId
          ? activas.find(b => b.id === action.billeteraInicialId)
          : undefined

        const best = chosenWallet || sorted[0]
        const monedaInicial = best?.moneda || 'ARS'
        const bestForCurrency = chosenWallet || sorted.find(b => b.moneda === monedaInicial) || best
        const hasBancosInMoneda = sorted.some(b => !b.es_efectivo && b.moneda === monedaInicial)
        const metodoInicial: 'debito' | 'efectivo' | 'credito' | 'transferencia' = 
          tipoInicialVal === 'ingreso'
            ? ((!hasBancosInMoneda || bestForCurrency?.es_efectivo) ? 'efectivo' : 'transferencia')
            : ((!hasBancosInMoneda || bestForCurrency?.es_efectivo) ? 'efectivo' : 'debito')

        return {
          ...initialState,
          tipo: tipoInicialVal,
          fecha: todayLocal(),
          billeteraId: bestForCurrency?.id || '',
          moneda: monedaInicial,
          metodoPago: metodoInicial,
        }
      }
    case 'SET_STEP':
      return { ...state, step: action.step, slideDirection: action.direction }
    case 'SET_FIELD':
      if (action.field === 'tarjetaId') {
        return { ...state, tarjetaId: action.value, proximoResumen: false }
      }
      return { ...state, [action.field]: action.value }
    default:
      return state
  }
}
