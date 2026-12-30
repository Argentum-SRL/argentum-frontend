import type { CreatePayload } from '@/components/billeteras/BankPickerModal'
import type { EditPayload } from '@/components/billeteras/EditBilleteraModal'
import type { ConfirmModalOptions } from '@/hooks/useModal'
import type { Billetera, Categoria, Transaccion, TarjetaCredito, Presupuesto, SugerenciaPresupuesto, PagoQueSobra, AltaCobro } from '@/types'
import type { Goal } from '@/types/goals'
import type { TransaccionFilters } from '@/services/transaccion.service'

export interface ModalPayloadMap {
  bankPicker: {
    billeterasActuales: Billetera[]
    monedaPrincipalUsuario: 'ARS' | 'USD'
    onCrear: (payload: CreatePayload) => Promise<void>
  }
  editBilletera: {
    billetera: Billetera
    billeteraPrincipalActual?: Billetera
    onEditar: (id: string, payload: EditPayload) => Promise<void>
  }
  transaccion: {
    transaccion: Transaccion | null
    billeteraInicialId?: string
    tipoInicial?: 'egreso' | 'ingreso'
    ingresoInicial?: AltaCobro | null
    billeteras: Billetera[]
    categorias: Categoria[]
    tarjetas: TarjetaCredito[]
    onSuccess: (tx?: Transaccion | null) => Promise<void> | void
  }
  /** 7.1 T7b: repartir un gasto ya guardado. */
  repartirGasto: {
    transaccion: Transaccion
    onSuccess: () => Promise<void> | void
  }
  /** Borrar una compra con tarjeta que ya entró en pagos del resumen. */
  compraPagada: {
    compraId: string
    pagos: PagoQueSobra[]
    onSuccess: () => Promise<void> | void
  }
  tarjeta: {
    tarjeta: TarjetaCredito | null
    billeteras: Billetera[]
    billeteraId?: string
    onSuccess: () => Promise<void> | void
  }
  transaccionFilters: {
    filters: TransaccionFilters
    onFilterChange: (newFilters: TransaccionFilters) => void
    onClear: () => void
    billeteras: Billetera[]
    categorias: Categoria[]
    hasActiveFilters: boolean
    showMonedaFilter?: boolean
  }
  balance_ciclo: Record<string, never>
  presupuesto: {
    presupuesto: Presupuesto | null
    categorias: Categoria[]
    onSuccess: () => Promise<void> | void
    sugerencia?: SugerenciaPresupuesto | null
  }
  presupuestoDetail: {
    presupuesto: Presupuesto
    categorias?: Categoria[]
    billeteras?: Billetera[]
    tarjetas?: TarjetaCredito[]
    onSuccess?: () => Promise<void> | void
  }
  goal: {
    goal: Goal | null
    sugerencia?: { nombre: string; monto_objetivo: number; moneda: 'ARS' | 'USD' } | null
    onSuccess: () => Promise<void> | void
  }
  goalContribution: {
    goal: Goal
    billeteras: Billetera[]
    onSuccess: () => Promise<void> | void
  }
  goalDetail: {
    goal: Goal
    billeteras: Billetera[]
    onSuccess?: () => Promise<void> | void
  }
  confirm: ConfirmModalOptions
  bienvenidaFinanciera?: {
    initialTab?: 'perfil' | 'proyeccion'
  }
}

export type ModalId = keyof ModalPayloadMap

export type ModalStateMap = {
  [K in ModalId]?: {
    isOpen: boolean
    data?: ModalPayloadMap[K]
    onClose?: () => void
  }
}
