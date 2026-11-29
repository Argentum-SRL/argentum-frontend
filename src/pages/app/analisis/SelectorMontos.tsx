import SegmentedControl, { type SegmentedControlOption } from '@/components/ui/SegmentedControl'
import styles from './SelectorMontos.module.css'

interface SelectorMontosProps {
  pesosDeHoy: boolean
  onChange: (valor: boolean) => void
  disponible?: boolean
  aplicado?: boolean
  texto?: string | null
  fullWidth?: boolean
  labelTalCual: string
  labelPesosHoy: string
}

export default function SelectorMontos({
  pesosDeHoy,
  onChange,
  disponible = false,
  aplicado = false,
  texto = null,
  fullWidth = false,
  labelTalCual,
  labelPesosHoy,
}: SelectorMontosProps) {
  if (!disponible) {
    return null
  }

  const opciones: SegmentedControlOption<'tal_cual' | 'hoy'>[] = [
    {
      value: 'tal_cual',
      label: labelTalCual,
    },
    {
      value: 'hoy',
      label: labelPesosHoy,
    },
  ]

  return (
    <div className={styles.wrap}>
      <SegmentedControl<'tal_cual' | 'hoy'>
        options={opciones}
        value={pesosDeHoy ? 'hoy' : 'tal_cual'}
        onChange={(valor) => onChange(valor === 'hoy')}
        ariaLabel="Cómo ver los montos"
        fullWidth={fullWidth}
        layout="inline"
        size="sm"
      />
      {aplicado && texto && (
        <p className={styles.nota}>{texto}</p>
      )}
    </div>
  )
}
