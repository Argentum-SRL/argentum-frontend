import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, ArrowLeftRight, Download, AlertCircle, ArrowRight, CreditCard, Target } from '@/components/ui/icons'
import { LunarLoader, TransactionsListSkeleton, SummaryBarSkeleton, Skeleton } from '@/components/ui'
import styles from './TransaccionesPage.module.css'
import transaccionService from '@/services/transaccion.service'
import movimientoService from '@/services/movimiento.service'
import type { FiltrosMovimientos } from '@/types'
import billeteraService from '@/services/billetera.service'
import categoriaService from '@/services/categoria.service'
import tarjetaService from '@/services/tarjeta.service'
import type { Transaccion, Billetera, Categoria, TarjetaCredito, MovimientoItem, TotalesMoneda } from '@/types'
import { formatMonto, formatMontoCorto } from '@/utils/format'
import { sortBilleteras } from '@/lib/utils/billeteras.utils'
import { getErrorMessage, isRequestCanceled } from '@/utils/errorMessages'
import { usePeriodoActual } from '@/hooks/usePeriodoActual'
import { useAuth } from '@/hooks/useAuth'
import { sileo } from 'sileo'
import { useModal } from '@/hooks/useModal'
import { useNotificaciones } from '@/hooks/useNotificaciones'

import FilterBar from '@/components/transacciones/FilterBar'
import DayGroup from '@/components/transacciones/DayGroup'
import ProximosBloque from '@/components/transacciones/ProximosBloque'
import GruposCuotasTab from '@/components/transacciones/GruposCuotasTab'
import { useCompraPagada } from '@/components/transacciones/useCompraPagada'
import { EmptyState, ErrorState, PageSummaryBar, Button } from '@/components/ui'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { useTituloPagina } from '@/hooks/useTituloPagina'
import { useViewport } from '@/hooks/useViewport'

const PAGE_SIZE = 50

function renderMetasTexto(texto: string, monto: string | null) {
  if (!monto || !texto.includes(monto)) {
    return texto
  }
  const parts = texto.split(monto)
  return (
    <>
      {parts[0]}
      <strong>{monto}</strong>
      {parts.slice(1).join(monto)}
    </>
  )
}

export default function TransaccionesPage() {
  useTituloPagina('Transacciones')
  const { esCelular } = useViewport()
  const { usuario } = useAuth()
  const { periodo: periodoActual, loading: loadingPeriodo } = usePeriodoActual()
  const { lastDataUpdate } = useNotificaciones()

  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab: 'historial' | 'cuotas' = searchParams.get('tab') === 'cuotas' ? 'cuotas' : 'historial'

  const setActiveTab = useCallback((tabOrFn: 'historial' | 'cuotas' | ((prev: 'historial' | 'cuotas') => 'historial' | 'cuotas')) => {
    setSearchParams(prev => {
      const currentTab = prev.get('tab') === 'cuotas' ? 'cuotas' : 'historial'
      const nextTab = typeof tabOrFn === 'function' ? tabOrFn(currentTab) : tabOrFn
      const next = new URLSearchParams(prev)
      if (nextTab === 'cuotas') {
        next.set('tab', 'cuotas')
      } else {
        next.delete('tab')
      }
      return next
    }, { replace: true })
  }, [setSearchParams])

  const [cuotasRefreshTrigger, setCuotasRefreshTrigger] = useState(0)
  const [grupoInicialId, setGrupoInicialId] = useState<string | null>(null)
  
  const defaultFilters: FiltrosMovimientos = useMemo(() => ({
    tipo: undefined,
    moneda: undefined,
    fecha_desde: periodoActual?.fecha_inicio,
    fecha_hasta: periodoActual?.fecha_fin,
    billetera_id: undefined,
    categoria_id: undefined,
    estado_verificacion: undefined,
    busqueda: ''
  }), [periodoActual])

  const [filters, setFilters] = useState<FiltrosMovimientos>(defaultFilters)
  const mainCurrency = (filters?.moneda as 'ARS' | 'USD') || 'ARS'

  // Sincronizar filtros por defecto cuando el usuario cargue o cambie su ciclo
  const periodoKey = periodoActual ? `${periodoActual.fecha_inicio}_${periodoActual.fecha_fin}` : ''
  const [lastPeriodoKey, setLastPeriodoKey] = useState<string>('')
  const [hasLoadedResumen, setHasLoadedResumen] = useState(false)
  if (periodoKey && periodoKey !== lastPeriodoKey) {
    if (lastPeriodoKey) {
      setHasLoadedResumen(false)
    }
    setLastPeriodoKey(periodoKey)
    setFilters(defaultFilters)
  }
  
  const [movimientos, setMovimientos] = useState<MovimientoItem[]>([])
  const [proximos, setProximos] = useState<MovimientoItem[]>([])
  const [proximosTotal, setProximosTotal] = useState(0)
  const [totalesServidor, setTotalesServidor] = useState<Record<string, TotalesMoneda>>({})
  const [totalItems, setTotalItems] = useState(0)
  const [billeteras, setBilleteras] = useState<Billetera[]>([])
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [tarjetas, setTarjetas] = useState<TarjetaCredito[]>([])
  const [pendientesIA, setPendientesIA] = useState<Transaccion[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const hasMovimientosRef = useRef(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [exporting, setExporting] = useState(false)

  const sentinelRef = useRef<HTMLDivElement | null>(null)
  const { open, confirm } = useModal()
  const { preguntarSiEstabaPagada } = useCompraPagada()

  const showMonedaFilter = useMemo(() => {
    return billeteras.some(b => b.moneda === 'USD') || movimientos.some(m => m.moneda === 'USD')
  }, [billeteras, movimientos])

  const hasActiveFilters = useMemo(() => Object.entries(filters).some(([k, v]) => {
    if (k === 'fecha_desde' || k === 'fecha_hasta') {
      return v !== defaultFilters[k as keyof FiltrosMovimientos]
    }
    if (Array.isArray(v)) {
      return v.length > 0
    }
    return v !== undefined && v !== ''
  }), [filters, defaultFilters])

  // Carga inicial (página 0)
  const fetchInitialMovimientos = useCallback(async (signal?: AbortSignal) => {
    setLoadError(null)
    try {
      const resp = await movimientoService.getMovimientos({
        ...filters,
        modo: 'general',
        skip: 0,
        limit: PAGE_SIZE
      }, signal)
      if (!signal?.aborted) {
        setMovimientos(resp.items)
        hasMovimientosRef.current = resp.items.length > 0
        setTotalesServidor(resp.totales)
        setHasLoadedResumen(true)
        setTotalItems(resp.total_items)
        setHasMore(resp.hay_mas)
        setProximos(resp.proximos ?? [])
        setProximosTotal(resp.proximos_total ?? 0)
      }
    } catch (err) {
      if (isRequestCanceled(err, signal)) {
        return
      }
      console.error(err)
      const msg = getErrorMessage(err, 'No se pudieron cargar las transacciones. Probá de nuevo.')
      if (hasMovimientosRef.current) {
        sileo.error({ title: msg })
      } else {
        setLoadError(msg)
      }
    }
  }, [filters])

  // Carga de siguientes páginas (scroll infinito)
  const loadMore = useCallback(async () => {
    if (loading || loadingPeriodo || loadingMore || !hasMore) return
    setLoadingMore(true)
    try {
      const nextResp = await movimientoService.getMovimientos({
        ...filters,
        modo: 'general',
        skip: movimientos.length,
        limit: PAGE_SIZE
      })
      setHasMore(nextResp.hay_mas)
      setTotalItems(nextResp.total_items)
      setTotalesServidor(nextResp.totales)
      setMovimientos(prev => {
        const existingIds = new Set(prev.map(m => m.id))
        const fresh = nextResp.items.filter(m => !existingIds.has(m.id))
        return [...prev, ...fresh]
      })
    } catch (err) {
      if (err instanceof Error && (err.name === 'AbortError' || err.name === 'CanceledError')) {
        return
      }
      console.error(err)
            sileo.error({
        title: getErrorMessage(err, 'No se pudieron cargar más transacciones. Probá de nuevo.'),
      })
    } finally {
      setLoadingMore(false)
    }
  }, [loading, loadingPeriodo, loadingMore, hasMore, filters, movimientos.length])

  const fetchPendientes = useCallback(async (signal?: AbortSignal) => {
    try {
      const data = await transaccionService.getPendientesIA(signal)
      if (!signal?.aborted) {
        setPendientesIA(data)
      }
    } catch (err) {
      if (err instanceof Error && (err.name === 'AbortError' || err.name === 'CanceledError')) {
        return
      }
      console.error(err)
    }
  }, [])

  // Función para refrescar todo (usada por modales y reintento)
  const refresh = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    setCuotasRefreshTrigger(prev => prev + 1)

    try {
      const [, , freshBilleteras] = await Promise.all([
        fetchInitialMovimientos(),
        fetchPendientes(),
        billeteraService.list().catch(() => null),
      ])
      if (freshBilleteras) {
        setBilleteras(sortBilleteras(freshBilleteras.filter((w) => w.estado === 'activa'), usuario?.moneda_principal ?? 'ARS'))
      }
    } finally {
      setLoading(false)
    }
  }, [fetchInitialMovimientos, fetchPendientes, usuario?.moneda_principal])

  const handleRetryMovimientos = useCallback(() => {
    if (loading || loadingPeriodo) return
    setLoadError(null)
    void refresh()
  }, [loading, loadingPeriodo, refresh])

  // 1. Carga de datos estáticos (Solo al montar)
  useEffect(() => {
    let isMounted = true
    const loadStatic = async () => {
      try {
        const [b, c, t] = await Promise.all([
          billeteraService.list(),
          categoriaService.getCategorias(),
          tarjetaService.getTarjetas()
        ])
        if (isMounted) {
          setBilleteras(sortBilleteras(b.filter((w: Billetera) => w.estado === 'activa'), usuario?.moneda_principal ?? 'ARS'))
          setCategorias(c)
          setTarjetas(t)
        }
      } catch (err) {
        console.error('Error loading static data:', err)
      }
    }
    loadStatic()
    return () => { isMounted = false }
  }, [usuario?.moneda_principal])

  // 2. Carga de datos dinámicos (Cuando cambian los filtros y el período está listo)
  useEffect(() => {
    if (loadingPeriodo) return

    const controller = new AbortController()
    
    const loadDynamic = async () => {
      setLoading(true)
      setHasMore(true)
      try {
        await Promise.all([
          fetchInitialMovimientos(controller.signal),
          fetchPendientes(controller.signal)
        ])
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }
    
    loadDynamic()
    return () => controller.abort()
  }, [loadingPeriodo, fetchInitialMovimientos, fetchPendientes])

  // 3. Observer para infinite scroll
  useEffect(() => {
    if (loading || loadingPeriodo || !hasMore || loadingMore) return
    const sentinel = sentinelRef.current
    if (!sentinel) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadMore()
        }
      },
      { rootMargin: '250px' }
    )

    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [loading, loadingPeriodo, hasMore, loadingMore, loadMore])

  // 4. Auto-refresco en vivo ante eventos SSE de actualización de datos
  useEffect(() => {
    if (loadingPeriodo) return
    if (
      lastDataUpdate?.entidad === 'transacciones' ||
      lastDataUpdate?.entidad === 'cuotas' ||
      lastDataUpdate?.entidad === 'tarjetas'
    ) {
      const controller = new AbortController()
      const tid = setTimeout(() => {
        void fetchInitialMovimientos(controller.signal)
        void fetchPendientes(controller.signal)
        setCuotasRefreshTrigger(prev => prev + 1)
      }, 0)
      return () => {
        clearTimeout(tid)
        controller.abort()
      }
    }
  }, [loadingPeriodo, lastDataUpdate?.timestamp, lastDataUpdate?.entidad, fetchInitialMovimientos, fetchPendientes])

  // 5. Escuchar evento global de transacciones creadas/modificadas localmente
  useEffect(() => {
    const handleTxCreated = () => {
      void refresh()
    }
    window.addEventListener('argentum:transaccion-creada', handleTxCreated)
    return () => window.removeEventListener('argentum:transaccion-creada', handleTxCreated)
  }, [refresh])

  // 6. Si la URL trae ?transaccion=<id>, abrir modal de edición y sacar el parámetro de la URL
  const paramTransaccionId = searchParams.get('transaccion')
  const handledTxRef = useRef<string | null>(null)

  useEffect(() => {
    if (!paramTransaccionId || handledTxRef.current === paramTransaccionId) return
    handledTxRef.current = paramTransaccionId

    setSearchParams(prev => {
      const next = new URLSearchParams(prev)
      next.delete('transaccion')
      return next
    }, { replace: true })

    const fetchAndOpenTx = async () => {
      try {
        const tx = await transaccionService.getTransaccion(paramTransaccionId)
        if (tx) {
          const [b, c, t] = await Promise.all([
            billeteras.length > 0 ? Promise.resolve(billeteras) : billeteraService.list(),
            categorias.length > 0 ? Promise.resolve(categorias) : categoriaService.getCategorias(),
            tarjetas.length > 0 ? Promise.resolve(tarjetas) : tarjetaService.getTarjetas(),
          ])
          open('transaccion', {
            data: {
              transaccion: tx,
              billeteras: b,
              categorias: c,
              tarjetas: t,
              onSuccess: refresh,
            },
          })
        }
      } catch (err) {
        console.error('Error al abrir transacción desde URL:', err)
      }
    }

    void fetchAndOpenTx()
  }, [paramTransaccionId, setSearchParams, billeteras, categorias, tarjetas, open, refresh])

  const handleEdit = useCallback((id: string) => {
    // Si id viene como "transaccion:<uuid>" o "<uuid>"
    const rawId = id.includes(':') ? id.split(':')[1] : id
    const mov = movimientos.find(m => m.id === id || (m.transaccion && m.transaccion.id === rawId))
    const tx = mov?.transaccion || pendientesIA.find(t => t.id === rawId)
    if (tx) {
      open('transaccion', {
        data: {
          transaccion: tx,
          billeteras,
          categorias,
          tarjetas,
          onSuccess: refresh,
        },
      })
    }
  }, [movimientos, pendientesIA, billeteras, categorias, tarjetas, open, refresh])

  const handleOpenCuotasGroup = useCallback((grupoId: string) => {
    setGrupoInicialId(grupoId)
    setActiveTab('cuotas')
  }, [setActiveTab])

  const handleDelete = useCallback(async (id: string) => {
    const rawId = id.includes(':') ? id.split(':')[1] : id
    const mov = movimientos.find(m => m.id === id || (m.transaccion && m.transaccion.id === rawId))
    const tx = mov?.transaccion || pendientesIA.find(t => t.id === rawId)
    if (!tx) return

    if (tx.es_cuota_hija && !tx.reintegro_de_id) {
      // Compra con tarjeta en un pago: borra la compra entera en el servidor
      const esCompraEnUnPago = Boolean(mov && mov.grupo_cuotas_id && mov.cuota_texto === null)
      if (esCompraEnUnPago) {
        if (await preguntarSiEstabaPagada(rawId, refresh)) return
      }
      confirm({
        title: esCompraEnUnPago ? '¿Eliminás esta compra?' : '¿Eliminás esta cuota?',
        description: esCompraEnUnPago
          ? 'Se va a borrar para siempre y no hay forma de recuperarla.'
          : 'Se eliminará únicamente esta cuota pendiente. El resto del plan de cuotas se mantendrá intacto.',
        variant: 'danger',
        confirmLabel: esCompraEnUnPago ? 'Eliminar' : 'Eliminar cuota',
        onConfirm: async () => {
          try {
            await transaccionService.deleteCuotaIndividual(rawId)
            sileo.success({ title: esCompraEnUnPago ? 'Compra eliminada.' : 'Cuota eliminada.' })
            refresh()
          } catch (e) {
            console.error(e)
            sileo.error({
              title: getErrorMessage(
                e,
                esCompraEnUnPago
                  ? 'No se pudo eliminar la compra. Probá de nuevo.'
                  : 'No se pudo eliminar la cuota. Probá de nuevo.',
              ),
            })
          }
        },
      })
      return
    }

    if (tx.es_padre_cuotas && tx.tarjeta_id) {
      if (await preguntarSiEstabaPagada(rawId, refresh)) return
    }

    confirm({
      title: '¿Eliminás esta transacción?',
      description: 'Se va a borrar para siempre y no hay forma de recuperarla.',
      variant: 'danger',
      confirmLabel: 'Eliminar',
      onConfirm: async () => {
        try {
          await transaccionService.deleteTransaccion(rawId)
          sileo.success({ title: 'Transacción eliminada.' })
          refresh()
        } catch (e) {
          console.error(e)
                    sileo.error({
            title: getErrorMessage(e, 'No se pudo eliminar la transacción. Probá de nuevo.'),
          })
        }
      },
    })
  }, [movimientos, pendientesIA, confirm, refresh, preguntarSiEstabaPagada])

  const openNewTransaccion = useCallback(() => {
    open('transaccion', {
      data: {
        transaccion: null,
        billeteras,
        categorias,
        tarjetas,
        onSuccess: refresh,
      },
    })
  }, [billeteras, categorias, tarjetas, open, refresh])

  const handleClearFilters = useCallback(() => {
    setFilters(defaultFilters)
  }, [defaultFilters])

  const handleViewPendientes = useCallback(() => {
    setFilters(prev => ({
      ...prev,
      estado_verificacion: 'pendiente',
      fecha_desde: undefined,
      fecha_hasta: undefined,
    }))
  }, [])

  const filteredMovimientos = useMemo(() => {
    if (!filters.categoria_ids || filters.categoria_ids.length === 0) {
      return movimientos
    }
    return movimientos.filter(m => {
      const cid = m.transaccion?.categoria_id
      return cid && filters.categoria_ids?.includes(cid)
    })
  }, [movimientos, filters.categoria_ids])

  const grupos = useMemo(() => {
    const gruposObj: Record<string, MovimientoItem[]> = {}
    filteredMovimientos.forEach(mov => {
      const fecha = mov.fecha.split('T')[0]
      if (!gruposObj[fecha]) gruposObj[fecha] = []
      gruposObj[fecha].push(mov)
    })
    return Object.entries(gruposObj).sort((a, b) => b[0].localeCompare(a[0]))
  }, [filteredMovimientos])

  // Totales oficiales calculados por el servidor
  const totalesMonedaActiva = totalesServidor[mainCurrency] || {
    gastos: 0,
    ingresos: 0,
    balance: 0,
  }
  const totalIngresos = Number(totalesMonedaActiva.ingresos) || 0
  const totalGastos = Number(totalesMonedaActiva.gastos) || 0
  const balance = Number(totalesMonedaActiva.balance ?? 0)

  const formatCurrencyPair = (monto: number) => {
    const redondeado = Math.round(monto)
    return {
      completo: formatMonto(redondeado, mainCurrency),
      corto: formatMontoCorto(redondeado, mainCurrency),
    }
  }
  const balanceFmt = formatCurrencyPair(Math.abs(balance))
  const ingresosFmt = formatCurrencyPair(totalIngresos)
  const egresosFmt = formatCurrencyPair(Math.abs(totalGastos))
  const resumen = useMemo(() => ({
    balance,
    ingresos: totalIngresos,
    gastos: totalGastos
  }), [balance, totalIngresos, totalGastos])

  const metasInfo = useMemo(() => {
    const raw = totalesMonedaActiva.linea_metas
    if (!raw) return null

    const matchAporte = raw.match(/apartaste\s+([^\s]+(?:\s+[\d.,]+)?)/i)
    const matchRetiro = raw.match(/sacaste\s+([^\s]+(?:\s+[\d.,]+)?)/i)

    if (matchAporte) {
      const monto = matchAporte[1].trim()
      return {
        textoDesktop: raw,
        textoMobile: `Apartaste ${monto} para tus metas`,
        monto,
        tooltip: raw,
      }
    }

    if (matchRetiro) {
      const monto = matchRetiro[1].trim()
      return {
        textoDesktop: raw,
        textoMobile: `Sacaste ${monto} de tus metas`,
        monto,
        tooltip: raw,
      }
    }

    const sinPunto = raw.replace(/\.$/, '')
    return {
      textoDesktop: raw,
      textoMobile: sinPunto,
      monto: null,
      tooltip: raw,
    }
  }, [totalesMonedaActiva.linea_metas])

  const handleExportar = useCallback(async () => {
    if (exporting) return
    setExporting(true)
    try {
      // Pedir al servidor todos los ítems del filtro (limit 5000) y usar totales del servidor
      const allData = await movimientoService.getMovimientos({
        ...filters,
        modo: 'general',
        skip: 0,
        limit: 5000
      })
      const { exportarTransaccionesPDF } = await import('@/services/exportPdf.service')
      exportarTransaccionesPDF({
        movimientos: allData.items,
        totalesServidor: allData.totales,
        resumen: {
          totalIngresos: allData.totales[mainCurrency]?.ingresos ?? resumen.ingresos,
          totalEgresos: allData.totales[mainCurrency]?.gastos ?? resumen.gastos,
          balance: allData.totales[mainCurrency]?.balance ?? resumen.balance
        },
        filters: {
          fecha_desde: filters.fecha_desde,
          fecha_hasta: filters.fecha_hasta,
        },
        usuario
      })
    } catch (e) {
      console.error(e)
      sileo.error({ title: 'No se pudo armar el PDF. Probá de nuevo.' })
    } finally {
      setExporting(false)
    }
  }, [exporting, filters, mainCurrency, resumen, usuario])

  return (
    <div className={styles.page}>
      
      {/* ── Page Header ────────────────────────────────────────────────────── */}
      <div className={styles.pageHeader}>
        <div className={styles.titleGroup}>
          <h1>Transacciones</h1>
          {loadingPeriodo || !periodoActual ? (
            <div className={styles.subtitleSkeleton} aria-hidden="true">
              <Skeleton variant="text" width="55%" height={12} className={styles.subtitleSkeletonPrimary} />
              <span className={styles.subtitleSkeletonDot}>·</span>
              <Skeleton variant="text" width="40%" height={12} className={styles.subtitleSkeletonSecondary} />
            </div>
          ) : (
            <p className={styles.subtitle}>{periodoActual.label} · {loading ? '—' : `${totalItems} movimientos`}</p>
          )}
        </div>
        <div className={styles.headerActions}>
          {!esCelular && (
            <>
              <Button
                variant="ghost"
                size="sm"
                shape="pill"
                leftIcon={<Download size={15} />}
                onClick={handleExportar}
                loading={exporting}
                disabled={filteredMovimientos.length === 0 || exporting}
                title={filteredMovimientos.length === 0
                  ? 'No hay movimientos para exportar'
                  : 'Exportar PDF'}
              >
                Exportar
              </Button>
              <Button
                variant={activeTab === 'cuotas' ? 'secondary' : 'ghost'}
                size="sm"
                shape="pill"
                leftIcon={<CreditCard size={15} />}
                className={activeTab === 'cuotas' ? styles.btnTabActive : undefined}
                onClick={() => setActiveTab(prev => prev === 'cuotas' ? 'historial' : 'cuotas')}
              >
                Cuotas
              </Button>
            </>
          )}
          <Button
            variant="primary"
            size="sm"
            shape="pill"
            leftIcon={<Plus size={15} strokeWidth={2.5} />}
            onClick={openNewTransaccion}
          >
            <span>Nueva<span className={styles.btnSuffix}> transacción</span></span>
          </Button>
        </div>
      </div>

      {/* Selector de pestañas oficial solo para mobile */}
      {esCelular && (
        <SegmentedControl<'historial' | 'cuotas'>
          options={[
            { value: 'historial', label: 'Historial' },
            { value: 'cuotas', label: 'Cuotas' },
          ]}
          value={activeTab}
          onChange={setActiveTab}
          fullWidth
          ariaLabel="Secciones de transacciones"
          size="md"
          className={styles.tabsMobileOnly}
        />
      )}

      {activeTab === 'historial' ? (
        <div key="tab-historial" className={styles.tabContent}>
          {/* ── Resumen Unificado (Mobile Strip + Desktop Summary Bar) ── */}
          {(loading || loadingPeriodo) && !hasLoadedResumen ? (
            <SummaryBarSkeleton items={3} mobileVariant="strip" />
          ) : (
            <PageSummaryBar
              mobileVariant="strip"
              items={[
                {
                  label: 'Balance del ciclo',
                  value: `${resumen.balance < 0 ? '-' : '+'}${balanceFmt.completo}`,
                  valorCorto: `${resumen.balance < 0 ? '-' : '+'}${balanceFmt.corto}`,
                  highlight: true,
                  tone: resumen.balance < 0 ? 'negative' : 'default',
                  notice: metasInfo
                    ? {
                        icon: <Target size={13} />,
                        tooltip: metasInfo.tooltip,
                        text: renderMetasTexto(metasInfo.textoDesktop, metasInfo.monto),
                      }
                    : undefined,
                },
                {
                  label: 'Ingresos',
                  value: `+${ingresosFmt.completo}`,
                  valorCorto: `+${ingresosFmt.corto}`,
                  tone: 'positive',
                },
                {
                  label: 'Egresos',
                  value: `-${egresosFmt.completo}`,
                  valorCorto: `-${egresosFmt.corto}`,
                  tone: 'negative',
                },
              ]}
              mobileItems={[
                {
                  label: 'Balance',
                  value: `${resumen.balance < 0 ? '-' : '+'}${balanceFmt.completo}`,
                  valorCorto: `${resumen.balance < 0 ? '-' : '+'}${balanceFmt.corto}`,
                  tone: resumen.balance < 0 ? 'negative' : 'positive',
                },
                {
                  label: 'Ingresos',
                  value: `+${ingresosFmt.completo}`,
                  valorCorto: `+${ingresosFmt.corto}`,
                  tone: 'positive',
                },
                {
                  label: 'Egresos',
                  value: `-${egresosFmt.completo}`,
                  valorCorto: `-${egresosFmt.corto}`,
                  tone: 'negative',
                },
              ]}
              mobileNotice={
                metasInfo
                  ? {
                      icon: <Target size={12} />,
                      tooltip: metasInfo.tooltip,
                      text: metasInfo.textoMobile,
                    }
                  : undefined
              }
            />
          )}

          {/* ── Filter Bar ───────────────────────────────────────────────────── */}
          <FilterBar
            filters={filters}
            onFilterChange={setFilters}
            onClear={handleClearFilters}
            billeteras={billeteras}
            categorias={categorias}
            hasActiveFilters={hasActiveFilters}
            showMonedaFilter={showMonedaFilter}
          />

          {/* ── Pendientes Banner ────────────────────────────────────────────── */}
          {pendientesIA.length > 0 && filters.estado_verificacion !== 'pendiente' && (
            <div className={styles.pendientesBanner}>
              <div className={styles.pendientesInfo}>
                <AlertCircle size={16} strokeWidth={2.5} />
                <span>{pendientesIA.length} transacc{pendientesIA.length > 1 ? 'iones' : 'ión'} pendiente{pendientesIA.length > 1 ? 's' : ''} de confirmación IA</span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className={styles.pendientesLinkTone}
                rightIcon={<ArrowRight size={14} />}
                onClick={handleViewPendientes}
              >
                Ver pendientes
              </Button>
            </div>
          )}

          {/* ── Lista ────────────────────────────────────────────────────────── */}
          <div className={styles.listContainer}>
            {loading || loadingPeriodo ? (
              <TransactionsListSkeleton groupsCount={2} rowsPerGroup={3} />
            ) : (
              <>
                <ProximosBloque
                  proximos={proximos}
                  total={proximosTotal}
                  categorias={categorias}
                  billeteras={billeteras}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onOpenCuotasGroup={handleOpenCuotasGroup}
                  modo="general"
                />

                {loadError && grupos.length === 0 ? (
                  <ErrorState
                    title="No se pudieron cargar tus transacciones."
                    description={loadError}
                    onRetry={handleRetryMovimientos}
                    retrying={loading}
                  />
                ) : grupos.length === 0 ? (
                  <EmptyState
                    icon={ArrowLeftRight}
                    title={hasActiveFilters ? 'No se encontraron resultados' : 'Sin movimientos en este ciclo'}
                    description={
                      hasActiveFilters 
                        ? 'No encontramos transacciones con esos filtros.' 
                        : 'Todavía no registraste ningún movimiento.'
                    }
                    actionLabel={hasActiveFilters ? 'Limpiar filtros' : 'Registrar primera transacción'}
                    onActionClick={hasActiveFilters ? handleClearFilters : openNewTransaccion}
                  />
                ) : (
                  <div className={styles.dayGroupsList}>
                    {grupos.map(([fecha, movs]) => (
                      <DayGroup
                        key={fecha}
                        fecha={fecha}
                        movimientos={movs}
                        categorias={categorias}
                        billeteras={billeteras}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                        onOpenCuotasGroup={handleOpenCuotasGroup}
                        modo="general"
                      />
                    ))}

                    {/* Sentinel para IntersectionObserver */}
                    <div ref={sentinelRef} style={{ height: 1, margin: 0, padding: 0 }} />

                    {loadingMore && (
                      <div className={styles.loadingMore}>
                        <LunarLoader size={16} />
                        Cargando más movimientos...
                      </div>
                    )}

                    {!hasMore && movimientos.length > 0 && (
                      <div className={styles.endOfList}>
                        Llegaste al final de las transacciones
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

        </div>
      ) : (
        <div key="tab-cuotas" className={styles.tabContent}>
          <GruposCuotasTab
            refreshTrigger={cuotasRefreshTrigger}
            onRefreshNeeded={refresh}
            onOpenNew={openNewTransaccion}
            grupoInicialId={grupoInicialId}
          />
        </div>
      )}
    </div>
  )
}
