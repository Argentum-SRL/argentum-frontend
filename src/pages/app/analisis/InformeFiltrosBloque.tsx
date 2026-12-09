import { SelectInput } from '@/components/ui'
import SegmentedControl from '@/components/ui/SegmentedControl'
import type { MonedaModoAnalisis, NaturalezaGastoFiltro } from '@/services/analisis.service'
import {
  OPCIONES_CICLOS_DESKTOP,
  OPCIONES_CICLOS_MOBILE,
  OPCIONES_MONEDA,
  OPCIONES_NATURALEZA,
} from './informeEditorOpciones'
import styles from './InformeEditor.module.css'

interface InformeFiltrosBloqueProps {
  isMobile: boolean
  moneda: MonedaModoAnalisis
  ciclos: number
  naturaleza: NaturalezaGastoFiltro
  onMonedaChange: (val: MonedaModoAnalisis) => void
  onCiclosChange: (val: number) => void
  onNaturalezaChange: (val: NaturalezaGastoFiltro) => void
}

export default function InformeFiltrosBloque({
  isMobile,
  moneda,
  ciclos,
  naturaleza,
  onMonedaChange,
  onCiclosChange,
  onNaturalezaChange,
}: InformeFiltrosBloqueProps) {
  if (isMobile) {
    return (
      <div data-modal-block>
        <div className={styles.mobileFilterGrid}>
          <SelectInput
            id="inf-moneda-select"
            label="Moneda"
            size="sm"
            value={moneda}
            onChange={(v) => onMonedaChange(v as MonedaModoAnalisis)}
            options={OPCIONES_MONEDA}
          />
          <SelectInput
            id="inf-naturaleza-select"
            label="Tipo de gasto"
            size="sm"
            value={naturaleza}
            onChange={(v) => onNaturalezaChange(v as NaturalezaGastoFiltro)}
            options={OPCIONES_NATURALEZA}
          />
        </div>

        <div className={styles.formField} data-modal-field>
          <span className={styles.fieldLabel}>Período a mostrar</span>
          <SegmentedControl
            options={OPCIONES_CICLOS_MOBILE}
            value={String(ciclos)}
            onChange={(v: string) => onCiclosChange(Number(v))}
            ariaLabel="Período a mostrar"
            fullWidth
            size="lg"
          />
        </div>
      </div>
    )
  }

  return (
    <div data-modal-block>
      <div className={styles.formField} data-modal-field>
        <span className={styles.fieldLabel}>Moneda por defecto</span>
        <SegmentedControl
          options={OPCIONES_MONEDA}
          value={moneda}
          onChange={(v: string) => onMonedaChange(v as MonedaModoAnalisis)}
          ariaLabel="Moneda del informe"
          layout="wrap"
          fullWidth
          size="lg"
        />
      </div>

      <div className={styles.formField} data-modal-field>
        <span className={styles.fieldLabel}>Período a mostrar</span>
        <SegmentedControl
          options={OPCIONES_CICLOS_DESKTOP}
          value={String(ciclos)}
          onChange={(v: string) => onCiclosChange(Number(v))}
          ariaLabel="Cuántos ciclos ver en el informe"
          fullWidth
          size="lg"
        />
      </div>

      <div className={styles.formField} data-modal-field>
        <span className={styles.fieldLabel}>Tipo de gasto</span>
        <SegmentedControl
          options={OPCIONES_NATURALEZA}
          value={naturaleza}
          onChange={(v: string) => onNaturalezaChange(v as NaturalezaGastoFiltro)}
          ariaLabel="Tipo de gasto del informe"
          fullWidth
          size="lg"
        />
      </div>
    </div>
  )
}
