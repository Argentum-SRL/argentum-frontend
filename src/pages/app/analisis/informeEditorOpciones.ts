import {
  LayoutDashboard,
  TrendingUp,
  ChartPie,
  Transfer,
  CreditCard,
  type LucideIcon,
} from '@/components/ui/icons'
import type { SegmentedControlOption } from '@/components/ui/SegmentedControl'
import type {
  BloqueInformeConfig,
  ConfiguracionInforme,
  MonedaModoAnalisis,
  NaturalezaGastoFiltro,
  TipoBloqueInforme,
} from '@/services/analisis.service'

export interface BloqueCatalogoItem {
  tipo: TipoBloqueInforme
  titulo: string
  descripcion: string
  icon: LucideIcon
}

export const CATALOGO_BLOQUES: BloqueCatalogoItem[] = [
  {
    tipo: 'kpis',
    titulo: 'Números principales',
    descripcion: 'Balance, ingresos y egresos consolidados',
    icon: LayoutDashboard,
  },
  {
    tipo: 'evolucion_ciclos',
    titulo: 'Evolución Ciclo a Ciclo',
    descripcion: 'Histórico ciclo a ciclo comparativo',
    icon: TrendingUp,
  },
  {
    tipo: 'desglose_categorias',
    titulo: 'Desglose por Categorías',
    descripcion: 'Distribución por rubros y categorías',
    icon: ChartPie,
  },
  {
    tipo: 'comparativa_ciclos',
    titulo: 'Comparar dos ciclos',
    descripcion: 'Variaciones rubro por rubro',
    icon: Transfer,
  },
  {
    tipo: 'proyeccion_cuotas',
    titulo: 'Proyección de Tarjetas y Cuotas',
    descripcion: 'Compromisos futuros y vencimientos',
    icon: CreditCard,
  },
]

export const OPCIONES_MONEDA: Array<{
  value: MonedaModoAnalisis
  label: string
}> = [
  { value: 'solo_ars', label: 'Pesos' },
  { value: 'solo_usd', label: 'Dólares' },
  { value: 'consolidado_ars', label: 'Todo en pesos' },
  { value: 'consolidado_usd', label: 'Todo en dólares' },
]

export const OPCIONES_CICLOS_DESKTOP: SegmentedControlOption<string>[] = [
  { value: '1', label: 'Ciclo actual' },
  { value: '3', label: '3 ciclos' },
  { value: '6', label: '6 ciclos' },
  { value: '12', label: '12 ciclos' },
]

export const OPCIONES_CICLOS_MOBILE: SegmentedControlOption<string>[] = [
  { value: '1', label: 'Actual' },
  { value: '3', label: '3C' },
  { value: '6', label: '6C' },
  { value: '12', label: '12C' },
]

export const OPCIONES_NATURALEZA: Array<{
  value: NaturalezaGastoFiltro
  label: string
}> = [
  { value: 'todos', label: 'Todos' },
  { value: 'variables', label: 'Día a día' },
  { value: 'fijos', label: 'Fijos' },
  { value: 'cuotas', label: 'Cuotas' },
]

export const BLOQUES_POR_DEFECTO: TipoBloqueInforme[] = [
  'kpis',
  'evolucion_ciclos',
  'desglose_categorias',
  'comparativa_ciclos',
]

export function validarPasoDetallesInforme(
  nombre: string,
  descripcion = ''
): Record<string, string> {
  const err: Record<string, string> = {}
  const limpio = nombre.trim()
  if (!limpio) err.nombre = 'Ingresá un nombre para el informe.'
  else if (limpio.length > 120) err.nombre = 'El nombre no puede tener más de 120 caracteres.'
  if (descripcion.trim().length > 300) {
    err.descripcion = 'La descripción no puede tener más de 300 caracteres.'
  }
  return err
}

export function validarInformeCampos(
  nombre: string,
  bloques: TipoBloqueInforme[],
  descripcion = ''
): Record<string, string> {
  const err = validarPasoDetallesInforme(nombre, descripcion)
  if (bloques.length === 0) err.bloques = 'Elegí al menos un bloque para el informe.'
  return err
}

export function armarConfigInforme(
  moneda: MonedaModoAnalisis,
  ciclos: number,
  naturaleza: NaturalezaGastoFiltro,
  bloques: TipoBloqueInforme[]
): ConfiguracionInforme {
  const bloquesConfig: BloqueInformeConfig[] = bloques.map((t, idx) => {
    const meta = CATALOGO_BLOQUES.find((c) => c.tipo === t)
    return { id: `bloque-${idx}-${t}`, tipo: t, titulo: meta?.titulo ?? t }
  })
  return { moneda_modo: moneda, ciclos, naturaleza, bloques: bloquesConfig }
}
