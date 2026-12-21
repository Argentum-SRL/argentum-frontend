import React from 'react';
import { ArgentumCrescent } from '@/components/ui';
import { formatMonto, formatPorcentaje } from '@/utils/format';
import type { ConvenienciaResult as IConvenienciaResult } from '@/types/tools';
import type { ConvenienciaFormState } from './ConvenienciaWizard';
import { textoContadoResultado, esCuotaEstimadaFormulario } from './conveniencia';
import styles from './Conveniencia.module.css';

export interface ConvenienciaSidebarProps {
  currentStep: 1 | 2 | 3;
  formData: ConvenienciaFormState;
  fixedMode?: 'total' | 'cuota';
  totalFinanciadoDisplay: number | null;
  cuotaEstimada: number | null;
  contadoBarPct: number;
  cuotasBarPct: number;
  recargoNominal: { diff: number; pct: number } | null;
  hasFinancingCondition: boolean;
  resultado: IConvenienciaResult | null;
  showDetailedReport: boolean;
  setShowDetailedReport: React.Dispatch<React.SetStateAction<boolean>>;
}

export const ConvenienciaSidebar: React.FC<ConvenienciaSidebarProps> = ({
  currentStep,
  formData,
  fixedMode = 'cuota',
  totalFinanciadoDisplay,
  cuotaEstimada,
  contadoBarPct,
  cuotasBarPct,
  recargoNominal,
  hasFinancingCondition,
  resultado,
}) => {
  const hasContado = formData.precio_contado !== null && formData.precio_contado > 0;
  const isCuotas = resultado?.resultado === 'conviene_cuotas';
  const isContado = resultado?.resultado === 'conviene_contado';
  const monedaContado: 'ARS' | 'USD' = formData.moneda_contado === 'USD' ? 'USD' : 'ARS';
  const monedaCuotas: 'ARS' | 'USD' = formData.sin_interes
    ? monedaContado
    : (formData.moneda_cuotas === 'USD' ? 'USD' : 'ARS');
  const monedaResultado: 'ARS' | 'USD' =
    resultado?.moneda === 'USD' ? 'USD' : monedaCuotas;
  const esCuotaEstimada = esCuotaEstimadaFormulario({
    tiene_interes: formData.tiene_interes,
    sin_interes: formData.sin_interes,
    fixedMode,
  });
  const contadoDisplay = resultado
    ? textoContadoResultado(resultado, monedaContado, monedaResultado)
    : null;

  // Barras para el resultado: Contado vs Costo Real VPN
  const { contadoVpnBarPct, cuotasVpnBarPct } = (() => {
    if (!resultado) return { contadoVpnBarPct: 0, cuotasVpnBarPct: 0 };
    const pContado = resultado.contado_usado ?? resultado.precio_contado;
    const pVpn = resultado.costo_real_cuotas;
    const max = Math.max(pContado, pVpn, 1);
    return {
      contadoVpnBarPct: Math.min(100, Math.max(8, Math.round((pContado / max) * 100))),
      cuotasVpnBarPct: Math.min(100, Math.max(8, Math.round((pVpn / max) * 100))),
    };
  })();

  const toneResultado = isCuotas
    ? styles.toneSuccess
    : isContado
    ? styles.toneWarning
    : styles.toneNeutral;

  return (
    <aside className={styles.sidebarCard}>
      {/* ── PARTE SUPERIOR: Header del Sidebar ── */}
      <div className={styles.sidebarBody}>
        <div className={styles.sidebarHeader}>
          <div className={styles.sidebarTitleRow}>
            <ArgentumCrescent size={16} className={styles.sidebarBrandIcon} />
            <span className={styles.sidebarTitle}>Resumen</span>
          </div>

          {resultado ? (
            <span className={`${styles.statusPill} ${styles.statusPillResult}`}>
              RESULTADO
            </span>
          ) : currentStep === 1 ? (
            <span className={styles.statusPill}>PASO 1 DE 3</span>
          ) : currentStep === 2 ? (
            <span className={styles.statusPill}>PASO 2 DE 3</span>
          ) : (
            <span className={`${styles.statusPill} ${styles.statusPillStep3}`}>
              PASO 3 DE 3
            </span>
          )}
        </div>

        {/* ── CASO A: CUANDO HAY RESULTADOS (Resumen Financiero Ejecutivo Compacto) ── */}
        {resultado ? (
          <div className={styles.sidebarStack}>
            {/* Cifras Fundamentales */}
            <div className={styles.sidebarPairGrid}>
              <div className={styles.summaryTile}>
                <span className={styles.metricLabel}>Contado</span>
                <span className={styles.summaryAmount}>
                  {contadoDisplay ? contadoDisplay.monto : formatMonto(resultado.precio_contado, monedaContado)}
                </span>
                <span className={styles.metricSub}>
                  {contadoDisplay ? contadoDisplay.subtitulo : 'Un pago hoy'}
                </span>
              </div>

              <div className={styles.summaryTile}>
                <span className={styles.metricLabel}>Total Cuotas</span>
                <span className={styles.summaryAmount}>
                  {formatMonto(resultado.precio_total_cuotas_con_interes ?? totalFinanciadoDisplay ?? 0, monedaResultado)}
                </span>
                <span className={styles.metricSub}>
                  {formData.cantidad_cuotas} cuotas
                </span>
              </div>
            </div>

            {/* Costo Real vs Ahorro / Sobrecosto */}
            <div className={styles.breakdownCard}>
              <div className={styles.breakdownRow}>
                <span className={styles.breakdownLabel}>En plata de hoy</span>
                <span className={styles.breakdownValue}>
                  {formatMonto(resultado.costo_real_cuotas, monedaResultado)}
                </span>
              </div>

              <div className={`${styles.breakdownRow} ${styles.breakdownRowDivider}`}>
                <span className={styles.breakdownLabelStrong}>
                  {isCuotas ? 'Te ahorrás' : isContado ? 'Pagás de más' : 'Diferencia'}
                </span>
                <span className={`${styles.breakdownValueStrong} ${toneResultado}`}>
                  {formatMonto(Math.abs(resultado.ahorro_real), monedaResultado)}
                </span>
              </div>
            </div>

            {/* Comparativa visual de costo real */}
            <div className={styles.barsBlock}>
              <div className={styles.barsHeader}>
                <span>En plata de hoy</span>
                <span>Hoy</span>
              </div>
              <div className={styles.barsList}>
                <div className={styles.barRow}>
                  <span className={styles.barLabel}>Contado</span>
                  <div className={styles.barTrack}>
                    <div
                      className={styles.barFillContado}
                      style={{ transform: `translateX(calc(-100% + ${Math.max(0, Math.min(contadoVpnBarPct, 100))}%))` }}
                    />
                  </div>
                </div>
                <div className={styles.barRow}>
                  <span className={styles.barLabel}>Cuotas</span>
                  <div className={styles.barTrack}>
                    <div
                      className={isCuotas ? styles.barFillSuccess : styles.barFillWarning}
                      style={{ transform: `translateX(calc(-100% + ${Math.max(0, Math.min(cuotasVpnBarPct, 100))}%))` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* ── CASO B: DURANTE LA CONFIGURACIÓN (PASOS 1, 2 Y 3 PRE-CÁLCULO) ── */
          <div className={styles.sidebarStack}>
            {/* Fila Contado vs Financiación */}
            <div className={styles.sidebarPairGrid}>
              {/* Tarjeta Contado */}
              <div
                className={`${styles.summaryTile} ${
                  currentStep === 1 ? styles.summaryTileActive : ''
                }`}
              >
                <span className={styles.metricLabel}>Contado</span>
                <span className={styles.summaryAmount}>
                  {formData.precio_contado !== null && hasContado
                    ? formatMonto(formData.precio_contado, monedaContado)
                    : '—'}
                </span>
                <span className={styles.metricSub}>
                  {hasContado ? 'Precio de contado' : 'Ingresá el precio'}
                </span>
              </div>

              {/* Tarjeta Oferta Financiada */}
              <div
                className={`${styles.summaryTile} ${
                  currentStep === 2 ? styles.summaryTileActive : ''
                }`}
              >
                <span className={styles.metricLabel}>Financiación</span>
                <span className={styles.summaryAmount}>
                  {totalFinanciadoDisplay != null ? formatMonto(totalFinanciadoDisplay, monedaCuotas) : '—'}
                </span>
                <span className={styles.metricSub}>
                  {cuotaEstimada !== null && formData.cantidad_cuotas
                    ? `${formData.cantidad_cuotas}x de ${esCuotaEstimada ? '~' : ''}${formatMonto(cuotaEstimada, monedaCuotas)}`
                    : 'Paso 2'}
                </span>
              </div>
            </div>

            {/* Si ambos están completos (en paso 2 o 3 pre-cálculo) */}
            {hasContado && hasFinancingCondition && recargoNominal ? (
              <div className={styles.sidebarStack}>
                {/* Fila de Diferencia Sin Inflación */}
                <div className={styles.diffBanner}>
                  <div className={styles.diffTextGroup}>
                    <span className={styles.fieldLabel}>Diferencia sin inflación</span>
                    <span className={styles.metricSub}>Entre contado y cuotas</span>
                  </div>
                  <span
                    className={`${styles.diffAmount} ${
                      recargoNominal.diff > 0
                        ? styles.toneWarning
                        : recargoNominal.diff < 0
                        ? styles.toneSuccess
                        : styles.toneNeutral
                    }`}
                  >
                    {recargoNominal.diff > 0
                      ? `+${formatMonto(recargoNominal.diff, monedaCuotas)} (${formatPorcentaje(Math.abs(recargoNominal.pct), { signo: true })})`
                      : recargoNominal.diff < 0
                      ? `-${formatMonto(Math.abs(recargoNominal.diff), monedaCuotas)} (-${formatPorcentaje(Math.abs(recargoNominal.pct))})`
                      : `${formatMonto(0, monedaCuotas)} (Mismo precio)`}
                  </span>
                </div>

                {/* Barras comparativas proporcionales */}
                <div className={styles.barsBlock}>
                  <div className={styles.barsHeader}>
                    <span>Comparación sin inflación</span>
                    <span>{formData.cantidad_cuotas} pagos</span>
                  </div>

                  <div className={styles.barsList}>
                    <div className={styles.barRow}>
                      <span className={styles.barLabel}>Contado</span>
                      <div className={styles.barTrack}>
                        <div
                          className={styles.barFillContado}
                          style={{ transform: `translateX(calc(-100% + ${Math.max(0, Math.min(contadoBarPct, 100))}%))` }}
                        />
                      </div>
                    </div>

                    <div className={styles.barRow}>
                      <span className={styles.barLabel}>Cuotas</span>
                      <div className={styles.barTrack}>
                        <div
                          className={recargoNominal.diff > 0 ? styles.barFillWarning : styles.barFillSuccess}
                          style={{ transform: `translateX(calc(-100% + ${Math.max(0, Math.min(cuotasBarPct, 100))}%))` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Nota aproximada para el Paso 3 */}
                <div className={styles.noteCard}>
                  <div className={styles.noteHeader}>
                    <span className={styles.metricLabel}>Aproximado</span>
                    <span className={styles.fieldMeta}>Paso 2 de 3</span>
                  </div>
                  <p className={styles.noteBody}>
                    {recargoNominal.diff > 0
                      ? `Las cuotas suman ${formatPorcentaje(Math.abs(recargoNominal.pct))} más que de contado. En el paso 3 vemos si la inflación lo compensa.`
                      : recargoNominal.diff < 0
                      ? `Las cuotas suman ${formatPorcentaje(Math.abs(recargoNominal.pct))} menos que de contado. En el paso 3 lo pasamos a plata de hoy.`
                      : `Las cuotas suman lo mismo que de contado. En el paso 3 vemos cuánto te ahorrás con la inflación.`}
                  </p>
                </div>
              </div>
            ) : (
              /* Composición Útil para Paso 1 o Paso 2 incompleto */
              <div className={styles.noteCard}>
                <span className={styles.fieldLabel}>Cómo lo calculo</span>
                <ul className={styles.guideList}>
                  <li className={styles.guideItem}>
                    <span className={styles.guideNumber}>1.</span>
                    <span><strong>Contado:</strong> lo que pagás hoy en un solo pago.</span>
                  </li>
                  <li className={styles.guideItem}>
                    <span className={styles.guideNumber}>2.</span>
                    <span><strong>Cuotas:</strong> cuántas son y cuánto suman.</span>
                  </li>
                  <li className={styles.guideItem}>
                    <span className={styles.guideNumber}>3.</span>
                    <span><strong>Inflación:</strong> cuánto valen esas cuotas en plata de hoy.</span>
                  </li>
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── PARTE INFERIOR: Pie del Sidebar ── */}
      <div className={styles.sidebarFooter}>
        <span className={styles.sidebarFooterText}>
          {resultado
            ? (monedaResultado === 'USD' ? 'Montos en dólares, sin inflación.' : 'Montos en plata de hoy.')
            : 'Se actualiza mientras completás los datos.'}
        </span>
      </div>
    </aside>
  );
};

export default ConvenienciaSidebar;
