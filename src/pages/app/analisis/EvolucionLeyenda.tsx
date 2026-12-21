import type { SerieEvolucionPersonalizada } from '@/services/analisis.service'
import { obtenerEstiloSerieDaltonismo } from '@/styles/chartPalette'
import { SerieIndicadorSvg } from './EvolucionMarcador'
import styles from './EvolucionCiclosCard.module.css'

interface EvolucionLeyendaProps {
  esModoPersonalizado: boolean
  seriesPersonalizadas: SerieEvolucionPersonalizada[]
  hiddenKeys: string[]
  sharedParentName: string | null
  onToggleSerieVisibility: (key: string) => void
  incomeColor: string
  expenseColor: string
  balanceLineColor: string
  avgLineColor: string
  modoGrafico: 'combinado' | 'barras' | 'lineas'
  promedioHistoricoGastos: number | null
}

export default function EvolucionLeyenda({
  esModoPersonalizado,
  seriesPersonalizadas,
  hiddenKeys,
  sharedParentName,
  onToggleSerieVisibility,
  incomeColor,
  expenseColor,
  balanceLineColor,
  avgLineColor,
  modoGrafico,
  promedioHistoricoGastos,
}: EvolucionLeyendaProps) {
  return (
    <div className={styles.legend}>
      {esModoPersonalizado ? (
        <>
          {seriesPersonalizadas.map((s, idx) => {
            const isHidden = hiddenKeys.includes(s.key)
            const estilo = obtenerEstiloSerieDaltonismo(idx)
            const shortLabel = sharedParentName
              ? s.nombre
              : s.categoriaPadreNombre
                ? `${s.categoriaPadreNombre} · ${s.nombre}`
                : s.nombre

            return (
              <button
                key={s.key}
                type="button"
                className={`${styles.legendChip} ${isHidden ? styles.legendChipMuted : ''}`}
                onClick={() => onToggleSerieVisibility(s.key)}
                title={
                  isHidden
                    ? `Mostrar serie ${shortLabel}`
                    : `Ocultar serie ${shortLabel}`
                }
              >
                <SerieIndicadorSvg
                  color={s.color}
                  modo={modoGrafico === 'lineas' ? 'linea' : 'barra'}
                  forma={estilo.forma}
                  strokeDasharray={estilo.strokeDasharray}
                  trama={estilo.patronBarra}
                />
                <span>{shortLabel}</span>
              </button>
            )
          })}
        </>
      ) : (
        <>
          <div className={styles.legendItemStatic}>
            <SerieIndicadorSvg
              color={incomeColor}
              modo={modoGrafico === 'lineas' ? 'linea' : 'barra'}
              forma="circle"
              trama="solido"
            />
            <span>Ingresos</span>
          </div>
          <div className={styles.legendItemStatic}>
            <SerieIndicadorSvg
              color={expenseColor}
              modo={modoGrafico === 'lineas' ? 'linea' : 'barra'}
              forma="square"
              strokeDasharray="8 4"
              trama="diagonal"
            />
            <span>Gastos</span>
          </div>
          {modoGrafico !== 'barras' && (
            <div className={styles.legendItemStatic}>
              <SerieIndicadorSvg
                color={balanceLineColor}
                modo="linea"
                forma="diamond"
                strokeDasharray="6 3 2 3"
              />
              <span>Te quedó</span>
            </div>
          )}
          {promedioHistoricoGastos !== null && promedioHistoricoGastos > 0 && (
            <div className={styles.legendItemStatic}>
              <span className={styles.legendDash} style={{ color: avgLineColor }} />
              <span>Promedio gastos</span>
            </div>
          )}
        </>
      )}
    </div>
  )
}
