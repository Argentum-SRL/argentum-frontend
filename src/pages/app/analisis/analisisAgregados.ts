import type {
  AnalisisQueryParams,
  ComparativaCiclosResponse,
} from '@/services/analisis.service'
import type { VistaActivaAnalisis } from './filtrosAnalisis'
import type {
  ContextoDescarga,
  PedidoDescarga,
  PedidoDescargaParams,
} from './descargaAnalisis'

/**
 * Devuelve los parámetros para pedir el resumen según la vista activa.
 * Envía `pesos_de_hoy: true` únicamente en Evolución cuando está activado.
 */
export function paramsResumenVista(
  base: AnalisisQueryParams,
  vista: VistaActivaAnalisis,
  pesosDeHoy: boolean
): AnalisisQueryParams {
  const limpio: AnalisisQueryParams = { ...base }
  delete limpio.pesos_de_hoy

  if (vista === 'evolucion' && pesosDeHoy) {
    return {
      ...limpio,
      pesos_de_hoy: true,
    }
  }
  return limpio
}

/**
 * Determina si corresponde mostrar el atajo "Contra el año pasado" en Comparar.
 */
export function mostrarAtajoAnioPasado(
  data: Pick<ComparativaCiclosResponse, 'ciclo_anio_pasado'> | null | undefined,
  cicloB?: string | null
): boolean {
  return Boolean(data?.ciclo_anio_pasado) && data?.ciclo_anio_pasado !== cicloB
}

/**
 * Arma el pedido de descarga para las pestañas estándar de Análisis.
 */
export function armarPedidoPestana(
  tab: ContextoDescarga['tab'],
  base: PedidoDescargaParams,
  contexto: ContextoDescarga,
  cicloA: string | null | undefined,
  cicloB: string | null | undefined,
  meses: number
): PedidoDescarga | null {
  if (tab === 'evolucion') {
    const p: PedidoDescargaParams = {
      ...base,
      ...(contexto.pesosDeHoy ? { pesos_de_hoy: true } : {}),
    }
    return {
      tipo: 'tab',
      titulo: 'Análisis - Evolución',
      bloques: ['kpis', 'evolucion_ciclos'],
      params: p,
      filtros: p,
    }
  }
  if (tab === 'categorias') {
    if (contexto.agruparPor === 'comercio') {
      return {
        tipo: 'tab',
        titulo: 'Análisis - Comercios',
        bloques: ['kpis', 'desglose_comercios'],
        params: base,
        filtros: base,
      }
    }
    return {
      tipo: 'tab',
      titulo: 'Análisis - Categorías',
      bloques: ['kpis', 'desglose_categorias'],
      params: base,
      filtros: base,
    }
  }
  if (tab === 'comparar' || tab === 'comparativa') {
    const p: PedidoDescargaParams = {
      ...base,
      ...(cicloA ? { ciclo_a: cicloA } : {}),
      ...(cicloB ? { ciclo_b: cicloB } : {}),
      ...(contexto.pesosDeHoy ? { pesos_de_hoy: true } : {}),
    }
    return {
      tipo: 'tab',
      titulo: 'Análisis - Comparar',
      bloques: ['comparativa_ciclos'],
      params: p,
      filtros: p,
    }
  }
  if (tab === 'proyeccion') {
    const p: PedidoDescargaParams = {
      ...base,
      meses: meses === 12 ? 12 : 6,
    }
    return {
      tipo: 'tab',
      titulo: 'Análisis - Proyección',
      bloques: ['proyeccion_cuotas'],
      params: p,
      filtros: p,
    }
  }
  return null
}
