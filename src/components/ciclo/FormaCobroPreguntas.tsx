import React from 'react'
import { AlertCircle, Check } from '@/components/ui/icons'
import { Field, SegmentedControl, WheelPicker } from '@/components/ui'
import { useViewport } from '@/hooks/useViewport'
import { esPunteroFino } from '@/utils/foco'
import type { FormaCobro, MonedaCobro, OpcionesCobros } from '@/types/cobros'
import {
  cambiarFormaBorrador,
  cambiarSubModoMes,
  DIAS_MES_OPCIONES,
  type AjusteUi,
  type BorradorCobro,
  type SubModoMes,
} from './cobrosForma'
import styles from './FormaCobroPreguntas.module.css'

const SUBMODOS_MES: ReadonlyArray<{ valor: SubModoMes; texto: string }> = [
  { valor: 'fijo', texto: 'Siempre el mismo' },
  { valor: 'habil', texto: 'Un día hábil' },
  { valor: 'rango', texto: 'Entre dos días' },
  { valor: 'no_se', texto: 'No sé' },
]

export interface FormaCobroPreguntasProps {
  borrador: BorradorCobro
  onChange: (next: BorradorCobro) => void
  opciones: OpcionesCobros
  errores?: Record<string, string>
  mostrarNombre?: boolean
  autoFocusNombre?: boolean
  mostrarForma?: boolean
  mostrarMoneda?: boolean
  disabled?: boolean
  avisoExtra?: string | null
  onSeleccionRapida?: (next: BorradorCobro) => void
}

export const FormaCobroPreguntas: React.FC<FormaCobroPreguntasProps> = ({
  borrador,
  onChange,
  opciones,
  errores = {},
  mostrarNombre = false,
  autoFocusNombre = false,
  mostrarForma = false,
  mostrarMoneda = false,
  disabled = false,
  avisoExtra = null,
  onSeleccionRapida,
}) => {
  const { esCelular } = useViewport()
  // En el alta tocar una opción avanza sola: "No sé" no aparece marcada de entrada
  const noSeSemana = borrador.diaSemana === null && !onSeleccionRapida

  const handleSoloDigitos = (campo: 'desdeDia' | 'hastaDia', raw: string) => {
    const limpio = raw.replace(/[^\d]/g, '').slice(0, 2)
    onChange({ ...borrador, [campo]: limpio })
  }

  return (
    <div className={styles.root}>
      {mostrarNombre && (
        <div data-modal-block>
          <Field
            label="Nombre (opcional)"
            value={borrador.nombre}
            onChange={(val) => onChange({ ...borrador, nombre: val })}
            placeholder="Trabajo, alquiler, jubilación…"
            maxLength={40}
            disabled={disabled}
            autoFocus={autoFocusNombre && esPunteroFino()}
            error={errores.nombre || null}
          />
        </div>
      )}

      {mostrarMoneda && (
        <div data-modal-block>
          <div data-modal-field>
            <span className={styles.etiqueta}>Moneda</span>
            <SegmentedControl<MonedaCobro>
              options={[
                { value: 'ARS', label: 'Pesos' },
                { value: 'USD', label: 'Dólares' },
              ]}
              value={borrador.moneda}
              onChange={(val) => onChange({ ...borrador, moneda: val })}
              ariaLabel="Moneda del cobro"
              fullWidth
              size="lg"
            />
          </div>
        </div>
      )}

      {mostrarForma && (
        <div data-modal-block>
          <span className={styles.etiqueta}>¿Cada cuánto cobrás?</span>
          <div className={styles.opcionesLista} data-modal-options role="radiogroup" aria-label="Frecuencia de cobro">
            {opciones.formas.map((op) => {
              const activa = borrador.forma === op.valor
              return (
                <button
                  key={op.valor}
                  type="button"
                  role="radio"
                  aria-checked={activa}
                  disabled={disabled}
                  className={[styles.opcionFila, activa ? styles.opcionFilaActiva : ''].filter(Boolean).join(' ')}
                  onClick={() => onChange(cambiarFormaBorrador(borrador, op.valor as FormaCobro))}
                >
                  <span className={styles.radioCirculo} aria-hidden="true">
                    {activa && <Check size={13} />}
                  </span>
                  <span className={styles.opcionTexto}>{op.texto}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {borrador.forma === 'mes' && (
        <div className={styles.bloqueDetalle} data-modal-block data-field="regla">
          <span className={styles.etiqueta}>¿Qué día?</span>
          <div className={styles.opcionesLista} data-modal-options role="radiogroup" aria-label="Qué día del mes cobrás">
            {SUBMODOS_MES.map((op) => {
              const activa = borrador.subModoMes === op.valor
              return (
                <button
                  key={op.valor}
                  type="button"
                  role="radio"
                  aria-checked={activa}
                  disabled={disabled}
                  className={[styles.opcionFila, activa ? styles.opcionFilaActiva : ''].filter(Boolean).join(' ')}
                  onClick={() => {
                    const next = cambiarSubModoMes(borrador, op.valor)
                    onChange(next)
                    if (op.valor === 'no_se' && onSeleccionRapida) {
                      onSeleccionRapida(next)
                    }
                  }}
                >
                  <span className={styles.radioCirculo} aria-hidden="true">
                    {activa && <Check size={13} />}
                  </span>
                  <span className={styles.opcionTexto}>{op.texto}</span>
                </button>
              )
            })}
          </div>

          {errores.regla && (
            <p className={styles.error} role="alert">
              {errores.regla}
            </p>
          )}

          {borrador.subModoMes === 'fijo' && (
            <div className={styles.panelControl}>
              <WheelPicker
                options={DIAS_MES_OPCIONES}
                value={borrador.diaFijo}
                onChange={(val) => onChange({ ...borrador, diaFijo: val })}
                visibleRows={esCelular ? 3 : 5}
                disabled={disabled}
                ariaLabel="Día del mes del 1 al 31"
                className={styles.rueda}
              />

              <div className={styles.ajusteBloque}>
                <span className={styles.ajusteEtiqueta}>Si cae fin de semana</span>
                <SegmentedControl<AjusteUi>
                  options={[
                    { value: 'anterior', label: 'Antes' },
                    { value: 'mismo', label: 'Mismo día' },
                    { value: 'posterior', label: 'Después' },
                  ]}
                  value={borrador.ajuste}
                  onChange={(val) => onChange({ ...borrador, ajuste: val })}
                  ariaLabel="Si cae fin de semana"
                  fullWidth
                  size="md"
                />
              </div>
            </div>
          )}

          {borrador.subModoMes === 'habil' && (
            <div className={styles.opcionesLista} data-modal-options role="radiogroup" aria-label="Día hábil del mes">
              {opciones.dias_habiles.map((op) => {
                const activa = borrador.diaHabil === op.valor
                return (
                  <button
                    key={op.valor}
                    type="button"
                    role="radio"
                    aria-checked={activa}
                    disabled={disabled}
                    className={[styles.opcionFila, activa ? styles.opcionFilaActiva : ''].filter(Boolean).join(' ')}
                    onClick={() => onChange({ ...borrador, diaHabil: op.valor })}
                  >
                    <span className={styles.radioCirculo} aria-hidden="true">
                      {activa && <Check size={13} />}
                    </span>
                    <span className={styles.opcionTexto}>{op.texto}</span>
                  </button>
                )
              })}
            </div>
          )}

          {borrador.subModoMes === 'rango' && (
            <div className={styles.rangoGrid}>
              <Field
                name="desde_dia"
                label="Desde el"
                type="text"
                inputMode="numeric"
                maxLength={2}
                placeholder="Ej. 1"
                value={borrador.desdeDia}
                onChange={(v) => handleSoloDigitos('desdeDia', v)}
                disabled={disabled}
                error={errores.desde_dia || null}
              />
              <Field
                name="hasta_dia"
                label="Hasta el"
                type="text"
                inputMode="numeric"
                maxLength={2}
                placeholder="Ej. 10"
                value={borrador.hastaDia}
                onChange={(v) => handleSoloDigitos('hastaDia', v)}
                disabled={disabled}
                error={errores.hasta_dia || null}
              />
            </div>
          )}
        </div>
      )}

      {borrador.forma === 'quincena' && (
        <div className={styles.bloqueDetalle} data-modal-block>
          <span className={styles.etiqueta}>¿Qué días cobrás?</span>
          <SegmentedControl<'dias' | 'no_se'>
            options={[
              { value: 'dias', label: 'Elegir días' },
              { value: 'no_se', label: 'No sé' },
            ]}
            value={borrador.quincenaNoSe ? 'no_se' : 'dias'}
            onChange={(val) => {
              const next: BorradorCobro =
                val === 'no_se'
                  ? { ...borrador, quincenaNoSe: true, desdeDia: '', hastaDia: '' }
                  : { ...borrador, quincenaNoSe: false }
              onChange(next)
              if (val === 'no_se' && onSeleccionRapida) {
                onSeleccionRapida(next)
              }
            }}
            ariaLabel="Días de cobro por quincena"
            fullWidth
            size="md"
          />

          {!borrador.quincenaNoSe && (
            <div className={styles.rangoGrid}>
              <Field
                name="desde_dia"
                label="Primer cobro"
                type="text"
                inputMode="numeric"
                maxLength={2}
                placeholder="Ej. 1"
                value={borrador.desdeDia}
                onChange={(v) => handleSoloDigitos('desdeDia', v)}
                disabled={disabled}
                error={errores.desde_dia || null}
              />
              <Field
                name="hasta_dia"
                label="Segundo cobro"
                type="text"
                inputMode="numeric"
                maxLength={2}
                placeholder="Ej. 15"
                value={borrador.hastaDia}
                onChange={(v) => handleSoloDigitos('hastaDia', v)}
                disabled={disabled}
                error={errores.hasta_dia || null}
              />
            </div>
          )}
        </div>
      )}

      {borrador.forma === 'semana' && (
        <div className={styles.bloqueDetalle} data-modal-block>
          <span className={styles.etiqueta}>¿Qué día?</span>
          <div className={styles.opcionesLista} data-modal-options role="radiogroup" aria-label="Día de la semana">
            {opciones.dias_semana.map((op) => {
              const num = Number.parseInt(op.valor, 10)
              const activa = borrador.diaSemana === num
              return (
                <button
                  key={op.valor}
                  type="button"
                  role="radio"
                  aria-checked={activa}
                  disabled={disabled}
                  className={[styles.opcionFila, activa ? styles.opcionFilaActiva : ''].filter(Boolean).join(' ')}
                  onClick={() => {
                    const next: BorradorCobro = { ...borrador, diaSemana: num }
                    onChange(next)
                    onSeleccionRapida?.(next)
                  }}
                >
                  <span className={styles.radioCirculo} aria-hidden="true">
                    {activa && <Check size={13} />}
                  </span>
                  <span className={styles.opcionTexto}>{op.texto}</span>
                </button>
              )
            })}
            <button
              type="button"
              role="radio"
              aria-checked={noSeSemana}
              disabled={disabled}
              className={[styles.opcionFila, noSeSemana ? styles.opcionFilaActiva : ''].filter(Boolean).join(' ')}
              onClick={() => {
                const next: BorradorCobro = { ...borrador, diaSemana: null }
                onChange(next)
                onSeleccionRapida?.(next)
              }}
            >
              <span className={styles.radioCirculo} aria-hidden="true">
                {noSeSemana && <Check size={13} />}
              </span>
              <span className={styles.opcionTexto}>No sé</span>
            </button>
          </div>
          {errores.dia_semana && (
            <p className={styles.error} role="alert">
              {errores.dia_semana}
            </p>
          )}
        </div>
      )}

      {avisoExtra && (
        <div className={styles.aviso} role="status">
          <AlertCircle size={16} className={styles.avisoIcono} aria-hidden="true" />
          <p className={styles.avisoTexto}>{avisoExtra}</p>
        </div>
      )}
    </div>
  )
}

export default FormaCobroPreguntas
