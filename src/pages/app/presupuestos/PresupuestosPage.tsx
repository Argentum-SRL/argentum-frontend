import { useState, useEffect, useCallback, useMemo, useRef, type ComponentProps } from 'react'
import { 
  Plus, 
  PieChart,
  Download,
  Target,
} from '@/components/ui/icons'
import styles from './PresupuestosPage.module.css'
import presupuestoService from '@/services/presupuesto.service'
import categoriaService from '@/services/categoria.service'
import billeteraService from '@/services/billetera.service'
import type {
  Presupuesto,
  PeriodoPresupuesto,
  Categoria,
  Billetera,
  ResumenPresupuestosResponse,
  SugerenciaRubro,
} from '@/types'
import { formatMonto, formatMontoCorto } from '@/utils/format'
import { sileo } from 'sileo'
import { useModal } from '@/hooks/useModal'
import { useNotificaciones } from '@/hooks/useNotificaciones'
import { getErrorMessage, isRequestCanceled } from '@/utils/errorMessages'
import BudgetCard from './BudgetCard'
import BudgetBarChart from './BudgetBarChart'
import BudgetHistoryModal from './BudgetHistoryModal'
import DescargarExcelModal from './DescargarExcelModal'
import SugerenciaRubroCard from './SugerenciaRubroCard'
import {
  TextoConAyuda,
  EmptyState,
  ErrorState,
  PageSummaryBar,
  PresupuestosSkeleton,
  SummaryBarSkeleton,
  Button,
  IconButton,
} from '@/components/ui'
import { AYUDAS } from '@/data/ayudas'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { useTituloPagina } from '@/hooks/useTituloPagina'
import { useViewport } from '@/hooks/useViewport'

export default function PresupuestosPage() {
  useTituloPagina('Presupuestos')
  const { esCelular } = useViewport()
  const { open, confirm } = useModal()
  const { lastDataUpdate } = useNotificaciones()

  const [activeTab, setActiveTab] = useState<'activo' | 'pausado'>('activo')
  const [presupuestos, setPresupuestos] = useState<Presupuesto[]>([])
  const [resumenServidor, setResumenServidor] =
    useState<ResumenPresupuestosResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const hasPresupuestosRef = useRef(false)
  const [showDescargarExcel, setShowDescargarExcel] = useState(false)
  const [subiendoLimiteIds, setSubiendoLimiteIds] = useState<Set<string>>(() => new Set())
  const subiendoLimiteIdsRef = useRef<Set<string>>(new Set())
  
  // Data for forms
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [billeteras, setBilleteras] = useState<Billetera[]>([])

  // History Drawer States
  const [showHistory, setShowHistory] = useState(false)
  const [selectedPresupuesto, setSelectedPresupuesto] = useState<Presupuesto | null>(null)
  const [historial, setHistorial] = useState<PeriodoPresupuesto[]>([])
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [sugerencia, setSugerencia] = useState<SugerenciaRubro | null>(null)

  const fetchPresupuestos = useCallback(async (signal?: AbortSignal) => {
    setLoading(true)
    setLoadError(null)
    try {
      const data = await presupuestoService.getPresupuestos(activeTab, signal)
      const [sug, resServ] = activeTab === 'activo'
        ? await Promise.all([
            presupuestoService.getSugerenciaRubro(signal).catch(() => null),
            presupuestoService.getResumen(signal).catch(() => null),
          ])
        : [null, null]
      if (!signal?.aborted) {
        setPresupuestos(data)
        hasPresupuestosRef.current = data.length > 0
        setSugerencia(sug)
        setResumenServidor(resServ)
      }
    } catch (err) {
      if (isRequestCanceled(err, signal)) {
        return
      }
      const msg = getErrorMessage(err, 'No se pudieron cargar los presupuestos. Probá de nuevo.')
      if (hasPresupuestosRef.current) {
        sileo.error({ title: msg })
      } else {
        setLoadError(msg)
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false)
      }
    }
  }, [activeTab])

  const handleRetryPresupuestos = useCallback(() => {
    if (loading) return
    setLoadError(null)
    void fetchPresupuestos()
  }, [loading, fetchPresupuestos])

  const handleSubirLimite = async (p: Presupuesto) => {
    if (!p.sugerencia_limite || subiendoLimiteIdsRef.current.has(p.id)) return
    subiendoLimiteIdsRef.current.add(p.id)
    setSubiendoLimiteIds((prev) => new Set(prev).add(p.id))
    try {
      await presupuestoService.subirLimite(p.id, p.sugerencia_limite.monto)
      sileo.success({ title: 'Límite actualizado.' })
      fetchPresupuestos()
    } catch (err: unknown) {
            sileo.error({
        title: getErrorMessage(err, 'No se pudo cambiar el límite. Probá de nuevo.'),
      })
    } finally {
      subiendoLimiteIdsRef.current.delete(p.id)
      setSubiendoLimiteIds((prev) => {
        const next = new Set(prev)
        next.delete(p.id)
        return next
      })
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    const timer = setTimeout(() => {
      void fetchPresupuestos(controller.signal)
    }, 0)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [fetchPresupuestos])

  // Auto-refresco en vivo ante eventos SSE de actualización de datos
  useEffect(() => {
    if (lastDataUpdate?.entidad === 'presupuestos' || lastDataUpdate?.entidad === 'transacciones') {
      const controller = new AbortController()
      const timer = setTimeout(() => {
        void fetchPresupuestos(controller.signal)
      }, 0)
      return () => {
        clearTimeout(timer)
        controller.abort()
      }
    }
  }, [lastDataUpdate?.timestamp, lastDataUpdate?.entidad, fetchPresupuestos])

  useEffect(() => {
    const controller = new AbortController()
    const loadData = async () => {
      try {
        const [cats, bills] = await Promise.all([
          categoriaService.getCategorias(),
          billeteraService.list(controller.signal).catch(() => [])
        ])
        if (!controller.signal.aborted) {
          setCategorias(cats.filter(c => c.tipo === 'egreso'))
          setBilleteras(bills)
        }
      } catch (err) {
        if (err instanceof Error && (err.name === 'AbortError' || err.name === 'CanceledError')) {
          return
        }
        console.error(err)
      }
    }
    loadData()
    return () => {
      controller.abort()
    }
  }, [])

  const handleOpenNew = useCallback(() => {
    open('presupuesto', {
      data: {
        presupuesto: null,
        categorias,
        onSuccess: fetchPresupuestos
      }
    })
  }, [categorias, open, fetchPresupuestos])

  const handleEdit = useCallback((p: Presupuesto) => {
    open('presupuesto', {
      data: {
        presupuesto: p,
        categorias,
        onSuccess: fetchPresupuestos
      }
    })
  }, [categorias, open, fetchPresupuestos])

  const handleDetails = useCallback((p: Presupuesto) => {
    open('presupuestoDetail', {
      data: {
        presupuesto: p,
        categorias,
        billeteras,
        onSuccess: fetchPresupuestos
      }
    })
  }, [open, categorias, billeteras, fetchPresupuestos])

  const handlePause = (p: Presupuesto) => {
    confirm({
      title: '¿Pausás este presupuesto?',
      description: 'No vas a recibir alertas de este presupuesto mientras esté pausado.',
      variant: 'warning',
      confirmLabel: 'Pausar',
      onConfirm: async () => {
        try {
          await presupuestoService.pausarPresupuesto(p.id)
          sileo.success({ title: 'Presupuesto pausado.' })
          fetchPresupuestos()
        } catch (err: unknown) {
          sileo.error({
            title: getErrorMessage(err, 'No se pudo pausar el presupuesto. Probá de nuevo.'),
          })
        }
      }
    })
  }

  const handleResume = (id: string) => {
    confirm({
      title: '¿Reactivás este presupuesto?',
      description: 'Vas a volver a recibir alertas cuando te acerques al límite.',
      variant: 'default',
      confirmLabel: 'Reactivar',
      onConfirm: async () => {
        try {
          await presupuestoService.reanudarPresupuesto(id)
          sileo.success({ title: 'Presupuesto reanudado.' })
          fetchPresupuestos()
        } catch (err: unknown) {
          sileo.error({
            title: getErrorMessage(err, 'No se pudo reactivar el presupuesto. Probá de nuevo.'),
          })
        }
      }
    })
  }

  const handleDelete = (p: Presupuesto) => {
    confirm({
      title: '¿Eliminás este presupuesto?',
      description: 'Se borra con sus períodos anteriores. Tus gastos no cambian.',
      variant: 'danger',
      confirmLabel: 'Eliminar presupuesto',
      cancelLabel: 'Cancelar',
      onConfirm: async () => {
        try {
          await presupuestoService.eliminarPresupuesto(p.id)
          sileo.success({ title: 'Presupuesto eliminado.' })
          fetchPresupuestos()
        } catch (err: unknown) {
          sileo.error({
            title: getErrorMessage(err, 'No se pudo eliminar el presupuesto. Probá de nuevo.'),
          })
        }
      }
    })
  }

  const handleViewHistory = async (p: Presupuesto) => {
    setSelectedPresupuesto(p)
    setShowHistory(true)
    setLoadingHistory(true)
    try {
      const data = await presupuestoService.getHistorial(p.id)
      setHistorial(data)
    } catch (err: unknown) {
            sileo.error({
        title: getErrorMessage(err, 'No se pudo cargar el historial. Probá de nuevo.'),
      })
    } finally {
      setLoadingHistory(false)
    }
  }

  const summaryItems = useMemo<ComponentProps<typeof PageSummaryBar>['items']>(() => {
    if (!resumenServidor) return []
    const items: ComponentProps<typeof PageSummaryBar>['items'] = []

    if (resumenServidor.cantidad_cobro_a_cobro > 0) {
      const gastadoLabel = resumenServidor.gastado
        .map((g) => formatMonto(g.monto, g.moneda))
        .join(' + ')
      const gastadoCorto = resumenServidor.gastado
        .map((g) => formatMontoCorto(g.monto, g.moneda))
        .join(' + ')
      const limiteLabel =
        resumenServidor.limite.length > 0
          ? resumenServidor.limite
              .map((l) => formatMonto(l.monto, l.moneda))
              .join(' + ')
          : null

      items.push({
        label: 'Gastado en este período',
        value: gastadoLabel,
        valorCorto: gastadoCorto,
        highlight: true,
        notice: limiteLabel
          ? {
              icon: <Target size={13} />,
              tooltip:
                `Límite total de tus presupuestos de cobro a cobro: ${limiteLabel}`,
              text: (
                <>
                  Límite total de tus presupuestos de cobro a cobro:{' '}
                  <strong>{limiteLabel}</strong>
                </>
              ),
            }
          : undefined,
      })

      if (resumenServidor.porcentaje !== null) {
        const pctNum = resumenServidor.porcentaje
        const pctLabel = `${String(pctNum).replace('.', ',')}%`
        items.push({
          label: 'Del límite total',
          value: pctLabel,
          tone:
            pctNum >= 80
              ? 'negative'
              : pctNum >= 60
                ? 'warning'
                : 'positive',
        })
      }
    }

    const enRiesgo = resumenServidor.en_riesgo
    items.push({
      label: 'En riesgo',
      value: `${enRiesgo} ${enRiesgo === 1 ? 'presupuesto' : 'presupuestos'}`,
      tone: enRiesgo > 0 ? 'negative' : 'positive',
    })

    return items
  }, [resumenServidor])

  return (
    <div className={styles.page}>
      
      {/* ── Page Header ────────────────────────────────────────────────────── */}
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <h1>
            <TextoConAyuda
              texto="Presupuestos"
              ayuda={AYUDAS.presupuestos}
              permitirSaltoBoton
            />
          </h1>
          <p className={styles.subtitle}>
            Controlá tus límites de gasto por categoría
          </p>
        </div>
        <div className={styles.actions}>
          {esCelular ? (
            <IconButton
              variant="subtle"
              size="md"
              onClick={() => setShowDescargarExcel(true)}
              aria-label="Descargar en Excel"
              title="Descargar en Excel"
            >
              <Download size={16} />
            </IconButton>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              shape="pill"
              leftIcon={<Download size={15} />}
              onClick={() => setShowDescargarExcel(true)}
              title="Descargar en Excel"
            >
              Descargar en Excel
            </Button>
          )}
          <Button
            variant="primary"
            size="sm"
            shape="pill"
            leftIcon={<Plus size={15} strokeWidth={2.5} />}
            onClick={handleOpenNew}
          >
            <span>Nuevo<span className={styles.btnSuffix}> presupuesto</span></span>
          </Button>
        </div>
      </div>

      {/* ── Hero Resumen (Desktop) ─────────────────────────────────────────── */}
      {activeTab === 'activo' && (
        loading && presupuestos.length === 0 ? (
          <SummaryBarSkeleton items={3} mobileVariant="none" />
        ) : !loading && presupuestos.length > 0 && summaryItems.length > 0 ? (
          <PageSummaryBar mobileVariant="none" items={summaryItems} />
        ) : null
      )}

      {/* ── Controls Row (Tabs) ──────────────────────────────── */}
      <div className={styles.controlsRow}>
        <SegmentedControl<'activo' | 'pausado'>
          options={[
            { value: 'activo', label: 'Activos' },
            { value: 'pausado', label: 'Pausados' },
          ]}
          value={activeTab}
          onChange={setActiveTab}
          ariaLabel="Estado de los presupuestos"
          size="md"
        />
      </div>

      {/* ── Content ────────────────────────────────────────────────────────── */}
      <div className={styles.content}>
        {loading ? (
          <PresupuestosSkeleton count={3} />
        ) : loadError && presupuestos.length === 0 ? (
          <ErrorState
            title="No se pudieron cargar tus presupuestos."
            description={loadError}
            onRetry={handleRetryPresupuestos}
            retrying={loading}
          />
        ) : presupuestos.length === 0 ? (
          <EmptyState
            icon={PieChart}
            title={activeTab === 'activo' ? 'Todavía no configuraste ningún presupuesto.' : 'Sin presupuestos pausados'}
            description={
              activeTab === 'activo' 
                ? 'Definí un límite de gasto para tus categorías y Argentum te avisará si te pasás.' 
                : 'No tenés presupuestos en estado pausado.'
            }
            actionLabel={activeTab === 'activo' ? 'Crear mi primer presupuesto' : undefined}
            onActionClick={handleOpenNew}
          />
        ) : esCelular ? (
          <div className={styles.mobileChartContainer}>
            <BudgetBarChart
              presupuestos={presupuestos}
              onSubirLimite={handleSubirLimite}
              subiendoLimiteIds={subiendoLimiteIds}
              onEdit={handleEdit}
              onPause={handlePause}
              onResume={handleResume}
              onDelete={handleDelete}
              onHistory={handleViewHistory}
            />
          </div>
        ) : (
          <div className={styles.desktopGrid}>
            {presupuestos.map(p => (
              <BudgetCard 
                key={p.id} 
                presupuesto={p} 
                onDetails={() => handleDetails(p)}
                onSubirLimite={() => handleSubirLimite(p)}
                subiendoLimite={subiendoLimiteIds.has(p.id)}
                onEdit={() => handleEdit(p)}
                onPause={() => handlePause(p)}
                onResume={() => handleResume(p.id)}
                onDelete={() => handleDelete(p)}
                onHistory={() => handleViewHistory(p)}
              />
            ))}
          </div>
        )}
      </div>

      {activeTab === 'activo' && !loading && sugerencia && (
        <SugerenciaRubroCard
          sugerencia={sugerencia}
          onArmar={() => {
            open('presupuesto', {
              data: {
                presupuesto: null,
                categorias,
                sugerencia: {
                  nombre: sugerencia.categoria,
                  categoria_id: sugerencia.categoria_id,
                  monto: sugerencia.monto,
                  moneda: sugerencia.moneda,
                },
                onSuccess: fetchPresupuestos,
              },
            })
          }}
        />
      )}

      <BudgetHistoryModal 
        open={showHistory}
        onClose={() => setShowHistory(false)}
        presupuesto={selectedPresupuesto}
        historial={historial}
        loading={loadingHistory}
        onSubirLimite={() => {
          setShowHistory(false)
          if (selectedPresupuesto) {
            handleSubirLimite(selectedPresupuesto)
          }
        }}
      />

      <DescargarExcelModal
        isOpen={showDescargarExcel}
        onClose={() => setShowDescargarExcel(false)}
      />
    </div>
  )
}
