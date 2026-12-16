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
  /** Pie del paso (Atrás / Continuar), el mismo de los otros pasos del modal */
  footer: ReactNode
  calculo: CalculoCuotasResumenProps
}

export default function PasoPlanCuotas({
  slideClassName,
  header,
  onContinuar,
  footer,
  calculo,
}: PasoPlanCuotasProps) {
  return (
    <div className={slideClassName} data-modal-frame>
      <form
        className={styles.formContainer}
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          onContinuar()
        }}
      >
        <div className={styles.formBody}>
          {header}

          <div className={styles.formFields} data-modal-stack>
            <div data-modal-block>
              <CalculoCuotasResumen {...calculo} />
            </div>
          </div>
        </div>

        {footer}
      </form>
    </div>
  )
}
