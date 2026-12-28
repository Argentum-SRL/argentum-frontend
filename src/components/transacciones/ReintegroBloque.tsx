import { useId } from 'react'
import SegmentedControl from '@/components/ui/SegmentedControl'
import MontoInput from '@/components/ui/MontoInput/MontoInput'
import { DateInput, Collapsible } from '@/components/ui'
import { formatMonto } from '@/utils/format'
import { textoReintegro } from '@/utils/textoReintegro'
import { BadgePercent } from '@/components/ui/icons'
import type { useReintegro } from './useReintegro'
import ReintegroDestino from './ReintegroDestino'
import ReintegroResumen from './ReintegroResumen'
import styles from './ReintegroBloque.module.css'

export interface ReintegroSwitchCardProps {
  tieneReintegro: boolean
  onToggle: () => void
  disabled?: boolean
}

/**
 * Switch Card oficial con dimensiones exactas a las de Billetera (BankPickerModal)
 */
export function ReintegroSwitchCard({ tieneReintegro, onToggle, disabled }: ReintegroSwitchCardProps) {
  const titulo = 'Reintegro o devolución'
  const subtitulo = tieneReintegro
    ? 'Incluido en esta compra'
    : 'Promo o plata devuelta'

  return (
    <button
      type="button"
      className={`${styles.settingCard} ${styles.settingCardClickable} ${
        tieneReintegro ? styles.settingCardActiveGreen : ''
      }`}
      onClick={onToggle}
      disabled={disabled}
      role="switch"
      aria-checked={tieneReintegro}
      aria-label={titulo}
    >
      <div
        className={`${styles.settingIconBox} ${
          tieneReintegro ? styles.iconBoxGreen : styles.iconBoxDefault
        }`}
      >
        <BadgePercent size={18} strokeWidth={2} />
      </div>

      <div className={styles.settingInfo}>
        <div className={styles.settingLabelRow}>
          <span className={styles.settingLabel} title={titulo}>
            {titulo}
          </span>
        </div>
        <span className={styles.settingSub} title={subtitulo}>
          {subtitulo}
        </span>
      </div>

      <div
        className={`${styles.customSwitch} ${tieneReintegro ? styles.switchActiveGreen : ''}`}
        aria-hidden="true"
      >
        <div
          className={`${styles.customSwitchThumb} ${
            tieneReintegro ? styles.switchThumbActive : ''
          }`}
        />
      </div>
    </button>
  )
}

export interface ReintegroBloqueProps {
  reintegro: ReturnType<typeof useReintegro>
  isEdit: boolean
  onToggleOff?: () => void
}

export function ReintegroBloque({ reintegro, isEdit, onToggleOff }: ReintegroBloqueProps) {
  const uid = useId()
  const cuantoLabelId = `${uid}-cuanto`
  const recibidoLabelId = `${uid}-recibido`
  const {
    tieneReintegro,
    setTieneReintegro,
    modoMonto,
    setModoMonto,
    montoManual,
    setMontoManual,
    porcentaje,
    setPorcentaje,
    yaRecibido,
    setYaRecibido,
    fechaRecibido,
    setFechaRecibido,
    montoCalculadoPorcentaje,
    isCompraRecibida,
    reintegroExistente,
    isQuitting,
    quitarReintegroInmediato,
    moneda,
    montoCompra,
    opcionesResumen,
    resumenElegido,
    setResumenElegido,
    conDestino,
    destino,
    setDestino,
    cuentaId,
    setCuentaId,
    cuentas,
    enPesos,
    montoPesos,
    setMontoPesos,
  } = reintegro

  const handleToggle = () => {
    if (isCompraRecibida && reintegroExistente && tieneReintegro) {
      quitarReintegroInmediato()
      onToggleOff?.()
    } else {
      const next = !tieneReintegro
      setTieneReintegro(next)
      if (!next && onToggleOff) {
        onToggleOff()
      }
    }
  }

  return (
    <div className={styles.container}>
      {/* Tarjeta con switch estilo iOS en la solapa de configuración */}
      <ReintegroSwitchCard
        tieneReintegro={tieneReintegro}
        onToggle={handleToggle}
      />

      {/* Contenido con el switch activado */}
      <Collapsible open={tieneReintegro}>
        <div className={styles.bloqueCampos}>
          {isCompraRecibida && reintegroExistente ? (
            /* Al EDITAR una compra recibida: texto, botón para quitar reintegro y selector de resumen */
            <>
              <div className={styles.recibidoCard}>
                <span className={styles.recibidoTexto}>
                  {textoReintegro(reintegroExistente, moneda)}.
                </span>
                <button
                  type="button"
                  className={styles.quitarBtn}
                  onClick={async () => {
                    await quitarReintegroInmediato()
                    onToggleOff?.()
                  }}
                  disabled={isQuitting}
                >
                  {isQuitting ? 'Quitando...' : 'Quitar reintegro'}
                </button>
              </div>
              {conDestino && (
                <ReintegroDestino
                  destino={destino}
                  onElegirDestino={setDestino}
                  cuentaId={cuentaId}
                  onElegirCuenta={setCuentaId}
                  cuentas={cuentas}
                  moneda={moneda}
                  enPesos={enPesos}
                  montoPesos={montoPesos}
                  onMontoPesos={setMontoPesos}
                  disabled={isQuitting}
                />
              )}
              {(!conDestino || destino === 'resumen') && (
                <ReintegroResumen
                  opciones={opcionesResumen}
                  elegido={resumenElegido}
                  onElegir={setResumenElegido}
                  yaCargado
                  disabled={isQuitting}
                />
              )}
            </>
          ) : (
            <>
              {/* ¿Cuánto te devuelven? (si vuelve en pesos, se ingresa en el bloque de destino) */}
              <Collapsible open={!enPesos}>
                <div className={styles.preguntaGrupo} role="group" aria-labelledby={cuantoLabelId}>
                  <span id={cuantoLabelId} className={styles.preguntaLabel}>¿Cuánto te devuelven?</span>
                  <SegmentedControl<'monto' | 'porcentaje' | 'todo'>
                    ariaLabel="¿Cuánto te devuelven?"
                    fullWidth
                    size="lg"
                    value={modoMonto}
                    onChange={setModoMonto}
                    options={[
                      { value: 'monto', label: 'Monto' },
                      { value: 'porcentaje', label: 'Porcentaje' },
                      { value: 'todo', label: 'Todo' },
                    ]}
                  />
                  {modoMonto === 'todo' ? (
                    montoCompra != null && (
                      <div className={styles.porcentajeWrapper}>
                        <span className={styles.sonMontoTexto}>
                          Son{' '}
                          <strong className={styles.sonMontoValor}>
                            {formatMonto(montoCompra, moneda)}
                          </strong>
                        </span>
                      </div>
                    )
                  ) : modoMonto === 'monto' ? (
                    <MontoInput
                      value={montoManual}
                      onChange={setMontoManual}
                      moneda={moneda}
                      placeholder="0"
                      allowDecimals={true}
                    />
                  ) : (
                    <div className={styles.porcentajeWrapper}>
                      <input
                        type="number"
                        inputMode="decimal"
                        aria-label="Porcentaje de reintegro"
                        min={1}
                        max={100}
                        value={porcentaje ?? ''}
                        onChange={(e) => {
                          const val = e.target.value === '' ? null : Number(e.target.value)
                          setPorcentaje(val)
                        }}
                        onWheel={(e) => e.currentTarget.blur()}
                        placeholder="Ej: 25"
                        className={styles.porcentajeInput}
                      />
                      {montoCalculadoPorcentaje != null && (
                        <span className={styles.sonMontoTexto}>
                          Son{' '}
                          <strong className={styles.sonMontoValor}>
                            {formatMonto(montoCalculadoPorcentaje, moneda)}
                          </strong>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </Collapsible>

              {/* ¿Ya te lo devolvieron? */}
              <div className={styles.preguntaGrupo} role="group" aria-labelledby={recibidoLabelId}>
                <span id={recibidoLabelId} className={styles.preguntaLabel}>¿Ya te lo devolvieron?</span>
                <SegmentedControl<'si' | 'no'>
                  ariaLabel="¿Ya te lo devolvieron?"
                  fullWidth
                  size="lg"
                  value={yaRecibido ? 'si' : 'no'}
                  onChange={(val) => setYaRecibido(val === 'si')}
                  options={[
                    { value: 'si', label: 'Sí' },
                    { value: 'no', label: 'Todavía no' },
                  ]}
                />
              </div>

              {/* Al EDITAR una compra pendiente y elegir "Sí": aparece DateInput "¿Cuándo llegó?" con hoy por defecto */}
              {isEdit && yaRecibido && (
                <div className={styles.preguntaGrupo}>
                  <label htmlFor="reintegro-fecha-llegada" className={styles.preguntaLabel}>¿Cuándo llegó?</label>
                  <DateInput
                    id="reintegro-fecha-llegada"
                    value={fechaRecibido}
                    onChange={setFechaRecibido}
                  />
                </div>
              )}

              {/* A dónde volvió la plata (solo tarjeta de crédito y si ya llegó) */}
              {yaRecibido && conDestino && (
                <ReintegroDestino
                  destino={destino}
                  onElegirDestino={setDestino}
                  cuentaId={cuentaId}
                  onElegirCuenta={setCuentaId}
                  cuentas={cuentas}
                  moneda={moneda}
                  enPesos={enPesos}
                  montoPesos={montoPesos}
                  onMontoPesos={setMontoPesos}
                />
              )}

              {/* Selector de resumen cuando corresponde y el reintegro vuelve al resumen */}
              {yaRecibido && (!conDestino || destino === 'resumen') && (
                <ReintegroResumen
                  opciones={opcionesResumen}
                  elegido={resumenElegido}
                  onElegir={setResumenElegido}
                  yaCargado={false}
                />
              )}
            </>
          )}
        </div>
      </Collapsible>
    </div>
  )
}

export default ReintegroBloque
