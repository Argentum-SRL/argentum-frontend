import { useId } from 'react'
import type { Billetera } from '@/types'
import { SelectInput } from '@/components/ui'
import MontoInput from '@/components/ui/MontoInput/MontoInput'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { nombreCuenta } from '@/lib/utils/cuentas.utils'
import type { DestinoPlata } from '@/utils/reintegroDestino'
import styles from './ReintegroBloque.module.css'

export interface ReintegroDestinoProps {
  destino: DestinoPlata
  onElegirDestino: (destino: DestinoPlata) => void
  cuentaId: string | null
  onElegirCuenta: (cuentaId: string | null) => void
  cuentas: Billetera[]
  moneda: 'ARS' | 'USD'
  enPesos: boolean
  montoPesos: number | null
  onMontoPesos: (valor: number | null) => void
  disabled?: boolean
}

/** Selector de a dónde volvió un reintegro de tarjeta: al resumen o a una cuenta. */
export function ReintegroDestino({
  destino,
  onElegirDestino,
  cuentaId,
  onElegirCuenta,
  cuentas,
  moneda,
  enPesos,
  montoPesos,
  onMontoPesos,
  disabled = false,
}: ReintegroDestinoProps) {
  const uid = useId()
  const labelId = `${uid}-destino`
  const montoPesosId = `${uid}-monto-pesos`

  return (
    <div className={styles.preguntaGrupo} role="group" aria-labelledby={labelId}>
      <span id={labelId} className={styles.preguntaLabel}>
        ¿A dónde volvió la plata?
      </span>
      <SegmentedControl<DestinoPlata>
        ariaLabel="¿A dónde volvió la plata?"
        fullWidth
        size="lg"
        value={destino}
        onChange={onElegirDestino}
        options={[
          { value: 'resumen', label: 'Al resumen', disabled },
          { value: 'cuenta', label: 'A una cuenta', disabled },
        ]}
      />

      {destino === 'cuenta' &&
        (cuentas.length > 0 ? (
          <>
            <SelectInput
              id={`${uid}-cuenta`}
              label="¿A qué cuenta?"
              value={cuentaId ?? ''}
              onChange={(val) => onElegirCuenta(val || null)}
              options={cuentas.map((b) => ({
                value: b.id,
                label: nombreCuenta(b),
              }))}
              disabled={disabled}
            />
            {enPesos && (
              <div className={styles.preguntaGrupo}>
                <label htmlFor={montoPesosId} className={styles.preguntaLabel}>
                  ¿Cuántos pesos te devolvieron?
                </label>
                <MontoInput
                  id={montoPesosId}
                  value={montoPesos}
                  onChange={onMontoPesos}
                  moneda="ARS"
                  placeholder="0"
                  allowDecimals={true}
                  disabled={disabled}
                />
              </div>
            )}
          </>
        ) : (
          <p className={styles.resumenTexto}>
            {moneda === 'USD'
              ? 'No tenés cuentas para elegir.'
              : 'No tenés cuentas en pesos.'}
          </p>
        ))}
    </div>
  )
}

export default ReintegroDestino
