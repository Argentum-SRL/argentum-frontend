import React, { useId } from 'react'
import type { RespuestaVencidos, VencidoSinPagar } from '@/types'
import { Collapsible, SegmentedControl } from '@/components/ui'
import { formatFechaCorta, formatMonto } from '@/utils/format'
import { textosVencidos } from './debitoAutomatico'
import styles from './DebitoAutomaticoTarjeta.module.css'

export interface VencidosSinPagarProps {
  vencidos: VencidoSinPagar[]
  respuesta: RespuestaVencidos | null
  onResponder: (respuesta: RespuestaVencidos) => void
  disabled?: boolean
}

/** Pregunta qué hacer con resúmenes ya vencidos sin pagar al prender el débito automático. */
const VencidosSinPagar: React.FC<VencidosSinPagarProps> = ({
  vencidos,
  respuesta,
  onResponder,
  disabled = false,
}) => {
  const uid = useId()
  const labelId = `${uid}-vencidos`
  const textos = textosVencidos(vencidos.length)

  return (
    <Collapsible open={vencidos.length > 0}>
      <div data-modal-block>
        <div data-modal-field role="group" aria-labelledby={labelId}>
          <span id={labelId} className={styles.etiqueta}>
            {textos.pregunta}
          </span>
          <ul className={styles.vencidosLista}>
            {vencidos.map((item) => (
              <li
                key={`${item.vencimiento}-${item.moneda}`}
                className={styles.vencidoFila}
              >
                <span className={styles.vencidoFecha}>
                  Venció el {formatFechaCorta(item.vencimiento)}
                </span>
                <span className={styles.vencidoMonto}>
                  {formatMonto(item.monto, item.moneda)}
                </span>
              </li>
            ))}
          </ul>
          <SegmentedControl<RespuestaVencidos | 'sin_responder'>
            ariaLabel={textos.pregunta}
            fullWidth
            size="lg"
            value={respuesta ?? 'sin_responder'}
            onChange={(valor) => {
              if (valor !== 'sin_responder') {
                onResponder(valor)
              }
            }}
            options={[
              { value: 'cobrados', label: textos.siCobrado, disabled },
              { value: 'pendientes', label: 'Todavía no', disabled },
            ]}
          />
          <p className={styles.ayuda}>
            {respuesta === 'cobrados'
              ? textos.ayudaCobrados
              : textos.ayudaPendientes}
          </p>
        </div>
      </div>
    </Collapsible>
  )
}

export default VencidosSinPagar
