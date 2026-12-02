import { memo } from 'react'
import { Trash2, ArrowRight } from '@/components/ui/icons'
import Modal from '@/components/ui/Modal/Modal'
import { MontoFit } from '@/components/ui'
import type { TransferenciaInterna, Billetera } from '@/types'
import { formatMonto, formatMontoCorto, formatFechaCorta } from '@/utils/format'
import { getBankVisuals } from './transferenciaVisuals'
import styles from './TransferenciaDetailModal.module.css'

export interface TransferenciaDetailModalProps {
  isOpen: boolean
  onClose: () => void
  transferencia: TransferenciaInterna | null
  billeteraOrigen?: Billetera
  billeteraDestino?: Billetera
  onDelete: (id: string) => void
}

export const TransferenciaDetailModal = memo(({
  isOpen,
  onClose,
  transferencia,
  billeteraOrigen,
  billeteraDestino,
  onDelete,
}: TransferenciaDetailModalProps) => {
  if (!transferencia) return null

  const visOrigen = getBankVisuals(billeteraOrigen, 'Origen')
  const visDestino = getBankVisuals(billeteraDestino, 'Destino')

  const monedaOrigen = (transferencia.moneda_origen || billeteraOrigen?.moneda || transferencia.moneda) as 'ARS' | 'USD'
  const monedaDestino = (transferencia.moneda_destino || billeteraDestino?.moneda || transferencia.moneda) as 'ARS' | 'USD'
  const esCrossCurrency = monedaOrigen !== monedaDestino
  const montoOrigen = transferencia.monto_origen ?? transferencia.monto
  const montoDestino = transferencia.monto_destino ?? transferencia.monto

  const titulo = esCrossCurrency
    ? monedaOrigen === 'ARS'
      ? 'Compra de dólares'
      : 'Venta de dólares'
    : 'Transferencia'

  const handleDeleteClick = () => {
    const id = transferencia.id
    onClose()
    onDelete(id)
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      variant="sheet"
      title={titulo}
      ariaLabel={titulo}
    >
      <div data-modal-stack="">
        {/* Bloque 1: Monto limpio sin caja + recorrido compacto en 1 línea */}
        <div data-modal-block="">
          <div className={styles.amountHero}>
            {esCrossCurrency ? (
              <>
                <span className={styles.amountPrimary}>
                  <MontoFit
                    completo={`+${formatMonto(montoDestino, monedaDestino)}`}
                    corto={`+${formatMontoCorto(montoDestino, monedaDestino)}`}
                  />
                </span>
                <span className={styles.amountSubline}>
                  Pagaste {formatMonto(montoOrigen, monedaOrigen)}
                </span>
              </>
            ) : (
              <span className={styles.amountPrimary}>
                <MontoFit
                  completo={formatMonto(transferencia.monto, transferencia.moneda)}
                  corto={formatMontoCorto(transferencia.monto, transferencia.moneda)}
                />
              </span>
            )}
          </div>

          <div
            className={styles.routeStrip}
            aria-label={`Desde ${visOrigen.nombre} hacia ${visDestino.nombre}`}
          >
            <div className={styles.walletChip}>
              <div className={styles.walletAvatar} style={{ background: visOrigen.bg }}>
                {visOrigen.logoUrl ? (
                  <img
                    src={visOrigen.logoUrl}
                    alt=""
                    aria-hidden="true"
                    className={styles.walletAvatarImg}
                  />
                ) : (
                  <span>{visOrigen.initials}</span>
                )}
              </div>
              <span className={styles.walletName}>{visOrigen.nombre}</span>
            </div>

            <ArrowRight size={14} strokeWidth={2.2} className={styles.routeArrow} aria-hidden="true" />

            <div className={styles.walletChip}>
              <div className={styles.walletAvatar} style={{ background: visDestino.bg }}>
                {visDestino.logoUrl ? (
                  <img
                    src={visDestino.logoUrl}
                    alt=""
                    aria-hidden="true"
                    className={styles.walletAvatarImg}
                  />
                ) : (
                  <span>{visDestino.initials}</span>
                )}
              </div>
              <span className={styles.walletName}>{visDestino.nombre}</span>
            </div>
          </div>
        </div>

        {/* Bloque 2: Metadatos compactos */}
        <div data-modal-block="">
          <div className={styles.metaList}>
            <div className={styles.metaItem}>
              <span className={styles.metaLabel}>Fecha</span>
              <span className={styles.metaValue}>{formatFechaCorta(transferencia.fecha)}</span>
            </div>

            {esCrossCurrency && Boolean(transferencia.cotizacion) && (
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>Cotización</span>
                <span className={styles.metaValueAccent}>
                  1 Dólar = {formatMonto(transferencia.cotizacion!, 'ARS')}
                </span>
              </div>
            )}

            {esCrossCurrency && Boolean(transferencia.monto_comision) && (
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>Comisión</span>
                <span className={styles.metaValue}>
                  {formatMonto(
                    transferencia.monto_comision!,
                    transferencia.moneda_comision || monedaOrigen
                  )}
                </span>
              </div>
            )}

            {Boolean(transferencia.notas) && (
              <div className={styles.metaItemNote}>
                <span className={styles.metaLabel}>Nota</span>
                <span className={styles.metaNoteValue}>{transferencia.notas}</span>
              </div>
            )}
          </div>
        </div>

        {/* Bloque 3: Acción destructiva canónica (regla F2) */}
        <div data-modal-block="" className={styles.deleteBlock}>
          <button
            type="button"
            className={styles.deleteBtn}
            onClick={handleDeleteClick}
            data-modal-delete=""
          >
            <Trash2 size={15} strokeWidth={1.8} />
            <span>Eliminar transferencia</span>
          </button>
        </div>
      </div>
    </Modal>
  )
})

TransferenciaDetailModal.displayName = 'TransferenciaDetailModal'
export default TransferenciaDetailModal
