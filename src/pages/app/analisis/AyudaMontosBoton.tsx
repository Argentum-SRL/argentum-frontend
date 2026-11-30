import { useState } from 'react'
import { Info } from '@/components/ui/icons'
import Modal from '@/components/ui/Modal'
import styles from './AyudaMontosBoton.module.css'

/**
 * Botón de información junto a "Cómo ver los montos" que abre un modal
 * explicando la diferencia entre "Tal cual" y "En pesos de hoy".
 */
export default function AyudaMontosBoton() {
  const [abierto, setAbierto] = useState(false)

  return (
    <>
      <button
        type="button"
        className={styles.infoBtn}
        onClick={() => setAbierto(true)}
        title="Ver explicación de cómo ver los montos"
        aria-label="Ver explicación de cómo ver los montos"
      >
        <Info size={14} />
      </button>

      <Modal
        isOpen={abierto}
        onClose={() => setAbierto(false)}
        title="Cómo ver los montos"
        ariaLabel="Cómo ver los montos"
        size="sm"
      >
        <div className={styles.cuerpo} data-modal-block>
          <div className={styles.opciones}>
            <div className={styles.opcionCard}>
              <h4 className={styles.opcionTitulo}>Tal cual</h4>
              <p className={styles.opcionDesc}>
                Lo que pagaste o cobraste en ese momento. <strong>Coincide exacto</strong> con tu banco y tus movimientos.
              </p>
            </div>

            <div className={styles.opcionCard}>
              <h4 className={styles.opcionTitulo}>En pesos de hoy</h4>
              <p className={styles.opcionDesc}>
                Trae meses anteriores a precios actuales (inflación del INDEC) para ver <strong>si realmente gastaste más o menos</strong>.
              </p>
            </div>
          </div>

          <div className={styles.ejemploBox}>
            <span className={styles.ejemploEyebrow}>Por ejemplo</span>
            <p className={styles.ejemploTexto}>
              En marzo gastaste <strong>$100.000</strong> en el súper y los precios subieron <strong>20%</strong>. En pesos de hoy, marzo equivale a <strong>$120.000</strong>: si este mes gastaste <strong>$110.000</strong>, en realidad <strong>compraste menos</strong>.
            </p>
          </div>

          <p className={styles.notaPie}>
            Solo aparece cuando mirás en <strong>Pesos</strong>. Como la inflación se publica a mediados del mes siguiente, <strong>lo más reciente se ve igual</strong> en las dos opciones.
          </p>
        </div>
      </Modal>
    </>
  )
}
