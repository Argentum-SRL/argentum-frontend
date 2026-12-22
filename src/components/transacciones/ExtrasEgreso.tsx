import { Users } from '@/components/ui/icons'
import { ReintegroSwitchCard } from './ReintegroBloque'
import type { useRepartirGasto } from './useRepartirGasto'
import styles from './ReintegroBloque.module.css'

interface ExtrasEgresoProps {
  tieneReintegro: boolean
  onToggleReintegro: () => void
  repartir: ReturnType<typeof useRepartirGasto>
}

/** Lo opcional de un gasto: reintegro o repartirlo con otras personas (uno u otro). */
export default function ExtrasEgreso({ tieneReintegro, onToggleReintegro, repartir }: ExtrasEgresoProps) {
  return (
    <div data-modal-options>
      {!repartir.activo && (
        <ReintegroSwitchCard tieneReintegro={tieneReintegro} onToggle={onToggleReintegro} />
      )}
      {repartir.disponible && (
        <button
          type="button"
          role="switch"
          aria-checked={repartir.activo}
          aria-label="Repartir con otros"
          className={`${styles.settingCard} ${styles.settingCardClickable} ${
            repartir.activo ? styles.settingCardActiveGreen : ''
          }`}
          onClick={repartir.alternar}
        >
          <div
            className={`${styles.settingIconBox} ${
              repartir.activo ? styles.iconBoxGreen : styles.iconBoxDefault
            }`}
          >
            <Users size={18} strokeWidth={2} />
          </div>
          <div className={styles.settingInfo}>
            <div className={styles.settingLabelRow}>
              <span className={styles.settingLabel}>Repartir con otros</span>
            </div>
            <span className={styles.settingSub}>
              {repartir.activo ? 'Al guardar elegís con quién' : 'Pagaste por varios: solo tu parte es gasto'}
            </span>
          </div>
          <div
            className={`${styles.customSwitch} ${repartir.activo ? styles.switchActiveGreen : ''}`}
            aria-hidden="true"
          >
            <div
              className={`${styles.customSwitchThumb} ${repartir.activo ? styles.switchThumbActive : ''}`}
            />
          </div>
        </button>
      )}
    </div>
  )
}
