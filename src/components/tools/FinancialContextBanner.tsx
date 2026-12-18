import React from 'react';
import { AlertTriangle, Info } from '@/components/ui/icons';
import { conSigno, formatMonto } from '@/utils/format';
import type { FinancialContext } from '@/types/tools';
import { ErrorState, Skeleton } from '@/components/ui';
import styles from './ToolsComponents.module.css';

interface FinancialContextBannerProps {
  context: FinancialContext | null;
  loading: boolean;
  error: boolean;
  onRetry?: () => void;
}

export const FinancialContextBanner: React.FC<FinancialContextBannerProps> = ({
  context,
  loading,
  error,
  onRetry,
}) => {
  if (loading) {
    return (
      <div className={styles.contextSkeleton}>
        <Skeleton variant="text" width="50%" height={16} style={{ maxWidth: 180 }} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '16px 20px', marginTop: '12px' }}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <Skeleton variant="text" width="60%" height={12} />
              <Skeleton variant="text" width="80%" height={20} />
              <Skeleton variant="text" width="40%" height={11} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.contextCard}>
        <ErrorState
          variant="compact"
          title="No se pudo cargar tu situación financiera."
          description="Probá de nuevo para ver tu saldo disponible y margen del mes."
          onRetry={onRetry}
          retrying={loading}
        />
      </div>
    );
  }

  if (!context) return null;

  const {
    saldo_disponible,
    ingreso_promedio_mensual,
    ingreso_es_estimacion_parcial,
    carga_mensual_comprometida,
    ciclos_con_historia,
    margen_libre_mensual,
  } = context;

  const showPocoHistorial = ciclos_con_historia < 2;

  return (
    <div className={styles.contextCard}>
      <div className={styles.contextHeader}>
        <h3 className={styles.contextTitle}>Tu situación financiera actual</h3>
        <p className={styles.contextSubtitle}>Punto de partida basado en tus datos registrados en Argentum</p>
      </div>

      <div className={styles.contextGrid}>
        {/* Saldo disponible */}
        <div className={styles.contextStat}>
          <span className={styles.contextStatLabel}>Saldo disponible</span>
          <span className={`${styles.contextStatValue} ${saldo_disponible >= 0 ? '' : styles.contextStatValueNegative}`}>
            {formatMonto(saldo_disponible, 'ARS')}
          </span>
          <span className={styles.contextStatDesc}>Dinero líquido en billeteras en pesos</span>
        </div>

        {/* Carga mensual comprometida */}
        <div className={styles.contextStat}>
          <span className={styles.contextStatLabel}>
            Carga mensual<span className={styles.labelDesktopOnly}> comprometida</span>
          </span>
          <span className={styles.contextStatValue}>
            {formatMonto(carga_mensual_comprometida, 'ARS')}
          </span>
          <span className={styles.contextStatDesc}>Cuotas y suscripciones activas</span>
        </div>

        {/* Ingreso promedio */}
        <div className={styles.contextStat}>
          <span className={styles.contextStatLabel} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            Ingreso promedio
            {ingreso_promedio_mensual === null && (
              <span title="Podés ingresarlo manualmente en el formulario" style={{ lineHeight: 1, display: 'flex' }}>
                <Info size={11} />
              </span>
            )}
          </span>
          {ingreso_promedio_mensual !== null ? (
            <span className={styles.contextStatValue}>
              {formatMonto(ingreso_promedio_mensual, 'ARS')}
              {ingreso_es_estimacion_parcial && (
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    color: 'var(--warning-text)',
                    marginLeft: 6,
                  }}
                >
                  (parcial)
                </span>
              )}
            </span>
          ) : (
            <span className={`${styles.contextStatValue} ${styles.contextStatValueMuted}`} style={{ fontSize: 13 }}>
              Cargá tus cobros para ver esto
            </span>
          )}
          <span className={styles.contextStatDesc}>
            Ingreso habitual estimado
          </span>
        </div>

        {/* Margen libre */}
        <div className={styles.contextStat}>
          <span className={styles.contextStatLabel}>
            Margen libre<span className={styles.labelDesktopOnly}> mensual</span>
          </span>
          {margen_libre_mensual !== null ? (
            <span className={`${styles.contextStatValue} ${margen_libre_mensual >= 0 ? styles.contextStatValuePositive : styles.contextStatValueNegative}`}>
              {conSigno(margen_libre_mensual, 'ARS')}
            </span>
          ) : (
            <span className={`${styles.contextStatValue} ${styles.contextStatValueMuted}`} style={{ fontSize: 13 }}>
              Cargá tus cobros para ver esto
            </span>
          )}
          <span className={styles.contextStatDesc}>Ingreso menos carga y gastos promedio</span>
        </div>
      </div>

      {showPocoHistorial && (
        <div className={styles.contextWarn}>
          <AlertTriangle size={14} className={styles.contextWarnIcon} />
          <span className={styles.labelDesktopOnly}>Tenés poco historial en Argentum. El análisis financiero puede ser menos preciso hasta que registres más ciclos.</span>
          <span className={styles.labelMobileOnly}>Poco historial: análisis estimado.</span>
        </div>
      )}
    </div>
  );
};

export default FinancialContextBanner;
