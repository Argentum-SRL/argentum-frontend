import { useId } from 'react'
import SegmentedControl from '@/components/ui/SegmentedControl'
import {
  destinoActual,
  textosResumenReintegro,
  type DestinoReintegro,
  type OpcionesResumenReintegro,
} from '@/utils/reintegroResumen'
import styles from './ReintegroBloque.module.css'

export interface ReintegroResumenProps {
  opciones: OpcionesResumenReintegro | null
  elegido: DestinoReintegro | null
  onElegir: (destino: DestinoReintegro) => void
  yaCargado: boolean
  disabled?: boolean
}

/**
 * Selector para elegir si el reintegro queda en el resumen ya pagado
 * o pasa al próximo resumen sin pagar.
 */
export function ReintegroResumen({
  opciones,
  elegido,
  onElegir,
  yaCargado,
  disabled = false,
}: ReintegroResumenProps) {
  const uid = useId()
  const labelId = `${uid}-resumen`

  const destino = destinoActual(opciones, elegido)
  if (!opciones || !destino) return null

  const { texto, diferencia, aviso } = textosResumenReintegro({
    opciones,
    destino,
    yaCargado,
  })

  return (
    <div className={styles.preguntaGrupo} role="group" aria-labelledby={labelId}>
      <span id={labelId} className={styles.preguntaLabel}>¿En qué resumen va?</span>
      <SegmentedControl<DestinoReintegro>
        ariaLabel="¿En qué resumen va?"
        fullWidth
        size="lg"
        value={destino}
        onChange={onElegir}
        options={[
          { value: 'pagado', label: 'El ya pagado', disabled },
          { value: 'siguiente', label: 'El siguiente', disabled },
        ]}
      />
      <div className={styles.resumenTextos} aria-live="polite">
        <p className={styles.resumenTexto}>{texto}</p>
        {diferencia && <p className={styles.resumenTexto}>{diferencia}</p>}
        {aviso && <p className={styles.resumenAviso}>{aviso}</p>}
      </div>
    </div>
  )
}

export default ReintegroResumen
