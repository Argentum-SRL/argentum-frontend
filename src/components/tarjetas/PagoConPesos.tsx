import type { SimularPesificacionResponse } from '@/types'
import { DateInput, MontoInput } from '@/components/ui'
import { textoEstimado } from './dolaresConPesos'
import styles from './PagarResumenModal.module.css'

export interface PagoConPesosProps {
  totalPesos: number | null
  onChangeTotalPesos: (valor: number | null) => void
  fechaPago: string
  onChangeFechaPago: (fecha: string) => void
  maxFecha: string
  simulacion: SimularPesificacionResponse | null
  cargando: boolean
  errorSimulacion?: unknown
  errorTotalPesos?: string | null
  errorFechaPago?: string | null
  disabled?: boolean
}

/** Bloque del paso 2 cuando el resumen en dólares se paga con pesos. */
export function PagoConPesos({
  totalPesos,
  onChangeTotalPesos,
  fechaPago,
  onChangeFechaPago,
  maxFecha,
  simulacion,
  cargando,
  errorSimulacion,
  errorTotalPesos,
  errorFechaPago,
  disabled = false,
}: PagoConPesosProps) {
  const ayuda = textoEstimado({
    totalPesos,
    simulacion,
    cargando,
    error: errorSimulacion,
  })

  return (
    <div data-modal-block>
      <div data-modal-field>
        <MontoInput
          name="total_pesos"
          label="¿Cuánto te salió en pesos?"
          moneda="ARS"
          variant="outlined"
          allowDecimals
          value={totalPesos}
          onChange={onChangeTotalPesos}
          error={errorTotalPesos}
          disabled={disabled}
        />
        <p className={styles.pesosHint} aria-live="polite">
          {ayuda}
        </p>
      </div>

      <div data-modal-field>
        <DateInput
          name="fecha_pago"
          label="¿Qué día lo pagaste?"
          value={fechaPago}
          onChange={onChangeFechaPago}
          max={maxFecha}
          error={errorFechaPago}
          disabled={disabled}
        />
      </div>
    </div>
  )
}

export default PagoConPesos
