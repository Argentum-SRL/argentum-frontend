import { memo } from 'react'
import type { MovimientoItem, Categoria, Billetera } from '@/types'
import TransaccionRow from './TransaccionRow'
import {
  ArrowRightLeft,
  BadgePercent,
  TrendingUp,
  SlidersHorizontal,
  Wallet,
} from '@/components/ui/icons'
import { TransferenciaDualAvatar, MontoFit } from '@/components/ui'
import { resolverBilleterasTransferencia } from '@/lib/utils/transferenciaVisual.utils'
import MovimientoIconos from './MovimientoIconos'
import { formatMonto, formatMontoCorto, formatFechaCorta } from '@/utils/format'
import { etiquetaCompraTarjeta } from '@/utils/cuentaTarjeta'
import { useViewport } from '@/hooks/useViewport'
import styles from './MovimientoRow.module.css'

interface MovimientoRowProps {
  movimiento: MovimientoItem
  categoria?: Categoria
  billetera?: Billetera
  billeteras?: Billetera[]
  onEdit?: (id: string) => void
  onDelete?: (id: string) => void
  onOpenCuotasGroup?: (grupoId: string) => void
  hideWallet?: boolean
  modo?: 'general' | 'billetera'
  isMobile?: boolean
}

type MovimientoRowInnerProps = Omit<MovimientoRowProps, 'isMobile'> & {
  isMobile: boolean
}

function formatDDMM(fechaIso?: string | null): string {
  return formatFechaCorta(fechaIso)
}

const MovimientoRowInner = memo(({
  movimiento,
  categoria,
  billetera,
  billeteras,
  onEdit,
  onDelete,
  onOpenCuotasGroup,
  hideWallet = false,
  modo = 'general',
  isMobile,
}: MovimientoRowInnerProps) => {
  if (movimiento.clase === 'transaccion' && movimiento.transaccion) {
    const hasCuotasGroup = Boolean(movimiento.grupo_cuotas_id) && !movimiento.transaccion.reintegro_de_id
    return (
      <TransaccionRow
        transaccion={movimiento.transaccion}
        titulo={movimiento.titulo}
        iconos={movimiento.iconos}
        categoria={categoria}
        billetera={billetera}
        onEdit={hasCuotasGroup && onOpenCuotasGroup ? () => onOpenCuotasGroup(movimiento.grupo_cuotas_id!) : onEdit}
        onDelete={hasCuotasGroup ? undefined : onDelete}
        hideWallet={hideWallet}
        etiqueta={movimiento.etiqueta}
        aclaracion={movimiento.aclaracion}
        cuentaComo={movimiento.cuenta_como}
        saldoDespues={movimiento.saldo_despues}
        cuotaTexto={movimiento.cuota_texto}
        cuandoCuenta={etiquetaCompraTarjeta(movimiento)}
        modo={modo}
        isMobile={isMobile}
      />
    )
  }

  const renderAvatar = () => {
    switch (movimiento.clase) {
      case 'transferencia': {
        const parBilleteras = resolverBilleterasTransferencia({
          billeteraOrigen: movimiento.sentido !== 'entra' ? billetera : undefined,
          billeteraDestino: movimiento.sentido === 'entra' ? billetera : undefined,
          billeteras,
          billetera_id: movimiento.billetera_id,
          billetera_nombre: movimiento.billetera_nombre,
          billetera_destino_nombre: movimiento.billetera_destino_nombre,
          descripcion: movimiento.descripcion,
          sentido: movimiento.sentido,
          moneda: movimiento.moneda,
          moneda_destino: movimiento.moneda_destino,
        })
        if (parBilleteras) {
          return (
            <div className={styles.avatarTransferenciaWrap}>
              <TransferenciaDualAvatar
                origen={parBilleteras.origen}
                destino={parBilleteras.destino}
              />
            </div>
          )
        }
        return (
          <div className={`${styles.avatarContainer} ${styles.avatarTransferencia}`}>
            <ArrowRightLeft size={20} className={styles.avatarIconTransf} />
          </div>
        )
      }
      case 'rendimiento':
        return (
          <div className={`${styles.avatarContainer} ${styles.avatarRendimiento}`}>
            <TrendingUp size={20} className={styles.avatarIconRend} />
          </div>
        )
      case 'ajuste':
        return (
          <div className={`${styles.avatarContainer} ${styles.avatarAjuste}`}>
            <SlidersHorizontal size={20} className={styles.avatarIconAjuste} />
          </div>
        )
      case 'saldo_inicial':
      default:
        return (
          <div className={`${styles.avatarContainer} ${styles.avatarSaldoInicial}`}>
            <Wallet size={20} className={styles.avatarIconSaldo} />
          </div>
        )
    }
  }

  const isEspejoReintegro = Boolean(
    (movimiento.transaccion?.reintegro_de_id && movimiento.transaccion?.tipo_espejo !== 'parte') ||
    movimiento.iconos?.includes('reintegro') ||
    (movimiento.descripcion && movimiento.descripcion.toLowerCase().startsWith('reintegro'))
  )

  const sign = isEspejoReintegro
    ? '+'
    : movimiento.sentido === 'entra'
    ? '+'
    : movimiento.sentido === 'sale'
    ? '-'
    : ''

  const amountColorClass = movimiento.cuenta_como === 'nada'
    ? styles.amountNada
    : isEspejoReintegro
    ? styles.amountIngreso
    : movimiento.cuenta_como === 'ingreso'
    ? styles.amountIngreso
    : styles.amountEgreso

  const isTransferencia = movimiento.clase === 'transferencia'
  const title = movimiento.titulo || (isTransferencia ? 'Transferencia' : movimiento.descripcion)

  const recorridoTransferencia =
    movimiento.billetera_nombre && movimiento.billetera_destino_nombre
      ? `${movimiento.billetera_nombre} → ${movimiento.billetera_destino_nombre}`
      : movimiento.descripcion && movimiento.descripcion.includes('→')
      ? movimiento.descripcion
      : movimiento.descripcion || movimiento.billetera_nombre

  const subtitle = isTransferencia
    ? recorridoTransferencia
    : (movimiento.billetera_nombre && !hideWallet
        ? (movimiento.billetera_destino_nombre
            ? `${movimiento.billetera_nombre} → ${movimiento.billetera_destino_nombre}`
            : movimiento.billetera_nombre)
        : null)

  return (
    <div
      className={`${styles.row} ${styles.rowStatic}`}
      aria-label={`${title}, monto ${formatMonto(movimiento.monto, movimiento.moneda)}`}
    >
      {renderAvatar()}

      <div className={styles.infoArea}>
        <div className={styles.titleRow}>
          <span className={styles.title} title={title}>
            {title}
          </span>
        </div>

        {!isMobile ? (
          /* Metadatos en tablet/escritorio */
          <div className={styles.metaRow}>
            {subtitle && (
              <span className={styles.metaText} title={subtitle}>{subtitle}</span>
            )}
          </div>
        ) : (
          /* Metadatos en celular */
          <div className={styles.mobileSubtitleRow} title={subtitle || undefined}>
            {subtitle && (
              <span className={styles.mobileSubtitleText} title={subtitle}>{subtitle}</span>
            )}
          </div>
        )}
      </div>

      <div className={styles.amountArea}>
        <div className={`${styles.amount} ${amountColorClass}`}>
          <span className={styles.amountValue}>
            <MontoFit
              completo={`${sign}${formatMonto(Math.abs(movimiento.monto), movimiento.moneda)}`}
              corto={`${sign}${formatMontoCorto(Math.abs(movimiento.monto), movimiento.moneda)}`}
            />
          </span>
          {!isEspejoReintegro && movimiento.reintegro && (() => {
            const { monto: rMonto, estado: rEstado, fecha_recibido: rFecha } = movimiento.reintegro
            const label = rEstado === 'recibido'
              ? `Te devolvieron ${formatMonto(rMonto, movimiento.moneda)} el ${formatDDMM(rFecha)}`
              : `Reintegro de ${formatMonto(rMonto, movimiento.moneda)} pendiente`
            return (
              <span
                className={
                  rEstado === 'recibido'
                    ? styles.reintegroIconRecibido
                    : styles.reintegroIconPendiente
                }
                title={label}
                aria-label={label}
              >
                <BadgePercent size={14} />
              </span>
            )
          })()}
          <MovimientoIconos iconos={movimiento.iconos} />
        </div>
      </div>
    </div>
  )
})

MovimientoRowInner.displayName = 'MovimientoRowInner'

// Respaldo con useViewport solo si no se recibe isMobile desde la lista padre
function MovimientoRowWithViewport(props: Omit<MovimientoRowProps, 'isMobile'>) {
  const { esCelular } = useViewport()
  return <MovimientoRowInner {...props} isMobile={esCelular} />
}

const MovimientoRow = memo((props: MovimientoRowProps) => {
  if (props.isMobile === undefined) {
    return <MovimientoRowWithViewport {...props} />
  }
  return <MovimientoRowInner {...props} isMobile={props.isMobile} />
})

MovimientoRow.displayName = 'MovimientoRow'

export default MovimientoRow
