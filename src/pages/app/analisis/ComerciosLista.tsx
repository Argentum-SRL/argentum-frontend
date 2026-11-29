import { MontoFit } from '@/components/ui'
import type { AnalisisComercioItem } from '@/services/analisis.service'
import { formatMonto, formatMontoCorto, formatPorcentaje } from '@/utils/format'
import styles from './ComerciosLista.module.css'

interface ComerciosListaProps {
  comercios: AnalisisComercioItem[]
  monedaVisual: 'ARS' | 'USD'
}

export default function ComerciosLista({
  comercios,
  monedaVisual,
}: ComerciosListaProps) {
  return (
    <div className={styles.lista}>
      {comercios.map((item, idx) => (
        <div
          key={`${item.clave ?? 'otros'}-${item.nombre}-${idx}`}
          className={styles.fila}
        >
          <div className={styles.topRow}>
            <div className={styles.headerLine}>
              <span className={styles.nombre} title={item.nombre}>
                {item.nombre}
              </span>
              <span className={styles.monto}>
                <MontoFit
                  completo={formatMonto(item.monto, monedaVisual)}
                  corto={formatMontoCorto(item.monto, monedaVisual)}
                />
              </span>
            </div>

            <div className={styles.metaLine}>
              <span className={styles.cantidad}>
                {item.cantidad_movimientos}{' '}
                {item.cantidad_movimientos === 1 ? 'movimiento' : 'movimientos'}
              </span>
              <span className={styles.pctBadge}>
                {formatPorcentaje(item.porcentaje_del_total)}
              </span>
            </div>
          </div>

          <div className={styles.barTrack}>
            <div
              className={styles.barFill}
              style={{ ['--barra-ancho' as string]: item.ancho_barra_pct }}
            />
          </div>

          {item.detalle && (
            <p className={styles.detalle}>{item.detalle}</p>
          )}
        </div>
      ))}
    </div>
  )
}
