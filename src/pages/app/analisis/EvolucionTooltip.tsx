import type {
  AnalisisCicloPunto,
  SerieEvolucionPersonalizada,
} from '@/services/analisis.service'
import { formatMonto, formatPorcentaje } from '@/utils/format'
import { obtenerEstiloSerieDaltonismo } from '@/styles/chartPalette'
import { SerieIndicadorSvg } from './EvolucionMarcador'
import styles from './EvolucionCiclosCard.module.css'

interface EvolucionTooltipPersonalizadoProps {
  row: AnalisisCicloPunto & Record<string, number>
  visibleSeries: SerieEvolucionPersonalizada[]
  sharedParentName: string | null
  modoGrafico: 'combinado' | 'barras' | 'lineas'
  monedaVisual: 'ARS' | 'USD'
}

/**
 * Contenido del tooltip para series personalizadas en Evolución por Ciclos,
 * con doble codificación visual (color + forma/trama) para daltonismo (WCAG 1.4.1).
 */
export default function EvolucionTooltip({
  row,
  visibleSeries,
  sharedParentName,
  modoGrafico,
  monedaVisual,
}: EvolucionTooltipPersonalizadoProps) {
  const cycleSum = Number(row.__sum_serie ?? 0)

  return (
    <>
      {visibleSeries.map((s, idx) => {
        const estilo = obtenerEstiloSerieDaltonismo(idx)
        const currVal = Number(row[s.key] ?? 0)
        const prevVal = Number(row[`__prev_${s.key}`] ?? 0)
        const sharePct =
          cycleSum > 0 ? Math.trunc((currVal * 1000) / cycleSum) / 10 : 0
        const hasDelta = prevVal > 0 && currVal > 0
        const deltaPct = hasDelta
          ? Math.trunc(((currVal - prevVal) * 1000) / prevVal) / 10
          : null

        return (
          <div key={s.key} className={styles.tooltipRow}>
            <span className={styles.tooltipLabel}>
              <SerieIndicadorSvg
                color={s.color}
                modo={modoGrafico === 'lineas' ? 'linea' : 'barra'}
                forma={estilo.forma}
                strokeDasharray={estilo.strokeDasharray}
                trama={estilo.patronBarra}
              />
              {sharedParentName
                ? s.nombre
                : s.categoriaPadreNombre
                  ? `${s.categoriaPadreNombre} › ${s.nombre}`
                  : s.nombre}
            </span>
            <div className={styles.tooltipRightGroup}>
              <span className={styles.tooltipVal}>
                {formatMonto(currVal, monedaVisual)}
              </span>
              {currVal > 0 && visibleSeries.length > 1 && (
                <span className={styles.tooltipShareBadge}>
                  {formatPorcentaje(sharePct)}
                </span>
              )}
              {deltaPct !== null && deltaPct !== 0 && (
                <span
                  className={
                    deltaPct <= 0
                      ? styles.tooltipDeltaGood
                      : styles.tooltipDeltaBad
                  }
                >
                  {formatPorcentaje(deltaPct, { signo: true })}
                </span>
              )}
            </div>
          </div>
        )
      })}
      <div className={styles.tooltipDivider} />
      <div className={styles.tooltipRow}>
        <span className={styles.tooltipLabelStrong}>Total selección</span>
        <span className={styles.tooltipValStrong}>
          {formatMonto(cycleSum, monedaVisual)}
        </span>
      </div>
    </>
  )
}
