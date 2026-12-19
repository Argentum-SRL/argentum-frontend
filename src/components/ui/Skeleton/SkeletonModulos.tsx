import { memo } from 'react'
import { Skeleton } from './Skeleton'
import styles from './Skeleton.module.css'

export interface InsightsCardSkeletonProps {
  variant?: 'finDeMes' | 'perfilFinanciero'
  className?: string
}

/**
 * Esqueleto estructural para las tarjetas de diagnóstico y proyección
 * (FinDeMesCard y PerfilFinancieroCard), evitando CLS en DashboardPage y PerfilPage.
 */
export const InsightsCardSkeleton = memo(function InsightsCardSkeleton({
  variant = 'perfilFinanciero',
  className = '',
}: InsightsCardSkeletonProps) {
  const esFinDeMes = variant === 'finDeMes'
  const ariaLabel = esFinDeMes
    ? 'Cargando proyección de fin de mes...'
    : 'Cargando perfil financiero...'
  const filas = esFinDeMes ? 2 : 3

  return (
    <div
      role="status"
      aria-label={ariaLabel}
      className={`${styles.insightsCardSkeleton} ${className}`.trim()}
    >
      <span className={styles.srOnly}>{ariaLabel}</span>

      {/* Encabezado: ícono/título o título/botón de ayuda */}
      <div className={styles.insightsHeaderSkeleton} aria-hidden="true">
        {esFinDeMes ? (
          <div className={styles.insightsTitleGroupSkeleton}>
            <Skeleton variant="rounded" width={20} height={20} borderRadius={6} />
            <Skeleton variant="text" width="54%" height={16} />
          </div>
        ) : (
          <>
            <Skeleton variant="text" width="46%" height={16} />
            <Skeleton variant="circular" width={24} height={24} />
          </>
        )}
      </div>

      {/* Cifra o resumen principal */}
      <div className={styles.insightsHeroSkeleton} aria-hidden="true">
        {esFinDeMes ? (
          <>
            <Skeleton variant="text" width="48%" height={30} />
            <Skeleton variant="text" width="76%" height={13} />
            <div className={styles.insightsProgressSkeleton}>
              <div className={styles.insightsProgressMetaSkeleton}>
                <Skeleton variant="text" width="34%" height={12} />
                <Skeleton variant="text" width="28%" height={12} />
              </div>
              <Skeleton variant="rounded" width="100%" height={6} borderRadius={999} />
            </div>
          </>
        ) : (
          <>
            <Skeleton variant="text" width="66%" height={13} />
            <Skeleton variant="text" width="84%" height={15} />
          </>
        )}
      </div>

      {/* Filas internas de indicadores */}
      <div className={styles.insightsRowsSkeleton} aria-hidden="true">
        {Array.from({ length: filas }).map((_, idx) => (
          <div key={idx} className={styles.insightsRowSkeleton}>
            <Skeleton variant="circular" width={20} height={20} />
            <div className={styles.insightsRowBodySkeleton}>
              <Skeleton variant="text" width={idx % 2 === 0 ? '44%' : '38%'} height={14} />
              <Skeleton variant="text" width={idx % 2 === 0 ? '82%' : '72%'} height={13} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
})
InsightsCardSkeleton.displayName = 'InsightsCardSkeleton'
