import { memo } from 'react'
import { Skeleton, SummaryBarSkeleton } from './Skeleton'
import styles from './Skeleton.module.css'
import modulosStyles from './SkeletonModulos.module.css'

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

export interface PresionFuturaSkeletonProps {
  className?: string
}

/**
 * Esqueleto estructural para PresionFuturaCard (proyección de cuotas futuras).
 */
export const PresionFuturaSkeleton = memo(function PresionFuturaSkeleton({
  className = '',
}: PresionFuturaSkeletonProps) {
  return (
    <div
      role="status"
      aria-label="Cargando proyección de cuotas..."
      className={`${modulosStyles.presionFuturaWrapper} ${className}`.trim()}
    >
      <span className={styles.srOnly}>Cargando proyección de cuotas...</span>
      <div className={modulosStyles.presionFuturaCard} aria-hidden="true">
        <div className={modulosStyles.presionFuturaHeader}>
          <div className={modulosStyles.presionFuturaHeaderLeft}>
            <Skeleton variant="text" width="45%" height={14} />
            <Skeleton variant="text" width="65%" height={11} />
          </div>
          <div className={modulosStyles.presionFuturaHeaderRight}>
            <Skeleton variant="text" width={70} height={10} />
            <Skeleton variant="text" width={80} height={14} />
          </div>
        </div>
        <div className={modulosStyles.presionFuturaMonths}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className={modulosStyles.presionFuturaMonthRow}>
              <Skeleton variant="text" width={50} height={12} />
              <Skeleton variant="rounded" width="100%" height={7} borderRadius={9999} style={{ flex: 1 }} />
              <Skeleton variant="text" width={65} height={12} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
})
PresionFuturaSkeleton.displayName = 'PresionFuturaSkeleton'

export interface DeudasSkeletonProps {
  count?: number
  className?: string
}

/**
 * Esqueleto de las tarjetas de Deudas: mismo grid y misma forma que DeudaCard.
 */
export const DeudasSkeleton = memo(function DeudasSkeleton({
  count = 3,
  className = '',
}: DeudasSkeletonProps) {
  return (
    <div
      role="status"
      aria-label="Cargando deudas..."
      className={`${modulosStyles.deudasGrid} ${className}`.trim()}
    >
      <span className={styles.srOnly}>Cargando deudas...</span>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={modulosStyles.deudasCard} aria-hidden="true">
          <div className={modulosStyles.deudasCabecera}>
            <Skeleton variant="rounded" width={38} height={38} borderRadius={11} />
            <div className={modulosStyles.deudasTextos}>
              <Skeleton variant="text" width={i % 2 === 0 ? '55%' : '40%'} height={16} />
              <Skeleton variant="text" width="70%" height={13} />
            </div>
          </div>
          <Skeleton variant="text" width="45%" height={24} />
          <Skeleton variant="rounded" width="100%" height={6} borderRadius={999} />
        </div>
      ))}
    </div>
  )
})
DeudasSkeleton.displayName = 'DeudasSkeleton'

export interface InformeVisorSkeletonProps {
  className?: string
}

/**
 * Esqueleto estructural para el visor de bloques de MisInformesTab.
 */
export const InformeVisorSkeleton = memo(function InformeVisorSkeleton({
  className = '',
}: InformeVisorSkeletonProps) {
  return (
    <div
      role="status"
      aria-label="Cargando bloques del informe..."
      className={`${modulosStyles.informeVisorSkeleton} ${className}`.trim()}
    >
      <span className={styles.srOnly}>Cargando bloques del informe...</span>
      <SummaryBarSkeleton items={3} mobileVariant="strip" />
      <Skeleton variant="rounded" width="100%" height={240} borderRadius={18} />
    </div>
  )
})
InformeVisorSkeleton.displayName = 'InformeVisorSkeleton'
