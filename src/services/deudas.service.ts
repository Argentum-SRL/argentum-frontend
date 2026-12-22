import api, { encabezadoClave } from './api'
import { invalidateBilleteras } from './billetera.service'
import { invalidateResumen } from './dashboard.service'
import { invalidatePresupuestos } from './presupuesto.service'
import type {
  AltaDeudaPayload,
  CancelarDeudaPayload,
  ClaseAlta,
  CuentaDescubierto,
  CuotaEstimada,
  DetalleDeuda,
  DeudaCerrada,
  DeudaUpdatePayload,
  FaltaPlata,
  GastoRepartido,
  MonedaDeuda,
  PagoDeudaPayload,
  ParteReparto,
  PlanSalida,
  QuienDevolvio,
  RecordatoriosResponse,
  RespuestaDescubierto,
  ResumenDeudas,
  VistaReparto,
} from '@/types/deudas'

const RUTA_ALTA: Record<ClaseAlta, string> = {
  persona: '/deudas/personas',
  prestamo: '/deudas/prestamos',
  adelanto: '/deudas/adelantos',
  prestado: '/deudas/te-deben',
}

/** Una deuda mueve cuentas, el inicio y los presupuestos (el costo de una cuota es gasto). */
function invalidarNumeros(): void {
  invalidateBilleteras()
  invalidateResumen()
  invalidatePresupuestos()
}

/** Repartir o cobrar cambia un movimiento ya cargado: Transacciones vuelve a pedir su lista. */
function avisarMovimientos(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('argentum:transaccion-creada', { detail: null }))
  }
}

const deudasService = {
  getResumen: async (signal?: AbortSignal): Promise<ResumenDeudas> => {
    const { data } = await api.get<ResumenDeudas>('/deudas/resumen', { signal })
    return data
  },

  getCerradas: async (signal?: AbortSignal): Promise<DeudaCerrada[]> => {
    const { data } = await api.get<DeudaCerrada[]>('/deudas/cerradas', { signal })
    return data
  },

  getRecordatorios: async (signal?: AbortSignal): Promise<RecordatoriosResponse> => {
    const { data } = await api.get<RecordatoriosResponse>('/deudas/recordatorios', { signal })
    return data
  },

  getDetalle: async (id: string, signal?: AbortSignal): Promise<DetalleDeuda> => {
    const { data } = await api.get<DetalleDeuda>(`/deudas/${id}`, { signal })
    return data
  },

  /** Sin monto de más, el servidor usa el que sugiere. */
  getPlanSalida: async (
    moneda: MonedaDeuda | null,
    extra: number | null,
    signal?: AbortSignal
  ): Promise<PlanSalida> => {
    const params = { ...(moneda ? { moneda } : {}), ...(extra !== null ? { extra } : {}) }
    const { data } = await api.get<PlanSalida>('/deudas/plan-salida', { params, signal })
    return data
  },

  /** plazo: 0 es hasta el próximo cobro; si no, meses. */
  getFaltaPlata: async (monto: number, plazo: number, signal?: AbortSignal): Promise<FaltaPlata> => {
    const { data } = await api.get<FaltaPlata>('/deudas/me-falta-plata', {
      params: { monto, plazo },
      signal,
    })
    return data
  },

  getCuotaEstimada: async (
    monto: number,
    cuotas: number,
    signal?: AbortSignal
  ): Promise<CuotaEstimada> => {
    const { data } = await api.get<CuotaEstimada>('/deudas/cuota-estimada', {
      params: { monto, cuotas },
      signal,
    })
    return data
  },

  crear: async (
    clase: ClaseAlta,
    payload: AltaDeudaPayload,
    clave?: string
  ): Promise<DetalleDeuda> => {
    const { data } = await api.post<DetalleDeuda>(RUTA_ALTA[clase], payload, encabezadoClave(clave))
    invalidarNumeros()
    return data
  },

  pagar: async (id: string, payload: PagoDeudaPayload, clave?: string): Promise<DetalleDeuda> => {
    const { data } = await api.post<DetalleDeuda>(
      `/deudas/${id}/pagos`,
      payload,
      encabezadoClave(clave)
    )
    invalidarNumeros()
    return data
  },

  cancelar: async (
    id: string,
    payload: CancelarDeudaPayload,
    clave?: string
  ): Promise<DetalleDeuda> => {
    const { data } = await api.post<DetalleDeuda>(
      `/deudas/${id}/cancelar`,
      payload,
      encabezadoClave(clave)
    )
    invalidarNumeros()
    return data
  },

  perdonar: async (id: string, familiar: boolean, clave?: string): Promise<DetalleDeuda> => {
    const { data } = await api.post<DetalleDeuda>(
      `/deudas/${id}/perdonar`,
      { familiar },
      encabezadoClave(clave)
    )
    invalidarNumeros()
    return data
  },

  marcarNoPagada: async (id: string, numero: number): Promise<DetalleDeuda> => {
    const { data } = await api.post<DetalleDeuda>(`/deudas/${id}/cuotas/${numero}/no-pagada`)
    invalidarNumeros()
    return data
  },

  editar: async (id: string, payload: DeudaUpdatePayload): Promise<DetalleDeuda> => {
    const { data } = await api.patch<DetalleDeuda>(`/deudas/${id}`, payload)
    invalidarNumeros()
    return data
  },

  informarCuotaReal: async (id: string, cuota: number): Promise<DetalleDeuda> => {
    const { data } = await api.post<DetalleDeuda>(`/deudas/${id}/cuota-real`, { cuota })
    invalidarNumeros()
    return data
  },

  borrarMovimiento: async (id: string, movimientoId: string): Promise<DetalleDeuda> => {
    const { data } = await api.delete<DetalleDeuda>(`/deudas/${id}/movimientos/${movimientoId}`)
    invalidarNumeros()
    return data
  },

  eliminar: async (id: string): Promise<void> => {
    await api.delete(`/deudas/${id}`)
    invalidarNumeros()
  },

  /** La deuda de una transacción (movimiento_deuda_id). */
  getPorMovimiento: async (movimientoId: string, signal?: AbortSignal): Promise<DetalleDeuda> => {
    const { data } = await api.get<DetalleDeuda>(`/deudas/por-movimiento/${movimientoId}`, { signal })
    return data
  },

  verReparto: async (
    monto: number,
    personas: ParteReparto[],
    signal?: AbortSignal
  ): Promise<VistaReparto> => {
    const { data } = await api.post<VistaReparto>(
      '/deudas/gastos-compartidos/vista-previa',
      { monto, personas },
      { signal }
    )
    return data
  },

  repartir: async (
    transaccionId: string,
    personas: ParteReparto[],
    clave?: string
  ): Promise<GastoRepartido> => {
    const { data } = await api.post<GastoRepartido>(
      '/deudas/gastos-compartidos',
      { transaccion_id: transaccionId, personas },
      encabezadoClave(clave)
    )
    invalidarNumeros()
    avisarMovimientos()
    return data
  },

  /** "Me devolvió plata que me debía": la plata que entró baja lo que debe esa persona. */
  cobrar: async (
    transaccionId: string,
    quien: QuienDevolvio,
    clave?: string
  ): Promise<DetalleDeuda> => {
    const { data } = await api.post<DetalleDeuda>(
      '/deudas/cobros',
      { transaccion_id: transaccionId, ...quien },
      encabezadoClave(clave)
    )
    invalidarNumeros()
    avisarMovimientos()
    return data
  },

  deshacerCobro: async (transaccionId: string): Promise<void> => {
    await api.post(`/deudas/cobros/${transaccionId}/deshacer`)
    invalidarNumeros()
    avisarMovimientos()
  },

  getSaldosNegativos: async (signal?: AbortSignal): Promise<CuentaDescubierto[]> => {
    const { data } = await api.get<CuentaDescubierto[]>('/deudas/saldos-negativos', { signal })
    return data
  },

  getDescubierto: async (billeteraId: string, signal?: AbortSignal): Promise<CuentaDescubierto> => {
    const { data } = await api.get<CuentaDescubierto>(`/deudas/descubierto/${billeteraId}`, { signal })
    return data
  },

  responderDescubierto: async (
    billeteraId: string,
    respuesta: RespuestaDescubierto
  ): Promise<CuentaDescubierto> => {
    const { data } = await api.put<CuentaDescubierto>(`/deudas/descubierto/${billeteraId}`, {
      respuesta,
    })
    invalidarNumeros()
    return data
  },
}

export default deudasService
