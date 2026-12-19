import { useState, useRef, type CSSProperties } from 'react'
import { 
  Trophy, 
  TrendingUp,
  Plus, 
  Edit, 
  PauseCircle, 
  PlayCircle, 
  Trash2, 
  ChevronRight,
  Eye
} from '@/components/ui/icons'
import { IconButton, MontoFit } from '@/components/ui'
import Modal from '@/components/ui/Modal/Modal'
import type { Goal } from '@/types/goals'
import { EstadoMeta } from '@/types/goals'
import { formatMonto, formatMontoCorto } from '@/utils/format'
import { useViewport } from '@/hooks/useViewport'
import { useTheme } from '@/hooks/useTheme'
import { useColumnasConAsomo } from '@/hooks/useColumnasConAsomo'
import { useScrollFade } from '@/hooks/useScrollFade'
import styles from './GoalsBarChart.module.css'
import { ahorradoDeMeta } from '@/lib/utils/metas.utils'

interface GoalsBarChartProps {
  goals: Goal[]
  onEdit: (goal: Goal) => void
  onContribute: (goal: Goal) => void
  onDetails: (id: string) => void
  onToggleStatus: (goal: Goal) => void
  busyGoalId?: string | null
  onDelete?: (goal: Goal) => void
}

/**
 * Curated soft pastel palette identical to BudgetBarChart.
 */
const PASTEL_PALETTE = [
  { bg: '#FED7AA', border: 'rgba(249, 115, 22, 0.45)', text: '#431407', darkBg: '#7C2D12', darkBorder: 'rgba(251, 146, 60, 0.55)', darkText: '#FFEDD5' }, // Peach / Orange
  { bg: '#FBCFE8', border: 'rgba(236, 72, 153, 0.45)', text: '#500724', darkBg: '#831843', darkBorder: 'rgba(244, 114, 182, 0.55)', darkText: '#FCE7F3' }, // Pink
  { bg: '#FDA4AF', border: 'rgba(244, 63, 94, 0.45)',  text: '#4C0519', darkBg: '#881337', darkBorder: 'rgba(251, 113, 133, 0.55)', darkText: '#FFE4E6' }, // Coral / Salmon
  { bg: '#BAE6FD', border: 'rgba(14, 165, 233, 0.45)', text: '#082F49', darkBg: '#0C4A6E', darkBorder: 'rgba(56, 189, 248, 0.55)', darkText: '#E0F2FE' }, // Sky Blue
  { bg: '#A7F3D0', border: 'rgba(16, 185, 129, 0.45)', text: '#022C22', darkBg: '#064E3B', darkBorder: 'rgba(52, 211, 153, 0.55)', darkText: '#D1FAE5' }, // Mint / Green
  { bg: '#DDD6FE', border: 'rgba(139, 92, 246, 0.45)', text: '#2E1065', darkBg: '#4C1D95', darkBorder: 'rgba(167, 139, 250, 0.55)', darkText: '#EDE9FE' }, // Lavender / Violet
  { bg: '#FEF08A', border: 'rgba(234, 179, 8, 0.45)',  text: '#422006', darkBg: '#713F12', darkBorder: 'rgba(250, 204, 21, 0.55)', darkText: '#FEF9C3' }, // Butter / Yellow
]

/**
 * GoalsBarChart - Comparative TikTok-style vertical bar chart for savings goals.
 * Tapping on any column opens a bottom sheet modal with full actions.
 */
export default function GoalsBarChart({
  goals,
  onEdit,
  onContribute,
  onDetails,
  onToggleStatus,
  busyGoalId,
  onDelete
}: GoalsBarChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [activeGoal, setActiveGoal] = useState<Goal | null>(null)
  const { esCelular } = useViewport()
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const { ancho: columnaAncho } = useColumnasConAsomo(
    containerRef,
    goals.length,
    esCelular
      ? { base: 86, minimo: 86, gap: 16, padIzq: 28, padDer: 28 }
      : { base: 110, minimo: 86, gap: 24, padIzq: 36, padDer: 36 }
  )

  useScrollFade(containerRef, 'x', 'sm', goals.length > 0)

  if (goals.length === 0) {
    return null
  }

  const maxObjetivo = Math.max(
    ...goals.map(g => Number(g.monto_objetivo || 1)),
    1
  )

  const MIN_FRAME_HEIGHT = 130
  const MAX_FRAME_HEIGHT = 240

  return (
    <div className={styles.chartWrapper}>
      <div className={styles.chartHeader}>
        <span className={styles.chartTitle}>Metas de ahorro</span>
        <span className={styles.chartSubtitle}>
          {goals.length} {goals.length === 1 ? 'meta' : 'metas'}
        </span>
      </div>

      <div
        className={styles.scrollContainer}
        ref={containerRef}
        style={{ '--columna-ancho': `${columnaAncho}px` } as CSSProperties}
      >
        {goals.map((g, idx) => {
          const objetivo = Number(g.monto_objetivo || 1)
          const actual = ahorradoDeMeta(g)
          const porcentaje = objetivo > 0 ? (actual / objetivo) * 100 : 0
          const isCompleted = porcentaje >= 100 || g.estado === EstadoMeta.COMPLETADA
          const isPaused = g.estado === EstadoMeta.PAUSADA

          // Relative scaling of dashed frame height against max goal target
          const ratio = maxObjetivo > 0 ? Math.max(objetivo / maxObjetivo, 0.1) : 1
          const frameHeight = MIN_FRAME_HEIGHT + ratio * (MAX_FRAME_HEIGHT - MIN_FRAME_HEIGHT)

          // Fill height relative to frame height (identical logic to BudgetBarChart)
          const isOverLimit = porcentaje > 100
          const fillRatio = porcentaje / 100
          const rawFillHeight = fillRatio * frameHeight

          // Cap visual overflow height to max +35% above frame height to keep layout stable
          const MAX_OVERFLOW_MULT = 1.35
          const maxAllowedFillHeight = frameHeight * MAX_OVERFLOW_MULT
          const visualFillHeight = Math.min(rawFillHeight, maxAllowedFillHeight)
          const isCappedOverflow = rawFillHeight > maxAllowedFillHeight

          // Color personalizado amortiguado por tema o paleta pastel calibrada (>= 4.5:1 en claro y oscuro)
          const palette = PASTEL_PALETTE[idx % PASTEL_PALETTE.length]
          const barBgColor = g.color
            ? (isDark
              ? `color-mix(in srgb, ${g.color} 30%, var(--surface))`
              : `color-mix(in srgb, ${g.color} 28%, var(--surface))`)
            : (isDark ? palette.darkBg : palette.bg)
          const barBorderColor = g.color
            ? `color-mix(in srgb, ${g.color} 55%, var(--border-control))`
            : (isDark ? palette.darkBorder : palette.border)
          const contentColor = g.color
            ? 'var(--text)'
            : (isDark ? palette.darkText : palette.text)

          return (
            <div 
              key={g.id} 
              className={`${styles.columnWrapper} ${isPaused ? styles.columnPaused : ''}`}
              onClick={() => setActiveGoal(g)}
              role="button"
              tabIndex={0}
              aria-label={`Meta ${g.nombre}: ${porcentaje.toFixed(0)}% ahorrado`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  setActiveGoal(g)
                }
              }}
            >
              {/* Main Bar Column Area */}
              <div 
                className={styles.barArea} 
                style={{ height: `${MAX_FRAME_HEIGHT * 1.35}px` }}
                title={`${g.nombre}: Ahorrado ${formatMonto(actual, g.moneda as 'ARS' | 'USD')} de ${formatMonto(objetivo, g.moneda as 'ARS' | 'USD')} (${porcentaje.toFixed(0)}%)`}
              >
                {/* 1. Dashed Frame (Target Limit Indicator Outline) */}
                <div 
                  className={`${styles.dashedFrame} ${isOverLimit ? styles.dashedFrameUnder : ''}`}
                  style={{ 
                    height: `${frameHeight}px`,
                    '--dashed-frame-border': barBorderColor,
                  } as CSSProperties}
                />

                {/* 2. Solid Pastel Fill Bar (wrapped in fillTrack for capsule clipping) */}
                <div
                  className={styles.fillTrack}
                  style={{
                    height: `${isOverLimit ? visualFillHeight : frameHeight}px`,
                  }}
                >
                  <div
                    className={`${styles.solidFill} ${isOverLimit ? styles.solidFillOverflow : ''} ${isCompleted ? styles.solidFillCompleted : ''}`}
                    style={{
                      transform: `translateY(calc(100% - ${isOverLimit ? 100 : Math.max(0, Math.min(porcentaje, 100))}%))`,
                      backgroundColor: barBgColor,
                      opacity: porcentaje <= 0 ? 0 : 1
                    }}
                  />
                </div>

                {/* 3. Stacked Content Inside Bottom of the Column: Amount, % */}
                <div
                  className={styles.barContent}
                  style={{ '--bar-content-color': contentColor } as CSSProperties}
                >
                  {isCompleted && (
                    <div className={styles.iconWrapper}>
                      <Trophy size={24} color="var(--warning-text)" strokeWidth={2.5} />
                    </div>
                  )}
                  <span className={styles.spentAmount}>
                    <MontoFit
                      completo={formatMonto(actual, g.moneda as 'ARS' | 'USD')}
                      corto={formatMontoCorto(actual, g.moneda as 'ARS' | 'USD')}
                    />
                  </span>
                  <span className={styles.percentText}>
                    {porcentaje.toFixed(0)}%{isCappedOverflow ? ' ▲' : ''}
                  </span>
                </div>
              </div>

              {/* Bottom Label: Goal Name */}
              <span className={styles.budgetName} title={g.nombre}>
                {g.nombre}
              </span>
            </div>
          )
        })}
      </div>

      {/* ── Action Bottom Sheet Modal ────────────────────────────────────── */}
      <Modal
        isOpen={!!activeGoal}
        onClose={() => setActiveGoal(null)}
        showHeader={false}
        noPadding
        autoHeight
        ariaLabel={activeGoal ? `Opciones de ${activeGoal.nombre}` : 'Opciones'}
      >
        {activeGoal && (() => {
          const objetivo = Number(activeGoal.monto_objetivo || 1)
          const actual = ahorradoDeMeta(activeGoal)
          const restante = Number(activeGoal.restante ?? 0)
          const porcentaje = (actual / objetivo) * 100
          const isCompleted = porcentaje >= 100 || activeGoal.estado === EstadoMeta.COMPLETADA
          const isPaused = activeGoal.estado === EstadoMeta.PAUSADA
          const sheetGoalColor = activeGoal.color || 'var(--primary)'

          return (
            <div className={styles.sheetContent} data-modal-frame>
              {/* Sheet Header */}
              <div className={styles.sheetHeader}>
                <div className={styles.sheetTitleGroup}>
                  <div className={styles.sheetIcon}>
                    {isCompleted ? (
                      <Trophy size={22} color="var(--warning-text)" />
                    ) : (
                      <TrendingUp size={22} color={sheetGoalColor} />
                    )}
                  </div>
                  <div>
                    <h3 className={styles.sheetTitle}>{activeGoal.nombre}</h3>
                    <span className={styles.sheetBadge}>
                      {activeGoal.moneda} · {activeGoal.estado}
                    </span>
                  </div>
                </div>
                <IconButton
                  variant="close"
                  size="md"
                  onClick={() => setActiveGoal(null)}
                  aria-label="Cerrar opciones"
                />
              </div>

              <div className={styles.sheetBody} data-modal-stack>
                {/* Summary Stats Card */}
                <div className={styles.sheetSummaryCard}>
                <div className={styles.sheetSummaryRow}>
                  <span className={styles.sheetSummaryLabel}>Ahorrado</span>
                  <div className={styles.sheetSummaryValue}>
                    {formatMonto(actual, activeGoal.moneda as 'ARS' | 'USD')}{' '}
                    <span className={styles.sheetSummaryLimit}>
                      / {formatMonto(objetivo, activeGoal.moneda as 'ARS' | 'USD')}
                    </span>
                  </div>
                </div>

                <div className={styles.sheetProgressBar}>
                  <div 
                    className={styles.sheetProgressFill}
                    style={{ 
                      transform: `translateX(calc(-100% + ${Math.max(0, Math.min(porcentaje, 100))}%))`,
                      backgroundColor: isCompleted ? 'var(--success)' : sheetGoalColor
                    }}
                  />
                </div>

                <div className={styles.sheetSummaryMeta}>
                  <span>{porcentaje.toFixed(1)}% completado</span>
                  <span>
                    {isCompleted 
                      ? '¡Meta alcanzada!' 
                      : `Faltan ${formatMonto(restante, activeGoal.moneda as 'ARS' | 'USD')}`}
                  </span>
                </div>
              </div>

              {/* Action Buttons List */}
              <div className={styles.sheetActionsList} data-modal-options>
                {/* 1. Aportar / Retirar Dinero (Primary Action) */}
                <button
                  type="button"
                  className={styles.sheetActionItem}
                  onClick={() => {
                    const g = activeGoal
                    setActiveGoal(null)
                    onContribute(g)
                  }}
                >
                  <div className={`${styles.sheetActionIcon} ${styles.actionIconSuccess}`}>
                    <Plus size={18} />
                  </div>
                  <div className={styles.sheetActionText}>
                    <span className={styles.sheetActionTitle}>
                      {isCompleted ? 'Poner o sacar plata' : 'Aportar dinero'}
                    </span>
                    <span className={styles.sheetActionSubtitle}>
                      {isCompleted ? 'Retirar o sumar saldo a la meta' : 'Sumar saldo desde una de tus billeteras'}
                    </span>
                  </div>
                  <ChevronRight size={16} className={styles.sheetChevron} />
                </button>

                {/* 2. Ver Detalle y Movimientos */}
                <button
                  type="button"
                  className={styles.sheetActionItem}
                  onClick={() => {
                    const id = activeGoal.id
                    setActiveGoal(null)
                    onDetails(id)
                  }}
                >
                  <div className={styles.sheetActionIcon}>
                    <Eye size={18} />
                  </div>
                  <div className={styles.sheetActionText}>
                    <span className={styles.sheetActionTitle}>Ver detalle y movimientos</span>
                    <span className={styles.sheetActionSubtitle}>Historial de aportes, retiros y análisis</span>
                  </div>
                  <ChevronRight size={16} className={styles.sheetChevron} />
                </button>

                {/* 3. Editar */}
                <button
                  type="button"
                  className={styles.sheetActionItem}
                  onClick={() => {
                    const g = activeGoal
                    setActiveGoal(null)
                    onEdit(g)
                  }}
                >
                  <div className={styles.sheetActionIcon}>
                    <Edit size={18} />
                  </div>
                  <div className={styles.sheetActionText}>
                    <span className={styles.sheetActionTitle}>Editar meta</span>
                    <span className={styles.sheetActionSubtitle}>Modificar nombre, objetivo o fecha</span>
                  </div>
                  <ChevronRight size={16} className={styles.sheetChevron} />
                </button>

                {/* 4. Pausar / Reanudar */}
                {!isCompleted && (
                  <button
                    type="button"
                    className={styles.sheetActionItem}
                    disabled={busyGoalId === activeGoal.id}
                    aria-busy={busyGoalId === activeGoal.id}
                    onClick={() => {
                      const g = activeGoal
                      setActiveGoal(null)
                      onToggleStatus(g)
                    }}
                  >
                    <div className={`${styles.sheetActionIcon} ${isPaused ? styles.actionIconSuccess : styles.actionIconWarning}`}>
                      {isPaused ? <PlayCircle size={18} /> : <PauseCircle size={18} />}
                    </div>
                    <div className={styles.sheetActionText}>
                      <span className={styles.sheetActionTitle}>
                        {isPaused ? 'Reanudar meta' : 'Pausar meta'}
                      </span>
                      <span className={styles.sheetActionSubtitle}>
                        {isPaused ? 'Volver a sumar aportes' : 'Pausar el seguimiento de esta meta'}
                      </span>
                    </div>
                    <ChevronRight size={16} className={styles.sheetChevron} />
                  </button>
                )}

                {/* 5. Eliminar (Danger) */}
                {onDelete && (
                  <button
                    type="button"
                    className={`${styles.sheetActionItem} ${styles.sheetActionDanger}`}
                    onClick={() => {
                      const g = activeGoal
                      setActiveGoal(null)
                      onDelete(g)
                    }}
                  >
                    <div className={`${styles.sheetActionIcon} ${styles.actionIconDanger}`}>
                      <Trash2 size={18} />
                    </div>
                    <div className={styles.sheetActionText}>
                      <span className={styles.sheetActionTitle}>Eliminar meta</span>
                      <span className={styles.sheetActionSubtitle}>Borrar permanentemente de Argentum</span>
                    </div>
                    <ChevronRight size={16} className={styles.sheetChevron} />
                  </button>
                )}
              </div>
              </div>
            </div>
          )
        })()}
      </Modal>
    </div>
  )
}
