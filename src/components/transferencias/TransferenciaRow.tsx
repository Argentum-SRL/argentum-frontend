import { memo } from 'react'
import { Trash2 } from '@/components/ui/icons'
import { IconButton, MontoFit, TransferenciaDualAvatar } from '@/components/ui'
import { useViewport } from '@/hooks/useViewport'
import type { TransferenciaInterna, Billetera } from '@/types'
import { formatMonto, formatMontoCorto } from '@/utils/format'
import { getBankVisuals } from './transferenciaVisuals'
import styles from './TransferenciaRow.module.css'

interface TransferenciaRowProps {
  transferencia: TransferenciaInterna
  billeteraOrigen?: Billetera
  billeteraDestino?: Billetera
  onDelete: (id: string) => void
  onSelect?: (transferencia: TransferenciaInterna) => void
}

export const TransferenciaRow = memo(({
  transferencia,
  billeteraOrigen,
  billeteraDestino,
  onDelete,
  onSelect,
}: TransferenciaRowProps) => {
  const { esCelular } = useViewport()
  const visOrigen = getBankVisuals(billeteraOrigen, 'Origen')
  const visDestino = getBankVisuals(billeteraDestino, 'Destino')

  const monedaOrigen = (transferencia.moneda_origen || billeteraOrigen?.moneda || transferencia.moneda) as 'ARS' | 'USD'
  const monedaDestino = (transferencia.moneda_destino || billeteraDestino?.moneda || transferencia.moneda) as 'ARS' | 'USD'
  const esCrossCurrency = monedaOrigen !== monedaDestino
  const montoOrigen = transferencia.monto_origen ?? transferencia.monto
  const montoDestino = transferencia.monto_destino ?? transferencia.monto

  const etiquetaFx = monedaOrigen === 'ARS' ? 'Compra de dólares' : 'Venta de dólares'
  const isClickableMobile = esCelular && typeof onSelect === 'function'

  const ariaLabelMobile = esCrossCurrency
    ? `${etiquetaFx} de ${visOrigen.nombre} a ${visDestino.nombre}, recibiste ${formatMonto(montoDestino, monedaDestino)} por ${formatMonto(montoOrigen, monedaOrigen)}`
    : `Transferencia de ${visOrigen.nombre} a ${visDestino.nombre}, monto ${formatMonto(transferencia.monto, transferencia.moneda)}`

  if (esCelular) {
    return (
      <div
        {...(isClickableMobile
          ? {
              onClick: () => onSelect(transferencia),
              role: 'button',
              tabIndex: 0,
              onKeyDown: (e: React.KeyboardEvent) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onSelect(transferencia)
                }
              },
            }
          : {})}
        className={`${styles.row} ${isClickableMobile ? styles.rowClickable : ''}`}
        aria-label={ariaLabelMobile}
      >
        {/* ── Dual Overlapping Bank Avatar (38px Compact) ── */}
        <TransferenciaDualAvatar origen={visOrigen} destino={visDestino} className={styles.dualAvatarSlot} />

        {/* ── Content Mobile (Resumido: FX solo título; común cuentas + 1 línea nota) ── */}
        <div className={styles.content}>
          <div className={styles.titleRow}>
            {esCrossCurrency ? (
              <span className={styles.accountsTitle} title={etiquetaFx}>
                <span className={styles.bankName}>{etiquetaFx}</span>
              </span>
            ) : (
              <span className={styles.accountsTitle} title={`${visOrigen.nombre} → ${visDestino.nombre}`}>
                <span className={styles.bankName}>{visOrigen.nombre}</span>
                <span className={styles.arrowIcon}>→</span>
                <span className={styles.bankName}>{visDestino.nombre}</span>
              </span>
            )}
          </div>

          {!esCrossCurrency && Boolean(transferencia.notas) && (
            <div className={styles.meta}>
              <span className={styles.metaDesc} title={transferencia.notas || undefined}>
                {transferencia.notas}
              </span>
            </div>
          )}
        </div>

        {/* ── Amount Area Mobile (Apilado limpio en FX, sin "Pesos"/"Dólares" redundante) ── */}
        <div className={styles.amountArea}>
          {esCrossCurrency ? (
            <>
              <span className={styles.amount}>
                <MontoFit
                  completo={`+${formatMonto(montoDestino, monedaDestino)}`}
                  corto={`+${formatMontoCorto(montoDestino, monedaDestino)}`}
                />
              </span>
              <span className={styles.amountSecondary}>
                <MontoFit
                  completo={`-${formatMonto(montoOrigen, monedaOrigen)}`}
                  corto={`-${formatMontoCorto(montoOrigen, monedaOrigen)}`}
                />
              </span>
            </>
          ) : (
            <span className={styles.amount}>
              <MontoFit
                completo={formatMonto(transferencia.monto, transferencia.moneda)}
                corto={formatMontoCorto(transferencia.monto, transferencia.moneda)}
              />
            </span>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className={styles.row}>
      {/* ── Dual Overlapping Bank Avatar (38px Compact) ── */}
      <TransferenciaDualAvatar origen={visOrigen} destino={visDestino} />

      {/* ── Content (Origen ➔ Destino + Notas/Hora) ── */}
      <div className={styles.content}>
        <div className={styles.titleRow}>
          <span className={styles.accountsTitle} title={`${visOrigen.nombre} → ${visDestino.nombre}`}>
            <span className={styles.bankName}>{visOrigen.nombre}</span>
            <span className={styles.arrowIcon}>→</span>
            <span className={styles.bankName}>{visDestino.nombre}</span>
          </span>
          {esCrossCurrency && (
            <span className={styles.exchangeBadge}>
              {monedaOrigen === 'ARS' ? 'Compra dólares' : 'Venta dólares'}
            </span>
          )}
        </div>

        {Boolean(transferencia.notas) && (
          <div className={styles.meta}>
            <span className={styles.metaDesc} title={transferencia.notas || undefined}>
              {transferencia.notas}
            </span>
          </div>
        )}
      </div>

      {/* ── Amount Area ── */}
      <div className={styles.amountArea}>
        {esCrossCurrency ? (
          <>
            <div className={styles.crossCurrencyAmounts}>
              <span className={styles.amountSale}>-{formatMonto(montoOrigen, monedaOrigen)}</span>
              <span className={styles.amountArrow}>→</span>
              <span className={styles.amountEntry}>+{formatMonto(montoDestino, monedaDestino)}</span>
            </div>
            <div className={styles.rateMetaRow}>
              {transferencia.cotizacion ? (
                <span className={styles.rateBadge}>
                  1 Dólar = {formatMonto(transferencia.cotizacion, 'ARS')}
                </span>
              ) : (
                <span className={styles.cambioMonedaBadge}>Cambio de moneda</span>
              )}
              {transferencia.monto_comision ? (
                <span className={styles.comisionBadge}>
                  Comisión: {formatMonto(transferencia.monto_comision, transferencia.moneda_comision || monedaOrigen)}
                </span>
              ) : null}
            </div>
          </>
        ) : (
          <>
            <span className={styles.amount}>
              {formatMonto(transferencia.monto, transferencia.moneda)}
            </span>
            <span className={styles.currencyMeta}>
              {(transferencia.moneda || '').toUpperCase() === 'USD' ? 'Dólares' : 'Pesos'}
            </span>
          </>
        )}
      </div>

      {/* ── Delete Button ── */}
      <IconButton
        variant="danger-ghost"
        size="sm"
        className={styles.rowDeleteAction}
        onClick={(e) => {
          e.stopPropagation()
          onDelete(transferencia.id)
        }}
        aria-label="Eliminar transferencia"
        title="Eliminar transferencia"
      >
        <Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />
      </IconButton>
    </div>
  )
})

TransferenciaRow.displayName = 'TransferenciaRow'
export default TransferenciaRow
