import { useState, useEffect, useLayoutEffect, useCallback, memo, useMemo, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { 
  ArrowUpDown, 
  ChevronRight,
  ChevronUp,
  MoreHorizontal,
  CheckCircle,
  AlertCircle,
  PieChart as PieChartIcon,
  ArrowLeft,
  MessageSquare,
} from '@/components/ui/icons'
import { BadgePercent } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useViewport } from '@/hooks/useViewport'
import { registerSystemBarSurface } from '@/utils/systemTheme'
import { sileo } from 'sileo'
import { useNotificaciones } from '@/hooks/useNotificaciones'
import { useModal } from '@/hooks/useModal'
import { triggerBienvenidaFinancieraOnce, resetBienvenidaTriggerState } from '@/utils/bienvenidaFinancieraManager'
import { dashboardService } from '@/services/dashboard.service'
import categoriaService from '@/services/categoria.service'
import type {
  DashboardResumen,
  CategoriaGastoItem,
  Billetera,
  SubcategoriaGasto,
  FinDeMesResponse,
  Frescura,
} from '@/types'
import FinDeMesCard from '@/components/dashboard/FinDeMesCard/FinDeMesCard'
import ConsejoCard from '@/components/dashboard/ConsejoCard/ConsejoCard'
import { debeMostrarLineaSaldo, debeMostrarTarjetaFinDeMes } from '@/utils/finDeMes'
import { PerfilFinancieroCard } from '@/components/perfil/PerfilFinancieroCard'
import { BalanceCard } from '@/components/dashboard/BalanceCard'
import { formatMonto, formatFechaCorta } from '@/utils/format'
import { getErrorMessage } from '@/utils/errorMessages'
import { sortBilleteras } from '@/lib/utils/billeteras.utils'
import { SubcategoriaIcon } from '@/components/ui/SubcategoriaIcon'
import { CategoriaIcon } from '@/components/ui/CategoriaIcon'
import MovimientoAvatar from '@/components/ui/MovimientoAvatar'
import MovimientoIconos from '@/components/transacciones/MovimientoIconos'
import { EmptyState, WidgetErrorBoundary, BalanceCardSkeleton, DashboardListSkeleton, Button, ButtonLink, IconButton } from '@/components/ui'
import AvisosConfianza from '@/components/dashboard/AvisosConfianza/AvisosConfianza'

function formatDDMM(fechaIso?: string | null): string {
  if (!fechaIso) return ''
  const clean = fechaIso.split('T')[0]
  const parts = clean.split('-')
  if (parts.length < 3) return fechaIso
  return `${parts[2]}/${parts[1]}`
}

import MobileGreeting from './MobileGreeting'
import FacturaPanel from '@/components/facturas/FacturaPanel'
import facturaStyles from '@/components/facturas/FacturaPanel.module.css'
import styles from './DashboardPage.module.css'
import { useTituloPagina } from '@/hooks/useTituloPagina'

// ── Formatter ────────────────────────────────────────────────────────────

const fmt = (n: number, moneda: 'ARS' | 'USD' = 'ARS') => {
  return formatMonto(n, moneda)
}

// ── Components ───────────────────────────────────────────────────────────

const PHRASES = [
  "Mantenete al tanto de tus tareas, monitoreá el progreso y seguí tu estado.",
  "Gestioná tu dinero de forma inteligente y alcanzá tus metas.",
  "Revisá tus últimos movimientos y proyectá tu balance mensual.",
  "Simplificá tus finanzas y tomá mejores decisiones todos los días.",
  "Llevá el control de tus consumos y optimizá tus pagos."
]

const Greeting = memo(({ nombre }: { nombre: string | null }) => {
  const greeting = useMemo(() => {
    const hour = new Date().getHours()
    if (hour >= 6 && hour < 12) return 'Buenos días'
    if (hour >= 12 && hour < 20) return 'Buenas tardes'
    return 'Buenas noches'
  }, [])

  const [phrase] = useState(() => {
    return PHRASES[Math.floor(Math.random() * PHRASES.length)]
  })

  return (
    <div className={styles.headerLeft}>
      <h1 className={styles.greeting}>
        {greeting}{nombre ? `, ${nombre}` : ''}
      </h1>
      <p className={styles.subtitle}>{phrase}</p>
    </div>
  )
})
Greeting.displayName = 'Greeting'

// Cache de colores por ID provistos por la API (Decisión 15.g)
const API_CATEGORY_COLORS: Record<string, string> = {}
categoriaService.getCategorias().then(cats => {
  for (const c of cats) {
    if (c.id && c.color) {
      API_CATEGORY_COLORS[c.id] = c.color
    }
  }
}).catch(() => {})

const COLORES_CATEGORIA: Record<string, string> = {
  'Alimentación':             '#F97316',
  'Gastronomía':              '#F59E0B',
  'Transporte':               '#0284C7',
  'Vivienda':                 '#EAB308',
  'Hogar':                    '#8B5CF6',
  'Salud':                    '#10B981',
  'Cuidado personal':         '#C026D3',
  'Ocio':                     '#EC4899',
  'Educación':                '#DC2626',
  'Indumentaria':             '#7C3AED',
  'Tecnología':               '#6366F1',
  'Impuestos':                '#78716C',
  'Banco':                    '#64748B',
  'Otros':                    '#6B7280',
  'Ahorro':                   '#2563EB',
  'Trabajo':                  '#16A34A',
  'Jubilación y AUH':         '#65A30D',
  'Inversiones':              '#2563EB',
  // Fallbacks de nombres anteriores
  'Recreativo':               '#EC4899',
  'Comunicación':             '#6366F1',
  'Equipamiento del hogar':   '#8B5CF6',
  'Servicios':                '#EAB308',
  'Restaurante':              '#F59E0B',
  'Restaurantes y delivery':  '#F59E0B',
  'Entretenimiento':          '#EC4899',
}

const DEFAULT_COLOR = '#8A95A8'

const CategoriasChart = memo(({
  data,
  totalServidor,
  restoServidor,
  showPercent,
  moneda = 'ARS',
  onSelectCategory,
}: {
  data: CategoriaGastoItem[]
  totalServidor?: number
  restoServidor?: { cantidad: number; monto: number; porcentaje: number } | null
  showPercent: boolean
  moneda?: 'ARS' | 'USD'
  onSelectCategory: (id: string, nombre: string) => void
}) => {
  const [showAll, setShowAll] = useState(false)

  const activeCategories = useMemo(() => {
    return data
      .filter(c => c.monto > 0)
      .sort((a, b) => b.monto - a.monto)
  }, [data])

  const total = Number(totalServidor ?? 0)

  const chartData = useMemo(() => {
    if (showAll || activeCategories.length <= 6) {
      return activeCategories
    }
    return activeCategories.slice(0, 5)
  }, [activeCategories, showAll])

  const remainingData = useMemo(() => {
    if (showAll || !restoServidor) return null
    return {
      count: restoServidor.cantidad,
      sum: Number(restoServidor.monto),
      pct: restoServidor.porcentaje,
    }
  }, [showAll, restoServidor])

  if (!activeCategories || activeCategories.length === 0) {
    return (
      <div className={styles.dashboardEmptyState}>
        <div className={styles.dashboardEmptyIconWrap}>
          <PieChartIcon size={24} strokeWidth={1.75} />
        </div>
        <h4 className={styles.dashboardEmptyTitle}>Sin gastos por ahora</h4>
      </div>
    )
  }

  const maxVal = Math.max(...activeCategories.map(entry => Number(entry.monto)), 0)

  const dynamicCSS = activeCategories.map((entry) => {
    const val = Number(entry.monto)
    const fillPct = maxVal > 0 ? Math.max(0, Math.min(100, (val / maxVal) * 100)) : 0
    const color = (entry.categoria_id && API_CATEGORY_COLORS[entry.categoria_id]) || COLORES_CATEGORIA[entry.categoria_nombre] || DEFAULT_COLOR
    const classPrefix = moneda === 'ARS' ? 'bar-fill-ars' : 'bar-fill-usd'
    const safeCatId = (entry.categoria_id || entry.categoria_nombre).replace(/[^a-zA-Z0-9_-]/g, '')
    return `.${classPrefix}-${safeCatId}{width:${fillPct.toFixed(2)}%;background:${color}}`
  }).join('')

  return (
    <div className={styles.barChartWrap}>
      <style>{dynamicCSS}</style>
      {chartData.map((entry) => {
        const val = entry.monto
        const pct = total > 0 ? Math.max(0, Math.min(100, Math.round((val / total) * 100))) : 0
        const safeCatId = (entry.categoria_id || entry.categoria_nombre).replace(/[^a-zA-Z0-9_-]/g, '')
        const fillClass = moneda === 'ARS' ? `bar-fill-ars-${safeCatId}` : `bar-fill-usd-${safeCatId}`
        const canDrillDown = Boolean(entry.categoria_id)

        return (
          <div
            key={entry.categoria_id || entry.categoria_nombre}
            className={`${styles.barItem} ${canDrillDown ? styles.clickable : ''}`}
            role={canDrillDown ? 'button' : 'presentation'}
            tabIndex={canDrillDown ? 0 : -1}
            onClick={() => {
              if (canDrillDown && entry.categoria_id) {
                onSelectCategory(entry.categoria_id, entry.categoria_nombre)
              }
            }}
            onKeyDown={(e) => {
              if (
                canDrillDown &&
                entry.categoria_id &&
                (e.key === 'Enter' || e.key === ' ')
              ) {
                e.preventDefault()
                onSelectCategory(entry.categoria_id, entry.categoria_nombre)
              }
            }}
          >
            <div className={styles.barIconWrap}>
              <CategoriaIcon nombre={entry.categoria_nombre} size={28} />
            </div>
            <div className={styles.barContent}>
              <div className={styles.barHeader}>
                <div className={styles.barTitleGroup}>
                  <span className={styles.barName}>{entry.categoria_nombre}</span>
                </div>
                <span className={styles.barAmount}>
                  {showPercent ? `${pct}%` : fmt(val, moneda)}
                </span>
              </div>
              <div className={styles.barTrack}>
                <div className={`${styles.barFill} ${fillClass}`} />
              </div>
            </div>
          </div>
        )
      })}

      {remainingData && (
        <button
          type="button"
          className={styles.barItemMore}
          onClick={() => setShowAll(true)}
          title="Ver todas las categorías"
        >
          <div className={styles.barItemMoreLeft}>
            <MoreHorizontal size={16} />
            <span>+ {remainingData.count} {remainingData.count === 1 ? 'categoría más' : 'categorías más'}</span>
          </div>
          <span className={styles.barItemMoreAmount}>
            {showPercent ? `${remainingData.pct}%` : fmt(remainingData.sum, moneda)}
          </span>
        </button>
      )}

      {showAll && activeCategories.length > 6 && (
        <button
          type="button"
          className={styles.barCollapseBtn}
          onClick={() => setShowAll(false)}
        >
          <span>Mostrar menos</span>
          <ChevronUp size={14} />
        </button>
      )}
    </div>
  )
})
CategoriasChart.displayName = 'CategoriasChart'

const SubcategoriasChart = memo(({ 
  data, 
  showPercent, 
  parentCategoryName,
  parentCategoryId,
  moneda = 'ARS'
}: { 
  data: SubcategoriaGasto[], 
  showPercent: boolean,
  parentCategoryName: string,
  parentCategoryId?: string | null,
  moneda?: 'ARS' | 'USD'
}) => {
  const [showAll, setShowAll] = useState(false)

  const activeSubcats = useMemo(() => {
    return data
      .filter(c => moneda === 'ARS' ? c.gasto_actual_ciclo.ars > 0 : c.gasto_actual_ciclo.usd > 0)
      .sort((a, b) => {
        const aVal = moneda === 'ARS' ? a.gasto_actual_ciclo.ars : a.gasto_actual_ciclo.usd
        const bVal = moneda === 'ARS' ? b.gasto_actual_ciclo.ars : b.gasto_actual_ciclo.usd
        return bVal - aVal
      })
  }, [data, moneda])

  const getVal = useCallback((entry: SubcategoriaGasto) => moneda === 'ARS' ? entry.gasto_actual_ciclo.ars : entry.gasto_actual_ciclo.usd, [moneda])
  const total = useMemo(() => activeSubcats.reduce((acc, curr) => acc + getVal(curr), 0), [activeSubcats, getVal])

  const chartData = useMemo(() => {
    if (showAll || activeSubcats.length <= 6) {
      return activeSubcats
    }
    return activeSubcats.slice(0, 5)
  }, [activeSubcats, showAll])

  const remainingData = useMemo(() => {
    if (showAll || activeSubcats.length <= 6) return null
    const remaining = activeSubcats.slice(5)
    const sum = remaining.reduce((acc, curr) => acc + getVal(curr), 0)
    const pct = total > 0 ? Math.round((sum / total) * 100) : 0
    return { count: remaining.length, sum, pct }
  }, [activeSubcats, showAll, total, getVal])

  if (activeSubcats.length === 0) {
    return (
      <div className={styles.dashboardEmptyState}>
        <div className={styles.dashboardEmptyIconWrap}>
          <PieChartIcon size={24} strokeWidth={1.75} />
        </div>
        <h4 className={styles.dashboardEmptyTitle}>Sin gastos en subcategorías</h4>
      </div>
    )
  }

  const maxVal = getVal(activeSubcats[0]) || 0
  const parentColor = (parentCategoryId && API_CATEGORY_COLORS[parentCategoryId]) || COLORES_CATEGORIA[parentCategoryName] || DEFAULT_COLOR
  const fillPrefix = moneda === 'ARS' ? 'subbar-fill-ars' : 'subbar-fill-usd'

  const dynamicCSS = activeSubcats.map((entry) => {
    const val = getVal(entry)
    const fillPct = maxVal > 0 ? Math.max(0, Math.min(100, (val / maxVal) * 100)) : 0
    const safeSubId = (entry.subcategoria_id || entry.subcategoria_nombre).replace(/[^a-zA-Z0-9_-]/g, '')
    return `.${fillPrefix}-${safeSubId}{width:${fillPct.toFixed(2)}%;background:${parentColor}}`
  }).join('')

  return (
    <div className={styles.barChartWrap}>
      <style>{dynamicCSS}</style>
      {chartData.map((entry) => {
        const val = getVal(entry)
        const pct = total > 0 ? Math.max(0, Math.min(100, Math.round((val / total) * 100))) : 0
        const safeSubId = (entry.subcategoria_id || entry.subcategoria_nombre).replace(/[^a-zA-Z0-9_-]/g, '')

        return (
          <div key={entry.subcategoria_id} className={styles.barItem}>
            <div className={styles.barIconWrap}>
              <SubcategoriaIcon 
                nombre={entry.subcategoria_nombre === 'Otros' || entry.subcategoria_nombre === 'General' ? null : entry.subcategoria_nombre} 
                parentCategory={parentCategoryName} 
                size={28} 
              />
            </div>
            <div className={styles.barContent}>
              <div className={styles.barHeader}>
                <span className={styles.barName}>{entry.subcategoria_nombre}</span>
                <span className={styles.barAmount}>
                  {showPercent ? `${pct}%` : fmt(val, moneda)}
                </span>
              </div>
              <div className={styles.barTrack}>
                <div className={`${styles.barFill} ${fillPrefix}-${safeSubId}`} />
              </div>
            </div>
          </div>
        )
      })}

      {remainingData && (
        <button
          type="button"
          className={styles.barItemMore}
          onClick={() => setShowAll(true)}
          title="Ver todas las subcategorías"
        >
          <div className={styles.barItemMoreLeft}>
            <MoreHorizontal size={16} />
            <span>+ {remainingData.count} {remainingData.count === 1 ? 'subcategoría más' : 'subcategorías más'}</span>
          </div>
          <span className={styles.barItemMoreAmount}>
            {showPercent ? `${remainingData.pct}%` : fmt(remainingData.sum, moneda)}
          </span>
        </button>
      )}

      {showAll && activeSubcats.length > 6 && (
        <button
          type="button"
          className={styles.barCollapseBtn}
          onClick={() => setShowAll(false)}
        >
          <span>Mostrar menos</span>
          <ChevronUp size={14} />
        </button>
      )}
    </div>
  )
})
SubcategoriasChart.displayName = 'SubcategoriasChart'


const AppleCalendarIcon = memo(({ dateStr }: { dateStr: string }) => {
  const parts = dateStr.split('-')
  let date = new Date()
  if (parts.length === 3) {
    date = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]))
  }

  const month = date.toLocaleString('es-AR', { month: 'short' }).toUpperCase().replace('.', '')
  const day = date.getDate()

  return (
    <div className={styles.appleCalendar}>
      <div className={styles.appleCalendarMonth}>{month}</div>
      <div className={styles.appleCalendarDay}>{day}</div>
    </div>
  )
})
AppleCalendarIcon.displayName = 'AppleCalendarIcon'

// ── Main Page ────────────────────────────────────────────────────────────

export default function DashboardPage() {
  useTituloPagina('Inicio')
  const { usuario } = useAuth()
  const { esCelular } = useViewport()
  const { lastDataUpdate } = useNotificaciones()
  const navigate = useNavigate()
  const mobileHeroRef = useRef<HTMLElement | null>(null)
  const [heroScrolledPast, setHeroScrolledPast] = useState(false)
  const [data, setData] = useState<DashboardResumen | null>(null)
  const [billeteras, setBilleteras] = useState<Billetera[]>([])
  const [billeterasSeleccionadas, setBilleterasSeleccionadas] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('argentum_dashboard_billeteras')
      const parsed = saved ? JSON.parse(saved) : []
      return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []
    } catch {
      return []
    }
  })
  const [moneda, setMoneda] = useState<'ARS' | 'USD'>(() => {
    return (localStorage.getItem('argentum_dashboard_moneda') as 'ARS' | 'USD') || 'ARS'
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const customRange = null
  const [finDeMes, setFinDeMes] = useState<FinDeMesResponse | null>(null)
  const { open } = useModal()

  // Trigger de primera vez para el modal explicativo si la proyección lo indica
  useEffect(() => {
    if (finDeMes?.mostrar_modal_bienvenida) {
      triggerBienvenidaFinancieraOnce(open, 'proyeccion')
    }
  }, [finDeMes?.mostrar_modal_bienvenida, open])

  const mostrarColumnaProyeccion = debeMostrarTarjetaFinDeMes(moneda, customRange, finDeMes)
  const [showChartPercent, setShowChartPercent] = useState(false)
  const [selectedCategoria, setSelectedCategoria] = useState<{ id: string; nombre: string } | null>(null)
  const [subcategoriasData, setSubcategoriasData] = useState<SubcategoriaGasto[]>([])
  const [loadingSubcategorias, setLoadingSubcategorias] = useState(false)
  const [isAccountsOpen, setIsAccountsOpen] = useState(false)
  const [isCompromisosOpen, setIsCompromisosOpen] = useState(false)
  const [selectedFacturaId, setSelectedFacturaId] = useState<string | null>(null)
  const [isFacturaPanelOpen, setIsFacturaPanelOpen] = useState(false)

  const handleToggleAccounts = useCallback(() => {
    setIsAccountsOpen(prev => {
      const next = !prev
      if (next) setIsCompromisosOpen(false)
      return next
    })
  }, [])

  const handleToggleCompromisos = useCallback(() => {
    setIsCompromisosOpen(prev => {
      const next = !prev
      if (next) setIsAccountsOpen(false)
      return next
    })
  }, [])

  const handleCloseDropdowns = useCallback(() => {
    setIsAccountsOpen(false)
    setIsCompromisosOpen(false)
  }, [])

  // Resetear filtros y datos si el usuario autenticado cambia
  const prevUserIdRef = useRef<string | null>(usuario?.id ?? null)
  useEffect(() => {
    if (usuario?.id && prevUserIdRef.current && prevUserIdRef.current !== usuario.id) {
      setBilleterasSeleccionadas([])
      setSelectedCategoria(null)
      setSubcategoriasData([])
      setData(null)
      setFinDeMes(null)
      resetBienvenidaTriggerState()
    }
    prevUserIdRef.current = usuario?.id ?? null
  }, [usuario?.id])

  const [showBalance, setShowBalance] = useState(() => {
    return localStorage.getItem('argentum_hide_balance') !== 'true'
  })

  const [bannerDismissed, setBannerDismissed] = useState(() => {
    return sessionStorage.getItem('argentum_dismiss_whatsapp_banner') === 'true'
  })

  const handleDismissBanner = useCallback(() => {
    sessionStorage.setItem('argentum_dismiss_whatsapp_banner', 'true')
    setBannerDismissed(true)
  }, [])

  const handleTogglePrivacy = useCallback(() => {
    setShowBalance(prev => {
      const next = !prev
      localStorage.setItem('argentum_hide_balance', next ? 'false' : 'true')
      return next
    })
  }, [])

  // Determinar si entre las billeteras relevantes existe al menos una en USD
  const tieneBilleterasUsd = useMemo(() => {
    const relevantes = billeterasSeleccionadas.length === 0
      ? billeteras.filter(b => b.estado === 'activa')
      : billeteras.filter(b => billeterasSeleccionadas.includes(b.id))
    return relevantes.some(b => b.moneda === 'USD')
  }, [billeteras, billeterasSeleccionadas])

  // Si el switch se oculta y la moneda estaba en USD, forzar a ARS durante el render
  if (!tieneBilleterasUsd && moneda === 'USD') {
    setMoneda('ARS')
    localStorage.setItem('argentum_dashboard_moneda', 'ARS')
  }

  const billeterasActivas = useMemo(() => {
    return sortBilleteras(
      billeteras.filter(b => b.estado === 'activa' && b.moneda === moneda),
      moneda
    )
  }, [billeteras, moneda])

  const fetchData = useCallback(async (signal?: AbortSignal) => {
    setError(false)
    setLoading(true)
    try {
      const res = await dashboardService.getResumenCompleto(undefined, undefined, billeterasSeleccionadas, signal)
      if (signal?.aborted) return
      setData({ ...res.resumen, frescura: (res as { frescura?: Frescura | null }).frescura ?? null })
      setBilleteras(res.billeteras)

      // Sanitizar billeteras seleccionadas para que no queden IDs ajenos
      if (billeterasSeleccionadas.length > 0) {
        const validIds = new Set(res.billeteras.map(b => b.id))
        const sanitized = billeterasSeleccionadas.filter(id => validIds.has(id))
        if (sanitized.length !== billeterasSeleccionadas.length) {
          setBilleterasSeleccionadas(sanitized)
          localStorage.setItem('argentum_dashboard_billeteras', JSON.stringify(sanitized))
        }
      }
    } catch (err) {
      if (err instanceof Error && (err.name === 'AbortError' || err.name === 'CanceledError')) {
        return
      }
      // Si falló por billeteras inválidas heredadas, resetear y reintentar sin filtro
      const axiosErr = err as { response?: { status?: number; data?: { detail?: string } } }
      if (axiosErr.response?.status === 400 && billeterasSeleccionadas.length > 0) {
        setBilleterasSeleccionadas([])
        localStorage.removeItem('argentum_dashboard_billeteras')
        try {
          const retryRes = await dashboardService.getResumenCompleto(undefined, undefined, [], signal)
          if (signal?.aborted) return
          setData({ ...retryRes.resumen, frescura: (retryRes as { frescura?: Frescura | null }).frescura ?? null })
          setBilleteras(retryRes.billeteras)
          return
        } catch {
          // Continuar al manejo normal de error
        }
      }
      console.error('Error loading dashboard:', err)
      setError(true)
      sileo.error({
        title: getErrorMessage(err, 'No se pudieron cargar los datos. Probá de nuevo.'),
      })
    } finally {
      if (!signal?.aborted) {
        setLoading(false)
      }
    }
  }, [billeterasSeleccionadas])

  const handleToggleBilletera = useCallback((id: string | null) => {
    const next = id === null
      ? []
      : billeterasSeleccionadas.includes(id)
        ? billeterasSeleccionadas.filter(item => item !== id)
        : [...billeterasSeleccionadas, id]
    setBilleterasSeleccionadas(next)
    localStorage.setItem('argentum_dashboard_billeteras', JSON.stringify(next))
  }, [billeterasSeleccionadas])

  const handleToggleMoneda = useCallback((m: 'ARS' | 'USD') => {
    setMoneda(m)
    localStorage.setItem('argentum_dashboard_moneda', m)
    // Descartar billeteras seleccionadas que no pertenezcan a la nueva moneda
    setBilleterasSeleccionadas(prev => {
      const valid = prev.filter(id => {
        const b = billeteras.find(w => w.id === id)
        return b && b.moneda === m
      })
      localStorage.setItem('argentum_dashboard_billeteras', JSON.stringify(valid))
      return valid
    })
    // Reset category drill-down when switching currency
    setSelectedCategoria(null)
    setSubcategoriasData([])
  }, [billeteras])

  const fetchFinDeMes = useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await dashboardService.getFinDeMes(signal)
      if (signal?.aborted) return
      setFinDeMes(res)
    } catch (err) {
      if (err instanceof Error && (err.name === 'AbortError' || err.name === 'CanceledError')) {
        return
      }
      console.error('Error loading fin de mes:', err)
      sileo.error({
        title: getErrorMessage(err, 'No se pudieron cargar los datos. Probá de nuevo.'),
      })
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    const load = async () => {
      await Promise.resolve()
      if (controller.signal.aborted) return

      void fetchData(controller.signal)
      if (!customRange) {
        void fetchFinDeMes(controller.signal)
      }
    }

    void load()

    return () => {
      controller.abort()
    }
  }, [fetchData, fetchFinDeMes, customRange])

  // Auto-refresco en vivo ante eventos SSE de actualización de datos
  useEffect(() => {
    if (lastDataUpdate?.entidad === 'transacciones' || lastDataUpdate?.entidad === 'billeteras') {
      const controller = new AbortController()
      const tid = setTimeout(() => {
        void fetchData(controller.signal)
        if (!customRange) {
          void fetchFinDeMes(controller.signal)
        }
      }, 0)
      return () => {
        clearTimeout(tid)
        controller.abort()
      }
    }
  }, [lastDataUpdate?.timestamp, lastDataUpdate?.entidad, fetchData, fetchFinDeMes, customRange])

  useEffect(() => {
    if (!selectedCategoria) {
      return
    }

    const controller = new AbortController()
    const fetchSubcategorias = async () => {
      setLoadingSubcategorias(true)
      try {
        const data = await dashboardService.getSubcategoriasGasto(
          selectedCategoria.id, 
          billeterasSeleccionadas, 
          controller.signal
        )
        setSubcategoriasData(data)
      } catch (err) {
        if (err instanceof Error && (err.name === 'AbortError' || err.name === 'CanceledError')) {
          return
        }
        console.error('Error fetching subcategories:', err)
        sileo.error({ title: 'No se pudo cargar el detalle de subcategorías. Probá de nuevo.' })
      } finally {
        setLoadingSubcategorias(false)
      }
    }

    void fetchSubcategorias()

    return () => {
      controller.abort()
    }
  }, [selectedCategoria, billeterasSeleccionadas])

  const handleRetry = useCallback(() => {
    setLoading(true)
    fetchData()
  }, [fetchData])

  // Observa cuándo el hero móvil sale por debajo de la franja superior para conmutar
  // limpiamente el difuminado y las barras del sistema entre 'dashboardHero' y 'app' (--page).
  useEffect(() => {
    if (!esCelular || error) return
    const heroEl = mobileHeroRef.current
    if (!heroEl || typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (!entry) return
        setHeroScrolledPast(!entry.isIntersecting && entry.boundingClientRect.bottom <= 56)
      },
      {
        root: null,
        rootMargin: '-56px 0px 0px 0px',
        threshold: 0,
      },
    )

    observer.observe(heroEl)
    return () => observer.disconnect()
  }, [esCelular, error])

  const heroScrolled = esCelular && !error && heroScrolledPast
  const heroSystemBarActive = esCelular && !error && !heroScrolledPast

  useLayoutEffect(() => {
    if (!heroSystemBarActive) return
    return registerSystemBarSurface('dashboardHero')
  }, [heroSystemBarActive])

  const monedaKey = moneda === 'ARS' ? 'ars' : 'usd'
  const saldoInfo = data?.saldo_disponible?.[monedaKey]
  const saldoTotal = saldoInfo ? Number(saldoInfo.saldo_total) : (moneda === 'ARS' ? (data?.disponible_real.ars.saldo_billeteras ?? 0) : (data?.disponible_real.usd.saldo_billeteras ?? 0))
  const saldoDisponible = saldoInfo ? Number(saldoInfo.saldo_disponible) : (moneda === 'ARS' ? (data?.disponible_real.ars.disponible ?? 0) : (data?.disponible_real.usd.disponible ?? 0))
  const cuotasPendientes = saldoInfo ? Number(saldoInfo.cuotas_pendientes) : (moneda === 'ARS' ? (data?.disponible_real.ars.cuotas_proximo_ciclo ?? 0) : (data?.disponible_real.usd.cuotas_proximo_ciclo ?? 0))
  const suscripcionesPendientes = saldoInfo ? Number(saldoInfo.suscripciones_pendientes) : (moneda === 'ARS' ? (data?.disponible_real.ars.suscripciones_mensuales || 0) : (data?.disponible_real.usd.suscripciones_mensuales || 0))

  const compromisos = useMemo(() => {
    if (saldoInfo?.compromisos && Array.isArray(saldoInfo.compromisos)) {
      return saldoInfo.compromisos.map(c => ({
        id: c.id,
        nombre: c.nombre,
        monto: Number(c.monto) || 0,
        tipo: c.tipo,
        monto_usd: c.monto_usd != null ? Number(c.monto_usd) : undefined,
        cotizacion: c.cotizacion != null ? Number(c.cotizacion) : undefined,
        percepcion: c.percepcion != null ? Number(c.percepcion) : undefined,
      }))
    }

    const list: Array<{ id: string; nombre: string; monto: number; tipo: 'suscripcion' | 'cuota' | 'resumen_tarjeta' | 'factura' }> = []
    const pagosFiltrados = (data?.proximos_pagos ?? []).filter(p => p.moneda === moneda)

    for (const p of pagosFiltrados) {
      if (p.tipo === 'suscripcion' || p.tipo === 'cuota' || p.tipo === 'resumen_tarjeta' || p.tipo === 'factura') {
        list.push({
          id: p.id,
          nombre: p.nombre || (p.tipo === 'suscripcion' ? 'Suscripción' : 'Cuota'),
          monto: Number(p.monto) || 0,
          tipo: p.tipo,
        })
      }
    }

    if (list.length === 0) {
      if (suscripcionesPendientes > 0) {
        list.push({
          id: 'suscripciones-total',
          nombre: 'Suscripciones mensuales',
          monto: suscripcionesPendientes,
          tipo: 'suscripcion',
        })
      }
      if (cuotasPendientes > 0) {
        list.push({
          id: 'cuotas-total',
          nombre: 'Cuotas de tarjetas',
          monto: cuotasPendientes,
          tipo: 'cuota',
        })
      }
    }
    return list
  }, [saldoInfo, data?.proximos_pagos, moneda, suscripcionesPendientes, cuotasPendientes])

  if (error) {
    return (
      <div className={styles.root}>
        {esCelular ? (
          <MobileGreeting usuario={usuario} />
        ) : (
          <Greeting nombre={usuario?.nombre ?? null} />
        )}
        <div className={styles.errorState}>
          <AlertCircle size={48} color="var(--error)" />
          <p>No se pudo cargar tu resumen. Probá de nuevo.</p>
          <Button variant="secondary" size="sm" onClick={handleRetry}>Reintentar</Button>
        </div>
      </div>
    )
  }

  const isAnyTopRowExpanded = isAccountsOpen || isCompromisosOpen

  const balanceSection = (
    <WidgetErrorBoundary title="Saldo disponible">
      {loading ? (
        <BalanceCardSkeleton
          className={esCelular ? styles.mobileHeroBalanceSkeleton : styles.balanceCardSkeletonWrap}
        />
      ) : (
        data && (
          <BalanceCard
            className={esCelular ? styles.balanceCardInHero : styles.balanceCardTopRow}
            moneda={moneda}
            onToggleMoneda={handleToggleMoneda}
            tieneBilleterasUsd={tieneBilleterasUsd}
            billeterasActivas={billeterasActivas}
            billeterasSeleccionadas={billeterasSeleccionadas}
            onToggleBilletera={handleToggleBilletera}
            saldoTotal={saldoTotal}
            saldoDisponible={saldoDisponible}
            cuotasPendientes={cuotasPendientes}
            suscripcionesPendientes={suscripcionesPendientes}
            showBalance={showBalance}
            onTogglePrivacy={handleTogglePrivacy}
            ingresos={moneda === 'ARS' ? (data.balance?.ars?.ingresos ?? 0) : (data.balance?.usd?.ingresos ?? 0)}
            egresos={moneda === 'ARS' ? (data.balance?.ars?.egresos ?? 0) : (data.balance?.usd?.egresos ?? 0)}
            isAccountsOpen={isAccountsOpen}
            onToggleAccounts={handleToggleAccounts}
            isCompromisosOpen={isCompromisosOpen}
            onToggleCompromisos={handleToggleCompromisos}
            onCloseDropdowns={handleCloseDropdowns}
            compromisos={compromisos}
            totalCompromisos={saldoInfo ? Number(saldoInfo.total_compromisos) : 0}
            lineaSaldo={debeMostrarLineaSaldo(moneda, customRange, billeterasSeleccionadas.length) ? (finDeMes?.linea_saldo ?? null) : null}
          />
        )
      )}
    </WidgetErrorBoundary>
  )

  const bannersContent = (
    <>
      {!usuario?.telefono_verificado && !bannerDismissed && (
        <div className={`${styles.whatsappBanner} ${esCelular ? styles.whatsappBannerHero : ''}`}>
          <Link to="/auth/verificar-telefono" className={styles.whatsappBannerMainLink}>
            <div className={`${styles.whatsappBannerIconBox} ${esCelular ? styles.whatsappBannerIconBoxHero : ''}`}>
              <MessageSquare size={esCelular ? 14 : 16} className={styles.whatsappBannerIcon} />
            </div>
            <div className={styles.whatsappBannerText}>
              <div className={styles.whatsappBannerTitleRow}>
                <span className={styles.whatsappBannerTitle} title="Vinculá tu WhatsApp">Vinculá tu WhatsApp</span>
                <span className={styles.whatsappBannerBadge}>Nuevo</span>
              </div>
              <p className={styles.whatsappBannerSubtitle}>
                Registrá gastos al instante enviando audios o mensajes a tu asistente inteligente.
              </p>
            </div>
            <div className={styles.whatsappBannerActionMobile}>
              <span className={styles.whatsappBannerActionMobileText}>Vincular</span>
              <ChevronRight size={14} className={styles.whatsappBannerArrow} />
            </div>
          </Link>
          <div className={styles.whatsappBannerActionsDesktop}>
            <ButtonLink to="/auth/verificar-telefono" variant="primary" size="sm" shape="pill">
              Vincular ahora
            </ButtonLink>
          </div>
          <IconButton
            variant="close"
            size="sm"
            className={esCelular ? styles.whatsappBannerDismissHero : styles.whatsappBannerDismiss}
            onClick={handleDismissBanner}
            aria-label="Cerrar aviso"
            title="Cerrar aviso"
          />
        </div>
      )}

      <AvisosConfianza
        frescura={data?.frescura ?? null}
        onActualizado={() => { void fetchData() }}
        variant={esCelular ? 'hero' : 'default'}
      />
    </>
  )

  return (
    <div className={styles.root}>
      {esCelular ? (
        <>
          {/* Sello superior fijo edge-to-edge (iOS 18/26 Liquid Glass y Android, §16.7) */}
          <div
            className={`${styles.mobileHeroTopBlend} ${heroScrolled ? styles.mobileHeroTopBlendScrolled : ''}`}
            aria-hidden="true"
          />

          {/* Hero inmersivo móvil: nace en las barras del sistema y cierra al terminar saldo y avisos */}
          <section
            ref={mobileHeroRef}
            className={styles.mobileHero}
            aria-label="Resumen de cuenta"
          >
            <div className={styles.mobileHeroInner}>
              <MobileGreeting usuario={usuario} variant="hero" />

              <div className={styles.mobileHeroBalanceSlot}>
                {balanceSection}
              </div>

              <div className={styles.mobileHeroBanners}>
                {bannersContent}
              </div>
            </div>
          </section>
        </>
      ) : (
        <>
          {/* Header Desktop & Tablet */}
          <header className={styles.header}>
            <div className={styles.desktopGreeting}>
              <Greeting nombre={usuario?.nombre ?? null} />
            </div>
          </header>

          {/* ── Avisos y Banners Superiores (Desktop & Tablet) ──────────────────── */}
          <div className={styles.topBannersStack}>
            {bannersContent}
          </div>
        </>
      )}

      {/* ── Top Row (3 Cols en Desktop, 2 Cards bajo el Hero en Móvil) ──────── */}
      <div className={`${styles.topRow} ${isAnyTopRowExpanded ? styles.topRowExpanded : styles.topRowCompact}`}>
        {/* Col 1: Balance (solo en Tablet/Desktop; en móvil vive integrado en el Hero) */}
        {!esCelular && balanceSection}

        {/* Col 2: Gastos por Categoría */}
        <div className={styles.neighborCardSlot}>
          <WidgetErrorBoundary title="Gastos por categoría">
            <div className={styles.card}>
            <div className={`${styles.cardHeader} ${styles.cardHeaderWithToggle}`}>
              <div className={styles.cardTitleContainer}>
                {selectedCategoria ? (
                  <button
                    type="button"
                    className={styles.backBtn}
                    onClick={() => {
                      setSelectedCategoria(null)
                      setSubcategoriasData([])
                    }}
                    title="Volver a categorías"
                  >
                    <ArrowLeft size={16} />
                    <span className={styles.cardTitle} title={selectedCategoria.nombre}>{selectedCategoria.nombre}</span>
                  </button>
                ) : (
                  <h3 className={styles.cardTitle}>Gastos por categoría</h3>
                )}
              </div>
              <div className={styles.currencyToggle} role="tablist" aria-label="Unidad de visualización">
                <button
                  type="button"
                  role="tab"
                  aria-selected={!showChartPercent}
                  className={`${styles.currencyBtn} ${!showChartPercent ? styles.currencyBtnActive : ''}`}
                  onClick={() => setShowChartPercent(false)}
                >
                  $
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={showChartPercent}
                  className={`${styles.currencyBtn} ${showChartPercent ? styles.currencyBtnActive : ''}`}
                  onClick={() => setShowChartPercent(true)}
                >
                  %
                </button>
              </div>
            </div>
            <div className={styles.chartCardContent}>
              {selectedCategoria ? (
                loadingSubcategorias ? (
                  <DashboardListSkeleton variant="categoria" count={4} />
                ) : (
                  <SubcategoriasChart 
                    data={subcategoriasData} 
                    showPercent={showChartPercent} 
                    parentCategoryName={selectedCategoria.nombre}
                    parentCategoryId={selectedCategoria.id}
                    moneda={moneda}
                  />
                )
              ) : (
                loading ? (
                  <DashboardListSkeleton variant="categoria" count={4} />
                ) : (
                  <CategoriasChart
                    data={data?.gastos_por_categoria?.[moneda === 'ARS' ? 'ars' : 'usd'] ?? []}
                    totalServidor={
                      moneda === 'ARS'
                        ? data?.gastos_por_categoria?.total_ars
                        : data?.gastos_por_categoria?.total_usd
                    }
                    restoServidor={
                      moneda === 'ARS'
                        ? data?.gastos_por_categoria?.resto_ars
                        : data?.gastos_por_categoria?.resto_usd
                    }
                    showPercent={showChartPercent}
                    moneda={moneda}
                    onSelectCategory={(id, nombre) => setSelectedCategoria({ id, nombre })}
                  />
                )
              )}
            </div>
            </div>
          </WidgetErrorBoundary>
        </div>

        {/* Col 3: Próximos Pagos */}
        <div className={styles.neighborCardSlot}>
          <WidgetErrorBoundary title="Próximos pagos">
            <div className={styles.card}>
            <div className={styles.cardHeader}>
              <div>
                <h3 className={styles.cardTitle}>Próximos pagos</h3>
              </div>
            </div>
            <div className={styles.cardContent}>
              {loading ? (
                <DashboardListSkeleton variant="pago" count={3} />
              ) : (() => {
                const pagosFiltrados = (data?.proximos_pagos ?? []).filter(p => p.moneda === moneda)
                if (pagosFiltrados.length === 0) {
                  return (
                    <div className={styles.dashboardEmptyState}>
                      <div className={`${styles.dashboardEmptyIconWrap} ${styles.alDiaIconWrap}`}>
                        <CheckCircle size={24} strokeWidth={1.75} />
                      </div>
                      <h4 className={styles.dashboardEmptyTitle}>Estás al día</h4>
                    </div>
                  )
                }
                const topPagos = pagosFiltrados.length <= 6 ? pagosFiltrados : pagosFiltrados.slice(0, 5)
                return (
                  <div className={styles.list}>
                    {topPagos.map((p) => {
                      const isFactura = p.tipo === 'factura'
                      const isFacturaPagada = isFactura && p.estado_factura === 'pagada'
                      const isFacturaVencida = isFactura && p.estado_factura === 'vencida'

                      const isVencido = !isFacturaPagada && (isFacturaVencida || Boolean(p.es_vencido || p.dias_restantes < 0))
                      const isUrgente = !isFacturaPagada && !isVencido && p.dias_restantes <= 1
                      let fechaTxt = formatFechaCorta(p.fecha_cobro)
                      if (isVencido) {
                        const diasPasados = Math.abs(p.dias_restantes)
                        fechaTxt = diasPasados === 1 ? 'Venció ayer' : `Venció hace ${diasPasados} días`
                      } else if (p.dias_restantes === 0) {
                        fechaTxt = 'Hoy'
                      } else if (p.dias_restantes === 1) {
                        fechaTxt = 'Mañana'
                      } else if (p.dias_restantes <= 7) {
                        fechaTxt = `En ${p.dias_restantes} días`
                      }

                      const handlePagoClick = () => {
                        if (p.tipo === 'factura') {
                          setSelectedFacturaId(p.factura_id || p.id)
                          setIsFacturaPanelOpen(true)
                        } else if (p.tipo === 'suscripcion') {
                          navigate('/app/suscripciones')
                        } else if (p.tipo === 'resumen_tarjeta') {
                          navigate(p.billetera_id ? `/app/billeteras/${p.billetera_id}` : '/app/billeteras')
                        } else if (p.tipo === 'cuota') {
                          navigate('/app/transacciones')
                        }
                      }

                      return (
                        <div
                          key={p.id}
                          className={`${styles.pagoItem} ${styles.listItemClickable}`}
                          role="button"
                          tabIndex={0}
                          onClick={handlePagoClick}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault()
                              handlePagoClick()
                            }
                          }}
                        >
                          <AppleCalendarIcon dateStr={p.fecha_cobro} />
                          <div className={styles.itemMeta}>
                            <p className={styles.itemName} title={p.nombre || 'Pago próximo'}>{p.nombre || 'Pago próximo'}</p>
                            <p className={styles.itemSub}>{fechaTxt}</p>
                          </div>
                          <div className={styles.pagoRight}>
                            <div className={styles.itemAmount}>{formatMonto(p.monto, p.moneda)}</div>
                            {isFacturaPagada ? (
                              <span className={facturaStyles.pagadaBadge}>Pagada</span>
                            ) : isFacturaVencida ? (
                              <span className={styles.vencidoBadge}>Vencida</span>
                            ) : isVencido ? (
                              <span className={styles.vencidoBadge}>Vencido</span>
                            ) : isUrgente ? (
                              <span className={styles.urgentBadge}>Urgente</span>
                            ) : null}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )
              })()}
            </div>
            </div>
          </WidgetErrorBoundary>
        </div>
      </div>

      {!customRange && (
        <WidgetErrorBoundary title="Un dato para vos">
          <ConsejoCard />
        </WidgetErrorBoundary>
      )}

      {/* ── Fila de Diagnóstico y Proyección (Perfil Financiero + Fin de Mes) ─── */}
      <div className={styles.insightsRow}>
        {/* Col 1: Perfil Financiero */}
        <WidgetErrorBoundary title="Perfil financiero">
          <PerfilFinancieroCard />
        </WidgetErrorBoundary>

        {/* Col 2: ¿Cómo llegás a fin de mes? */}
        {mostrarColumnaProyeccion && finDeMes?.tarjeta && (
          <div className={styles.proyeccionSection}>
            <WidgetErrorBoundary title="¿Cómo llegás a fin de mes?">
              <FinDeMesCard tarjeta={finDeMes.tarjeta} />
            </WidgetErrorBoundary>
          </div>
        )}
      </div>

      {/* ── Bottom Row: Últimos Movimientos (ancho completo) ─────────────── */}
      <div className={styles.bottomRow}>
        <WidgetErrorBoundary title="Últimos movimientos">
          <div className={`${styles.card} ${styles.cardFullWidth}`}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitleUnaLinea}>Últimos movimientos</h3>
              <ButtonLink to="/app/transacciones" variant="ghost" size="sm" shape="pill" rightIcon={<ChevronRight size={16} />}>
                Ver todos
              </ButtonLink>
            </div>
            <div className={styles.cardContent}>
              {loading ? (
                <DashboardListSkeleton variant="movimiento" count={4} />
              ) : (() => {
                const movsFiltrados = (data?.ultimos_movimientos ?? []).filter(m => m.moneda === moneda)
                if (movsFiltrados.length === 0) {
                  return (
                    <EmptyState
                      variant="compact"
                      icon={ArrowUpDown}
                      title={`Sin movimientos en ${moneda === 'ARS' ? 'pesos' : 'dólares'}.`}
                    />
                  )
                }
                return (
                  <div className={styles.list}>
                    {movsFiltrados.map((m) => {
                      const isMeta = Boolean(
                        m.movimiento_meta_id ||
                        m.descripcion?.startsWith('Aporte a la meta:') ||
                        m.descripcion?.startsWith('Retiro de la meta:')
                      )
                      const isAporte = isMeta && m.tipo === 'egreso'
                      const isRetiro = isMeta && m.tipo === 'ingreso'
                      const cuentaSubTitle = [
                        m.billetera_nombre,
                        isAporte ? 'Aporte a meta' : '',
                        isRetiro ? 'Retiro de meta' : '',
                      ]
                        .filter(Boolean)
                        .join(' • ')

                      return (
                        <div key={m.id} className={styles.listItem}>
                          <div className={styles.itemIcon}>
                            <MovimientoAvatar
                              movimiento={{
                                descripcion: m.descripcion,
                                suscripcion_id: (m as { suscripcion_id?: string | null }).suscripcion_id ?? undefined,
                                movimiento_meta_id: m.movimiento_meta_id,
                                subcategoria_nombre: m.subcategoria_nombre,
                                categoria_nombre: m.categoria_nombre,
                                tipo: m.tipo,
                                billetera_id: m.billetera_id,
                                billetera_nombre: m.billetera_nombre,
                                billetera_destino_nombre: m.billetera_destino_nombre,
                                sentido: m.sentido,
                                moneda: m.moneda,
                                moneda_destino: m.moneda_destino,
                              }}
                              billeteras={billeteras}
                              size={32}
                            />
                          </div>
                          <div className={styles.itemMeta}>
                            <p className={styles.itemName} title={m.titulo || m.descripcion || m.subcategoria_nombre || 'Sin descripción'}>
                              {m.titulo || m.descripcion || m.subcategoria_nombre || 'Sin descripción'}
                            </p>
                            <p className={`${styles.itemSub} ${styles.itemSubMovimiento}`}>
                              <span className={styles.itemSubFecha}>
                                {formatFechaCorta(m.fecha)}
                              </span>
                              <span
                                className={styles.itemSubCuenta}
                                title={cuentaSubTitle}
                              >
                                {`• ${cuentaSubTitle}`}
                              </span>
                            </p>
                          </div>
                          {(() => {
                            const isEspejoReintegro = Boolean(
                              m.iconos?.includes('reintegro') ||
                              (m.reintegro_de_id && m.tipo_espejo !== 'parte') ||
                              (m.descripcion && m.descripcion.toLowerCase().startsWith('reintegro'))
                            )
                            const isNada = m.cuenta_como
                              ? m.cuenta_como === 'nada'
                              : (m.tipo === 'transferencia' || isAporte || isRetiro)
                            const sign = isEspejoReintegro
                              ? '+'
                              : m.sentido
                              ? (m.sentido === 'entra' ? '+' : m.sentido === 'sale' ? '-' : '')
                              : (m.tipo === 'transferencia' ? '' : (m.tipo === 'ingreso' ? '+' : '-'))
                            const amountColorClass = isNada
                              ? styles.amountNada
                              : isEspejoReintegro
                              ? styles.amountPos
                              : (m.sentido ? m.sentido === 'entra' : m.tipo === 'ingreso')
                              ? styles.amountPos
                              : styles.amountNeg

                            return (
                              <div className={`${styles.itemAmount} ${amountColorClass}`}>
                                <span className={styles.amountValue}>
                                  {sign}{formatMonto(Math.abs(m.monto), m.moneda)}
                                </span>
                                {!isEspejoReintegro && m.reintegro && (() => {
                                  const { monto: rMonto, estado: rEstado, fecha_recibido: rFecha } = m.reintegro
                                  const rLabel = rEstado === 'recibido'
                                    ? `Te devolvieron ${formatMonto(rMonto, m.moneda)} el ${formatDDMM(rFecha)}`
                                    : `Reintegro de ${formatMonto(rMonto, m.moneda)} pendiente`
                                  return (
                                    <span
                                      className={styles.dashboardReintegroIcon}
                                      style={{
                                        color: rEstado === 'recibido' ? 'var(--success)' : 'var(--text-2)',
                                      }}
                                      title={rLabel}
                                      aria-label={rLabel}
                                    >
                                      <BadgePercent size={14} />
                                    </span>
                                  )
                                })()}
                                <MovimientoIconos iconos={m.iconos ?? []} />
                              </div>
                            )
                          })()}
                        </div>
                      )
                    })}
                  </div>
                )
              })()}
            </div>
          </div>
        </WidgetErrorBoundary>
      </div>

      <FacturaPanel
        isOpen={isFacturaPanelOpen}
        onClose={() => {
          setIsFacturaPanelOpen(false)
          setSelectedFacturaId(null)
        }}
        facturaId={selectedFacturaId}
        billeteras={billeteras}
        onSuccess={() => {
          void fetchData()
        }}
      />
    </div>
  )
}
