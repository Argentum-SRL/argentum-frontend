import { useState, useRef, type CSSProperties } from 'react'
import { 
  History, 
  Edit, 
  PauseCircle, 
  PlayCircle, 
  Trash2,
  ChevronRight,
  TrendingUp
} from '@/components/ui/icons'
import { Button, IconButton, MontoFit } from '@/components/ui'
import Modal from '@/components/ui/Modal/Modal'
import type { Presupuesto } from '@/types'
import { formatMonto, formatMontoCorto, formatFechaCorta } from '@/utils/format'
import { useViewport } from '@/hooks/useViewport'
import { useTheme } from '@/hooks/useTheme'
import { useColumnasConAsomo } from '@/hooks/useColumnasConAsomo'
import { useScrollFade } from '@/hooks/useScrollFade'
import { SubcategoriaIcon } from '@/components/ui/SubcategoriaIcon'
import styles from './BudgetBarChart.module.css'

interface BudgetBarChartProps {
  presupuestos: Presupuesto[]
  onSubirLimite: (p: Presupuesto) => void
  subiendoLimiteIds?: Set<string>
  onEdit: (p: Presupuesto) => void
  onPause: (p: Presupuesto) => void
  onResume: (id: string) => void
  onDelete: (p: Presupuesto) => void
  onHistory: (p: Presupuesto) => void
}

/**
 * Curated soft pastel palette matching the TikTok viral comparative bar chart reference.
 */
const PASTEL_PALETTE = [
  { bg: '#FED7AA', border: 'rgba(249, 115, 22, 0.45)', accent: '#EA580C', text: '#431407', darkBg: '#7C2D12', darkBorder: 'rgba(251, 146, 60, 0.55)', darkText: '#FFEDD5' }, // Peach / Orange
  { bg: '#FBCFE8', border: 'rgba(236, 72, 153, 0.45)', accent: '#DB2777', text: '#500724', darkBg: '#831843', darkBorder: 'rgba(244, 114, 182, 0.55)', darkText: '#FCE7F3' }, // Pink
  { bg: '#FDA4AF', border: 'rgba(244, 63, 94, 0.45)',  accent: '#E11D48', text: '#4C0519', darkBg: '#881337', darkBorder: 'rgba(251, 113, 133, 0.55)', darkText: '#FFE4E6' }, // Coral / Salmon
  { bg: '#BAE6FD', border: 'rgba(14, 165, 233, 0.45)', accent: '#0284C7', text: '#082F49', darkBg: '#0C4A6E', darkBorder: 'rgba(56, 189, 248, 0.55)', darkText: '#E0F2FE' }, // Sky Blue
  { bg: '#A7F3D0', border: 'rgba(16, 185, 129, 0.45)', accent: '#059669', text: '#022C22', darkBg: '#064E3B', darkBorder: 'rgba(52, 211, 153, 0.55)', darkText: '#D1FAE5' }, // Mint / Green
  { bg: '#DDD6FE', border: 'rgba(139, 92, 246, 0.45)', accent: '#7C3AED', text: '#2E1065', darkBg: '#4C1D95', darkBorder: 'rgba(167, 139, 250, 0.55)', darkText: '#EDE9FE' }, // Lavender / Violet
  { bg: '#FEF08A', border: 'rgba(234, 179, 8, 0.45)',  accent: '#CA8A04', text: '#422006', darkBg: '#713F12', darkBorder: 'rgba(250, 204, 21, 0.55)', darkText: '#FEF9C3' }, // Butter / Yellow
]

/**
 * BudgetBarChart - Exact replica of the reference TikTok comparative bar chart.
 * Tap on any column opens an action sheet modal with all options.
 */
export default function BudgetBarChart({
  presupuestos,
  onSubirLimite,
  subiendoLimiteIds,
  onEdit,
  onPause,
  onResume,
  onDelete,
  onHistory
}: BudgetBarChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [activePresupuesto, setActivePresupuesto] = useState<Presupuesto | null>(null)
  const { esCelular } = useViewport()
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  const validPresupuestos = presupuestos.filter(p => p.periodo_actual !== null)
  const { ancho: columnaAncho } = useColumnasConAsomo(
    containerRef,
    validPresupuestos.length,
    esCelular
      ? { base: 86, minimo: 86, gap: 16, padIzq: 28, padDer: 28 }
      : { base: 110, minimo: 86, gap: 24, padIzq: 36, padDer: 36 }
  )

  useScrollFade(containerRef, 'x', 'sm', validPresupuestos.length > 0)

  if (validPresupuestos.length === 0) {
    return (
      <div className={styles.chartWrapper}>
        <div className={styles.chartHeader}>
          <span className={styles.chartTitle}>Presupuestos del ciclo</span>
          <span className={styles.chartSubtitle}>Sin periodos activos</span>
        </div>
        <p style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          No hay presupuestos con periodos activos para mostrar en la gráfica comparativa.
        </p>
      </div>
    )
  }

  const maxLimite = Math.max(
    ...validPresupuestos.map(p => Number(p.periodo_actual?.monto_limite || p.monto || 1)),
    1
  )

  const MIN_FRAME_HEIGHT = 130
  const MAX_FRAME_HEIGHT = 240

  return (
    <div className={styles.chartWrapper}>
      <div className={styles.chartHeader}>
        <span className={styles.chartTitle}>Presupuestos del ciclo</span>
        <span className={styles.chartSubtitle}>
          {validPresupuestos.length} {validPresupuestos.length === 1 ? 'activo' : 'activos'}
        </span>
      </div>

      <div
        className={styles.scrollContainer}
        ref={containerRef}
        style={{ '--columna-ancho': `${columnaAncho}px` } as CSSProperties}
      >
        {validPresupuestos.map((p, idx) => {
          const periodo = p.periodo_actual!
          const limite = Number(periodo.monto_limite || p.monto || 0)
          const gastado = Number(periodo.monto_usado || 0)
          const porcentaje = Number.isFinite(periodo.porcentaje_usado) ? periodo.porcentaje_usado : (limite > 0 ? (gastado / limite) * 100 : 0)

          // Relative scaling of dashed frame height against max limit
          const ratio = maxLimite > 0 ? Math.max(limite / maxLimite, 0.1) : 1
          const frameHeight = MIN_FRAME_HEIGHT + ratio * (MAX_FRAME_HEIGHT - MIN_FRAME_HEIGHT)

          // Fill height relative to frame height
          const isOverLimit = porcentaje > 100
          const fillRatio = porcentaje / 100
          const rawFillHeight = fillRatio * frameHeight

          // Cap visual overflow height to max +35% above frame height to keep layout stable
          const MAX_OVERFLOW_MULT = 1.35
          const maxAllowedFillHeight = frameHeight * MAX_OVERFLOW_MULT
          const visualFillHeight = Math.min(rawFillHeight, maxAllowedFillHeight)
          const isCappedOverflow = rawFillHeight > maxAllowedFillHeight

          // Paleta calibrada por tema (contraste >= 8:1 entre texto y barra/pista)
          const palette = PASTEL_PALETTE[idx % PASTEL_PALETTE.length]
          const fillBg = isDark ? palette.darkBg : palette.bg
          const frameBorder = isDark ? palette.darkBorder : palette.border
          const contentColor = isDark ? palette.darkText : palette.text
          const firstCat = p.categorias?.[0]

          return (
            <div
              key={p.id}
              className={styles.columnWrapper}
              role="button"
              tabIndex={0}
              onClick={() => setActivePresupuesto(p)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  setActivePresupuesto(p)
                }
              }}
            >
              {/* Main Bar Column Area */}
              <div 
                className={styles.barArea} 
                style={{ height: `${MAX_FRAME_HEIGHT * 1.35}px` }}
                title={`${p.nombre}: Gastado ${formatMonto(gastado, p.moneda)} de ${formatMonto(limite, p.moneda)} (${porcentaje.toFixed(0)}%)`}
              >
                {/* 1. Dashed Frame (Limit Indicator Outline) */}
                <div 
                  className={`${styles.dashedFrame} ${isOverLimit ? styles.dashedFrameUnder : ''}`}
                  style={{ 
                    height: `${frameHeight}px`,
                    '--dashed-frame-border': frameBorder,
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
                    className={`${styles.solidFill} ${isOverLimit ? styles.solidFillOverflow : ''}`}
                    style={{
                      transform: `translateY(calc(100% - ${isOverLimit ? 100 : Math.max(0, Math.min(porcentaje, 100))}%))`,
                      backgroundColor: fillBg,
                      opacity: porcentaje <= 0 ? 0 : 1
                    }}
                  />
                </div>

                {/* 3. Stacked Content Inside Bottom of the Column: Icon, Amount, % */}
                <div
                  className={styles.barContent}
                  style={{ '--bar-content-color': contentColor } as CSSProperties}
                >
                  <div className={styles.iconWrapper}>
                    <SubcategoriaIcon
                      nombre={firstCat?.es_subcategoria ? firstCat.nombre : null}
                      parentCategory={firstCat?.es_subcategoria ? null : (firstCat?.nombre || null)}
                      size={28}
                    />
                  </div>
                  <span className={styles.spentAmount}>
                    <MontoFit
                      completo={formatMonto(gastado, p.moneda)}
                      corto={formatMontoCorto(gastado, p.moneda)}
                    />
                  </span>
                  <span className={styles.percentText}>
                    {porcentaje.toFixed(0)}%{isCappedOverflow ? ' ▲' : ''}
                  </span>
                </div>
              </div>

              {/* Bottom Label: Budget Name */}
              <span className={styles.budgetName} title={p.nombre}>
                {p.nombre}
              </span>
            </div>
          )
        })}
      </div>

      {/* ── Action Bottom Sheet Modal ────────────────────────────────────── */}
      <Modal
        isOpen={!!activePresupuesto}
        onClose={() => setActivePresupuesto(null)}
        showHeader={false}
        noPadding
        autoHeight
        ariaLabel={activePresupuesto ? `Opciones de ${activePresupuesto.nombre}` : 'Opciones'}
      >
        {activePresupuesto && (
          <div className={styles.sheetContent} data-modal-frame>
            {/* Sheet Header */}
            <div className={styles.sheetHeader}>
              <div className={styles.sheetTitleGroup}>
                <div className={styles.sheetIcon}>
                  <SubcategoriaIcon
                    nombre={activePresupuesto.categorias?.[0]?.es_subcategoria ? activePresupuesto.categorias[0].nombre : null}
                    parentCategory={activePresupuesto.categorias?.[0]?.es_subcategoria ? null : (activePresupuesto.categorias?.[0]?.nombre || null)}
                    size={32}
                  />
                </div>
                <div>
                  <h3 className={styles.sheetTitle}>{activePresupuesto.nombre}</h3>
                  <span className={styles.sheetBadge}>{activePresupuesto.periodo}</span>
                </div>
              </div>
              <IconButton
                variant="close"
                size="md"
                onClick={() => setActivePresupuesto(null)}
                title="Cerrar"
                aria-label="Cerrar opciones"
              />
            </div>

            <div className={styles.sheetBody} data-modal-stack>
            {/* Quick Summary Card */}
            {activePresupuesto.periodo_actual && (
              <div className={styles.sheetSummaryCard}>
                <div className={styles.sheetSummaryRow}>
                  <span className={styles.sheetSummaryLabel}>Gastado este ciclo</span>
                  <span className={styles.sheetSummaryValue}>
                    {formatMonto(activePresupuesto.periodo_actual.monto_usado, activePresupuesto.moneda)}
                    <span className={styles.sheetSummaryLimit}>
                      {' '}de {formatMonto(activePresupuesto.periodo_actual.monto_limite, activePresupuesto.moneda)}
                    </span>
                  </span>
                </div>
                <div className={styles.sheetProgressBar}>
                  <div 
                    className={styles.sheetProgressFill}
                    style={{
                      transform: `translateX(calc(-100% + ${Math.max(0, Math.min(activePresupuesto.periodo_actual.porcentaje_usado, 100))}%))`,
                      backgroundColor: activePresupuesto.periodo_actual.porcentaje_usado >= 100 
                        ? 'var(--error)' 
                        : activePresupuesto.periodo_actual.porcentaje_usado >= 80 
                        ? 'var(--warning)' 
                        : 'var(--success)'
                    }}
                  />
                </div>
                <div className={styles.sheetSummaryMeta}>
                  <span>{activePresupuesto.periodo_actual.porcentaje_usado.toFixed(1)}% utilizado</span>
                  <span>Vence el {formatFechaCorta(activePresupuesto.periodo_actual.fecha_fin)}</span>
                </div>
                {activePresupuesto.ritmo_texto && (
                  <div className={styles.ritmoRow}>
                    <TrendingUp size={11} className={styles.ritmoIcon} />
                    <span>{activePresupuesto.ritmo_texto}</span>
                  </div>
                )}
                {activePresupuesto.sugerencia_limite && (
                  <div className={styles.sugerenciaRow}>
                    <p className={styles.sugerenciaTexto}>
                      {activePresupuesto.sugerencia_limite.texto}
                    </p>
                    <Button
                      variant="secondary"
                      size="sm"
                      shape="pill"
                      loading={subiendoLimiteIds?.has(activePresupuesto.id)}
                      onClick={() => {
                        const p = activePresupuesto
                        setActivePresupuesto(null)
                        onSubirLimite(p)
                      }}
                    >
                      {activePresupuesto.sugerencia_limite.boton}
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* Action Items List */}
            <div className={styles.sheetActionsList} data-modal-options>
              <button
                type="button"
                className={styles.sheetActionItem}
                onClick={() => {
                  const p = activePresupuesto
                  setActivePresupuesto(null)
                  onHistory(p)
                }}
              >
                <div className={styles.sheetActionIcon}>
                  <History size={18} />
                </div>
                <div className={styles.sheetActionText}>
                  <span className={styles.sheetActionTitle}>Ver historial de periodos</span>
                  <span className={styles.sheetActionSubtitle}>Consultá cierres y gastos anteriores</span>
                </div>
                <ChevronRight size={16} className={styles.sheetChevron} />
              </button>

              <button
                type="button"
                className={styles.sheetActionItem}
                onClick={() => {
                  const p = activePresupuesto
                  setActivePresupuesto(null)
                  onEdit(p)
                }}
              >
                <div className={styles.sheetActionIcon}>
                  <Edit size={18} />
                </div>
                <div className={styles.sheetActionText}>
                  <span className={styles.sheetActionTitle}>Editar presupuesto</span>
                  <span className={styles.sheetActionSubtitle}>Modificá el límite, categorías o ciclo</span>
                </div>
                <ChevronRight size={16} className={styles.sheetChevron} />
              </button>

              {activePresupuesto.estado === 'activo' ? (
                <button
                  type="button"
                  className={styles.sheetActionItem}
                  onClick={() => {
                    const p = activePresupuesto
                    setActivePresupuesto(null)
                    onPause(p)
                  }}
                >
                  <div className={`${styles.sheetActionIcon} ${styles.actionIconWarning}`}>
                    <PauseCircle size={18} />
                  </div>
                  <div className={styles.sheetActionText}>
                    <span className={styles.sheetActionTitle}>Pausar presupuesto</span>
                    <span className={styles.sheetActionSubtitle}>Dejá de recibir alertas temporales</span>
                  </div>
                  <ChevronRight size={16} className={styles.sheetChevron} />
                </button>
              ) : activePresupuesto.estado === 'pausado' ? (
                <button
                  type="button"
                  className={styles.sheetActionItem}
                  onClick={() => {
                    const id = activePresupuesto.id
                    setActivePresupuesto(null)
                    onResume(id)
                  }}
                >
                  <div className={`${styles.sheetActionIcon} ${styles.actionIconSuccess}`}>
                    <PlayCircle size={18} />
                  </div>
                  <div className={styles.sheetActionText}>
                    <span className={styles.sheetActionTitle}>Reanudar presupuesto</span>
                    <span className={styles.sheetActionSubtitle}>Reactivá el control y alertas</span>
                  </div>
                  <ChevronRight size={16} className={styles.sheetChevron} />
                </button>
              ) : null}

              <button
                type="button"
                className={`${styles.sheetActionItem} ${styles.sheetActionDanger}`}
                onClick={() => {
                  const p = activePresupuesto
                  setActivePresupuesto(null)
                  onDelete(p)
                }}
              >
                <div className={`${styles.sheetActionIcon} ${styles.actionIconDanger}`}>
                  <Trash2 size={18} />
                </div>
                <div className={styles.sheetActionText}>
                  <span className={styles.sheetActionTitle}>Eliminar presupuesto</span>
                  <span className={styles.sheetActionSubtitle}>Borrar este presupuesto definitivamente</span>
                </div>
                <ChevronRight size={16} className={styles.sheetChevron} />
              </button>
            </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
