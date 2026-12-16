/**
 * VG2: interruptor "En cuotas sin tarjeta" del paso 1 del modal de transacción
 * (Mercado Crédito, cuotas sin tarjeta de Naranja X, Ualá y parecidos).
 * Misma estética que el interruptor "¿Es una compra anterior?" del plan de cuotas.
 */
import { Calendar } from '@/components/ui/icons'
import styles from './TransaccionModal.module.css'

export const TITULO_CUOTAS_SIN_TARJETA = 'En cuotas sin tarjeta'
export const SUBTITULO_CUOTAS_SIN_TARJETA_APAGADO = 'Mercado Crédito, Naranja X, Ualá y parecidos.'
export const SUBTITULO_CUOTAS_SIN_TARJETA_PRENDIDO = 'Cada cuota sale sola de la cuenta que elijas.'

interface CuotasSinTarjetaSwitchProps {
  activo: boolean
  onToggle: () => void
}

export default function CuotasSinTarjetaSwitch({ activo, onToggle }: CuotasSinTarjetaSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      aria-label={TITULO_CUOTAS_SIN_TARJETA}
      className={`${styles.compraAnteriorToggle} ${activo ? styles.compraAnteriorToggleActive : ''}`}
      onClick={onToggle}
    >
      <div className={`${styles.compraAnteriorIcon} ${activo ? styles.compraAnteriorIconActive : ''}`}>
        <Calendar size={16} />
      </div>
      <div className={styles.compraAnteriorTexts}>
        <span className={styles.compraAnteriorTitle}>{TITULO_CUOTAS_SIN_TARJETA}</span>
        <span className={styles.compraAnteriorSub}>
          {activo ? SUBTITULO_CUOTAS_SIN_TARJETA_PRENDIDO : SUBTITULO_CUOTAS_SIN_TARJETA_APAGADO}
        </span>
      </div>
      <span
        className={`${styles.compraAnteriorSwitch} ${activo ? styles.compraAnteriorSwitchOn : ''}`}
        aria-hidden="true"
      >
        <span className={styles.compraAnteriorKnob} />
      </span>
    </button>
  )
}
