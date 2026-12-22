import { Button, MontoFit } from '@/components/ui'
import type { DeudaResumen } from '@/types/deudas'
import { formatMonto, formatMontoCorto } from '@/utils/format'
import DeudaIcono from './DeudaIcono'
import { avanceCuotas, etiquetaSaldo, lineaDeuda, numeroDe } from './deudaVista'
import styles from './deudas.module.css'

interface DeudaCardProps {
  deuda: DeudaResumen
  hoy: string
  onDetalle: () => void
  onPagar: () => void
}

/** Una deuda en la lista: quién, cuánto falta y cuándo. El detalle se abre tocándola. */
export default function DeudaCard({ deuda, hoy, onDetalle, onPagar }: DeudaCardProps) {
  const linea = lineaDeuda(deuda, hoy)
  const avance = avanceCuotas(deuda)
  const saldo = numeroDe(deuda.saldo)
  const cuota = deuda.tipo === 'prestamo' && deuda.proximo ? numeroDe(deuda.proximo.monto) : null
  const pagable = deuda.tipo === 'persona' || deuda.cuotas_atrasadas > 0
  const accion = deuda.tipo !== 'persona'
    ? 'Pagar cuota'
    : deuda.sentido === 'debes' ? 'Anotar devolución' : 'Me devolvió'

  return (
    <article className={styles.card}>
      <button type="button" className={styles.cardAbrir} onClick={onDetalle}
        aria-label={`Ver ${deuda.nombre}`}>
        <span className={styles.cardCabecera}>
          <DeudaIcono tipo={deuda.tipo} />
          <span className={styles.cardTextos}>
            <span className={styles.cardNombre}>{deuda.nombre}</span>
            <span className={linea.atrasada ? styles.cardLineaAtrasada : styles.cardLinea}>
              {linea.texto}
            </span>
          </span>
        </span>

        <span className={styles.cardMontos}>
          <span className={styles.cardMontoGrupo}>
            <span className={styles.cardEtiqueta}>{etiquetaSaldo(deuda)}</span>
            <span className={styles.cardMonto}>
              <MontoFit
                completo={formatMonto(saldo, deuda.moneda)}
                corto={formatMontoCorto(saldo, deuda.moneda)}
              />
            </span>
          </span>
          {cuota !== null && (
            <span className={`${styles.cardMontoGrupo} ${styles.cardMontoDerecha}`}>
              <span className={styles.cardEtiqueta}>
                {deuda.es_estimado ? 'Cuota (estimada)' : 'Cuota'}
              </span>
              <span className={styles.cardMontoChico}>
                <MontoFit
                  completo={formatMonto(cuota, deuda.moneda)}
                  corto={formatMontoCorto(cuota, deuda.moneda)}
                />
              </span>
            </span>
          )}
        </span>

        {avance !== null && (
          <span className={styles.barra} aria-hidden="true">
            <span
              className={styles.barraRelleno}
              style={{ transform: `translateX(calc(-100% + ${avance}%))` }}
            />
          </span>
        )}
      </button>

      {pagable && (
        <Button type="button" variant="secondary" size="sm" fullWidth onClick={onPagar}>
          {accion}
        </Button>
      )}
    </article>
  )
}
