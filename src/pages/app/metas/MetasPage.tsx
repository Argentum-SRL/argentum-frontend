import { useState, useEffect, useCallback, useMemo } from 'react'
import { 
  Plus, 
  Target
} from '@/components/ui/icons'
import styles from './MetasPage.module.css'
import goalsService from '@/services/goals.service'
import billeteraService from '@/services/billetera.service'
import type { Goal } from '@/types/goals'
import { EstadoMeta } from '@/types/goals'
import type { Billetera } from '@/types'
import { formatMonto, formatMontoCorto } from '@/utils/format'
import { sileo } from 'sileo'
import { useModal } from '@/hooks/useModal'
import { getErrorMessage } from '@/utils/errorMessages'
import GoalCard from '@/components/goals/GoalCard'
import GoalsBarChart from './GoalsBarChart'
import { EmptyState, PageSummaryBar, GoalsSkeleton } from '@/components/ui'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { useTituloPagina } from '@/hooks/useTituloPagina'

export default function MetasPage() {
  useTituloPagina('Metas')
  const { open, confirm } = useModal()

  const [activeTab, setActiveTab] = useState<'activa' | 'completada' | 'pausada'>('activa')
  const [goals, setGoals] = useState<Goal[]>([])
  const [billeteras, setBilleteras] = useState<Billetera[]>([])
  const [loading, setLoading] = useState(true)

  const fetchGoals = useCallback(async (signal?: AbortSignal) => {
    try {
      const data = await goalsService.getGoals(undefined, signal)
      if (!signal?.aborted) {
        setGoals(data)
      }
    } catch (err) {
      if (err instanceof Error && (err.name === 'AbortError' || err.name === 'CanceledError')) {
        return
      }
            sileo.error({
        title: getErrorMessage(err, 'No se pudieron cargar las metas. Probá de nuevo.'),
      })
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
    await Promise.all([fetchGoals(signal), fetchBilleteras(signal)])
  }, [fetchGoals, fetchBilleteras])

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
    const activeOnes = goals.filter(g => g.estado === 'activa')
    const totalObjetivoARS = activeOnes.filter(g => (g.moneda || 'ARS') === 'ARS').reduce((acc, g) => acc + Number(g.monto_objetivo), 0)
    const totalAhorradoARS = activeOnes.filter(g => (g.moneda || 'ARS') === 'ARS').reduce((acc, g) => acc + Number(g.monto_actual), 0)
    const totalObjetivoUSD = activeOnes.filter(g => g.moneda === 'USD').reduce((acc, g) => acc + Number(g.monto_objetivo), 0)
    const totalAhorradoUSD = activeOnes.filter(g => g.moneda === 'USD').reduce((acc, g) => acc + Number(g.monto_actual), 0)
    
    return {
      totalObjetivoARS,
      totalAhorradoARS,
      totalObjetivoUSD,
      totalAhorradoUSD,
      completadas: goals.filter(g => g.estado === 'completada').length
    }
  }, [goals])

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
    const nuevoEstado = g.estado === EstadoMeta.ACTIVA ? EstadoMeta.PAUSADA : EstadoMeta.ACTIVA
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
    }
  }, [fetchAll])

  const handleDelete = useCallback((g: Goal) => {
    if (g.monto_actual > 0) {
      confirm({
        title: 'Meta con fondos acumulados',
        description: `Esta meta todavía tiene ${formatMonto(g.monto_actual, g.moneda as 'ARS' | 'USD')} ahorrados. Tenés que retirar el saldo antes de poder eliminarla.`,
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
          <button className={styles.nuevaBtn} onClick={handleCreate}>
            <Plus size={16} strokeWidth={2.5} />
            Nueva<span className={styles.btnSuffix}> meta</span>
          </button>
        </div>
      </div>

      {/* ── Barra de resumen (Desktop) ────────────────────────────────────── */}
      {!loading && goals.length > 0 && (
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
      )}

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
        {loading ? (
          <GoalsSkeleton count={3} />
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
        ) : (
          <>
            {/* Mobile Comparative Bar Chart (< 768px) */}
            <div className={styles.mobileChartContainer}>
              <GoalsBarChart 
                goals={filteredGoals}
                onEdit={handleEdit}
                onContribute={handleContribute}
                onDetails={(id) => {
                  const found = goals.find(g => g.id === id)
                  if (found) handleDetails(found)
                }}
                onToggleStatus={handleToggleStatus}
                onDelete={handleDelete}
              />
            </div>

            {/* Desktop View (>= 768px) - Siempre Tarjetas */}
            <div className={styles.desktopGrid}>
              {filteredGoals.map(g => (
                <GoalCard 
                  key={g.id} 
                  goal={g} 
                  onContribute={() => handleContribute(g)}
                  onDetails={() => handleDetails(g)}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
