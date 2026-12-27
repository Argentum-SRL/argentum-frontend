/**
 * Arma lo que el modal de transacción manda al servidor (VG2: también la compra en cuotas
 * sin tarjeta, como Mercado Crédito o las cuotas sin tarjeta de Naranja X y Ualá).
 * Funciones puras: no hacen cuentas de plata (la cuota y el total los calcula el servidor).
 */
import type { FormState } from './pasosTransaccion'
import { sumarAnios } from '@/lib/utils/formCuenta.utils'

/** Suma un mes a una fecha AAAA-MM-DD; si ese día no existe, usa el último del mes (31/01 → 28/02). */
export function sumarUnMes(iso: string): string {
  const [anio, mes, dia] = iso.split('T')[0].split('-').map(Number)
  const siguiente = new Date(anio, mes, 1)
  const ultimoDia = new Date(siguiente.getFullYear(), siguiente.getMonth() + 1, 0).getDate()
  const d = Math.min(dia, ultimoDia)
  const mm = String(siguiente.getMonth() + 1).padStart(2, '0')
  return `${siguiente.getFullYear()}-${mm}-${String(d).padStart(2, '0')}`
}

/** Fecha de la primera cuota sin tarjeta: la elegida o, si no se eligió, un mes después de la compra. */
export function primerVencimientoEfectivo(primerVencimiento: string, fecha: string): string {
  return primerVencimiento || sumarUnMes(fecha)
}

/** VD: mismos textos y reglas que el servidor para la fecha de una cuota sin tarjeta. */
export const TEXTO_CUOTA_ANTES_DE_LA_COMPRA = 'La cuota no puede salir antes de la compra.'
export const TEXTO_CUOTA_MUY_LEJOS = 'Elegí una fecha dentro del próximo año.'
export const TEXTO_PROXIMA_PASADA = 'La próxima cuota no puede ser de una fecha pasada.'

/** Fecha más lejana para una cuota sin tarjeta: un año después de hoy. */
export function fechaMaximaCuota(hoy: string): string {
  return sumarAnios(hoy, 1)
}

/**
 * Cuota elegida al cargar una compra sin tarjeta (la primera, o la próxima si ya venía
 * pagando): no sale antes de la compra ni más de un año después de hoy.
 */
export function errorPrimeraCuota(fechaCuota: string, fechaCompra: string, hoy: string): string | null {
  if (!fechaCuota) return null
  if (fechaCompra && fechaCuota < fechaCompra) return TEXTO_CUOTA_ANTES_DE_LA_COMPRA
  if (fechaCuota > fechaMaximaCuota(hoy)) return TEXTO_CUOTA_MUY_LEJOS
  return null
}

/** El error de la fecha de la cuota sin tarjeta, con el campo, listo para el modal (null si está bien). */
export function errorFechaSinTarjeta(
  esSinTarjeta: boolean,
  primerVencimiento: string,
  fecha: string,
  hoy: string,
): { campo: string; mensaje: string } | null {
  if (!esSinTarjeta) return null
  const mensaje = errorPrimeraCuota(primerVencimientoEfectivo(primerVencimiento, fecha), fecha, hoy)
  return mensaje ? { campo: 'primer_vencimiento_manual', mensaje } : null
}

/**
 * Próxima cuota de una compra sin tarjeta al editarla: no puede ser pasada, ni antes de la
 * compra, ni más de un año después de hoy (que sea después de la última que ya salió lo
 * controla el servidor).
 */
export function errorProximaCuota(fecha: string, fechaCompra: string, hoy: string): string | null {
  if (!fecha) return null
  if (fecha < hoy) return TEXTO_PROXIMA_PASADA
  return errorPrimeraCuota(fecha, fechaCompra, hoy)
}

/** Fecha AAAA-MM-DD como d/mm (el día sin cero), como en todos los textos de la web. */
function diaMes(iso: string): string {
  const [, mes, dia] = iso.split('T')[0].split('-')
  return `${Number(dia)}/${mes}`
}

/** Texto de la confirmación al editar una compra sin tarjeta: cambia la cuenta, la fecha o las dos. */
export function textoConfirmarSinTarjeta(
  pendientes: number,
  cambiaCuenta: boolean,
  proximaCuota: string | null,
): string {
  const una = pendientes === 1
  if (proximaCuota && cambiaCuenta) {
    return una
      ? `La cuota que falta va a salir de la cuenta elegida el ${diaMes(proximaCuota)}. La ya pagada no cambia.`
      : `Las cuotas que faltan van a salir de la cuenta elegida: la próxima, el ${diaMes(proximaCuota)}, y las demás, una por mes. Las ya pagadas no cambian.`
  }
  if (proximaCuota) {
    return una
      ? `La cuota que falta va a salir el ${diaMes(proximaCuota)}. La ya pagada no cambia.`
      : `La próxima cuota va a salir el ${diaMes(proximaCuota)} y las demás, una por mes. Las ya pagadas no cambian.`
  }
  return una
    ? 'La cuota que falta va a salir de la cuenta elegida, en la misma fecha. La ya pagada no cambia.'
    : 'Las cuotas que faltan van a salir de la cuenta elegida, en las mismas fechas. Las ya pagadas no cambian.'
}

/** Primer problema del plan de cuotas, con el campo y el texto a mostrar (null si está bien). */
export function errorPlanCuotas(
  cantidadCuotas: number,
  cuotaInicial: number,
  tasaInteres: number,
): { campo: string; mensaje: string } | null {
  if (!Number.isInteger(cantidadCuotas) || cantidadCuotas < 1 || cantidadCuotas > 120) {
    return { campo: 'cantidad_cuotas', mensaje: 'Las cuotas tienen que ser entre 1 y 120.' }
  }
  if (!Number.isInteger(cuotaInicial) || cuotaInicial < 1 || cuotaInicial > cantidadCuotas) {
    return {
      campo: 'cuota_inicial',
      mensaje: 'La cuota inicial tiene que ser entre 1 y el total de cuotas.',
    }
  }
  if (!Number.isFinite(tasaInteres) || tasaInteres < 0 || tasaInteres > 3000) {
    return { campo: 'tasa_interes', mensaje: 'La tasa tiene que ser entre 0% y 3.000% por año.' }
  }
  return null
}

export interface DatosPayload {
  estado: FormState
  isEdit: boolean
  isCuotaHija: boolean
  esSinTarjeta: boolean
  esDebitoUsdEnPesos: boolean
  billeteraId: string
  precioContado: number | null
}

/** Cuerpo de la transacción para crear o editar. */
export function armarPayloadTransaccion({
  estado,
  isEdit,
  isCuotaHija,
  esSinTarjeta,
  esDebitoUsdEnPesos,
  billeteraId,
  precioContado,
}: DatosPayload) {
  const {
    tipo, monto, moneda, descripcion, categoriaId, subcategoriaId, fecha, metodoPago, tarjetaId,
    cantidadCuotas, cuotaInicial, tasaInteres, proximoResumen, montoPesosDebito, primerVencimiento,
    presupuestoId, excluirPresupuestos,
  } = estado
  const asignacionPresupuesto = tipo === 'egreso'
    ? {
      presupuesto_id: excluirPresupuestos ? null : (presupuestoId || null),
      excluir_presupuestos: Boolean(excluirPresupuestos),
    }
    : {
      presupuesto_id: null,
      excluir_presupuestos: false,
    }
  if (isCuotaHija) {
    return {
      descripcion: descripcion.trim(),
      categoria_id: categoriaId,
      subcategoria_id: subcategoriaId || null,
      ...asignacionPresupuesto,
    }
  }
  // Sanitización de cuotas para el envío
  const cant = Math.max(1, Math.min(120, cantidadCuotas || 1))
  const inicial = Math.max(1, Math.min(cant, cuotaInicial || 1))
  const enCuotas = !isEdit && (metodoPago === 'credito' || esSinTarjeta)
  return {
    tipo,
    monto: esDebitoUsdEnPesos ? Number(montoPesosDebito) : Number(monto),
    moneda: esDebitoUsdEnPesos ? ('ARS' as const) : moneda,
    moneda_original: esDebitoUsdEnPesos ? ('USD' as const) : undefined,
    monto_original: esDebitoUsdEnPesos ? Number(monto) : undefined,
    descripcion: descripcion.trim(),
    categoria_id: categoriaId,
    subcategoria_id: subcategoriaId || null,
    billetera_id: billeteraId,
    fecha,
    metodo_pago: metodoPago,
    tarjeta_id: (metodoPago === 'credito' && tarjetaId) ? tarjetaId : null,
    ...asignacionPresupuesto,
    origen: isEdit ? undefined : ('manual' as const),
    es_padre_cuotas: enCuotas ? true : undefined,
    primer_vencimiento_manual: enCuotas && esSinTarjeta
      ? primerVencimientoEfectivo(primerVencimiento, fecha)
      : undefined,
    info_cuotas: enCuotas
      ? {
        cantidad_cuotas: cant,
        cuota_inicial: inicial,
        tiene_interes: tasaInteres > 0,
        tasa_interes: tasaInteres,
        monto_total: Number(monto),
        precio_contado: precioContado && precioContado > 0 ? precioContado : null,
        proximo_resumen: esSinTarjeta ? false : proximoResumen,
      }
      : undefined,
  }
}
