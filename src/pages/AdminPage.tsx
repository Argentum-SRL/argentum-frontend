import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ScrollText } from 'lucide-react'
import { sileo } from 'sileo'
import { Clock, MessageSquare, RefreshCw, Users } from '@/components/ui/icons'
import {
  AdminSummaryBarSkeleton,
  Button,
  ErrorState,
  PageSummaryBar,
  SegmentedControl,
  type SegmentedControlOption,
} from '@/components/ui'
import adminService from '@/services/adminService'
import { useViewport } from '@/hooks/useViewport'
import { getErrorMessage } from '@/utils/errorMessages'
import { formatMonto, formatMontoCorto } from '@/utils/format'
import type { AdminStats } from '@/types/admin'
import UsuariosPanel from './admin/usuarios/UsuariosPanel'
import MonitorWppPanel from './admin/components/MonitorWppPanel'
import SchedulerPanel from './admin/components/SchedulerPanel'
import RegistroPanel from './admin/registro/RegistroPanel'
import styles from './AdminPage.module.css'
import { useTituloPagina } from '@/hooks/useTituloPagina'

type AdminTab = 'usuarios' | 'whatsapp' | 'tareas' | 'registro'

const TABS_VALIDOS: readonly AdminTab[] = ['usuarios', 'whatsapp', 'tareas', 'registro']

const OPCIONES_TABS: SegmentedControlOption<AdminTab>[] = [
  { value: 'usuarios', label: 'Usuarios', icon: <Users size={16} /> },
  { value: 'whatsapp', label: 'WhatsApp\u00a0e\u00a0IA', icon: <MessageSquare size={16} /> },
  { value: 'tareas', label: 'Tareas', icon: <Clock size={16} /> },
  { value: 'registro', label: 'Registro', icon: <ScrollText size={16} /> },
]

function normalizarTab(raw: string | null): AdminTab {
  if (raw && (TABS_VALIDOS as readonly string[]).includes(raw)) {
    return raw as AdminTab
  }
  return 'usuarios'
}

export const AdminPage: React.FC = () => {
  useTituloPagina('Administración')
  const [searchParams, setSearchParams] = useSearchParams()
  const { esCelular } = useViewport()
  const rawTab = normalizarTab(searchParams.get('tab'))
  const activeTab: AdminTab = esCelular ? 'usuarios' : rawTab
  const selectedUserId = activeTab === 'usuarios' ? searchParams.get('usuario') : null

  const [stats, setStats] = useState<AdminStats | null>(null)
  const [loadingStats, setLoadingStats] = useState(true)
  const [statsError, setStatsError] = useState<string | null>(null)
  const hasStatsRef = useRef(false)
  const [reloading, setReloading] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  const cargarStats = useCallback(() => {
    setStatsError(null)
    adminService
      .getStats()
      .then((res) => {
        setStats(res.data)
        hasStatsRef.current = true
      })
      .catch((err: unknown) => {
        const msg = getErrorMessage(err, 'No se pudieron cargar los datos. Probá de nuevo.')
        if (hasStatsRef.current) {
          sileo.error({ title: msg })
        } else {
          setStatsError(msg)
        }
      })
      .finally(() => {
        setLoadingStats(false)
        setReloading(false)
      })
  }, [])

  const handleRetryStats = useCallback(() => {
    if (loadingStats || reloading) return
    setLoadingStats(true)
    setStatsError(null)
    cargarStats()
  }, [loadingStats, reloading, cargarStats])

  useEffect(() => {
    let activo = true
    adminService
      .getStats()
      .then((res) => {
        if (activo) {
          setStats(res.data)
          hasStatsRef.current = true
        }
      })
      .catch((err: unknown) => {
        if (activo) {
          const msg = getErrorMessage(err, 'No se pudieron cargar los datos. Probá de nuevo.')
          if (hasStatsRef.current) {
            sileo.error({ title: msg })
          } else {
            setStatsError(msg)
          }
        }
      })
      .finally(() => {
        if (activo) {
          setLoadingStats(false)
          setReloading(false)
        }
      })
    return () => {
      activo = false
    }
  }, [])

  const handleRefresh = () => {
    setReloading(true)
    setRefreshKey((k) => k + 1)
    if (!esCelular) {
      cargarStats()
    } else {
      setReloading(false)
    }
  }

  const handleTabChange = (nextTab: AdminTab) => {
    setSearchParams({ tab: nextTab })
  }

  const handleSelectUsuario = (id: string | null) => {
    if (id) {
      setSearchParams({ tab: 'usuarios', usuario: id })
    } else {
      setSearchParams({ tab: 'usuarios' })
    }
  }

  const summaryItems = stats
    ? [
        {
          label: 'Usuarios',
          value: String(stats.total),
          subValue: `+${stats.nuevos_7_dias} en 7 días`,
        },
        {
          label: 'Activos',
          value: String(stats.usaron_7_dias),
          subValue: `${stats.activos_pct}% del total`,
        },
        {
          label: 'En desuso',
          value: String(stats.en_desuso),
          subValue: 'más de 30 días sin usarla',
        },
        {
          label: 'Con WhatsApp',
          value: String(stats.whatsapp_vinculados),
          subValue: `de ${stats.total}`,
        },
        {
          label: 'Costo del mes',
          value: formatMonto(stats.costo_mes_ars, 'ARS'),
          valorCorto: formatMontoCorto(stats.costo_mes_ars, 'ARS'),
          subValue: stats.costo_mes_sin_dolar
            ? 'falta el dólar'
            : stats.costo_mes_fuente === 'openai'
              ? 'IA real y WhatsApp'
              : 'estimado',
        },
      ]
    : []

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <div className={styles.titleGroup}>
          <h1>Administración</h1>
          {!esCelular && <p className={styles.subtitle}>Usuarios, costos y tareas de Argentum</p>}
        </div>

        <div className={styles.headerActions}>
          <Button
            type="button"
            variant="secondary"
            shape="pill"
            disabled={reloading}
            onClick={handleRefresh}
            leftIcon={<RefreshCw size={16} className={reloading ? styles.spinIcon : undefined} />}
          >
            Actualizar
          </Button>
        </div>
      </header>

      {!esCelular && (
        <>
          {loadingStats && !stats ? (
            <AdminSummaryBarSkeleton />
          ) : statsError && !stats ? (
            <ErrorState
              variant="compact"
              title="No se pudo cargar el resumen de administración."
              description={statsError}
              onRetry={handleRetryStats}
              retrying={loadingStats || reloading}
            />
          ) : (
            stats && (
              <div className={styles.contentIn}>
                <PageSummaryBar items={summaryItems} />
              </div>
            )
          )}

          <div className={styles.tabsWrap}>
            <SegmentedControl<AdminTab>
              options={OPCIONES_TABS}
              value={activeTab}
              onChange={handleTabChange}
              layout="inline"
              size="md"
              ariaLabel="Secciones de administración"
            />
          </div>
        </>
      )}

      <div key={esCelular ? 'usuarios' : activeTab} className={styles.contentIn}>
        {(esCelular || activeTab === 'usuarios') && (
          <UsuariosPanel
            selectedUserId={selectedUserId}
            refreshKey={refreshKey}
            onSelectUser={handleSelectUsuario}
            onStatsRefresh={() => void cargarStats()}
          />
        )}

        {!esCelular && activeTab === 'whatsapp' && (
          <MonitorWppPanel
            refreshKey={refreshKey}
            onSelectUsuario={(id) => setSearchParams({ tab: 'usuarios', usuario: id })}
          />
        )}

        {!esCelular && activeTab === 'tareas' && <SchedulerPanel refreshKey={refreshKey} />}

        {!esCelular && activeTab === 'registro' && <RegistroPanel refreshKey={refreshKey} />}
      </div>
    </div>
  )
}

export default AdminPage
