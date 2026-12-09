// Tipo de cuenta, para qué es y datos del plazo fijo: los usan "agregar" y "editar".

import { TextoConAyuda, DateInput, Field } from '@/components/ui'
import MontoInput from '@/components/ui/MontoInput/MontoInput'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { AYUDAS } from '@/data/ayudas'
import type { ModalidadPlazoFijo, PropositoApartado, TipoCuenta } from '@/types'
import type { CamposCuenta, ErroresCuenta } from '@/lib/utils/formCuenta.utils'
import styles from './CamposDeCuenta.module.css'

interface CamposDeCuentaProps {
  campos: CamposCuenta
  onCambiar: (cambio: Partial<CamposCuenta>) => void
  moneda: 'ARS' | 'USD'
  onMonedaChange?: (moneda: 'ARS' | 'USD') => void
  errores: ErroresCuenta
  hoy: string
  /** Solo al crear una cuenta, o al editar un plazo fijo que ya existe. */
  permitePlazoFijo: boolean
  /** El monto de un plazo fijo ya cargado no se cambia. */
  montoFijo?: boolean
}

function diaSiguiente(iso: string): string | undefined {
  if (!iso) return undefined
  const [a, m, d] = iso.split('-').map(Number)
  const sig = new Date(a, m - 1, d + 1)
  const mes = String(sig.getMonth() + 1).padStart(2, '0')
  return `${sig.getFullYear()}-${mes}-${String(sig.getDate()).padStart(2, '0')}`
}

export default function CamposDeCuenta({
  campos,
  onCambiar,
  moneda,
  onMonedaChange,
  errores,
  hoy,
  permitePlazoFijo,
  montoFijo = false,
}: CamposDeCuentaProps) {
  const cambiarTipo = (tipo: TipoCuenta) => {
    onCambiar({ tipo, plazoFijo: tipo === 'inversion' && campos.plazoFijo })
  }

  return (
    <div data-modal-block>
      <div data-modal-field>
        <span className={styles.etiqueta}>
          <TextoConAyuda texto="Tipo de cuenta" ayuda={AYUDAS.tiposDeCuenta} />
        </span>
        <SegmentedControl<TipoCuenta>
          options={[
            { value: 'dia_a_dia', label: 'Día a día' },
            { value: 'apartado', label: 'Apartado' },
            { value: 'inversion', label: 'Inversión' },
          ]}
          value={campos.tipo}
          onChange={cambiarTipo}
          ariaLabel="Tipo de cuenta"
          fullWidth
          size="lg"
          layout="wrap"
        />
      </div>

      {campos.tipo === 'apartado' && (
        <div data-modal-field>
          <span className={styles.etiqueta}>¿Para qué es?</span>
          <SegmentedControl<PropositoApartado | ''>
            options={[
              { value: 'ahorro', label: 'Para ahorrar' },
              { value: 'gastos_mes', label: 'Para pagar gastos del mes' },
            ]}
            value={campos.proposito ?? ''}
            onChange={(v) => v && onCambiar({ proposito: v })}
            ariaLabel="¿Para qué es?"
            fullWidth
            size="lg"
            layout="wrap"
          />
          {errores.proposito && <p className={styles.error}>{errores.proposito}</p>}
        </div>
      )}

      {campos.tipo === 'inversion' && permitePlazoFijo && (
        <SegmentedControl<'si' | 'no'>
          options={[
            { value: 'no', label: 'Otra inversión' },
            { value: 'si', label: 'Plazo fijo' },
          ]}
          value={campos.plazoFijo ? 'si' : 'no'}
          onChange={(v) => onCambiar({ plazoFijo: v === 'si' })}
          ariaLabel="Clase de inversión"
          fullWidth
          size="lg"
        />
      )}

      {campos.plazoFijo && (
        <>
          <div data-modal-field>
            <MontoInput
              id="pf-monto"
              label="Cuánta plata pusiste"
              value={campos.pfMonto}
              onChange={(v) => onCambiar({ pfMonto: v })}
              moneda={moneda}
              onMonedaChange={montoFijo ? undefined : onMonedaChange}
              disabled={montoFijo}
              error={errores.pfMonto ?? null}
              allowDecimals
              placeholder="0"
            />
          </div>
          <Field
            id="pf-tasa"
            label="Cuánto rinde por año"
            inputMode="decimal"
            value={campos.tasa}
            onChange={(tasa) => onCambiar({ tasa })}
            error={errores.tasa}
            rightSlot={<span className={styles.porciento}>%</span>}
            placeholder="0"
          />
          <div className={styles.fechas}>
            <DateInput
              id="pf-inicio"
              label="Empezó el"
              value={campos.pfInicio}
              onChange={(pfInicio) => onCambiar({ pfInicio })}
              max={hoy}
              error={errores.pfInicio ?? null}
            />
            <DateInput
              id="pf-vence"
              label="Vence el"
              value={campos.pfVence}
              onChange={(pfVence) => onCambiar({ pfVence })}
              min={diaSiguiente(campos.pfInicio)}
              error={errores.pfVence ?? null}
              pedirAnio
            />
          </div>
          {moneda === 'ARS' && (
            <SegmentedControl<ModalidadPlazoFijo>
              options={[
                { value: 'tradicional', label: 'Tradicional' },
                { value: 'uva', label: 'UVA' },
              ]}
              value={campos.pfModalidad}
              onChange={(pfModalidad) => onCambiar({ pfModalidad })}
              ariaLabel="Clase de plazo fijo"
              fullWidth
              size="lg"
            />
          )}
        </>
      )}
    </div>
  )
}
