import { memo } from 'react'
import type { WalletVisualInfo } from '@/lib/utils/transferenciaVisual.utils'
import styles from './TransferenciaDualAvatar.module.css'

export interface TransferenciaDualAvatarProps {
  origen: WalletVisualInfo
  destino: WalletVisualInfo
  className?: string
}

export const TransferenciaDualAvatar = memo(({
  origen,
  destino,
  className = '',
}: TransferenciaDualAvatarProps) => {
  return (
    <div className={`${styles.dualAvatar} ${className}`.trim()}>
      <div
        className={styles.avatarOrigen}
        style={{ background: origen.bg }}
        title={`Origen: ${origen.nombre}`}
      >
        {origen.logoUrl ? (
          <img src={origen.logoUrl} alt={origen.nombre} className={styles.avatarImg} />
        ) : (
          <span>{origen.initials}</span>
        )}
      </div>
      <div
        className={styles.avatarDestino}
        style={{ background: destino.bg }}
        title={`Destino: ${destino.nombre}`}
      >
        {destino.logoUrl ? (
          <img src={destino.logoUrl} alt={destino.nombre} className={styles.avatarImg} />
        ) : (
          <span>{destino.initials}</span>
        )}
      </div>
    </div>
  )
})

TransferenciaDualAvatar.displayName = 'TransferenciaDualAvatar'
export default TransferenciaDualAvatar
