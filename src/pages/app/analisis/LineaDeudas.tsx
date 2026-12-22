// Deudas en Análisis (7.1 T4b y T7b): lo que prestaste, te devolvieron, te prestaron y devolviste
// en el período, con signo y aparte de los gastos. Los números y los textos vienen del servidor.
import { Link } from 'react-router-dom'
import { ChevronRight } from '@/components/ui/icons'
import { MontoFit } from '@/components/ui'
import type { AnalisisDeudas } from '@/services/analisis.service'
import { conSigno, formatMontoCorto } from '@/utils/format'
import { cantidadMovimientos, netoVisible } from './deudasAnalisis'
import styles from './LineaDeudas.module.css'

interface LineaDeudasProps {
  deudas: AnalisisDeudas | null | undefined
  monedaVisual: 'ARS' | 'USD'
}

export default function LineaDeudas({ deudas, monedaVisual }: LineaDeudasProps) {
  if (!deudas || deudas.lineas.length === 0) return null

  const monto = (valor: number) => (
    <span className={valor < 0 ? styles.montoSale : styles.montoEntra}>
      <MontoFit
        completo={conSigno(valor, monedaVisual)}
        corto={`${valor < 0 ? '-' : '+'}${formatMontoCorto(Math.abs(valor), monedaVisual)}`}
      />
    </span>
  )

  return (
    <section className={styles.bloque} aria-label="Deudas del período">
      <div className={styles.cabecera}>
        <h3 className={styles.titulo}>Deudas</h3>
        <Link to="/app/deudas" className={styles.enlace}>
          Ver deudas
          <ChevronRight size={14} aria-hidden="true" />
        </Link>
      </div>
      <p className={styles.aclaracion}>{deudas.aclaracion}</p>
      <dl className={styles.lista}>
        {deudas.lineas.map((l) => (
          <div key={l.rol} className={styles.fila}>
            <dt className={styles.etiqueta}>
              {l.etiqueta}
              <span className={styles.cantidad}>{cantidadMovimientos(l.cantidad_movimientos)}</span>
            </dt>
            <dd className={styles.monto}>{monto(l.monto)}</dd>
          </div>
        ))}
        {netoVisible(deudas) && (
          <div className={`${styles.fila} ${styles.filaNeto}`}>
            <dt className={styles.etiqueta}>En total</dt>
            <dd className={styles.monto}>{monto(deudas.neto)}</dd>
          </div>
        )}
      </dl>
    </section>
  )
}
