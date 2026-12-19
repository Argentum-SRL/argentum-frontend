import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { 
  Plus, 
  Target
} from '@/components/ui/icons'
import styles from './MetasPage.module.css'
import goalsService from '@/services/goals.service'
import billeteraService from '@/services/billetera.service'
import type { Goal, TotalesMetas } from '@/types/goals'
import { EstadoMeta } from '@/types/goals'
import type { Billetera } from '@/types'
import { formatMonto, formatMontoCorto } from '@/utils/format'
import { sileo } from 'sileo'
import { useModal } from '@/hooks/useModal'
import { getErrorMessage, isRequestCanceled } from '@/utils/errorMessages'
import GoalCard from '@/components/goals/GoalCard'
import GoalsBarChart from './GoalsBarChart'
import { EmptyState, ErrorState, PageSummaryBar, GoalsSkeleton, SummaryBarSkeleton, Button } from '@/components/ui'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { useTituloPagina } from '@/hooks/useTituloPagina'
import { textoMetaConPlata } from '@/lib/utils/metas.utils'
import { useViewport } from '@/hooks/useViewport'

export default function MetasPage() {
  useTituloPagina('Metas')
  const { esCelular } = useViewport()
  const { open, confirm } = useModal()

  const [activeTab, setActiveTab] = useState<'activa' | 'completada' | 'pausada'>('activa')
  const [goals, setGoals] = useState<Goal[]>([])
  const [totalesServidor, setTotalesServidor] = useState<TotalesMetas>({})
  const [billeteras, setBilleteras] = useState<Billetera[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const hasGoalsRef = useRef(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const togglingIdsRef = useRef<Set<string>>(new Set())

  const fetchGoals = useCallback(async (signal?: AbortSignal) => {
    setLoadError(null)
    try {
      const [data, tot] = await Promise.all([
        goalsService.getGoals(undefined, signal),
        goalsService.getTotales(signal).catch(() => ({} as TotalesMetas)),
      ])
      if (!signal?.aborted) {
        setGoals(data)
        hasGoalsRef.current = data.length > 0
        setTotalesServidor(tot)
      }
    } catch (err) {
      if (isRequestCanceled(err, signal)) {
        return
      }
      const msg = getErrorMessage(err, 'No se pudieron cargar las metas. Probá de nuevo.')
      if (hasGoalsRef.current) {
        sileo.error({ title: msg })
      } else {
        setLoadError(msg)
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false)
      }
    }
  }, [])

  const fetchBilleteras = useCallback(async (signal?: AbortSignal) => {
    try {
      const data = await billeteraService.list(signal)
      if (!signal?.aborted) {
        setBilleteras(data)
      }
    } catch (err) {
      if (err instanceof Error && (err.name === 'AbortError' || err.name === 'CanceledError')) {
        return
      }
      console.error(err)
    }
  }, [])

  const fetchAll = useCallback(async (signal?: AbortSignal) => {
    setLoading(true)
    setLoadError(null)
    await Promise.all([fetchGoals(signal), fetchBilleteras(signal)])
  }, [fetchGoals, fetchBilleteras])

  const handleRetryGoals = useCallback(() => {
    if (loading) return
    setLoadError(null)
    void fetchAll()
  }, [loading, fetchAll])

  useEffect(() => {
    const controller = new AbortController()

    const load = async () => {
      await Promise.resolve()
      if (!controller.signal.aborted) {
        void fetchAll(controller.signal)
      }
    }

    void load()
    return () => {
      controller.abort()
    }
  }, [fetchAll])

  const filteredGoals = useMemo(() => {
    return goals.filter(g => g.estado === activeTab)
  }, [goals, activeTab])

  const totals = useMemo(() => {
    const ars = totalesServidor.ARS
    const usd = totalesServidor.USD
    return {
      totalObjetivoARS: Number(ars?.objetivo ?? 0),
      totalAhorradoARS: Number(ars?.ahorrado ?? 0),
      totalObjetivoUSD: Number(usd?.objetivo ?? 0),
      totalAhorradoUSD: Number(usd?.ahorrado ?? 0),
      completadas: goals.filter(g => g.estado === 'completada').length,
    }
  }, [goals, totalesServidor])

  const handleCreate = () => {
    open('goal', {
      data: {
        goal: null,
        onSuccess: fetchAll
      }
    })
  }

  const handleEdit = (g: Goal) => {
    open('goal', {
      data: {
        goal: g,
        onSuccess: fetchAll
      }
    })
  }

  const handleContribute = useCallback((g: Goal) => {
    open('goalContribution', {
      data: {
        goal: g,
        billeteras,
        onSuccess: fetchAll
      }
    })
  }, [open, billeteras, fetchAll])

  const handleDetails = (g: Goal) => {
    open('goalDetail', {
      data: {
        goal: g,
        billeteras,
        onSuccess: fetchAll
      }
    })
  }

  const handleToggleStatus = useCallback(async (g: Goal) => {
    if (togglingIdsRef.current.has(g.id)) return
    const nuevoEstado = g.estado === EstadoMeta.ACTIVA ? EstadoMeta.PAUSADA : EstadoMeta.ACTIVA
    togglingIdsRef.current.add(g.id)
    setTogglingId(g.id)
    try {
      await goalsService.updateGoal(g.id, { estado: nuevoEstado })
            sileo.success({
        title:
          nuevoEstado === EstadoMeta.PAUSADA
            ? 'Meta pausada.'
            : 'Meta reanudada.',
      })
      void fetchAll()
    } catch (err: unknown) {
            sileo.error({
        title: getErrorMessage(err, 'No se pudo cambiar el estado de la meta. Probá de nuevo.'),
      })
    } finally {
      togglingIdsRef.current.delete(g.id)
      setTogglingId((curr) => (curr === g.id ? null : curr))
    }
  }, [fetchAll])

  const handleDelete = useCallback((g: Goal) => {
    const conPlata = textoMetaConPlata(g)
    if (conPlata) {
      confirm({
        title: 'Meta con fondos acumulados',
        description: conPlata,
        variant: 'warning',
        confirmLabel: 'Retirar fondos',
        cancelLabel: 'Cerrar',
        onConfirm: () => {
          handleContribute(g)
        }
      })
      return
    }

    confirm({
      title: `¿Eliminar "${g.nombre}"?`,
      description: 'Se va a borrar la meta junto con su historial de aportes y retiros. Los movimientos de tus billeteras no cambian.',
      variant: 'danger',
      confirmLabel: 'Eliminar meta',
      cancelLabel: 'Cancelar',
      onConfirm: async () => {
        try {
          await goalsService.deleteGoal(g.id)
          sileo.success({ title: 'Meta eliminada.' })
          void fetchAll()
        } catch (err: unknown) {
                    sileo.error({
            title: getErrorMessage(err, 'No se pudo eliminar la meta. Probá de nuevo.'),
          })
        }
      }
    })
  }, [confirm, fetchAll, handleContribute])

  return (
    <div className={styles.page}>
      
      {/* ── Header ────────────────────────────────────────────────────── */}
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <h1>Metas</h1>
          <p className={styles.subtitle}>Planificá tu futuro y ahorrá con propósito</p>
        </div>
        <div className={styles.actions}>
          <Button
            variant="primary"
            size="sm"
            shape="pill"
            leftIcon={<Plus size={15} strokeWidth={2.5} />}
            onClick={handleCreate}
          >
            <span>Nueva<span className={styles.btnSuffix}> meta</span></span>
          </Button>
        </div>
      </div>

      {/* ── Barra de resumen (Desktop) ────────────────────────────────────── */}
      {loading && goals.length === 0 ? (
        <SummaryBarSkeleton items={3} mobileVariant="none" />
      ) : !loading && goals.length > 0 ? (
        <PageSummaryBar
          mobileVariant="none"
          items={[
            {
              label: totals.totalObjetivoUSD > 0 ? "Ahorro acumulado en Pesos" : "Ahorro acumulado",
              value: formatMonto(totals.totalAhorradoARS, 'ARS'),
              valorCorto: formatMontoCorto(totals.totalAhorradoARS, 'ARS'),
              highlight: true,
            },
            ...(totals.totalObjetivoUSD > 0 || totals.totalAhorradoUSD > 0 ? [
              {
                label: "Ahorro acumulado en Dólares",
                value: formatMonto(totals.totalAhorradoUSD, 'USD'),
                valorCorto: formatMontoCorto(totals.totalAhorradoUSD, 'USD'),
                highlight: true,
              },
              {
                label: "Objetivo global en Dólares",
                value: formatMonto(totals.totalObjetivoUSD, 'USD'),
                valorCorto: formatMontoCorto(totals.totalObjetivoUSD, 'USD'),
              }
            ] : [
              {
                label: "Objetivo global",
                value: formatMonto(totals.totalObjetivoARS, 'ARS'),
                valorCorto: formatMontoCorto(totals.totalObjetivoARS, 'ARS'),
              }
            ]),
            {
              label: "Completadas",
              value: `${totals.completadas} meta${totals.completadas !== 1 ? 's' : ''}`,
            },
          ]}
        />
      ) : null}

      {/* ── Controls Row (Tabs) ──────────────────────────────── */}
      <div className={styles.controlsRow}>
        <SegmentedControl<'activa' | 'completada' | 'pausada'>
          options={[
            { value: 'activa', label: 'Activas' },
            { value: 'completada', label: 'Completadas' },
            { value: 'pausada', label: 'Pausadas' },
          ]}
          value={activeTab}
          onChange={setActiveTab}
          ariaLabel="Estado de las metas"
          size="md"
        />
      </div>

      {/* ── Content ──────────────────────────────────────────────────── */}
      <div className={styles.content}>
        {loading && goals.length === 0 ? (
          <GoalsSkeleton count={3} />
        ) : loadError && goals.length === 0 ? (
          <ErrorState
            title="No se pudieron cargar tus metas."
            description={loadError}
            onRetry={handleRetryGoals}
            retrying={loading}
          />
        ) : filteredGoals.length === 0 ? (
          <EmptyState
            icon={Target}
            title={activeTab === 'activa' ? 'Todavía no tenés ninguna meta guardada.' : `Sin metas ${activeTab}s`}
            description={
              activeTab === 'activa' 
                ? '¿Tenés algún objetivo en mente? Creá una meta para empezar a ahorrar.' 
                : `No tenés metas en estado ${activeTab}.`
            }
            actionLabel={activeTab === 'activa' ? 'Crear mi primera meta' : undefined}
            onActionClick={handleCreate}
          />
        ) : esCelular ? (
          <div key={`mobile-${activeTab}`} className={styles.mobileChartContainer}>
            <GoalsBarChart 
              goals={filteredGoals}
              onEdit={handleEdit}
              onContribute={handleContribute}
              onDetails={(id) => {
                const found = goals.find(g => g.id === id)
                if (found) handleDetails(found)
              }}
              onToggleStatus={handleToggleStatus}
              busyGoalId={togglingId}
              onDelete={handleDelete}
            />
          </div>
        ) : (
          <div key={`desktop-${activeTab}`} className={styles.desktopGrid}>
            {filteredGoals.map(g => (
              <GoalCard 
                key={g.id} 
                goal={g} 
                onContribute={() => handleContribute(g)}
                onDetails={() => handleDetails(g)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
