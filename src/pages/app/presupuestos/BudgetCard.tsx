import { useMemo } from 'react'
import {
  Calendar,
  PieChart,
  ArrowLeftRight,
  TrendingUp,
  Target,
  ArrowRight,
  SlidersHorizontal
} from '@/components/ui/icons'
import { Button, MontoFit } from '@/components/ui'
import type { Presupuesto } from '@/types'
import { formatMonto, formatMontoCorto, formatFechaCorta } from '@/utils/format'
import { SubcategoriaIcon } from '@/components/ui/SubcategoriaIcon'
import { etiquetaPeriodoPresupuesto } from '@/lib/utils/presupuesto.utils'
import styles from './BudgetCard.module.css'

interface BudgetCardProps {
  presupuesto: Presupuesto
  onDetails: () => void
  onSubirLimite?: () => void
  subiendoLimite?: boolean
  onEdit?: () => void
  onPause?: () => void
  onResume?: () => void
  onDelete?: () => void
  onHistory?: () => void
}

export default function BudgetCard({
  presupuesto,
  onDetails,
  onSubirLimite,
  subiendoLimite,
}: BudgetCardProps) {
  const p = presupuesto.periodo_actual
  const limite = Number(p?.monto_limite || presupuesto.monto || 1)
  const gastado = Number(p?.monto_usado || 0)
  const porcentaje = p && Number.isFinite(p.porcentaje_usado) ? p.porcentaje_usado : (limite > 0 ? (gastado / limite) * 100 : 0)
  const disponible = Number(p?.restante ?? presupuesto.monto ?? 0)
  const excedido = Number(p?.excedido ?? 0)
  const isSuperado = porcentaje >= 100
  const isAlerta = porcentaje >= 80 && porcentaje < 100
  const isPaused = presupuesto.estado === 'pausado'
  const moneda = presupuesto.moneda || 'ARS'

  // Dynamic progress fill styling
  const progressFillStyle = useMemo(() => {
    let color = 'var(--success)'
    if (isSuperado) color = 'var(--error)'
    else if (isAlerta) color = 'var(--warning)'

    const pct = Math.max(0, Math.min(porcentaje, 100))
    return {
      transform: `translateX(calc(-100% + ${pct}%))`,
      backgroundColor: color
    }
  }, [porcentaje, isSuperado, isAlerta])

  // Avatar tint styling
  const avatarStyle = useMemo(() => {
    if (isSuperado) {
      return {
        backgroundColor: 'rgba(var(--error-rgb), 0.12)',
        color: 'var(--error)',
        borderColor: 'rgba(var(--error-rgb), 0.25)'
      }
    }
    if (isAlerta) {
      return {
        backgroundColor: 'rgba(var(--warning-rgb), 0.12)',
        color: 'var(--warning-text)',
        borderColor: 'rgba(var(--warning-rgb), 0.25)'
      }
    }
    if (isPaused) {
      return {
        backgroundColor: 'var(--surface-alt)',
        color: 'var(--text-3)',
        borderColor: 'var(--border)'
      }
    }
    return {
      backgroundColor: 'rgba(var(--primary-rgb), 0.08)',
      color: 'var(--primary)',
      borderColor: 'rgba(var(--primary-rgb), 0.18)'
    }
  }, [isSuperado, isAlerta, isPaused])

  // Primary category for icon
  const primaryCat = presupuesto.categorias && presupuesto.categorias.length > 0
    ? presupuesto.categorias[0]
    : null

  const percentBadgeColor = useMemo(() => {
    if (isSuperado) return 'var(--error)'
    if (isAlerta) return 'var(--warning-text)'
    return 'var(--text)'
  }, [isSuperado, isAlerta])

  return (
    <div
      className={`${styles.card} ${isPaused ? styles.cardPaused : ''} ${isSuperado ? styles.cardSuperado : ''}`}
      onClick={onDetails}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        const target = e.target as HTMLElement
        const closestInteractive = target.closest('button, a, input, select, textarea, [role="button"]')
        if (closestInteractive && closestInteractive !== e.currentTarget) return
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onDetails()
        }
      }}
    >
      {/* ── Card Header ────────────────────────────────────────── */}
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.budgetAvatar} style={avatarStyle}>
            {primaryCat ? (
              <SubcategoriaIcon 
                nombre={primaryCat.es_subcategoria ? primaryCat.nombre : null} 
                parentCategory={primaryCat.es_subcategoria ? null : primaryCat.nombre} 
                size={20} 
              />
            ) : (
              <PieChart size={18} strokeWidth={2.2} />
            )}
          </div>
          <div className={styles.headerText}>
            <div className={styles.titleRow}>
              <h3 className={styles.budgetTitle} title={presupuesto.nombre}>
                {presupuesto.nombre}
              </h3>
              {presupuesto.moneda === 'USD' && (
                <span className={styles.currencyTag}>Dólares</span>
              )}
              <span className={styles.periodTag}>{etiquetaPeriodoPresupuesto(presupuesto.periodo)}</span>
            </div>
            <div className={styles.metaRow}>
              <Calendar size={12} className={styles.metaIcon} />
              <span>{p ? `Vence el ${formatFechaCorta(p.fecha_fin)}` : 'Sin periodo activo'}</span>
            </div>
          </div>
        </div>

        {/* Status Badges */}
        <div className={styles.headerRight}>
          {isPaused ? (
            <span className={styles.statusPillPaused}>Pausado</span>
          ) : isSuperado ? (
            <span className={styles.statusPillSuperado}>Superado</span>
          ) : isAlerta ? (
            <span className={styles.statusPillAlerta}>En alerta</span>
          ) : null}
        </div>
      </div>

      {/* ── Category Micro-chips ──────────────────────────────── */}
      {presupuesto.categorias && presupuesto.categorias.length > 0 ? (
        <div className={styles.categoryChips}>
          {presupuesto.categorias.slice(0, 2).map((c, i) => (
            <span key={i} className={styles.chip} title={c.nombre}>
              <SubcategoriaIcon 
                nombre={c.es_subcategoria ? c.nombre : null} 
                parentCategory={c.es_subcategoria ? null : c.nombre} 
                size={12} 
              />
              <span className={styles.chipText}>{c.nombre}</span>
            </span>
          ))}
          {presupuesto.categorias.length > 2 && (
            <span className={styles.chipMore}>
              +{presupuesto.categorias.length - 2}
            </span>
          )}
        </div>
      ) : (
        <div className={styles.categoryChips}>
          <span className={styles.chip} title="Solo suma gastos asignados a mano">
            <SlidersHorizontal size={12} aria-hidden="true" />
            <span className={styles.chipText}>Solo manual</span>
          </span>
        </div>
      )}

      {/* ── Financial Hero Metrics ─────────────────────────────── */}
      <div className={styles.metricsSection}>
        <div className={styles.amountsRow}>
          <div className={styles.spentGroup}>
            <span className={styles.metricsLabel}>Gastado</span>
            <div className={styles.spentValue}>
              <MontoFit
                completo={formatMonto(gastado, moneda)}
                corto={formatMontoCorto(gastado, moneda)}
              />
            </div>
          </div>

          <div className={styles.limitGroup}>
            <span className={styles.metricsLabel}>Límite</span>
            <div className={styles.limitValue}>
              <MontoFit
                completo={formatMonto(limite, moneda)}
                corto={formatMontoCorto(limite, moneda)}
              />
            </div>
          </div>
        </div>

        {/* Progress Track */}
        <div className={styles.progressTrack}>
          <div 
            className={styles.progressFill} 
            style={progressFillStyle}
          />
        </div>

        {/* Progress Meta (Percentage + Delta) */}
        <div className={styles.progressMeta}>
          <span className={styles.percentBadge} style={{ color: percentBadgeColor }}>
            {porcentaje.toFixed(1)}%
          </span>
          <span className={styles.remainingText}>
            {!p ? (
              <span>Sin período en curso</span>
            ) : isSuperado ? (
              <span className={styles.exceededNote}>
                <span className={styles.remainingPrefix}>Excedido por</span>
                <strong className={styles.exceededAmount}>
                  <MontoFit
                    completo={formatMonto(excedido, moneda)}
                    corto={formatMontoCorto(excedido, moneda)}
                  />
                </strong>
              </span>
            ) : (
              <>
                <span className={styles.remainingPrefix}>Te quedan</span>
                <span className={styles.remainingAmount}>
                  <MontoFit
                    completo={formatMonto(disponible, moneda)}
                    corto={formatMontoCorto(disponible, moneda)}
                  />
                </span>
              </>
            )}
          </span>
        </div>

        {/* Bimonetary Conversion Notice */}
        {p && (p.monto_convertido ?? 0) > 0 && (
          <div className={styles.conversionNotice}>
            <ArrowLeftRight size={11} />
            <span>Incluye {formatMonto(p.monto_convertido!, moneda)} convertidos de otra moneda</span>
          </div>
        )}

        {presupuesto.ritmo_texto && (
          <div className={styles.conversionNotice}>
            <TrendingUp size={11} />
            <span>{presupuesto.ritmo_texto}</span>
          </div>
        )}

        {presupuesto.sugerencia_limite && (
          <div
            className={styles.sugerenciaBox}
            role="button"
            tabIndex={0}
            aria-label={presupuesto.sugerencia_limite.texto}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              const target = e.target as HTMLElement
              const closestInteractive = target.closest('button, a, input, select, textarea, [role="button"]')
              if (closestInteractive && closestInteractive !== e.currentTarget) return
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                e.stopPropagation()
                onSubirLimite?.()
              }
            }}
          >
            <div className={styles.sugerenciaInfo}>
              <Target size={11} className={styles.sugerenciaIcon} />
              <span className={styles.sugerenciaTexto}>
                {presupuesto.sugerencia_limite.texto}
              </span>
            </div>
            <Button
              variant="secondary"
              size="sm"
              shape="pill"
              loading={subiendoLimite}
              rightIcon={<ArrowRight size={14} />}
              onClick={(e) => {
                e.stopPropagation()
                onSubirLimite?.()
              }}
            >
              {presupuesto.sugerencia_limite.boton}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
