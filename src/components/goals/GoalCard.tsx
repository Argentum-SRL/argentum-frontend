import { useMemo, useState } from 'react'
import { 
  Calendar, 
  Plus,
  Trophy,
  Target,
  CheckCircle2
} from '@/components/ui/icons'
import { Button, MontoFit } from '@/components/ui'
import type { Goal } from '@/types/goals'
import { EstadoMeta } from '@/types/goals'
import { formatMonto, formatMontoCorto, formatFechaCorta } from '@/utils/format'
import { useTheme } from '@/hooks/useTheme'
import { colorMetaSeguro } from '@/styles/contraste'
import styles from './GoalCard.module.css'
import { ahorradoDeMeta } from '@/lib/utils/metas.utils'

interface GoalCardProps {
  goal: Goal
  onContribute: () => void
  onDetails: () => void
  onEdit?: () => void
  onRefresh?: () => void
}

export default function GoalCard({ goal, onContribute, onDetails }: GoalCardProps) {
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const objetivo = Number(goal.monto_objetivo || 1)
  const actual = ahorradoDeMeta(goal)
  const porcentaje = objetivo > 0 ? (actual / objetivo) * 100 : 0
  const restante = Number(goal.restante ?? 0)
  const isCompleted = porcentaje >= 100 || goal.estado === EstadoMeta.COMPLETADA
  const isPaused = goal.estado === EstadoMeta.PAUSADA
  const goalColor = colorMetaSeguro(goal.color, isDark)
  const [prevCompleted, setPrevCompleted] = useState(isCompleted)
  const [pulseComplete, setPulseComplete] = useState(false)

  if (isCompleted !== prevCompleted) {
    setPrevCompleted(isCompleted)
    if (isCompleted) {
      setPulseComplete(true)
    }
  }

  // Dynamic progress bar styling
  const progressFillStyle = useMemo(() => {
    const pct = Math.max(0, Math.min(porcentaje, 100))
    return {
      transform: `translateX(calc(-100% + ${pct}%))`,
      backgroundColor: isCompleted ? 'var(--success)' : goalColor,
    }
  }, [porcentaje, isCompleted, goalColor])

  // Avatar tint styling con guarda de contraste WCAG 2.2 AA
  const avatarStyle = useMemo(() => {
    if (isCompleted) {
      return {
        backgroundColor: 'rgba(var(--success-rgb), 0.12)',
        color: 'var(--success)',
        borderColor: 'rgba(var(--success-rgb), 0.25)'
      }
    }
    const esHexSeguro = goalColor.startsWith('#')
    return {
      backgroundColor: esHexSeguro ? `color-mix(in srgb, ${goalColor} 12%, transparent)` : 'var(--primary-subtle)',
      color: goalColor,
      borderColor: esHexSeguro ? `color-mix(in srgb, ${goalColor} 25%, transparent)` : 'var(--primary-border)'
    }
  }, [isCompleted, goalColor])

  return (
    <div 
      className={`${styles.card} ${isPaused ? styles.cardPaused : ''} ${isCompleted ? styles.cardCompleted : ''} ${pulseComplete ? styles.cardGoalPulse : ''}`}
      onAnimationEnd={(ev) => {
        if (ev.target === ev.currentTarget && pulseComplete) {
          setPulseComplete(false)
        }
      }}
      onClick={onDetails}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onDetails()
        }
      }}
    >
      {/* ── Card Header ────────────────────────────────────────── */}
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.goalAvatar} style={avatarStyle}>
            {isCompleted ? (
              <Trophy size={18} strokeWidth={2.2} />
            ) : (
              <Target size={18} strokeWidth={2.2} />
            )}
          </div>
          <div className={styles.headerText}>
            <div className={styles.titleRow}>
              <h3 className={styles.goalTitle} title={goal.nombre}>
                {goal.nombre}
              </h3>
              <span className={styles.currencyTag}>
                {goal.moneda === 'USD' ? 'Dólares' : 'Pesos'}
              </span>
            </div>
            {goal.fecha_limite && (
              <div className={styles.metaRow}>
                <Calendar size={12} className={styles.metaIcon} />
                <span>{formatFechaCorta(goal.fecha_limite)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Status indicator */}
        <div className={styles.headerRight}>
          {isPaused && (
            <span className={styles.statusPillPaused}>Pausada</span>
          )}
          {isCompleted && (
            <span className={styles.statusPillCompleted}>
              <CheckCircle2 size={11} strokeWidth={2.5} />
              Completada
            </span>
          )}
        </div>
      </div>

      {/* ── Financial Hero Metrics ─────────────────────────────── */}
      <div className={styles.metricsSection}>
        <div className={styles.amountsRow}>
          <div className={styles.savedGroup}>
            <span className={styles.metricsLabel}>Ahorrado</span>
            <div className={styles.savedValue}>
              <MontoFit
                completo={formatMonto(actual, goal.moneda as 'ARS' | 'USD')}
                corto={formatMontoCorto(actual, goal.moneda as 'ARS' | 'USD')}
              />
            </div>
          </div>

          <div className={styles.targetGroup}>
            <span className={styles.metricsLabel}>Objetivo</span>
            <div className={styles.targetValue}>
              <MontoFit
                completo={formatMonto(objetivo, goal.moneda as 'ARS' | 'USD')}
                corto={formatMontoCorto(objetivo, goal.moneda as 'ARS' | 'USD')}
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

        {/* Progress Sub-bar (Percentage + Delta) */}
        <div className={styles.progressMeta}>
          <span className={styles.percentBadge}>
            {porcentaje.toFixed(1)}%
          </span>
          <span className={styles.remainingText}>
            {isCompleted ? (
              <span className={styles.completedNote}>¡Objetivo alcanzado!</span>
            ) : (
              <>
                <span className={styles.remainingPrefix}>Faltan</span>
                <span className={styles.remainingAmount}>
                  <MontoFit
                    completo={formatMonto(restante, goal.moneda as 'ARS' | 'USD')}
                    corto={formatMontoCorto(restante, goal.moneda as 'ARS' | 'USD')}
                  />
                </span>
              </>
            )}
          </span>
        </div>
      </div>

      {/* ── Card Footer / CTA ──────────────────────────────────── */}
      <div className={styles.cardFooter}>
        <Button
          variant={isCompleted ? 'secondary' : 'primary'}
          size="sm"
          fullWidth
          leftIcon={isCompleted ? <Trophy size={14} /> : <Plus size={14} strokeWidth={2.5} />}
          onClick={(e) => { e.stopPropagation(); onContribute(); }}
        >
          {isCompleted ? 'Poner o sacar plata' : 'Aportar dinero'}
        </Button>
      </div>
    </div>
  )
}

