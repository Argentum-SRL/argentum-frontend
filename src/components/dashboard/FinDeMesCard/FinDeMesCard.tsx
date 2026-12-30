import React from 'react'
import type { FinDeMesTarjeta } from '@/types'
import { lineasFinDeMes } from '@/utils/finDeMes'
import { AlertCircle, Calendar, CheckCircle2, Layers } from '@/components/ui/icons'
import { TextoConAyuda } from '@/components/ui'
import { AYUDAS } from '@/data/ayudas'
import styles from './FinDeMesCard.module.css'

export interface FinDeMesCardProps {
  tarjeta: FinDeMesTarjeta
}

export const FinDeMesCard: React.FC<FinDeMesCardProps> = ({ tarjeta }) => {
  const filas = tarjeta.filas ?? []
  const lineasFallback =
    filas.length === 0
      ? lineasFinDeMes(tarjeta).filter((linea) => linea !== tarjeta.linea_cobro)
      : []
  const progreso = tarjeta.progreso_ciclo ?? null

  return (
    <article className={styles.card} aria-label={tarjeta.titulo}>
      <header className={styles.header}>
        <div className={styles.titleGroup}>
          <Calendar size={18} className={styles.headerIcon} aria-hidden="true" />
          <h2 className={styles.title}>{tarjeta.titulo}</h2>
        </div>
      </header>

      <div className={styles.heroGroup}>
        <p className={styles.monto}>{tarjeta.monto}</p>
        <p className={styles.subtitulo}>
          <TextoConAyuda texto={tarjeta.subtitulo} ayuda={AYUDAS.finDeMes} />
        </p>
        {tarjeta.linea_cobro && (
          <p className={styles.lineaCobro}>{tarjeta.linea_cobro}</p>
        )}
      </div>

      {progreso && (
        <div className={styles.progressSection}>
          <div className={styles.progressMeta}>
            <span className={styles.progressLabel}>{progreso.etiqueta_izq}</span>
            <span className={styles.progressRemaining}>{progreso.etiqueta_der}</span>
          </div>
          <div
            className={styles.progressTrack}
            role="progressbar"
            aria-valuenow={progreso.porcentaje}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${progreso.etiqueta_izq}, ${progreso.etiqueta_der}`}
          >
            <div
              className={styles.progressFill}
              style={{ width: `${progreso.porcentaje}%` }}
            />
          </div>
        </div>
      )}

      {filas.length > 0 ? (
        <ul className={styles.rowsList}>
          {filas.map((fila) => (
            <li key={fila.id} className={styles.row}>
              {fila.estado === 'bien' ? (
                <CheckCircle2
                  size={20}
                  className={styles.rowIconGood}
                  role="img"
                  aria-label="Bien"
                />
              ) : fila.estado === 'atencion' ? (
                <AlertCircle
                  size={20}
                  className={styles.rowIconWarn}
                  role="img"
                  aria-label="A mejorar"
                />
              ) : (
                <Layers
                  size={20}
                  className={styles.rowIconNeutral}
                  aria-hidden="true"
                />
              )}

              <div className={styles.rowBody}>
                <h3 className={styles.rowTitle}>{fila.titulo}</h3>
                <p className={styles.rowText}>{fila.texto}</p>
                {fila.notas.map((nota, idx) => (
                  <p key={idx} className={styles.rowNote}>
                    {nota}
                  </p>
                ))}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        lineasFallback.length > 0 && (
          <div className={styles.metricGroup}>
            {lineasFallback.map((linea, idx) => (
              <div key={idx} className={styles.lineaItem}>
                <span className={styles.lineaDot} aria-hidden="true" />
                <p className={styles.lineaTexto}>{linea}</p>
              </div>
            ))}
          </div>
        )
      )}
    </article>
  )
}

export default FinDeMesCard
