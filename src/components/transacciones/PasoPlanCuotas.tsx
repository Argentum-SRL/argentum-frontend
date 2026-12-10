/**
 * Paso "Plan de cuotas" del modal de transacción: con tarjeta de crédito o sin tarjeta
 * (VG2: Mercado Crédito y parecidos, donde cada cuota sale sola de la cuenta elegida).
 */
import type { ReactNode } from 'react'
import CalculoCuotasResumen, { type CalculoCuotasResumenProps } from './CalculoCuotasResumen'
import styles from './TransaccionModal.module.css'

interface PasoPlanCuotasProps {
  slideClassName: string
  header: ReactNode
  onContinuar: () => void
  onAtras: () => void
  calculo: CalculoCuotasResumenProps
}

export default function PasoPlanCuotas({
  slideClassName,
  header,
  onContinuar,
  onAtras,
  calculo,
}: PasoPlanCuotasProps) {
  return (
    <div className={slideClassName} data-modal-frame>
      <form
        className={styles.formContainer}
        onSubmit={(e) => {
          e.preventDefault()
          onContinuar()
        }}
      >
        <div
          className={`${styles.formBody} ${styles.formBodyWithHeader}`}
          data-modal-block
        >
          {header}

          <CalculoCuotasResumen {...calculo} />
        </div>

        <div className={styles.formFooter}>
          <button type="button" className={styles.cancelBtn} onClick={onAtras}>Atrás</button>
          <button type="submit" className={styles.submitBtn}>Continuar</button>
        </div>
      </form>
    </div>
  )
}
