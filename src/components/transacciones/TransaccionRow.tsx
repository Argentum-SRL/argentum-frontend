import { memo, useMemo } from 'react'
import { 
  BadgePercent,
  Trash2, 
  Wallet,
  Banknote,
  ChevronRight
} from '@/components/ui/icons'
import type { Transaccion, Billetera, Categoria } from '@/types'
import MovimientoAvatar from '@/components/ui/MovimientoAvatar'
import { IconButton, MontoFit } from '@/components/ui'
import MovimientoIconos from './MovimientoIconos'
import { formatFechaCorta, formatMonto, formatMontoCorto } from '@/utils/format'
import { getBankById, findBankByNombre, getBankLogoUrl } from '@/lib/utils/billeteras.utils'
import { useViewport } from '@/hooks/useViewport'
import styles from './TransaccionRow.module.css'
import { nombreCuenta } from '@/lib/utils/cuentas.utils'

function formatDDMM(fechaIso?: string | null): string {
  return formatFechaCorta(fechaIso)
}

interface TransaccionRowProps {
  transaccion: Transaccion
  titulo?: string
  iconos?: string[]
  categoria?: Categoria
  billetera?: Billetera
  onEdit?: (id: string) => void
  onDelete?: (id: string) => void
  hideWallet?: boolean
  etiqueta?: string
  aclaracion?: string | null
  cuentaComo?: 'gasto' | 'ingreso' | 'nada'
  saldoDespues?: number | null
  cuotaTexto?: string | null
  /** Compra con tarjeta en un pago: "Cuenta el 10/01" o "Compra del 24/12". */
  cuandoCuenta?: string | null
  modo?: 'general' | 'billetera'
  isMobile?: boolean
}

type TransaccionRowInnerProps = Omit<TransaccionRowProps, 'isMobile'> & {
  isMobile: boolean
}

const TransaccionRowInner = memo(({
  transaccion,
  titulo,
  iconos = [],
  categoria,
  billetera,
  onEdit,
  onDelete,
  hideWallet = false,
  cuentaComo,
  cuandoCuenta,
  isMobile,
}: TransaccionRowInnerProps) => {
  const isIngreso = transaccion.tipo === 'ingreso'

  const isMeta = Boolean(
    transaccion.movimiento_meta_id ||
    transaccion.descripcion?.startsWith('Aporte a la meta:') ||
    transaccion.descripcion?.startsWith('Retiro de la meta:')
  )
  const isAporteMeta = isMeta && transaccion.tipo === 'egreso'
  const isRetiroMeta = isMeta && transaccion.tipo === 'ingreso'

  // Obtener info del banco / logo si aplica
  const bankInfo = useMemo(() => {
    if (!billetera) return null
    if (billetera.es_efectivo) {
      return { isCash: true, name: 'Efectivo', logoUrl: '' }
    }
    const bank = billetera.bank_id
      ? getBankById(billetera.bank_id)
      : findBankByNombre(nombreCuenta(billetera))
    
    return {
      isCash: false,
      name: nombreCuenta(billetera),
      logoUrl: bank ? getBankLogoUrl(bank.logoPath) : ''
    }
  }, [billetera])

  const title = titulo || transaccion.descripcion || transaccion.subcategoria?.nombre || categoria?.nombre || 'Sin descripción'
  const categoriaNombre = isMeta ? 'Ahorro' : (categoria?.nombre || 'General')
  const subcategoriaNombre = isMeta ? 'Metas' : (transaccion.subcategoria?.nombre || 'General')
  const walletDisplayName = bankInfo?.name || (billetera ? nombreCuenta(billetera) : 'Billetera')

  // Limpieza inteligente de categorías para evitar duplicaciones
  const categoryDisplayText = useMemo(() => {
    if (isAporteMeta) return 'Aporte a meta'
    if (isRetiroMeta) return 'Retiro de meta'
    
    const cat = categoriaNombre.trim()
    const sub = subcategoriaNombre.trim()
    
    if (sub && sub.toLowerCase() !== 'general' && sub.toLowerCase() !== cat.toLowerCase()) {
      return sub
    }
    
    return cat
  }, [isAporteMeta, isRetiroMeta, categoriaNombre, subcategoriaNombre])

  const isClickable = typeof onEdit === 'function'

  return (
    <div 
      {...(isClickable ? {
        onClick: () => onEdit(transaccion.id),
        role: 'button',
        tabIndex: 0,
        onKeyDown: (e: React.KeyboardEvent) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onEdit(transaccion.id)
          }
        },
      } : {})}
      className={`${styles.row} ${isClickable ? styles.rowClickable : styles.rowStatic}`}
      aria-label={`Transacción ${title}, monto ${formatMonto(transaccion.monto, transaccion.moneda)}`}
    >
      {/* ── 1. Category Squircle Avatar ──────────────────────────────────── */}
      <div className={`${styles.avatarContainer} ${
        isAporteMeta ? styles.avatarApartado : isRetiroMeta ? styles.avatarRetiroMeta : isIngreso ? styles.avatarIngreso : styles.avatarEgreso
      }`}>
        <MovimientoAvatar
          movimiento={{
            descripcion: transaccion.descripcion,
            suscripcion_id: transaccion.suscripcion_id,
            movimiento_meta_id: transaccion.movimiento_meta_id,
            subcategoria_nombre: transaccion.subcategoria?.nombre,
            categoria_nombre: categoriaNombre,
            origen: transaccion.origen,
            estado_verificacion: transaccion.estado_verificacion,
            tipo: transaccion.tipo,
          }}
          size={isAporteMeta || isRetiroMeta ? 22 : 24}
          className={isAporteMeta || isRetiroMeta ? styles.avatarIconMeta : styles.avatarIcon}
        />
      </div>

      {/* ── 2. Central Details Area ──────────────────────────────────────── */}
      <div className={styles.infoArea}>
        {/* Main Title */}
        <div className={styles.titleRow}>
          <span className={styles.title} title={title}>
            {title}
          </span>
        </div>

        {!isMobile ? (
          /* Fila de metadatos en tablet/escritorio (Categoría limpia + Chip billetera opcional) */
          <div className={styles.metaRow}>
            <span className={styles.categoryPath} title={categoryDisplayText}>
              {categoryDisplayText}
            </span>

            {cuandoCuenta && (
              <>
                <div className={styles.metaBullet}>•</div>
                <span className={styles.cuandoCuenta}>{cuandoCuenta}</span>
              </>
            )}

            {!hideWallet && (
              <>
                <div className={styles.metaBullet}>•</div>
                <div className={styles.walletChip} title={walletDisplayName}>
                  {bankInfo?.isCash ? (
                    <Banknote size={12} className={styles.walletIcon} />
                  ) : bankInfo?.logoUrl ? (
                    <img
                      src={bankInfo.logoUrl}
                      alt=""
                      aria-hidden="true"
                      className={styles.bankLogo}
                      onError={(e) => { e.currentTarget.style.display = 'none' }}
                    />
                  ) : (
                    <Wallet size={12} className={styles.walletIcon} />
                  )}
                  <span className={styles.walletText}>{walletDisplayName}</span>
                </div>
              </>
            )}
          </div>
        ) : (
          /* Subtítulo limpio solo en celular */
          <>
            <div className={styles.mobileSubtitleRow}>
              <span className={styles.mobileCategoryText} title={categoryDisplayText}>
                {categoryDisplayText}
              </span>
            </div>
            {cuandoCuenta && (
              <div className={styles.mobileSubtitleRow}>
                <span className={styles.cuandoCuenta}>{cuandoCuenta}</span>
              </div>
            )}
          </>
        )}
      </div>

      {/* ── 3. Amount & Secondary Column ─────────────────────────────────── */}
      <div className={styles.amountArea}>
        {(() => {
          const isEspejoReintegro = Boolean(
            (transaccion.reintegro_de_id && transaccion.tipo_espejo !== 'parte') ||
            iconos.includes('reintegro') ||
            (transaccion.descripcion && transaccion.descripcion.toLowerCase().startsWith('reintegro'))
          )
          // Lo que todavía no cuenta va en gris, también un reintegro (igual que en Inicio)
          const amountColorClass = cuentaComo === 'nada'
            ? styles.amountNada
            : isEspejoReintegro
            ? styles.amountIngreso
            : isAporteMeta
            ? styles.amountApartado
            : isRetiroMeta
            ? styles.amountRetiroMeta
            : isIngreso
            ? styles.amountIngreso
            : styles.amountEgreso
          const amountSign = isEspejoReintegro ? '+' : isIngreso ? '+' : '-'
          const absMonto = Math.abs(transaccion.monto)
          const amountCompleto = `${amountSign}${formatMonto(absMonto, transaccion.moneda)}`
          const amountCorto = `${amountSign}${formatMontoCorto(absMonto, transaccion.moneda)}`

          return (
            <div className={`${styles.amount} ${amountColorClass}`}>
              <span className={styles.amountValue}>
                <MontoFit completo={amountCompleto} corto={amountCorto} />
              </span>
              {!isEspejoReintegro && transaccion.reintegro && (() => {
                const { monto: rMonto, estado: rEstado, fecha_recibido: rFecha } = transaccion.reintegro
                const label = rEstado === 'recibido'
                  ? `Te devolvieron ${formatMonto(rMonto, transaccion.moneda)} el ${formatDDMM(rFecha)}`
                  : `Reintegro de ${formatMonto(rMonto, transaccion.moneda)} pendiente`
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
              <MovimientoIconos iconos={iconos} />
            </div>
          )
        })()}

        {/* En celular: solo mostrar billetera si no está en la página de la billetera */}
        {isMobile && !hideWallet && (
          <span className={styles.mobileWalletName} title={walletDisplayName}>
            {walletDisplayName}
          </span>
        )}
      </div>

      {/* ── 4. Acciones de escritorio/tablet (Eliminar opcional y Chevron opcional) ── */}
      {!isMobile && (onDelete || isClickable) && (
        <div className={styles.actionsArea}>
          {onDelete && (
            <IconButton
              variant="danger-ghost"
              size="md"
              className={styles.rowDeleteAction}
              onClick={(e) => {
                e.stopPropagation()
                onDelete(transaccion.id)
              }}
              aria-label="Eliminar transacción"
              title="Eliminar transacción"
            >
              <Trash2 size={15} strokeWidth={1.8} aria-hidden="true" />
            </IconButton>
          )}

          {isClickable && (
            <div className={styles.chevronAffordance}>
              <ChevronRight size={16} strokeWidth={2} />
            </div>
          )}
        </div>
      )}
    </div>
  )
})

TransaccionRowInner.displayName = 'TransaccionRowInner'

// Respaldo con useViewport solo si no se recibe isMobile desde la lista padre
function TransaccionRowWithViewport(props: Omit<TransaccionRowProps, 'isMobile'>) {
  const { esCelular } = useViewport()
  return <TransaccionRowInner {...props} isMobile={esCelular} />
}

const TransaccionRow = memo((props: TransaccionRowProps) => {
  if (props.isMobile === undefined) {
    return <TransaccionRowWithViewport {...props} />
  }
  return <TransaccionRowInner {...props} isMobile={props.isMobile} />
})

TransaccionRow.displayName = 'TransaccionRow'

export default TransaccionRow
