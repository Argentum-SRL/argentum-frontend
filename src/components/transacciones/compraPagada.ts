// Borrar una compra con tarjeta que ya había entrado en pagos del resumen:
// funciones puras para textos, excedente por moneda y armado del pedido al servidor.
import type { DiferenciaPagoTipo, EliminarCompraPayload, PagoQueSobra } from '@/types'
import { excedente } from '@/utils/ayudasEscritura'
import { formatFecha, formatMonto } from '@/utils/format'

export type EleccionCompraPagada = 'todo' | 'menos'

export interface DeMasPorMoneda {
  ARS: number
  USD: number
}

export interface ArmarPedidoInput {
  pagos: PagoQueSobra[]
  eleccion: EleccionCompraPagada
  montos: Record<string, number | null | undefined>
  tipo: DiferenciaPagoTipo
  categoriaId: string | null
  subcategoriaId: string | null
}

export type ResultadoArmarPedido =
  | { ok: true; payload: EliminarCompraPayload }
  | { ok: false; errores: Record<string, string> }

/** Clave de campo y nombre de input para el monto de un pago. */
export function campoMontoPago(pagoId: string): string {
  return `monto-${pagoId}`
}

/** Primer párrafo que explica con qué pagos ya se había pagado la compra. */
export function textoPagado(pagos: PagoQueSobra[]): string {
  if (pagos.length === 1) {
    const p = pagos[0]
    const vence = formatFecha(p.vencimiento, { incluirAnio: false }) || p.vencimiento
    const necesario = formatMonto(p.monto_necesario, p.moneda)
    const pagado = formatMonto(p.monto_total, p.moneda)
    return (
      `La pagaste con el resumen que vence el ${vence}. ` +
      `Sin esta compra, ese resumen es de ${necesario} y figura un pago de ${pagado}.`
    )
  }
  return (
    `La pagaste en ${pagos.length} pagos de la tarjeta. ` +
    'Sin esta compra, alcanza con menos de lo que figura pagado.'
  )
}

/** Etiqueta de la opción 'todo' en el selector de cuánto pagó la persona. */
export function etiquetaOpcionTodo(pagos: PagoQueSobra[]): string {
  if (pagos.length === 1) {
    return `Pagué ${formatMonto(pagos[0].monto_total, pagos[0].moneda)}`
  }
  return 'Pagué todo eso'
}

/** Etiqueta del campo de monto de cada pago cuando se elige 'menos'. */
export function etiquetaPago(pagos: PagoQueSobra[], pago: PagoQueSobra): string {
  if (pagos.length === 1) return '¿Cuánto pagaste?'
  const fecha = formatFecha(pago.fecha, { incluirAnio: false }) || pago.fecha
  return `Pago del ${fecha}`
}

/** Montos iniciales al pasar a 'menos': arrancan en lo necesario sin la compra. */
export function montosIniciales(pagos: PagoQueSobra[]): Record<string, number | null> {
  const res: Record<string, number | null> = {}
  for (const p of pagos) {
    res[p.pago_id] = Number(p.monto_necesario)
  }
  return res
}

/** Mapa con lo que figura pagado en cada pago (usado cuando la elección es 'todo'). */
export function montosTodo(pagos: PagoQueSobra[]): Record<string, number> {
  const res: Record<string, number> = {}
  for (const p of pagos) {
    res[p.pago_id] = Number(p.monto_total)
  }
  return res
}

/** Tipo y categoría iniciales para la diferencia: toma el del primer pago que ya tenía uno, o cargos_banco. */
export function diferenciaInicial(pagos: PagoQueSobra[]): {
  tipo: DiferenciaPagoTipo
  categoriaId: string | null
  subcategoriaId: string | null
} {
  const conTipo = pagos.find((p) => p.diferencia_tipo !== null)
  const tipo: DiferenciaPagoTipo = conTipo?.diferencia_tipo ?? 'cargos_banco'
  if (tipo === 'compras_no_cargadas') {
    return {
      tipo,
      categoriaId: conTipo?.diferencia_categoria_id ?? null,
      subcategoriaId: conTipo?.diferencia_subcategoria_id ?? null,
    }
  }
  return { tipo, categoriaId: null, subcategoriaId: null }
}

/** Por moneda, la suma de max(0, monto ingresado - monto_necesario). */
export function deMas(
  pagos: PagoQueSobra[],
  montos: Record<string, number | null | undefined>,
): DeMasPorMoneda {
  const suma: DeMasPorMoneda = { ARS: 0, USD: 0 }
  for (const p of pagos) {
    const valor = montos[p.pago_id]
    if (valor === null || valor === undefined || !Number.isFinite(valor)) continue
    const diff = excedente(valor, Number(p.monto_necesario))
    if (diff > 0) {
      const prev = suma[p.moneda]
      const acum = prev + diff
      suma[p.moneda] = Number(acum.toFixed(2))
    }
  }
  return suma
}

/** Indica si al elegir 'menos' algún pago tiene un monto mayor que su monto_total. */
export function montoPasado(
  pagos: PagoQueSobra[],
  montos: Record<string, number | null | undefined>,
  eleccion: EleccionCompraPagada,
): boolean {
  if (eleccion !== 'menos') return false
  return pagos.some((p) => {
    const valor = montos[p.pago_id]
    return (
      valor !== null &&
      valor !== undefined &&
      Number.isFinite(valor) &&
      valor > Number(p.monto_total)
    )
  })
}

/** Indica si queda algún excedente en pesos o en dólares. */
export function hayDeMas(sobra: DeMasPorMoneda): boolean {
  return sobra.ARS > 0 || sobra.USD > 0
}

/** Leyenda del bloque DiferenciaPago con los montos sobrantes unidos con " y ". */
export function leyendaDeMas(sobra: DeMasPorMoneda): string {
  const partes: string[] = []
  if (sobra.ARS > 0) partes.push(formatMonto(sobra.ARS, 'ARS'))
  if (sobra.USD > 0) partes.push(formatMonto(sobra.USD, 'USD'))
  return `Quedan ${partes.join(' y ')} de más. ¿A qué corresponden?`
}

/** Valida el formulario y arma el payload para POST /transacciones/{id}/eliminar-compra. */
export function armarPedido({
  pagos,
  eleccion,
  montos,
  tipo,
  categoriaId,
  subcategoriaId,
}: ArmarPedidoInput): ResultadoArmarPedido {
  const errores: Record<string, string> = {}

  if (eleccion === 'menos') {
    for (const p of pagos) {
      const clave = campoMontoPago(p.pago_id)
      const valor = montos[p.pago_id]
      const figura = Number(p.monto_total)
      if (valor === null || valor === undefined || !Number.isFinite(valor) || valor < 0) {
        errores[clave] = 'Ingresá cuánto pagaste.'
      } else if (valor > figura) {
        errores[clave] = `Figura un pago de ${formatMonto(figura, p.moneda)}: poné ese monto o menos.`
      }
    }
  }

  const montosEfectivos = eleccion === 'todo' ? montosTodo(pagos) : montos
  const sobra = deMas(pagos, montosEfectivos)
  const quedaDeMas = hayDeMas(sobra)

  if (quedaDeMas && tipo === 'compras_no_cargadas' && !categoriaId) {
    errores.diferencia = 'Elegí la categoría de las compras que no cargaste.'
  }

  if (Object.keys(errores).length > 0) {
    return { ok: false, errores }
  }

  const payload: EliminarCompraPayload = {
    pagos: pagos.map((p) => ({
      pago_id: p.pago_id,
      monto_total: eleccion === 'todo' ? Number(p.monto_total) : Number(montos[p.pago_id]),
    })),
  }

  if (quedaDeMas) {
    payload.diferencia_tipo = tipo
    if (tipo === 'compras_no_cargadas') {
      payload.diferencia_categoria_id = categoriaId || null
      payload.diferencia_subcategoria_id = subcategoriaId || null
    }
  }

  return { ok: true, payload }
}
