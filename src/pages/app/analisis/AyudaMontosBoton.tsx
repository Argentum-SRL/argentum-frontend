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
        <div className={styles.cuerpo}>
          <p className={styles.texto}>
            <strong>Tal cual</strong>: cada monto como lo pagaste o lo cobraste. Coincide con tu banco y con tus movimientos.
          </p>
          <p className={styles.texto}>
            <strong>En pesos de hoy</strong>: lo de meses anteriores se pasa a precios de hoy con la inflación del INDEC. Sirve para comparar meses sin que la suba de precios te confunda.
          </p>
          <p className={styles.texto}>
            Ejemplo: en marzo gastaste $100.000 en el súper y desde entonces los precios subieron 20%. En pesos de hoy, marzo se ve como $120.000. Si este mes gastaste $110.000, en realidad compraste menos que en marzo.
          </p>
          <p className={styles.texto}>
            El INDEC publica la inflación de cada mes a mediados del mes siguiente: lo más reciente se ve igual en las dos opciones.
          </p>
          <p className={styles.texto}>
            Solo aparece cuando mirás en pesos, porque la inflación es de los pesos.
          </p>
        </div>
      </Modal>
    </>
  )
}
