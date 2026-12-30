// Lógica pura de "¿Cómo cobrás?" (sin React): borradores, validación y armado de pedidos.
import type {
  AjusteCobro,
  Cobro,
  CobroDicho,
  CobroPatch,
  CobrosResponse,
  DiaSiempre,
  FormaCobro,
  MonedaCobro,
  OnboardingCicloCobrosRequest,
  OpcionMes,
  OpcionesCobros,
  VistaPreviaCobrosRequest,
} from '@/types/cobros'
import { REGLAS_CICLO } from '@/lib/utils/ciclo'

export type OpcionAltaCobro =
  | 'mes'
  | 'quincena'
  | 'semana'
  | 'dia_o_trabajo'
  | 'varios'
  | 'sin_fecha'
  | 'ahora_no'

export type SubModoMes = 'fijo' | 'habil' | 'rango' | 'no_se'

export type AjusteUi = 'anterior' | 'mismo' | 'posterior'

export interface BorradorCobro {
  nombre: string
  forma: FormaCobro
  /** null: todavía no eligió */
  subModoMes: SubModoMes | null
  diaFijo: number
  ajuste: AjusteUi
  diaHabil: string
  desdeDia: string
  hastaDia: string
  quincenaNoSe: boolean
  diaSemana: number | null
  moneda: MonedaCobro
}

export type EleccionInicioMesVarios =
  | { tipo: 'cobro'; indice: number }
  | { tipo: 'el_que_mas_paga' }
  | { tipo: 'siempre' }

export interface EstadoAltaCobros {
  opcion: OpcionAltaCobro
  borrador: BorradorCobro
  cobros: BorradorCobro[]
  mesSimple: 'cuando_cobro' | 'siempre'
  inicioVarios: EleccionInicioMesVarios
  mesDia: number
}

/** Lo elegido en "Cuándo arranca tu mes". `opcion`: el id de un cobro, una de las otras o '' si falta elegir. */
export interface EleccionMes {
  opcion: string
  /** true: el día de la rueda; false: el que ya tiene ("Último día hábil") */
  otroDia: boolean
  dia: number
}

export type PedidoMes =
  | { tipo: 'cobro'; id: string }
  | ({ tipo: 'siempre' } & Omit<DiaSiempre, 'texto'>)

export interface GuardaUnica {
  correr: <T>(fn: () => Promise<T>) => Promise<T | undefined>
  ocupado: () => boolean
}

export const MAX_COBROS_VARIOS = 10

export const DIAS_MES_OPCIONES: ReadonlyArray<{ value: number; label: string }> = Array.from(
  { length: 31 },
  (_, i) => ({ value: i + 1, label: `Día ${i + 1}` }),
)

export const OPCIONES_INICIO_ALTA: ReadonlyArray<{
  valor: OpcionAltaCobro
  texto: string
}> = [
  { valor: 'mes', texto: 'Una vez por mes' },
  { valor: 'quincena', texto: 'Por quincena' },
  { valor: 'semana', texto: 'Por semana' },
  { valor: 'dia_o_trabajo', texto: 'Por día o por trabajo' },
  { valor: 'varios', texto: 'En más de un lugar' },
  { valor: 'sin_fecha', texto: 'No tengo fecha fija' },
  { valor: 'ahora_no', texto: 'Ahora no' },
]

export const OPCIONES_COBROS_DEFECTO: OpcionesCobros = {
  formas: [
    { valor: 'mes', texto: 'Una vez por mes', puede_arrancar: true },
    { valor: 'quincena', texto: 'Por quincena', puede_arrancar: true },
    { valor: 'semana', texto: 'Por semana', puede_arrancar: false },
    { valor: 'cada_14', texto: 'Cada 14 días', puede_arrancar: false },
    { valor: 'dia_o_trabajo', texto: 'Por día o por trabajo', puede_arrancar: false },
    { valor: 'sin_fecha', texto: 'Sin fecha fija', puede_arrancar: false },
  ],
  dias_habiles: REGLAS_CICLO.map((r) => ({ valor: r.id, texto: r.label })),
  dias_semana: [
    { valor: '0', texto: 'Lunes' },
    { valor: '1', texto: 'Martes' },
    { valor: '2', texto: 'Miércoles' },
    { valor: '3', texto: 'Jueves' },
    { valor: '4', texto: 'Viernes' },
    { valor: '5', texto: 'Sábado' },
    { valor: '6', texto: 'Domingo' },
  ],
  ajustes: [
    { valor: 'anterior', texto: 'El día hábil anterior' },
    { valor: 'posterior', texto: 'El día hábil siguiente' },
  ],
  mes: [
    { valor: 'cuando_cobro', texto: 'Cuando cobro' },
    { valor: 'el_que_mas_paga', texto: 'Con el que más me paga' },
    { valor: 'siempre', texto: 'Siempre el mismo día' },
  ],
}

export function crearBorradorVacio(
  forma: FormaCobro = 'mes',
  moneda: MonedaCobro = 'ARS',
): BorradorCobro {
  return {
    nombre: '',
    forma,
    subModoMes: null,
    diaFijo: 1,
    ajuste: 'anterior',
    diaHabil: 'primer_dia_habil',
    desdeDia: '',
    hastaDia: '',
    quincenaNoSe: false,
    diaSemana: null,
    moneda,
  }
}

export function cambiarFormaBorrador(
  actual: BorradorCobro,
  nuevaForma: FormaCobro,
): BorradorCobro {
  return {
    ...crearBorradorVacio(nuevaForma, actual.moneda),
    nombre: actual.nombre,
  }
}

export function cambiarSubModoMes(
  actual: BorradorCobro,
  subModoMes: SubModoMes,
): BorradorCobro {
  const limpio = crearBorradorVacio('mes', actual.moneda)
  return {
    ...limpio,
    nombre: actual.nombre,
    subModoMes,
  }
}

export function borradorDesdeCobro(
  cobro: Cobro,
  opciones: OpcionesCobros = OPCIONES_COBROS_DEFECTO,
): BorradorCobro {
  const base = crearBorradorVacio(cobro.forma, cobro.moneda)
  base.nombre = cobro.nombre

  if (cobro.forma === 'mes') {
    if (cobro.desde_dia != null && cobro.hasta_dia != null) {
      base.subModoMes = 'rango'
      base.desdeDia = String(cobro.desde_dia)
      base.hastaDia = String(cobro.hasta_dia)
    } else if (cobro.regla) {
      const esHabil = opciones.dias_habiles.some((d) => d.valor === cobro.regla)
      const diaNum = Number.parseInt(cobro.regla, 10)
      if (!esHabil && Number.isInteger(diaNum) && diaNum >= 1 && diaNum <= 31) {
        base.subModoMes = 'fijo'
        base.diaFijo = diaNum
        base.ajuste = cobro.ajuste ?? 'mismo'
      } else {
        base.subModoMes = 'habil'
        base.diaHabil = cobro.regla
      }
    } else {
      base.subModoMes = 'no_se'
    }
  } else if (cobro.forma === 'quincena') {
    if (cobro.desde_dia != null && cobro.hasta_dia != null) {
      base.quincenaNoSe = false
      base.desdeDia = String(cobro.desde_dia)
      base.hastaDia = String(cobro.hasta_dia)
    } else {
      base.quincenaNoSe = true
    }
  } else if (cobro.forma === 'semana') {
    base.diaSemana = cobro.dia_semana
  }

  return base
}

export function formaPuedeArrancar(
  forma: FormaCobro,
  opciones: OpcionesCobros = OPCIONES_COBROS_DEFECTO,
): boolean {
  const encontrada = opciones.formas.find((f) => f.valor === forma)
  if (encontrada) return Boolean(encontrada.puede_arrancar)
  return forma === 'mes' || forma === 'quincena'
}

function parseDiaEntero(valor: string): number | null {
  const limpio = valor.trim()
  if (!limpio) return null
  if (!/^\d+$/.test(limpio)) return Number.NaN
  return Number.parseInt(limpio, 10)
}

export function validarBorrador(borrador: BorradorCobro): Record<string, string> {
  const errores: Record<string, string> = {}

  if (borrador.forma === 'mes') {
    if (borrador.subModoMes === null) {
      errores.regla = 'Elegí qué día cobrás.'
    } else if (borrador.subModoMes === 'fijo') {
      if (!Number.isInteger(borrador.diaFijo) || borrador.diaFijo < 1 || borrador.diaFijo > 31) {
        errores.regla = 'Elegí un día del 1 al 31.'
      }
    } else if (borrador.subModoMes === 'habil') {
      if (!borrador.diaHabil.trim()) {
        errores.regla = 'Elegí un día hábil.'
      }
    } else if (borrador.subModoMes === 'rango') {
      const desde = parseDiaEntero(borrador.desdeDia)
      const hasta = parseDiaEntero(borrador.hastaDia)
      if (desde === null) {
        errores.desde_dia = 'Elegí desde qué día.'
      } else if (Number.isNaN(desde) || desde < 1 || desde > 31) {
        errores.desde_dia = 'Elegí un día del 1 al 31.'
      }
      if (hasta === null) {
        errores.hasta_dia = 'Elegí hasta qué día.'
      } else if (Number.isNaN(hasta) || hasta < 1 || hasta > 31) {
        errores.hasta_dia = 'Elegí un día del 1 al 31.'
      }
    }
  } else if (borrador.forma === 'quincena' && !borrador.quincenaNoSe) {
    const desde = parseDiaEntero(borrador.desdeDia)
    const hasta = parseDiaEntero(borrador.hastaDia)
    if (desde === null) {
      errores.desde_dia = 'Elegí desde qué día.'
    } else if (Number.isNaN(desde) || desde < 1 || desde > 31) {
      errores.desde_dia = 'Elegí un día del 1 al 31.'
    }
    if (hasta === null) {
      errores.hasta_dia = 'Elegí hasta qué día.'
    } else if (Number.isNaN(hasta) || hasta < 1 || hasta > 31) {
      errores.hasta_dia = 'Elegí un día del 1 al 31.'
    }
  } else if (borrador.forma === 'semana' && borrador.diaSemana !== null) {
    if (!Number.isInteger(borrador.diaSemana) || borrador.diaSemana < 0 || borrador.diaSemana > 6) {
      errores.dia_semana = 'Elegí un día de la semana.'
    }
  }

  return errores
}

function ajusteParaPedido(ajuste: AjusteUi): AjusteCobro | null {
  return ajuste === 'mismo' ? null : ajuste
}

export function armarCobro(
  borrador: BorradorCobro,
  extras?: { arrancaMes?: boolean; incluirMoneda?: boolean },
): CobroDicho {
  const resultado: CobroDicho = {
    forma: borrador.forma,
  }

  const nombreLimpio = borrador.nombre.trim()
  if (nombreLimpio) {
    resultado.nombre = nombreLimpio
  }

  if (borrador.forma === 'mes') {
    if (borrador.subModoMes === 'fijo') {
      resultado.regla = String(borrador.diaFijo)
      resultado.ajuste = ajusteParaPedido(borrador.ajuste)
    } else if (borrador.subModoMes === 'habil') {
      resultado.regla = borrador.diaHabil
    } else if (borrador.subModoMes === 'rango') {
      const desde = parseDiaEntero(borrador.desdeDia)
      const hasta = parseDiaEntero(borrador.hastaDia)
      if (desde !== null && !Number.isNaN(desde)) resultado.desde_dia = desde
      if (hasta !== null && !Number.isNaN(hasta)) resultado.hasta_dia = hasta
    }
  } else if (borrador.forma === 'quincena') {
    if (!borrador.quincenaNoSe) {
      const desde = parseDiaEntero(borrador.desdeDia)
      const hasta = parseDiaEntero(borrador.hastaDia)
      if (desde !== null && !Number.isNaN(desde)) resultado.desde_dia = desde
      if (hasta !== null && !Number.isNaN(hasta)) resultado.hasta_dia = hasta
    }
  } else if (borrador.forma === 'semana') {
    if (borrador.diaSemana !== null) {
      resultado.dia_semana = borrador.diaSemana
    }
  }

  if (extras?.incluirMoneda) {
    resultado.moneda = borrador.moneda
  }

  if (extras?.arrancaMes !== undefined) {
    resultado.arranca_mes = extras.arrancaMes
  }

  return resultado
}

export function armarPatchCambioCobro(
  cobroActual: Cobro,
  borrador: BorradorCobro,
  opciones: OpcionesCobros = OPCIONES_COBROS_DEFECTO,
): CobroPatch {
  const base = armarCobro({ ...borrador, nombre: '' })
  const nombre = borrador.nombre.trim()
  const cambioNombre = nombre !== cobroActual.nombre
  const previo = armarCobro({ ...borradorDesdeCobro(cobroActual, opciones), nombre: '' })

  // Solo cambió el nombre: el día no se toca
  if (cambioNombre && JSON.stringify(previo) === JSON.stringify(base)) {
    return { nombre: nombre || null }
  }

  const patch: CobroPatch = { forma: base.forma }
  if (cambioNombre) patch.nombre = nombre || null
  if (base.regla !== undefined) patch.regla = base.regla
  if (base.ajuste !== undefined) patch.ajuste = base.ajuste
  if (base.desde_dia !== undefined) patch.desde_dia = base.desde_dia
  if (base.hasta_dia !== undefined) patch.hasta_dia = base.hasta_dia
  if (base.dia_semana !== undefined) patch.dia_semana = base.dia_semana

  if (cobroActual.arranca_mes && !formaPuedeArrancar(borrador.forma, opciones)) {
    patch.arranca_mes = false
    patch.mes_dia = 1
  }

  return patch
}

function normalizarMesDia(mesDia: number): string {
  const clamped = Math.max(1, Math.min(31, Math.round(mesDia) || 1))
  return String(clamped)
}

function resolverCobrosYMes(
  estado: EstadoAltaCobros,
  opciones: OpcionesCobros = OPCIONES_COBROS_DEFECTO,
): {
  cobros: CobroDicho[]
  mes: OpcionMes
  mesDia: string
} {
  const mesDia = normalizarMesDia(estado.mesDia)

  if (estado.opcion === 'varios') {
    if (estado.cobros.length === 1) {
      const unico = estado.cobros[0]
      const puede = formaPuedeArrancar(unico.forma, opciones)
      const mes: OpcionMes = puede && estado.mesSimple === 'cuando_cobro' ? 'cuando_cobro' : 'siempre'
      return {
        cobros: [armarCobro(unico, { arrancaMes: mes === 'cuando_cobro' })],
        mes,
        mesDia,
      }
    }

    if (estado.inicioVarios.tipo === 'cobro') {
      const idxElegido = estado.inicioVarios.indice
      const cobros = estado.cobros.map((item, idx) =>
        armarCobro(item, {
          arrancaMes: idx === idxElegido && formaPuedeArrancar(item.forma, opciones),
        }),
      )
      return { cobros, mes: 'cuando_cobro', mesDia }
    }

    if (estado.inicioVarios.tipo === 'el_que_mas_paga') {
      return {
        cobros: estado.cobros.map((item) => armarCobro(item, { arrancaMes: false })),
        mes: 'el_que_mas_paga',
        mesDia,
      }
    }

    return {
      cobros: estado.cobros.map((item) => armarCobro(item, { arrancaMes: false })),
      mes: 'siempre',
      mesDia,
    }
  }

  const formaElegida: FormaCobro =
    estado.opcion === 'ahora_no' ? 'sin_fecha' : estado.opcion
  const borradorLimpio: BorradorCobro =
    estado.borrador.forma === formaElegida
      ? estado.borrador
      : cambiarFormaBorrador(estado.borrador, formaElegida)
  const puede = formaPuedeArrancar(formaElegida, opciones)
  const mes: OpcionMes = puede && estado.mesSimple === 'cuando_cobro' ? 'cuando_cobro' : 'siempre'

  return {
    cobros: [armarCobro(borradorLimpio, { arrancaMes: mes === 'cuando_cobro' })],
    mes,
    mesDia,
  }
}

export function armarPedidoAlta(
  estado: EstadoAltaCobros,
  opciones: OpcionesCobros = OPCIONES_COBROS_DEFECTO,
): OnboardingCicloCobrosRequest {
  if (estado.opcion === 'ahora_no') {
    return { saltear: true }
  }

  const { cobros, mes, mesDia } = resolverCobrosYMes(estado, opciones)

  if (mes === 'siempre') {
    return {
      cobros,
      mes: 'siempre',
      saltear: false,
      ciclo_tipo: 'dia_fijo',
      ciclo_valor: mesDia,
      ciclo_ajuste_direccion: null,
    }
  }

  return {
    cobros,
    mes,
    saltear: false,
  }
}

export function armarPedidoVistaPrevia(
  estado: EstadoAltaCobros,
  opciones: OpcionesCobros = OPCIONES_COBROS_DEFECTO,
): VistaPreviaCobrosRequest | null {
  if (estado.opcion === 'ahora_no') return null
  if (estado.opcion === 'varios' && estado.cobros.length === 0) return null

  const { cobros, mes, mesDia } = resolverCobrosYMes(estado, opciones)
  if (mes === 'siempre') {
    return {
      cobros,
      mes: 'siempre',
      ciclo_tipo: 'dia_fijo',
      ciclo_valor: mesDia,
      ciclo_ajuste_direccion: null,
    }
  }

  return { cobros, mes }
}

type DatosMes = Pick<CobrosResponse, 'mes_modo' | 'cobros' | 'terminados' | 'dia_siempre'>

/** True si lo que tiene se puede mostrar en la rueda: un día del 1 al 31, sin día hábil. */
export function esDiaDeRueda(dia: DiaSiempre): boolean {
  return dia.ciclo_tipo === 'dia_fijo' && !dia.ciclo_ajuste_direccion
}

/** Cómo abre "Cuándo arranca tu mes": siempre con lo que la persona tiene hoy. */
export function eleccionMesInicial(datos: DatosMes): EleccionMes {
  const { dia_siempre: dia } = datos
  const numero = dia.ciclo_tipo === 'dia_fijo' ? Number.parseInt(dia.ciclo_valor, 10) : 1
  let opcion = 'siempre'
  if (datos.mes_modo === 'cobro') {
    const arranca = datos.cobros.find((c) => c.arranca_mes)
    const loTermino = datos.terminados.some((c) => c.arranca_mes)
    opcion = arranca ? arranca.id : loTermino ? '' : 'el_que_mas_paga'
  }
  return {
    opcion,
    otroDia: esDiaDeRueda(dia),
    dia: numero >= 1 && numero <= 31 ? numero : 1,
  }
}

/** El día que quedaría con "Siempre el mismo día". */
export function diaElegido(datos: DatosMes, eleccion: EleccionMes): Omit<DiaSiempre, 'texto'> {
  if (eleccion.otroDia) {
    return {
      ciclo_tipo: 'dia_fijo',
      ciclo_valor: String(eleccion.dia),
      ciclo_ajuste_direccion: null,
    }
  }
  const { ciclo_tipo, ciclo_valor, ciclo_ajuste_direccion } = datos.dia_siempre
  return { ciclo_tipo, ciclo_valor, ciclo_ajuste_direccion }
}

/** Qué hay que guardar, o null si quedó como estaba. */
export function armarPedidoMes(datos: DatosMes, eleccion: EleccionMes): PedidoMes | null {
  const inicial = eleccionMesInicial(datos)
  if (eleccion.opcion === 'siempre') {
    const dia = diaElegido(datos, eleccion)
    const antes = datos.dia_siempre
    const igual =
      inicial.opcion === 'siempre' &&
      dia.ciclo_tipo === antes.ciclo_tipo &&
      dia.ciclo_valor === antes.ciclo_valor &&
      (dia.ciclo_ajuste_direccion ?? null) === (antes.ciclo_ajuste_direccion ?? null)
    return igual ? null : { tipo: 'siempre', ...dia }
  }
  if (
    !eleccion.opcion ||
    eleccion.opcion === 'el_que_mas_paga' ||
    eleccion.opcion === inicial.opcion
  ) {
    return null
  }
  return { tipo: 'cobro', id: eleccion.opcion }
}

export function clasificarErrorCargaCobros(err: unknown): 'viejo' | 'error' {
  const status = (err as { response?: { status?: number } })?.response?.status
  return status === 404 ? 'viejo' : 'error'
}

export function resumenCortoBorrador(
  borrador: BorradorCobro,
  opciones: OpcionesCobros = OPCIONES_COBROS_DEFECTO,
): string {
  const formaLabel =
    opciones.formas.find((f) => f.valor === borrador.forma)?.texto ?? 'Cobro'

  if (borrador.forma === 'mes') {
    if (borrador.subModoMes === 'fijo') {
      if (borrador.ajuste === 'mismo') return `El ${borrador.diaFijo} de cada mes`
      const lado = borrador.ajuste === 'anterior' ? 'anterior' : 'siguiente'
      return `El ${borrador.diaFijo} o el día hábil ${lado}`
    }
    if (borrador.subModoMes === 'habil') {
      const h = opciones.dias_habiles.find((d) => d.valor === borrador.diaHabil)
      return h?.texto ?? formaLabel
    }
    if (borrador.subModoMes === 'rango') {
      return `Entre el ${borrador.desdeDia} y el ${borrador.hastaDia}`
    }
    return formaLabel
  }
  if (borrador.forma === 'quincena') {
    if (!borrador.quincenaNoSe && borrador.desdeDia && borrador.hastaDia) {
      return `El ${borrador.desdeDia} y el ${borrador.hastaDia}`
    }
    return formaLabel
  }
  if (borrador.forma === 'semana') {
    if (borrador.diaSemana !== null) {
      const d = opciones.dias_semana.find((x) => x.valor === String(borrador.diaSemana))
      if (!d) return formaLabel
      const dia = d.texto.toLowerCase()
      return `Todos los ${dia.endsWith('s') ? dia : `${dia}s`}`
    }
    return formaLabel
  }
  return formaLabel
}

export function crearGuardaUnica(): GuardaUnica {
  let enCurso = false
  return {
    ocupado: () => enCurso,
    correr: async <T>(fn: () => Promise<T>): Promise<T | undefined> => {
      if (enCurso) return undefined
      enCurso = true
      try {
        return await fn()
      } finally {
        enCurso = false
      }
    },
  }
}
