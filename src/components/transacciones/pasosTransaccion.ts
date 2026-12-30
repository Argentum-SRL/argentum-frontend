import type { Transaccion, Billetera, Subcategoria, Categoria, AltaCobro } from '@/types'
import { sortBilleteras } from '@/lib/utils/billeteras.utils'
import { admiteUso } from '@/lib/utils/cuentas.utils'
import { formatFechaCorta } from '@/utils/format'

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
  /** Para cuántos dólares se eligieron esos pesos: si el monto cambia, dejan de valer */
  montoPesosDeUsd: number | null
  /** De qué día es el dólar con el que se calcularon; null si se escribieron o son los que se pagaron */
  montoPesosDeFecha: string | null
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
      ingresoInicial?: AltaCobro | null
      categorias?: Categoria[]
    }
  | { type: 'SUGERIR_PESOS'; monto: number | null }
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
  montoPesosDeUsd: null,
  montoPesosDeFecha: null,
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
        const esDebitoOriginalUSD =
          action.transaccion.moneda === 'ARS' &&
          action.transaccion.moneda_original === 'USD' &&
          Number(action.transaccion.monto_original) > 0 &&
          !action.transaccion.es_cuota_hija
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
          montoPesosDeUsd: esDebitoOriginalUSD ? montoInicial : null,
          presupuestoId: action.transaccion.presupuesto_id || '',
          excluirPresupuestos: Boolean(action.transaccion.excluir_presupuestos),
        }
      } else if (action.ingresoInicial) {
        const pre = action.ingresoInicial
        const activas = action.billeteras.filter(b => b.estado === 'activa' && admiteUso(b, 'ingreso'))
        const sorted = sortBilleteras(activas)
        const monedaInicial = pre.moneda || 'ARS'
        const cuentaPre = pre.billetera_id
          ? activas.find(b => b.id === pre.billetera_id && b.moneda === monedaInicial)
          : undefined
        const best = cuentaPre || sorted.find(b => b.moneda === monedaInicial) || sorted[0]
        const hasBancosInMoneda = sorted.some(b => !b.es_efectivo && b.moneda === monedaInicial)
        const metodoInicial: 'efectivo' | 'transferencia' =
          !hasBancosInMoneda || best?.es_efectivo ? 'efectivo' : 'transferencia'
        const categoriaValida = !pre.categoria_id
          ? false
          : action.categorias
            ? action.categorias.some(c => c.id === pre.categoria_id && c.estado === 'activa')
            : true

        return {
          ...initialState,
          tipo: 'ingreso',
          monto: null,
          moneda: monedaInicial,
          billeteraId: best?.id || '',
          metodoPago: metodoInicial,
          fecha: pre.fecha || todayLocal(),
          descripcion: pre.nombre || '',
          categoriaId: categoriaValida ? (pre.categoria_id || '') : '',
          subcategoriaId: categoriaValida ? (pre.subcategoria_id || '') : '',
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
    case 'SUGERIR_PESOS':
      return {
        ...state, montoPesosDebito: action.monto, montoPesosDeUsd: state.monto, montoPesosDeFecha: state.fecha,
      }
    case 'SET_STEP':
      return { ...state, step: action.step, slideDirection: action.direction }
    case 'SET_FIELD':
      if (action.field === 'tarjetaId') {
        return { ...state, tarjetaId: action.value, proximoResumen: false }
      }
      if (action.field === 'montoPesosDebito') {
        return { ...state, montoPesosDebito: action.value, montoPesosDeUsd: state.monto, montoPesosDeFecha: null }
      }
      return { ...state, [action.field]: action.value }
    default:
      return state
  }
}

/**
 * Pesos que salen por un gasto en dólares, o null si hay que calcularlos de nuevo: cambió el monto
 * en dólares, o cambió el día y los pesos los había calculado la app con el dólar de otro día.
 */
export function pesosDelDebito(
  state: Pick<FormState, 'monto' | 'fecha' | 'montoPesosDebito' | 'montoPesosDeUsd' | 'montoPesosDeFecha'>,
): number | null {
  if (state.montoPesosDeUsd !== state.monto) return null
  if (state.montoPesosDeFecha !== null && state.montoPesosDeFecha !== state.fecha) return null
  return state.montoPesosDebito
}

/** De dónde salen los pesos sugeridos: el cambio de ese mismo movimiento o el dólar de ese día. */
export function textosDelCambio(origen: 'movimiento' | 'dia', fecha: string | undefined, hoy: string = todayLocal()) {
  const dia = !fecha || fecha >= hoy ? 'de hoy' : `del ${formatFechaCorta(fecha)}`
  if (origen === 'movimiento') {
    return {
      dia,
      insignia: 'Mismo cambio',
      titulo: 'Monto calculado con el cambio que ya tenía',
      aclaracion: 'Los pesos salen del mismo cambio que ya tenía. Podés ajustarlos si en tu banco figura otro valor.',
    }
  }
  return {
    dia,
    insignia: 'Sugerido automático',
    titulo: `Monto calculado según la cotización oficial ${dia}`,
    aclaracion:
      `El monto se completó con la cotización estimada ${dia}. ` +
      'Podés ajustarlo si en tu banco figura otro valor.',
  }
}

/** Las clases del módulo de estilos del modal. */
export type SlideStyles = Readonly<Record<string, string>>

/** Clases CSS de entrada y salida para cada paso del modal de transacción. */
export function getSlideCls(
  target: number,
  step: number,
  direction: 'forward' | 'back',
  styles: SlideStyles,
): string {
  if (step === target) return `${styles.slide} ${styles.slideVisible}`
  const fwd = direction === 'forward'
  if (target === 1) return `${styles.slide} ${fwd ? styles.slideExitLeft : styles.slideExitRight}`
  if (target === 2) {
    return `${styles.slide} ${step < 2 ? styles.slideEnterRight : styles.slideExitLeft}`
  }
  if (target === 3) {
    const cls =
      step < 3
        ? fwd ? styles.slideEnterRight : styles.slideEnterLeft
        : fwd ? styles.slideExitLeft : styles.slideExitRight
    return `${styles.slide} ${cls}`
  }
  return `${styles.slide} ${fwd ? styles.slideEnterRight : styles.slideEnterLeft}`
}

/** Nombre de la subcategoría elegida, desde el catálogo o la transacción cargada. */
export function resolverSubcategoriaNombre(
  subcategoriaId: string,
  subcategorias: Subcategoria[],
  transaccion?: Transaccion | null,
): string {
  if (!subcategoriaId) return ''
  const found = subcategorias.find((s) => s.id === subcategoriaId)
  if (found) return found.nombre
  if (transaccion?.subcategoria_id === subcategoriaId && transaccion?.subcategoria?.nombre) {
    return transaccion.subcategoria.nombre
  }
  return ''
}

/** Indica si un ingreso con esa subcategoría muestra el bloque "¿Qué es esta plata?". */
export function esSubcategoriaQueEsEstaPlata(
  tipo: 'ingreso' | 'egreso',
  subcategoriaNombre: string,
): boolean {
  if (tipo !== 'ingreso') return false
  const nom = subcategoriaNombre.trim().toLowerCase()
  return nom === 'cobros de personas' || nom === 'pasó por mi cuenta' || nom === 'paso por mi cuenta'
}

export type MetodoPagoKey = FormState['metodoPago']

/** Lista ordenada de métodos de pago disponibles según tipo y cuentas o tarjetas activas. */
export function metodosDisponibles(
  tipo: 'ingreso' | 'egreso',
  hasBancos: boolean,
  hasCredito: boolean,
  hasEfectivo: boolean,
): MetodoPagoKey[] {
  if (tipo === 'ingreso') {
    const out: MetodoPagoKey[] = []
    if (hasBancos) out.push('transferencia')
    if (hasEfectivo) out.push('efectivo')
    return out.length > 0 ? out : ['transferencia']
  }
  const out: MetodoPagoKey[] = []
  if (hasBancos) out.push('debito', 'transferencia')
  if (hasCredito) out.push('credito')
  if (hasEfectivo) out.push('efectivo')
  return out.length > 0 ? out : ['efectivo']
}

/** Elige el método de pago preferido cuando el actual dejó de estar disponible. */
export function metodoPreferido(
  disponibles: MetodoPagoKey[],
  billeterasMoneda: Billetera[],
  hasBancos: boolean,
  tipo: 'ingreso' | 'egreso',
): MetodoPagoKey {
  const bestWallet = billeterasMoneda.find((b) => b.es_principal) || billeterasMoneda[0]
  const preferred =
    bestWallet?.es_efectivo || !hasBancos
      ? disponibles.find((m) => m === 'efectivo') || disponibles[0]
      : disponibles.find((m) => m !== 'efectivo') || disponibles[0]
  return preferred || (tipo === 'ingreso' ? 'transferencia' : 'debito')
}

/** Primera billetera ordenada que coincide con efectivo o cuenta bancaria. */
export function primeraBilleteraParaMetodo(
  billeterasMoneda: Billetera[],
  moneda: FormState['moneda'],
  quiereEfectivo: boolean,
): Billetera | undefined {
  return sortBilleteras(
    billeterasMoneda.filter((b) => b.es_efectivo === quiereEfectivo),
    moneda,
  )[0]
}
