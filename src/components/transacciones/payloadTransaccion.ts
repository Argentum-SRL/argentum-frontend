/**
 * Arma lo que el modal de transacción manda al servidor (VG2: también la compra en cuotas
 * sin tarjeta, como Mercado Crédito o las cuotas sin tarjeta de Naranja X y Ualá).
 * Funciones puras: no hacen cuentas de plata (la cuota y el total los calcula el servidor).
 */
import type { FormState } from './pasosTransaccion'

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
  } = estado
  if (isCuotaHija) {
    return {
      descripcion: descripcion.trim(),
      categoria_id: categoriaId,
      subcategoria_id: subcategoriaId || null,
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
