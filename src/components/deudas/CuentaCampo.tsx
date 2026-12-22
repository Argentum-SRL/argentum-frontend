import { useId } from 'react'
import BilleteraCard from '@/components/billeteras/BilleteraCard'
import SegmentedControl from '@/components/ui/SegmentedControl'
import SelectableSurface from '@/components/ui/SelectableSurface'
import type { Billetera } from '@/types'
import { nombreCuenta } from '@/lib/utils/cuentas.utils'
import styles from './deudas.module.css'

interface CuentaCampoProps {
  /** Pregunta de Sí o No; sin ella, siempre hay que elegir una cuenta. */
  pregunta?: string
  /** Qué pasa si la plata no movió ninguna cuenta. */
  textoSinCuenta?: string
  etiqueta: string
  cuentas: Billetera[]
  conCuenta: boolean
  onConCuenta?: (valor: boolean) => void
  elegida: string
  onElegir: (id: string) => void
  error?: string
}

/** De qué cuenta sale o a cuál entra la plata de una deuda. */
export default function CuentaCampo({
  pregunta,
  textoSinCuenta,
  etiqueta,
  cuentas,
  conCuenta,
  onConCuenta,
  elegida,
  onElegir,
  error,
}: CuentaCampoProps) {
  const preguntaId = useId()
  const etiquetaId = useId()
  const hayCuentas = cuentas.length > 0

  return (
    <>
      {pregunta && onConCuenta && hayCuentas && (
        <div data-modal-field role="group" aria-labelledby={preguntaId}>
          <span id={preguntaId} className={styles.campoEtiqueta}>{pregunta}</span>
          <SegmentedControl<'si' | 'no'>
            options={[
              { value: 'si', label: 'Sí' },
              { value: 'no', label: 'No' },
            ]}
            value={conCuenta ? 'si' : 'no'}
            onChange={(v) => onConCuenta(v === 'si')}
            fullWidth
            size="lg"
            ariaLabel={pregunta}
          />
          {!conCuenta && textoSinCuenta && <p className={styles.ayudaTexto}>{textoSinCuenta}</p>}
        </div>
      )}

      {conCuenta && hayCuentas && (
        <div data-modal-block>
          <div data-modal-field role="group" aria-labelledby={etiquetaId}>
            <span id={etiquetaId} className={styles.campoEtiqueta}>{etiqueta}</span>
            <div data-modal-carousel>
              <div data-modal-carousel-track>
                {cuentas.map((b) => (
                  <SelectableSurface
                    key={b.id}
                    selected={b.id === elegida}
                    context="modal"
                    onClick={() => onElegir(b.id)}
                    title={`Elegir ${nombreCuenta(b)}`}
                    aria-label={`Elegir ${nombreCuenta(b)}`}
                  >
                    <BilleteraCard billetera={b} variant="select" />
                  </SelectableSurface>
                ))}
              </div>
            </div>
            {error && <p className={styles.campoError} role="alert">{error}</p>}
          </div>
        </div>
      )}

      {!hayCuentas && textoSinCuenta && <p className={styles.ayudaTexto}>{textoSinCuenta}</p>}
    </>
  )
}
