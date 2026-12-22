// Textos y orden de la pantalla Deudas. Funciones puras: los números vienen del servidor (P5)
// y acá solo se decide cómo se dicen. Sin tono de reto (P3): se cuenta qué pasó y cuándo.

import type {
  CuotaDetalle,
  DetalleDeuda,
  DeudaCerrada,
  DeudaResumen,
  MontoApi,
  MovimientoDeuda,
  Recordatorio,
} from '@/types/deudas'
import { formatFecha, formatMonto } from '@/utils/format'

export type PestanaDeudas = 'debes' | 'te_deben' | 'recordatorios'

export function numeroDe(valor: MontoApi | null | undefined): number {
  const n = Number(valor ?? 0)
  return Number.isFinite(n) ? n : 0
}

/** Pestaña pedida en la dirección (?tab=); por defecto, lo que debés. */
export function pestanaDeudas(tab: string | null): PestanaDeudas {
  return tab === 'te_deben' || tab === 'recordatorios' ? tab : 'debes'
}

function fechaLocal(iso: string): Date {
  const [anio, mes, dia] = iso.slice(0, 10).split('-').map(Number)
  return new Date(anio, mes - 1, dia)
}

/** Días de una fecha a otra (positivo si la segunda es más adelante). */
export function diasEntre(desde: string, hasta: string): number {
  return Math.round((fechaLocal(hasta).getTime() - fechaLocal(desde).getTime()) / 86_400_000)
}

export function plural(n: number, uno: string, varios: string): string {
  return n === 1 ? `1 ${uno}` : `${n} ${varios}`
}

/** "05/01"; con el año solo si falta (o pasó) casi un año, para que no haya dudas. */
export function fechaCercana(fecha: string, hoy: string): string {
  return formatFecha(fecha, { incluirAnio: Math.abs(diasEntre(hoy, fecha)) > 330 })
}

/** "hoy", "mañana" o "el 05/01". */
export function cuandoEs(fecha: string, hoy: string): string {
  const dias = diasEntre(hoy, fecha)
  if (dias === 0) return 'hoy'
  if (dias === 1) return 'mañana'
  return `el ${fechaCercana(fecha, hoy)}`
}

export interface LineaDeuda {
  texto: string
  atrasada: boolean
}

/** El renglón que explica cómo viene la deuda (lo más urgente primero). */
export function lineaDeuda(d: DeudaResumen, hoy: string): LineaDeuda {
  if (d.tipo === 'descubierto') {
    const costo = numeroDe(d.costo_mensual)
    return {
      texto: costo > 0
        ? `Descubierto: te cuesta unos ${formatMonto(costo, d.moneda)} por mes (estimado)`
        : 'Descubierto: baja solo cuando entra plata',
      atrasada: false,
    }
  }
  if (d.cuotas_atrasadas > 0) {
    const hace = `hace ${plural(d.dias_atraso, 'día', 'días')}`
    if (d.tipo === 'persona') {
      const quien = d.sentido === 'debes' ? 'Quedaste en devolverle' : 'Quedó en devolverte'
      return { texto: `${quien} ${hace}`, atrasada: true }
    }
    if (d.cuotas_atrasadas > 1) {
      return { texto: `${d.cuotas_atrasadas} cuotas sin pagar, la primera ${hace}`, atrasada: true }
    }
    const texto = d.tipo === 'prestamo' && d.proximo?.numero_cuota
      ? `La cuota ${d.proximo.numero_cuota} venció ${hace}`
      : `Adelanto de sueldo, venció ${hace}`
    return { texto, atrasada: true }
  }
  if (!d.proximo) {
    return { texto: d.tipo === 'persona' ? 'Sin fecha para devolver' : 'Sin cuotas por delante', atrasada: false }
  }
  const cuando = cuandoEs(d.proximo.fecha, hoy)
  if (d.tipo === 'prestamo') {
    return {
      texto: `Cuota ${d.proximo.numero_cuota} de ${d.cantidad_cuotas}, vence ${cuando}`,
      atrasada: false,
    }
  }
  if (d.tipo === 'adelanto_sueldo') return { texto: `Adelanto de sueldo, se descuenta ${cuando}`, atrasada: false }
  const quien = d.sentido === 'debes' ? 'Quedaste en devolverle' : 'Quedó en devolverte'
  return { texto: `${quien} ${cuando}`, atrasada: false }
}

export function etiquetaTipo(d: DeudaResumen): string {
  if (d.tipo === 'prestamo') return 'Préstamo'
  if (d.tipo === 'adelanto_sueldo') return 'Adelanto de sueldo'
  if (d.tipo === 'descubierto') return 'Descubierto'
  return d.sentido === 'debes' ? 'Le debés' : 'Te debe'
}

/** Qué dice arriba del monto de la deuda. */
export function etiquetaSaldo(d: DeudaResumen): string {
  if (d.sentido === 'te_deben') return 'Te debe'
  if (d.tipo === 'persona') return 'Le debés'
  if (d.tipo === 'descubierto') return 'Estás usando'
  return 'Te falta devolver'
}

/** Avance de las cuotas, de 0 a 100 (null si no tiene cuotas). */
export function avanceCuotas(d: DeudaResumen): number | null {
  const pagas = d.cuotas_pagas
  const todas = d.cantidad_cuotas ?? 0
  return todas < 2 ? null : Math.min(100, Math.round((pagas / todas) * 100))
}

/** Lo atrasado primero, después lo que vence antes y al final lo que no tiene fecha. */
export function ordenarDeudas(deudas: DeudaResumen[]): DeudaResumen[] {
  return [...deudas].sort((a, b) => {
    if (a.dias_atraso !== b.dias_atraso) return b.dias_atraso - a.dias_atraso
    const fa = a.proximo?.fecha ?? '9999-12-31'
    const fb = b.proximo?.fecha ?? '9999-12-31'
    if (fa !== fb) return fa < fb ? -1 : 1
    return a.nombre.localeCompare(b.nombre)
  })
}

export interface GrupoRecordatorios {
  titulo: string
  items: Recordatorio[]
}

export function agruparRecordatorios(items: Recordatorio[]): GrupoRecordatorios[] {
  const grupos: GrupoRecordatorios[] = [
    { titulo: 'Ya venció', items: items.filter((i) => i.dias_restantes < 0) },
    { titulo: 'Hoy', items: items.filter((i) => i.dias_restantes === 0) },
    { titulo: 'Próximos 7 días', items: items.filter((i) => i.dias_restantes > 0 && i.dias_restantes <= 7) },
    { titulo: 'Más adelante', items: items.filter((i) => i.dias_restantes > 7) },
  ]
  return grupos.filter((g) => g.items.length > 0)
}

export function tituloRecordatorio(r: Recordatorio): string {
  return r.tipo === 'cobro' ? `${r.nombre} te devuelve` : r.nombre
}

export function lineaRecordatorio(r: Recordatorio, hoy: string): string {
  const cuando = r.dias_restantes < 0
    ? `Venció hace ${plural(diasEntre(r.fecha, hoy), 'día', 'días')}`
    : r.dias_restantes === 0
      ? 'Vence hoy'
      : r.dias_restantes === 1
        ? 'Vence mañana'
        : `Vence ${cuandoEs(r.fecha, hoy)}`
  return r.cuenta ? `${cuando} · ${r.cuenta}` : cuando
}

/** Las que se cerraron de un lado o del otro, para mostrarlas en su pestaña. */
export function cerradasDe(cerradas: DeudaCerrada[], sentido: DeudaCerrada['sentido']): DeudaCerrada[] {
  return cerradas.filter((c) => c.sentido === sentido)
}

export function lineaCerrada(c: DeudaCerrada, hoy: string): string {
  const como = c.estado === 'perdonada' ? 'Perdonada' : 'Saldada'
  return c.fecha_cierre ? `${como} ${cuandoEs(c.fecha_cierre, hoy)}` : como
}

export function textoMovimiento(m: MovimientoDeuda, detalle: DetalleDeuda): string {
  const debes = detalle.resumen.sentido === 'debes'
  if (m.tipo === 'perdon') return debes ? 'Te la perdonaron' : 'La perdonaste'
  if (m.tipo === 'alta') {
    if (detalle.resumen.tipo !== 'persona') return 'Te dieron la plata'
    return debes ? 'Te prestó' : 'Le prestaste'
  }
  if (m.numero_cuota !== null) return `Pagaste la cuota ${m.numero_cuota}`
  if (detalle.resumen.tipo !== 'persona') return 'Lo cancelaste antes'
  return debes ? 'Le devolviste' : 'Te devolvió'
}

/**
 * Lo anotado a mano (lo que sale solo se ve en las cuotas), lo más nuevo primero. La única alta
 * no se borra: para eso se elimina la deuda.
 */
export interface MovimientoVisible {
  mov: MovimientoDeuda
  sePuedeBorrar: boolean
  monto: number
  /** Qué parte fue interés (null si no tuvo). */
  interes: string | null
}

export function movimientosVisibles(detalle: DetalleDeuda): MovimientoVisible[] {
  const altas = detalle.movimientos.filter((m) => m.tipo === 'alta').length
  return detalle.movimientos
    .filter((m) => !m.automatico && !m.futuro)
    .map((mov) => {
      // De una cuota se muestra lo que salió en total, que ya viene sumado en su cuota
      const pagado = detalle.cuotas.find((c) => c.numero === mov.numero_cuota)?.pagado
      const costo = numeroDe(mov.monto_costo)
      const parte = formatMonto(costo, detalle.resumen.moneda)
      return {
        mov,
        sePuedeBorrar: mov.tipo !== 'alta' || altas > 1,
        monto: numeroDe(pagado ?? mov.monto_capital),
        interes: costo > 0 ? (pagado ? `${parte} de interés` : `y ${parte} de interés`) : null,
      }
    })
    .reverse()
}

export function lineaCuota(c: CuotaDetalle, hoy: string): string {
  const fecha = c.fecha ? cuandoEs(c.fecha, hoy) : ''
  if (c.estado === 'paga') return `Pagada ${fecha}`.trim()
  if (c.estado === 'atrasada') return `Venció hace ${plural(c.dias_atraso, 'día', 'días')}`
  return `Vence ${fecha}`.trim()
}

/** Las cuotas que se ven sin desplegar: las atrasadas y las 3 que siguen. */
export function cuotasCercanas(cuotas: CuotaDetalle[]): CuotaDetalle[] {
  const faltan = cuotas.filter((c) => c.estado !== 'paga')
  const atrasadas = faltan.filter((c) => c.estado === 'atrasada')
  const siguen = faltan.filter((c) => c.estado !== 'atrasada').slice(0, 3)
  return [...atrasadas, ...siguen]
}
