import React, { memo } from 'react'
import { useViewport } from '@/hooks/useViewport'
import styles from './Skeleton.module.css'
import modulosStyles from './SkeletonModulos.module.css'

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'text' | 'circular' | 'rounded' | 'rectangular'
  width?: string | number
  height?: string | number
  borderRadius?: string | number
  aspectRatio?: string
  className?: string
  style?: React.CSSProperties
}

/**
 * Skeleton Primitive
 * Animación shimmer unificada con tokens oficiales (--surface, --surface-alt)
 */
export const Skeleton = memo(function Skeleton({
  variant = 'rounded',
  width,
  height,
  borderRadius,
  aspectRatio,
  className = '',
  style,
  ...props
}: SkeletonProps) {
  const inlineStyle: React.CSSProperties = {
    ...style,
    ...(width !== undefined ? { width: typeof width === 'number' ? `${width}px` : width } : {}),
    ...(height !== undefined ? { height: typeof height === 'number' ? `${height}px` : height } : {}),
    ...(borderRadius !== undefined ? { borderRadius: typeof borderRadius === 'number' ? `${borderRadius}px` : borderRadius } : {}),
    ...(aspectRatio !== undefined ? { aspectRatio } : {}),
  }

  const variantClass = styles[variant] || styles.rounded

  return (
    <div
      aria-hidden="true"
      className={`${styles.skeleton} ${variantClass} ${className}`.trim()}
      style={inlineStyle}
      {...props}
    />
  )
})
Skeleton.displayName = 'Skeleton'

/**
 * Grid de Tarjetas (Billeteras y Listados Grid)
 */
export const CardsGridSkeleton = memo(function CardsGridSkeleton({
  count = 3,
  overlap = false,
  columns,
  className = '',
}: {
  count?: number
  overlap?: boolean
  columns?: 1
  className?: string
}) {
  return (
    <div
      role="status"
      aria-label="Cargando tarjetas..."
      className={`${styles.cardsGrid} ${overlap ? styles.cardsGridOverlap : styles.cardsGridNormal} ${columns === 1 ? styles.cardsGridSingle : ''} ${className}`.trim()}
    >
      <span className={styles.srOnly}>Cargando tarjetas...</span>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={styles.cardSkeleton} aria-hidden="true" />
      ))}
    </div>
  )
})
CardsGridSkeleton.displayName = 'CardsGridSkeleton'

/**
 * Template de Lista de Transacciones (Día + Filas con avatar, descripción y monto)
 */
export const TransactionsListSkeleton = memo(function TransactionsListSkeleton({
  groupsCount = 2,
  rowsPerGroup = 3,
  className = '',
}: {
  groupsCount?: number
  rowsPerGroup?: number
  className?: string
}) {
  return (
    <div
      role="status"
      aria-label="Cargando transacciones..."
      className={`${styles.txListWrapper} ${className}`.trim()}
    >
      <span className={styles.srOnly}>Cargando transacciones...</span>
      {Array.from({ length: groupsCount }).map((_, gIdx) => (
        <div key={gIdx} className={styles.dayGroupSkeleton}>
          {/* Header del día */}
          <div className={styles.dayHeaderSkeleton}>
            <Skeleton variant="rounded" width={16} height={16} borderRadius={4} />
            <Skeleton variant="text" width={gIdx === 0 ? '25%' : '45%'} height={14} />
            {gIdx === 0 && <Skeleton variant="text" width="30%" height={12} />}
          </div>

          {/* Tarjeta contenedora de filas */}
          <div className={styles.txContainerCard}>
            {Array.from({ length: rowsPerGroup }).map((_, rIdx) => (
              <div key={rIdx} className={styles.txRowSkeleton}>
                {/* Avatar de categoría */}
                <Skeleton variant="rounded" width={40} height={40} borderRadius={12} />

                {/* Info (Título y categoría/billetera) */}
                <div className={styles.txInfoSkeleton}>
                  <Skeleton variant="text" width={rIdx % 2 === 0 ? '60%' : '45%'} height={15} />
                  <Skeleton variant="text" width={rIdx % 2 === 0 ? '35%' : '25%'} height={12} />
                </div>

                {/* Monto y método */}
                <div className={styles.txAmountSkeleton}>
                  <Skeleton variant="text" width="65px" height={16} />
                  <Skeleton variant="text" width="45px" height={11} />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
})
TransactionsListSkeleton.displayName = 'TransactionsListSkeleton'

/**
 * Template de Compras en Cuotas (Métricas + Tarjetas de cuotas con barra de progreso)
 */
export const GruposCuotasSkeleton = memo(function GruposCuotasSkeleton({
  count = 3,
  className = '',
}: {
  count?: number
  className?: string
}) {
  const { esCelular } = useViewport()

  return (
    <div
      role="status"
      aria-label="Cargando compras en cuotas..."
      className={`${styles.cuotasWrapper} ${className}`.trim()}
    >
      <span className={styles.srOnly}>Cargando compras en cuotas...</span>

      {/* Barra de métricas superior (tablet y escritorio) */}
      {!esCelular && (
        <div className={styles.cuotasMetricsBar}>
          <div className={styles.cuotasMetricItem}>
            <Skeleton variant="text" width="60%" height={12} />
            <Skeleton variant="text" width="40%" height={20} />
          </div>
          <div className={styles.cuotasMetricItem}>
            <Skeleton variant="text" width="70%" height={12} />
            <Skeleton variant="text" width="50%" height={20} />
          </div>
          <div className={styles.cuotasMetricItem}>
            <Skeleton variant="text" width="65%" height={12} />
            <Skeleton variant="text" width="45%" height={20} />
          </div>
        </div>
      )}

      {/* Fila de controles (filtro segmentado + buscador) */}
      <div className={styles.cuotasControlsSkeleton} aria-hidden="true">
        <Skeleton variant="rounded" width="100%" height={36} borderRadius={10} className={styles.cuotasFilterSkeleton} />
        {esCelular ? (
          <Skeleton variant="rounded" width={36} height={36} borderRadius={10} className={styles.cuotasSearchBtnSkeleton} />
        ) : (
          <Skeleton variant="rounded" width="100%" height={36} borderRadius={10} className={styles.cuotasSearchInputSkeleton} />
        )}
      </div>

      {/* Listado de tarjetas de cuotas */}
      <div className={styles.cuotasList}>
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className={styles.cuotasCard}>
            <div className={styles.cuotasCardTop}>
              <Skeleton variant="rounded" width={38} height={38} borderRadius={10} />
              <div className={styles.txInfoSkeleton}>
                <Skeleton variant="text" width={i === 0 ? '55%' : '40%'} height={15} />
                <Skeleton variant="text" width="30%" height={12} />
              </div>
              <div className={styles.txAmountSkeleton}>
                <Skeleton variant="text" width="65px" height={16} />
                <Skeleton variant="text" width="45px" height={11} />
              </div>
            </div>
            {/* Barra de progreso de cuotas */}
            <Skeleton variant="rounded" height={6} borderRadius={4} />
          </div>
        ))}
      </div>
    </div>
  )
})
GruposCuotasSkeleton.displayName = 'GruposCuotasSkeleton'

/**
 * Template de Transferencias (Filas de transferencias)
 */
export const TransferenciasListSkeleton = memo(function TransferenciasListSkeleton({
  count = 4,
  groupsCount = 2,
  className = '',
}: {
  count?: number
  groupsCount?: number
  className?: string
}) {
  const grupos = Math.max(1, groupsCount)
  const filasPorGrupo = Math.max(1, Math.ceil(count / grupos))

  return (
    <div
      role="status"
      aria-label="Cargando transferencias..."
      className={`${styles.transferenciasWrapper} ${className}`.trim()}
    >
      <span className={styles.srOnly}>Cargando transferencias...</span>
      {Array.from({ length: grupos }).map((_, gIdx) => (
        <div key={gIdx} className={styles.dayGroupSkeleton} aria-hidden="true">
          <div className={styles.transferDayHeaderSkeleton}>
            <Skeleton variant="text" width={gIdx === 0 ? '28%' : '36%'} height={14} style={{ maxWidth: 140 }} />
          </div>
          <div className={styles.txContainerCard}>
            {Array.from({ length: filasPorGrupo }).map((_, rIdx) => (
              <div key={rIdx} className={styles.txRowSkeleton}>
                <div className={styles.transferDualAvatarSkeleton}>
                  <Skeleton variant="circular" width={26} height={26} className={styles.transferAvatarBack} />
                  <Skeleton variant="circular" width={26} height={26} className={styles.transferAvatarFront} />
                </div>
                <div className={styles.txInfoSkeleton}>
                  <Skeleton variant="text" width={rIdx % 2 === 0 ? '52%' : '42%'} height={15} />
                  <Skeleton variant="text" width={rIdx % 2 === 0 ? '32%' : '26%'} height={12} />
                </div>
                <div className={styles.txAmountSkeleton}>
                  <Skeleton variant="text" width="65px" height={16} />
                  <Skeleton variant="text" width="45px" height={11} />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
})
TransferenciasListSkeleton.displayName = 'TransferenciasListSkeleton'

/**
 * Template de Detalle de Billetera (Hero Card + Movimientos)
 */
export const BilleteraDetalleSkeleton = memo(function BilleteraDetalleSkeleton({
  className = '',
}: {
  className?: string
}) {
  const { esCelular, esEscritorio } = useViewport()

  return (
    <div
      role="status"
      aria-label="Cargando billetera..."
      className={`${styles.billeteraDetalleWrapper} ${className}`.trim()}
    >
      <span className={styles.srOnly}>Cargando billetera...</span>
      {/* Hero Card grande de la cuenta bancaria */}
      <div className={styles.billeteraHeroCard} />

      {/* Tabs móviles (solo en celular, igual que BilleteraDetallePage) */}
      {esCelular && (
        <div className={styles.billeteraTabsSkeleton}>
          <Skeleton variant="rounded" width="50%" height={36} borderRadius={10} style={{ maxWidth: 110 }} />
          <Skeleton variant="rounded" width="40%" height={36} borderRadius={10} style={{ maxWidth: 90 }} />
        </div>
      )}

      {/* Grilla de contenido: 1 col en móvil/tablet, 2 cols en escritorio (>= 1024px) */}
      <div className={styles.billeteraContentGrid}>
        {/* Columna principal: movimientos */}
        <div className={styles.txContainerCard}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className={styles.txRowSkeleton}>
              <Skeleton variant="rounded" width={40} height={40} borderRadius={12} />
              <div className={styles.txInfoSkeleton}>
                <Skeleton variant="text" width="50%" height={15} />
                <Skeleton variant="text" width="25%" height={12} />
              </div>
              <div className={styles.txAmountSkeleton}>
                <Skeleton variant="text" width="60px" height={16} />
              </div>
            </div>
          ))}
        </div>

        {/* Columna secundaria en escritorio: espeja sección tarjetas/resumen */}
        {esEscritorio && (
          <div className={styles.billeteraSecondaryCol} aria-hidden="true">
            <div className={styles.cardSkeleton} />
            <div className={styles.txContainerCard}>
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className={styles.txRowSkeleton}>
                  <div className={styles.txInfoSkeleton}>
                    <Skeleton variant="text" width="45%" height={14} />
                    <Skeleton variant="text" width="30%" height={12} />
                  </div>
                  <div className={styles.txAmountSkeleton}>
                    <Skeleton variant="text" width="60px" height={15} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
})
BilleteraDetalleSkeleton.displayName = 'BilleteraDetalleSkeleton'

/**
 * Template de Importación de Resumen
 */
export const ImportacionResumenSkeleton = memo(function ImportacionResumenSkeleton({
  className = '',
}: {
  className?: string
}) {
  return (
    <div
      role="status"
      aria-label="Preparando asistente de importación..."
      className={`${styles.importWrapper} ${className}`.trim()}
    >
      <span className={styles.srOnly}>Preparando asistente de importación...</span>

      {/* Step dots */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: '6px' }}>
        <Skeleton variant="circular" width={8} height={8} />
        <Skeleton variant="circular" width={8} height={8} />
        <Skeleton variant="circular" width={8} height={8} />
      </div>

      {/* Header */}
      <div className={styles.importHeader}>
        <Skeleton variant="text" width="60%" height={22} />
        <Skeleton variant="rounded" width="25%" height={24} borderRadius={12} />
      </div>

      {/* Dropzone container */}
      <div className={styles.importDropzone}>
        <Skeleton variant="rounded" width={48} height={48} borderRadius={14} />
        <Skeleton variant="text" width="65%" height={16} />
        <Skeleton variant="text" width="45%" height={13} />
      </div>

      {/* Footer buttons */}
      <div className={styles.importFooter}>
        <Skeleton variant="rounded" width="30%" height={40} borderRadius={10} />
      </div>
    </div>
  )
})
ImportacionResumenSkeleton.displayName = 'ImportacionResumenSkeleton'

/**
 * Template de Suscripciones (PageSummaryBar + Tarjetas)
 */
export const SuscripcionesSkeleton = memo(function SuscripcionesSkeleton({
  className = '',
}: {
  className?: string
}) {
  return (
    <div
      role="status"
      aria-label="Cargando suscripciones..."
      className={`${styles.suscripcionesWrapper} ${className}`.trim()}
    >
      <span className={styles.srOnly}>Cargando suscripciones...</span>

      {/* Resumen */}
      <SummaryBarSkeleton items={3} mobileVariant="card" />

      {/* Sección Activas */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <Skeleton variant="text" width="25%" height={20} />
        <div className={styles.suscripcionesGrid}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className={styles.suscripcionCardSkeleton} />
          ))}
        </div>
      </div>
    </div>
  )
})
SuscripcionesSkeleton.displayName = 'SuscripcionesSkeleton'

/**
 * Template de Tabla (Admin / Preview)
 */
export const TableSkeleton = memo(function TableSkeleton({
  rows = 5,
  cols = 4,
  className = '',
}: {
  rows?: number
  cols?: number
  className?: string
}) {
  return (
    <div
      role="status"
      aria-label="Cargando datos de la tabla..."
      className={`${styles.tableContainerSkeleton} ${className}`.trim()}
    >
      <span className={styles.srOnly}>Cargando datos de la tabla...</span>
      {/* Header */}
      <div className={styles.tableHeaderSkeleton}>
        {Array.from({ length: cols }).map((_, c) => (
          <Skeleton key={c} variant="text" width={`${Math.floor(80 / cols)}%`} height={14} />
        ))}
      </div>
      {/* Filas */}
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className={styles.tableRowSkeleton}>
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton key={c} variant="text" width={`${Math.floor(75 / cols) + (c % 2 === 0 ? 5 : -5)}%`} height={14} />
          ))}
        </div>
      ))}
    </div>
  )
})
TableSkeleton.displayName = 'TableSkeleton'

/**
 * Template de Barra Resumen (espeja PageSummaryBar en desktop y variantes mobile)
 */
export const SummaryBarSkeleton = memo(function SummaryBarSkeleton({
  items = 3,
  mobileVariant = 'grid',
  className = '',
}: {
  items?: number
  mobileVariant?: 'grid' | 'none' | 'strip' | 'card'
  className?: string
}) {
  const { esCelular } = useViewport()

  if (esCelular && mobileVariant === 'none') {
    return null
  }

  if (esCelular && mobileVariant === 'card') {
    return (
      <div
        role="status"
        aria-label="Cargando resumen..."
        className={`${styles.summaryBarMobileCard} ${className}`.trim()}
      >
        <span className={styles.srOnly}>Cargando resumen...</span>
        <div className={styles.summaryBarCardTop} aria-hidden="true">
          <Skeleton variant="text" width="42%" height={12} />
          <Skeleton variant="rounded" width="24%" height={20} borderRadius={10} />
        </div>
        <Skeleton variant="text" width="58%" height={28} />
        <Skeleton variant="text" width="36%" height={12} />
      </div>
    )
  }

  const summaryColsStyle = { '--summary-cols': items } as React.CSSProperties

  if (esCelular && mobileVariant === 'strip') {
    return (
      <div
        role="status"
        aria-label="Cargando resumen..."
        className={`${styles.summaryBarMobileStrip} ${className}`.trim()}
        style={summaryColsStyle}
      >
        <span className={styles.srOnly}>Cargando resumen...</span>
        {Array.from({ length: items }).map((_, i) => (
          <div key={i} className={styles.cuotasMetricItem} aria-hidden="true">
            <Skeleton variant="text" width="65%" height={11} />
            <Skeleton variant="text" width="80%" height={18} />
          </div>
        ))}
      </div>
    )
  }

  return (
    <div
      role="status"
      aria-label="Cargando resumen..."
      className={`${styles.summaryBarSkeleton} ${className}`.trim()}
      style={summaryColsStyle}
    >
      <span className={styles.srOnly}>Cargando resumen...</span>
      {Array.from({ length: items }).map((_, i) => (
        <div key={i} className={styles.cuotasMetricItem} aria-hidden="true">
          <Skeleton variant="text" width={i === 0 ? '55%' : '65%'} height={12} />
          <Skeleton variant="text" width={i === 0 ? '60%' : '45%'} height={22} />
        </div>
      ))}
    </div>
  )
})
SummaryBarSkeleton.displayName = 'SummaryBarSkeleton'

/**
 * Template de Metas de Ahorro (Gráfico en mobile / Grid de tarjetas en tablet y desktop)
 */
export const GoalsSkeleton = memo(function GoalsSkeleton({
  count = 3,
  className = '',
}: {
  count?: number
  className?: string
}) {
  const { esCelular } = useViewport()

  return (
    <div
      role="status"
      aria-label="Cargando metas de ahorro..."
      className={`${styles.goalsWrapper} ${className}`.trim()}
    >
      <span className={styles.srOnly}>Cargando metas de ahorro...</span>

      {esCelular ? (
        /* Gráfico comparativo placeholder en mobile (espeja GoalsBarChart) */
        <div className={styles.goalsMobileChartSkeleton} aria-hidden="true">
          <Skeleton variant="text" width="42%" height={14} />
          <div className={styles.mobileChartBarsRow}>
            {[48, 82, 64].map((pct, i) => (
              <div key={i} className={styles.mobileChartBarCol}>
                <Skeleton variant="rounded" width="75%" height={`${pct}%`} borderRadius={8} />
                <Skeleton variant="text" width="65%" height={11} />
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Grid de tarjetas de metas en tablet y escritorio */
        <div className={styles.goalsGrid} aria-hidden="true">
          {Array.from({ length: count }).map((_, i) => (
            <div key={i} className={styles.goalCardSkeleton}>
              <div className={styles.goalCardHeader}>
                <Skeleton variant="circular" width={42} height={42} />
                <div className={styles.txInfoSkeleton}>
                  <Skeleton variant="text" width={i === 0 ? '60%' : '50%'} height={16} />
                  <Skeleton variant="text" width="35%" height={12} />
                </div>
              </div>

              <div className={styles.goalAmountsRow}>
                <Skeleton variant="text" width="45%" height={20} />
                <Skeleton variant="text" width="30%" height={14} />
              </div>

              <Skeleton variant="rounded" height={8} borderRadius={4} />

              <div className={styles.goalActionsRow}>
                <Skeleton variant="rounded" width="45%" height={32} borderRadius={8} />
                <Skeleton variant="rounded" width="45%" height={32} borderRadius={8} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
})
GoalsSkeleton.displayName = 'GoalsSkeleton'

/**
 * Template de Presupuestos (Gráfico en mobile / Grid de tarjetas en tablet y desktop)
 */
export const PresupuestosSkeleton = memo(function PresupuestosSkeleton({
  count = 3,
  className = '',
}: {
  count?: number
  className?: string
}) {
  const { esCelular } = useViewport()

  if (esCelular) {
    return (
      <div
        role="status"
        aria-label="Cargando presupuestos..."
        className={`${styles.presupuestosMobileChartSkeleton} ${className}`.trim()}
      >
        <span className={styles.srOnly}>Cargando presupuestos...</span>
        <Skeleton variant="text" width="45%" height={14} />
        <div className={styles.mobileChartBarsRow} aria-hidden="true">
          {[56, 84, 42].map((pct, i) => (
            <div key={i} className={styles.mobileChartBarCol}>
              <Skeleton variant="rounded" width="75%" height={`${pct}%`} borderRadius={8} />
              <Skeleton variant="text" width="65%" height={11} />
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div
      role="status"
      aria-label="Cargando presupuestos..."
      className={`${styles.presupuestosWrapper} ${className}`.trim()}
    >
      <span className={styles.srOnly}>Cargando presupuestos...</span>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={styles.presupuestoCardSkeleton}>
          <div className={styles.presupuestoHeader}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
              <Skeleton variant="rounded" width={38} height={38} borderRadius={10} />
              <div className={styles.txInfoSkeleton}>
                <Skeleton variant="text" width="55%" height={15} />
                <Skeleton variant="text" width="35%" height={12} />
              </div>
            </div>
            <Skeleton variant="rounded" width="20%" height={22} borderRadius={11} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: '4px' }}>
            <Skeleton variant="text" width="45%" height={22} />
            <Skeleton variant="text" width="30%" height={14} />
          </div>

          <Skeleton variant="rounded" height={8} borderRadius={4} />

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <Skeleton variant="text" width="40%" height={12} />
            <Skeleton variant="text" width="25%" height={12} />
          </div>
        </div>
      ))}
    </div>
  )
})
PresupuestosSkeleton.displayName = 'PresupuestosSkeleton'

/**
 * Template de Resumen de Tarjeta (TarjetaSummary)
 */
export const TarjetaSummarySkeleton = memo(function TarjetaSummarySkeleton({
  className = '',
}: {
  className?: string
}) {
  return (
    <div
      role="status"
      aria-label="Cargando resumen de tarjeta..."
      className={`${styles.tarjetaSummarySkeleton} ${className}`.trim()}
    >
      <span className={styles.srOnly}>Cargando resumen de tarjeta...</span>

      {/* Navegador de mes con bloque de fechas centrado */}
      <div className={styles.tarjetaSummaryNav} aria-hidden="true">
        <Skeleton variant="circular" width={28} height={28} />
        <div className={modulosStyles.tarjetaSummaryNavCenter}>
          <Skeleton variant="text" width="50%" height={16} />
          <div className={modulosStyles.tarjetaSummaryFechasBlock}>
            <Skeleton variant="text" width="76%" height={12} />
            <Skeleton variant="text" width="54%" height={11} />
          </div>
        </div>
        <Skeleton variant="circular" width={28} height={28} />
      </div>

      {/* Total a pagar y acción principal */}
      <div className={modulosStyles.tarjetaSummaryTotal} aria-hidden="true">
        <Skeleton variant="text" width="35%" height={12} />
        <Skeleton variant="text" width="60%" height={28} />
        <Skeleton variant="text" width="40%" height={14} />
      </div>
      <div className={styles.tarjetaSummaryActions} aria-hidden="true">
        <Skeleton variant="rounded" width="100%" height={40} borderRadius={10} />
      </div>

      {/* Filas de consumos al pie */}
      <div className={modulosStyles.tarjetaSummaryConsumos} aria-hidden="true">
        {[0, 1].map((i) => (
          <div key={i} className={modulosStyles.tarjetaSummaryConsumoRow}>
            <div className={styles.txInfoSkeleton}>
              <Skeleton variant="text" width={i === 0 ? '58%' : '46%'} height={14} />
              <Skeleton variant="text" width={i === 0 ? '36%' : '30%'} height={12} />
            </div>
            <Skeleton variant="text" width="64px" height={14} />
          </div>
        ))}
      </div>
    </div>
  )
})
TarjetaSummarySkeleton.displayName = 'TarjetaSummarySkeleton'

/**
 * Template de Panel de Factura (FacturaPanel)
 */
export const FacturaPanelSkeleton = memo(function FacturaPanelSkeleton({
  className = '',
}: {
  className?: string
}) {
  return (
    <div
      role="status"
      aria-label="Cargando datos de la factura..."
      className={`${styles.facturaPanelSkeleton} ${className}`.trim()}
    >
      <span className={styles.srOnly}>Cargando datos de la factura...</span>
      <Skeleton variant="text" width="50%" height={32} />
      <Skeleton variant="rounded" width="35%" height={24} borderRadius={12} />

      <div className={styles.facturaDetailsList}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <Skeleton variant="text" width="40%" height={14} />
          <Skeleton variant="text" width="50%" height={14} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <Skeleton variant="text" width="35%" height={14} />
          <Skeleton variant="text" width="45%" height={14} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <Skeleton variant="text" width="45%" height={14} />
          <Skeleton variant="text" width="35%" height={14} />
        </div>
      </div>

      <Skeleton variant="rounded" width="100%" height={44} borderRadius={12} />
    </div>
  )
})
FacturaPanelSkeleton.displayName = 'FacturaPanelSkeleton'

/**
 * Template de Onboarding (OnboardingPage)
 */
export const OnboardingSkeleton = memo(function OnboardingSkeleton({
  desktopPlain = false,
  className = '',
}: {
  desktopPlain?: boolean
  className?: string
}) {
  return (
    <div
      role="status"
      aria-label="Cargando asistente de bienvenida..."
      className={`${styles.onboardingWrapper} ${desktopPlain ? styles.onboardingWrapperPlain : ''} ${className}`.trim()}
    >
      <span className={styles.srOnly}>Cargando asistente de bienvenida...</span>
      {/* En Tablet/Desktop el shell ya dibuja el logo y los pasos */}
      {!desktopPlain && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Skeleton variant="circular" width={32} height={32} />
            <Skeleton variant="text" width="35%" height={20} />
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <Skeleton variant="rounded" width={24} height={6} borderRadius={3} />
            <Skeleton variant="rounded" width={24} height={6} borderRadius={3} />
            <Skeleton variant="rounded" width={24} height={6} borderRadius={3} />
            <Skeleton variant="rounded" width={24} height={6} borderRadius={3} />
          </div>
        </>
      )}

      <div className={`${styles.onboardingCardSkeleton} ${desktopPlain ? styles.onboardingCardPlain : ''}`.trim()}>
        <Skeleton variant="text" width="60%" height={24} />
        <Skeleton variant="text" width="85%" height={14} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '8px' }}>
          <Skeleton variant="rounded" height={44} borderRadius={12} />
          <Skeleton variant="rounded" height={44} borderRadius={12} />
        </div>

        <Skeleton variant="rounded" height={48} borderRadius={12} style={{ marginTop: '8px' }} />
      </div>
    </div>
  )
})
OnboardingSkeleton.displayName = 'OnboardingSkeleton'

/**
 * Template de Tarjeta de Balance del Dashboard (BalanceCard)
 */
export const BalanceCardSkeleton = memo(function BalanceCardSkeleton({
  className = '',
}: {
  className?: string
}) {
  return (
    <div
      role="status"
      aria-label="Cargando balance..."
      className={`${styles.balanceCardSkeleton} ${className}`.trim()}
    >
      <span className={styles.srOnly}>Cargando balance...</span>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Skeleton variant="text" width="40%" height={14} />
        <Skeleton variant="circular" width={28} height={28} />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', padding: '12px 0 6px' }}>
        <Skeleton variant="text" width="65%" height={36} />
        <Skeleton variant="text" width="35%" height={13} />
      </div>

      <div style={{ display: 'flex', gap: '8px', padding: '4px 0' }}>
        <Skeleton variant="rounded" width="45%" height={26} borderRadius={8} />
        <Skeleton variant="rounded" width="45%" height={26} borderRadius={8} />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', width: '45%' }}>
          <Skeleton variant="rounded" width={20} height={20} borderRadius={6} />
          <Skeleton variant="text" width="70%" height={14} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', width: '45%', justifyContent: 'flex-end' }}>
          <Skeleton variant="rounded" width={20} height={20} borderRadius={6} />
          <Skeleton variant="text" width="70%" height={14} />
        </div>
      </div>
    </div>
  )
})
BalanceCardSkeleton.displayName = 'BalanceCardSkeleton'

/**
 * Template de Filas de Dashboard (Categorías / Próximos Pagos / Últimos Movimientos)
 */
export interface DashboardListSkeletonProps {
  count?: number
  variant?: 'categoria' | 'pago' | 'movimiento' | 'default'
  className?: string
}

export const DashboardListSkeleton = memo(function DashboardListSkeleton({
  count = 4,
  variant = 'default',
  className = '',
}: DashboardListSkeletonProps) {
  return (
    <div
      role="status"
      aria-label="Cargando lista del Inicio..."
      className={`${styles.dashboardListSkeleton} ${className}`.trim()}
    >
      <span className={styles.srOnly}>Cargando lista del Inicio...</span>
      {Array.from({ length: count }).map((_, i) => {
        if (variant === 'categoria') {
          return (
            <div key={i} className={styles.dashboardCategoryRow}>
              <Skeleton variant="rounded" width={30} height={30} borderRadius={8} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Skeleton variant="text" width={i % 2 === 0 ? '50%' : '35%'} height={13} />
                  <Skeleton variant="text" width="46px" height={13} />
                </div>
                <Skeleton variant="rounded" width="100%" height={4} borderRadius={999} />
              </div>
            </div>
          )
        }

        if (variant === 'pago') {
          return (
            <div key={i} className={styles.dashboardPagoRow}>
              <Skeleton variant="rounded" width={36} height={36} borderRadius={10} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
                <Skeleton variant="text" width={i % 2 === 0 ? '55%' : '40%'} height={14} />
                <Skeleton variant="text" width="30%" height={12} />
              </div>
              <div style={{ flexShrink: 0 }}>
                <Skeleton variant="text" width="60px" height={14} />
              </div>
            </div>
          )
        }

        if (variant === 'movimiento') {
          return (
            <div key={i} className={styles.dashboardMovimientoRow}>
              <Skeleton variant="circular" width={32} height={32} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
                <Skeleton variant="text" width={i % 2 === 0 ? '60%' : '45%'} height={14} />
                <Skeleton variant="text" width="40%" height={12} />
              </div>
              <div style={{ flexShrink: 0 }}>
                <Skeleton variant="text" width="65px" height={15} />
              </div>
            </div>
          )
        }

        return (
          <div key={i} className={styles.dashboardListRow}>
            <Skeleton variant="rounded" width={36} height={36} borderRadius={10} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
              <Skeleton variant="text" width={i % 2 === 0 ? '55%' : '40%'} height={14} />
              <Skeleton variant="text" width="30%" height={12} />
            </div>
            <div style={{ flexShrink: 0 }}>
              <Skeleton variant="text" width="60px" height={14} />
            </div>
          </div>
        )
      })}
    </div>
  )
})
DashboardListSkeleton.displayName = 'DashboardListSkeleton'

/**
 * Template de Wizard de Conveniencia (ToolsPage)
 */
export const ConvenienciaWizardSkeleton = memo(function ConvenienciaWizardSkeleton({
  className = '',
}: {
  className?: string
}) {
  return (
    <div
      role="status"
      aria-label="Cargando asistente de conveniencia..."
      className={`${styles.wizardSkeletonWrapper} ${className}`.trim()}
    >
      <span className={styles.srOnly}>Cargando asistente de conveniencia...</span>
      <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', padding: '8px 0' }}>
        <Skeleton variant="rounded" width={32} height={8} borderRadius={4} />
        <Skeleton variant="rounded" width={32} height={8} borderRadius={4} />
        <Skeleton variant="rounded" width={32} height={8} borderRadius={4} />
      </div>

      <div className={styles.wizardCardBody}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <Skeleton variant="text" width="55%" height={22} />
          <Skeleton variant="text" width="80%" height={14} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '12px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <Skeleton variant="text" width="30%" height={14} />
            <Skeleton variant="rounded" width="100%" height={48} borderRadius={12} />
          </div>
          <div className={styles.wizardGridCols}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <Skeleton variant="text" width="50%" height={14} />
              <Skeleton variant="rounded" width="100%" height={48} borderRadius={12} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <Skeleton variant="text" width="50%" height={14} />
              <Skeleton variant="rounded" width="100%" height={48} borderRadius={12} />
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
          <Skeleton variant="rounded" width="100%" height={48} borderRadius={12} />
        </div>
      </div>
    </div>
  )
})
ConvenienciaWizardSkeleton.displayName = 'ConvenienciaWizardSkeleton'

/**
 * Template de Comercios Recordados (Perfil)
 */
export const ComerciosRecordadosSkeleton = memo(function ComerciosRecordadosSkeleton({
  count = 3,
  className = '',
}: {
  count?: number
  className?: string
}) {
  return (
    <div
      role="status"
      aria-label="Cargando comercios recordados..."
      className={`${styles.comerciosSkeletonWrapper} ${className}`.trim()}
    >
      <span className={styles.srOnly}>Cargando comercios recordados...</span>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={styles.comercioRowSkeleton}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
            <Skeleton variant="text" width={i % 2 === 0 ? '45%' : '35%'} height={14} />
            <Skeleton variant="text" width={i % 2 === 0 ? '60%' : '50%'} height={12} />
          </div>
          <Skeleton variant="rounded" width={56} height={28} borderRadius={8} />
        </div>
      ))}
    </div>
  )
})
ComerciosRecordadosSkeleton.displayName = 'ComerciosRecordadosSkeleton'

/**
 * Template de Seguridad de Perfil
 */
export const PerfilSeguridadSkeleton = memo(function PerfilSeguridadSkeleton({
  className = '',
}: {
  className?: string
}) {
  return (
    <div
      role="status"
      aria-label="Cargando opciones de seguridad..."
      className={`${styles.seguridadSkeletonWrapper} ${className}`.trim()}
    >
      <span className={styles.srOnly}>Cargando opciones de seguridad...</span>

      {/* Grid superior de 2 columnas en desktop / 1 en mobile */}
      <div className={styles.seguridadGridSkeleton}>
        {/* Card 1: Acceso y credenciales */}
        <div className={styles.seguridadCardSkeleton}>
          <div className={styles.seguridadHeaderSkeleton}>
            <Skeleton variant="rounded" width={38} height={38} borderRadius={10} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
              <Skeleton variant="text" width="45%" height={16} />
              <Skeleton variant="text" width="65%" height={12} />
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', width: '100%' }}>
            {/* Row Email */}
            <div className={styles.seguridadRowSkeleton}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
                <Skeleton variant="text" width="35%" height={14} />
                <Skeleton variant="text" width="60%" height={12} />
              </div>
              <Skeleton variant="rounded" width={72} height={30} borderRadius={8} />
            </div>
            {/* Row Password */}
            <div className={styles.seguridadRowSkeleton}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
                <Skeleton variant="text" width="40%" height={14} />
                <Skeleton variant="text" width="55%" height={12} />
              </div>
              <Skeleton variant="rounded" width={96} height={30} borderRadius={8} />
            </div>
          </div>
        </div>

        {/* Card 2: Asistente de WhatsApp */}
        <div className={styles.seguridadCardSkeleton}>
          <div className={styles.seguridadHeaderSkeleton}>
            <Skeleton variant="rounded" width={38} height={38} borderRadius={10} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
              <Skeleton variant="text" width="45%" height={16} />
              <Skeleton variant="text" width="60%" height={12} />
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', width: '100%' }}>
            {/* Row WhatsApp */}
            <div className={styles.seguridadRowSkeleton}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
                <Skeleton variant="text" width="40%" height={14} />
                <Skeleton variant="text" width="50%" height={12} />
              </div>
              <Skeleton variant="rounded" width={96} height={32} borderRadius={8} />
            </div>
            {/* Row Permiso Mensajes Toggle */}
            <div className={styles.seguridadRowSkeleton}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
                <Skeleton variant="text" width="50%" height={14} />
                <Skeleton variant="text" width="75%" height={12} />
              </div>
              <Skeleton variant="rounded" width={42} height={24} borderRadius={12} />
            </div>
          </div>
        </div>
      </div>

      {/* Card 3: Dispositivos y datos (Ancho completo inferior) */}
      <div className={styles.seguridadCardSkeleton}>
        <div className={styles.seguridadHeaderSkeleton}>
          <Skeleton variant="rounded" width={38} height={38} borderRadius={10} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
            <Skeleton variant="text" width="35%" height={16} />
            <Skeleton variant="text" width="55%" height={12} />
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', width: '100%' }}>
          {/* Row Cerrar Sesiones */}
          <div className={styles.seguridadRowSkeleton}>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
              <Skeleton variant="text" width="50%" height={14} />
              <Skeleton variant="text" width="80%" height={12} />
            </div>
            <Skeleton variant="rounded" width={96} height={30} borderRadius={8} />
          </div>
          {/* Row Descargar Datos */}
          <div className={styles.seguridadRowSkeleton}>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
              <Skeleton variant="text" width="45%" height={14} />
              <Skeleton variant="text" width="70%" height={12} />
            </div>
            <Skeleton variant="rounded" width={96} height={30} borderRadius={8} />
          </div>
          {/* Row Eliminar Cuenta */}
          <div className={styles.seguridadRowSkeleton}>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
              <Skeleton variant="text" width="48%" height={14} />
              <Skeleton variant="text" width="75%" height={12} />
            </div>
            <Skeleton variant="rounded" width={96} height={30} borderRadius={8} />
          </div>
        </div>
      </div>
    </div>
  )
})
PerfilSeguridadSkeleton.displayName = 'PerfilSeguridadSkeleton'

/**
 * Template de Notificaciones de Perfil
 */
export const PerfilNotificacionesSkeleton = memo(function PerfilNotificacionesSkeleton({
  className = '',
}: {
  className?: string
}) {
  return (
    <div
      role="status"
      aria-label="Cargando configuración de notificaciones..."
      className={`${styles.seguridadSkeletonWrapper} ${className}`.trim()}
    >
      <span className={styles.srOnly}>Cargando configuración de notificaciones...</span>

      {/* Banner superior informativo */}
      <div className={styles.seguridadRowSkeleton} style={{ padding: '16px 20px', borderRadius: '12px' }}>
        <Skeleton variant="circular" width={34} height={34} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
          <Skeleton variant="text" width="45%" height={16} />
          <Skeleton variant="text" width="85%" height={12} />
        </div>
      </div>

      {/* Grid superior de 2 columnas en desktop / 1 en mobile */}
      <div className={styles.seguridadGridSkeleton} style={{ marginTop: '16px' }}>
        {/* Card 1: Pagos y compromisos */}
        <div className={styles.seguridadCardSkeleton}>
          <div className={styles.seguridadHeaderSkeleton}>
            <Skeleton variant="rounded" width={38} height={38} borderRadius={10} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
              <Skeleton variant="text" width="50%" height={16} />
              <Skeleton variant="text" width="70%" height={12} />
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', width: '100%' }}>
            <div className={styles.seguridadRowSkeleton}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
                <Skeleton variant="text" width="45%" height={14} />
                <Skeleton variant="text" width="70%" height={12} />
              </div>
              <Skeleton variant="rounded" width={48} height={28} borderRadius={14} />
            </div>
            <div className={styles.seguridadRowSkeleton}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
                <Skeleton variant="text" width="40%" height={14} />
                <Skeleton variant="text" width="65%" height={12} />
              </div>
              <Skeleton variant="rounded" width={48} height={28} borderRadius={14} />
            </div>
            <div className={styles.seguridadRowSkeleton}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
                <Skeleton variant="text" width="45%" height={14} />
                <Skeleton variant="text" width="60%" height={12} />
              </div>
              <Skeleton variant="rounded" width={48} height={28} borderRadius={14} />
            </div>
          </div>
        </div>

        {/* Card 2: Hábitos y monitoreo */}
        <div className={styles.seguridadCardSkeleton}>
          <div className={styles.seguridadHeaderSkeleton}>
            <Skeleton variant="rounded" width={38} height={38} borderRadius={10} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
              <Skeleton variant="text" width="50%" height={16} />
              <Skeleton variant="text" width="70%" height={12} />
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', width: '100%' }}>
            <div className={styles.seguridadRowSkeleton}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
                <Skeleton variant="text" width="45%" height={14} />
                <Skeleton variant="text" width="65%" height={12} />
              </div>
              <Skeleton variant="rounded" width={48} height={28} borderRadius={14} />
            </div>
            <div className={styles.seguridadRowSkeleton}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
                <Skeleton variant="text" width="40%" height={14} />
                <Skeleton variant="text" width="70%" height={12} />
              </div>
              <Skeleton variant="rounded" width={48} height={28} borderRadius={14} />
            </div>
            <div className={styles.seguridadRowSkeleton}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
                <Skeleton variant="text" width="42%" height={14} />
                <Skeleton variant="text" width="60%" height={12} />
              </div>
              <Skeleton variant="rounded" width={48} height={28} borderRadius={14} />
            </div>
            <div className={styles.seguridadRowSkeleton}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
                <Skeleton variant="text" width="45%" height={14} />
                <Skeleton variant="text" width="65%" height={12} />
              </div>
              <Skeleton variant="rounded" width={48} height={28} borderRadius={14} />
            </div>
          </div>
        </div>
      </div>

      {/* Card 3: WhatsApp Reporte Mensual (Ancho Completo Inferior) */}
      <div className={styles.seguridadCardSkeleton} style={{ marginTop: '16px' }}>
        <div className={styles.seguridadHeaderSkeleton}>
          <Skeleton variant="rounded" width={38} height={38} borderRadius={10} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
            <Skeleton variant="text" width="35%" height={16} />
            <Skeleton variant="text" width="60%" height={12} />
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', width: '100%' }}>
          <div className={styles.seguridadRowSkeleton}>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
              <Skeleton variant="text" width="40%" height={14} />
              <Skeleton variant="text" width="65%" height={12} />
            </div>
            <Skeleton variant="rounded" width={48} height={28} borderRadius={14} />
          </div>
          <div className={styles.seguridadRowSkeleton}>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
              <Skeleton variant="text" width="35%" height={14} />
              <Skeleton variant="text" width="55%" height={12} />
            </div>
            <Skeleton variant="rounded" width="38%" height={36} borderRadius={10} style={{ maxWidth: 110 }} />
          </div>
        </div>
      </div>

      {/* Barra de acción inferior */}
      <div className={styles.seguridadRowSkeleton} style={{ marginTop: '16px', padding: '14px 20px', borderRadius: '12px' }}>
        <Skeleton variant="text" width="42%" height={14} style={{ maxWidth: 120 }} />
        <Skeleton variant="rounded" width="46%" height={38} borderRadius={19} style={{ maxWidth: 140 }} />
      </div>
    </div>
  )
})
PerfilNotificacionesSkeleton.displayName = 'PerfilNotificacionesSkeleton'

/**
 * Template de Lo Que Se Repite (secciones con encabezado + grilla de tarjetas)
 */
export const LoQueSeRepiteSkeleton = memo(function LoQueSeRepiteSkeleton({
  sections = 4,
  cardsPerSection = 2,
  className = '',
}: {
  sections?: number
  cardsPerSection?: number
  className?: string
}) {
  return (
    <div
      role="status"
      aria-label="Cargando gastos e ingresos repetitivos..."
      className={`${styles.patronesSectionsSkeleton} ${className}`.trim()}
    >
      <span className={styles.srOnly}>Cargando gastos e ingresos repetitivos...</span>
      {Array.from({ length: sections }).map((_, sIdx) => (
        <div key={sIdx} className={styles.patronesSectionSkeleton} aria-hidden="true">
          <div className={styles.patronesSectionHeaderSkeleton}>
            <Skeleton variant="text" width="35%" height={20} />
            <Skeleton variant="text" width="60%" height={13} />
          </div>
          <div className={styles.patronesGridSkeleton}>
            {Array.from({ length: cardsPerSection }).map((_, cIdx) => (
              <Skeleton key={cIdx} variant="rounded" width="100%" height={124} borderRadius={14} />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
})
LoQueSeRepiteSkeleton.displayName = 'LoQueSeRepiteSkeleton'
