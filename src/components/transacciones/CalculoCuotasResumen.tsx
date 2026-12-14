import { memo, useState, useMemo, useId } from 'react'
import { SlidersHorizontal, Plus, Minus, History } from '@/components/ui/icons'
import { formatMonto, formatMontoCorto } from '@/utils/format'
import { DateInput, IconButton, MontoFit } from '@/components/ui'
import type { ResumenDeCompraResponse, PlanCuotas } from '@/types'
import { useSimularCuotas } from '@/hooks/useSimularCuotas'
import ResumenDeCompraInfo from './ResumenDeCompraInfo'
import PrecioContadoCampo from './PrecioContadoCampo'
import {
  SUBTITULO_COMPRA_ANTERIOR_APAGADO,
  SUBTITULO_YA_VENIAS_PAGANDO_APAGADO,
  ajustarCuotaPorCantidad,
  calcularCuotaAlAlternarCompraAnterior,
  calcularCuotaAlMover,
  formatearFechaDDMM,
  normalizarCuotaAlSalir,
  parsearBorradorCuotaActual,
  textoCuotasPagadas,
} from './compraAnterior'
import styles from './TransaccionModal.module.css'

export interface CalculoCuotasResumenProps {
  cantidadCuotas: number
  cuotaInicial: number
  tasaInteres: number
  proximoResumen: boolean
  monto: number | null
  moneda: 'ARS' | 'USD'
  precioContado: number | null
  onPrecioContadoChange: (val: number | null) => void
  resumenCompra: ResumenDeCompraResponse | null
  loadingResumenCompra: boolean
  errorResumenCompra: boolean
  vencimientoDDMM: string
  vencimientoResumenActualDDMM?: string
  onFieldChange: {
    (field: 'proximoResumen', value: boolean): void
    (field: 'cantidadCuotas' | 'cuotaInicial' | 'tasaInteres', value: number): void
  }
  /** VG2: compra en cuotas sin tarjeta; cada cuota sale sola de cuentaNombre */
  sinTarjeta?: boolean
  cuentaNombre?: string
  /** VG2: fecha AAAA-MM-DD de la primera cuota (o de la próxima, si ya venía pagando) */
  primerVencimiento?: string
  onPrimerVencimientoChange?: (iso: string) => void
  /** VD: la cuota no sale antes de la compra (fechaCompra) ni después de fechaMaxima */
  fechaCompra?: string
  fechaMaxima?: string
  errorPrimerVencimiento?: string | null
}

export const CalculoCuotasResumen = memo(function CalculoCuotasResumen({
  cantidadCuotas,
  cuotaInicial,
  tasaInteres,
  proximoResumen,
  monto,
  moneda,
  precioContado,
  onPrecioContadoChange,
  resumenCompra,
  loadingResumenCompra,
  errorResumenCompra,
  vencimientoDDMM,
  vencimientoResumenActualDDMM,
  onFieldChange,
  sinTarjeta = false,
  cuentaNombre = '',
  primerVencimiento = '',
  onPrimerVencimientoChange,
  fechaCompra,
  fechaMaxima,
  errorPrimerVencimiento = null,
}: CalculoCuotasResumenProps) {
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [isCustomOverride, setIsCustomOverride] = useState(false)
  const [cuotaDraft, setCuotaDraft] = useState<string | null>(null)
  const cuotasLabelId = useId()

  const isCustomCuotas = isCustomOverride || ![1, 3, 6, 12].includes(cantidadCuotas)
  const esCompraAnterior = cantidadCuotas > 1 && cuotaInicial > 1
  const vencimientoEfectivoAnterior = vencimientoResumenActualDDMM || vencimientoDDMM
  const restantes = cantidadCuotas - cuotaInicial + 1
  const primeraDDMM = formatearFechaDDMM(primerVencimiento)

  const cantidades = useMemo(() => {
    const base = [3, 6, 12]
    if (cantidadCuotas && !base.includes(cantidadCuotas)) {
      return [...base, cantidadCuotas]
    }
    return base
  }, [cantidadCuotas])

  const { simulacion, error } = useSimularCuotas({
    montoTotal: monto,
    cantidades,
    tasaTna: tasaInteres > 0 ? tasaInteres : null,
    enabled: Boolean(monto && monto > 0),
  })

  const planMap = useMemo(() => {
    const map = new Map<number, PlanCuotas>()
    if (simulacion?.planes) {
      for (const p of simulacion.planes) {
        map.set(p.cantidad_cuotas, p)
      }
    }
    return map
  }, [simulacion])

  const currentPlan = planMap.get(cantidadCuotas)

  const handleToggleCompraAnterior = () => {
    setCuotaDraft(null)
    onFieldChange(
      'cuotaInicial',
      calcularCuotaAlAlternarCompraAnterior(esCompraAnterior, cantidadCuotas),
    )
  }

  const indiceActual = cuotaInicial

  const handleStepCuota = (delta: number) => {
    setCuotaDraft(null)
    onFieldChange('cuotaInicial', calcularCuotaAlMover(indiceActual, delta, cantidadCuotas))
  }

  const handleCuotaInputChange = (raw: string) => {
    const { digits, valida } = parsearBorradorCuotaActual(raw, cantidadCuotas)
    setCuotaDraft(digits)
    if (valida !== null) {
      onFieldChange('cuotaInicial', valida)
    }
  }

  const handleCuotaInputBlur = () => {
    if (cuotaDraft === null) return
    onFieldChange('cuotaInicial', normalizarCuotaAlSalir(cuotaDraft, cantidadCuotas))
    setCuotaDraft(null)
  }

  return (
    <div className={`${styles.formFields} ${styles.financiacionContainer}`}>
      {/* 1. Selector de Cantidad de Cuotas (Presets primarios + Otra) */}
      <div className={styles.planSelectorSection} role="group" aria-labelledby={cuotasLabelId}>
        <span id={cuotasLabelId} className={styles.fieldLabel}>¿En cuántas cuotas?</span>
        <div className={styles.planGrid}>
          {[1, 3, 6, 12].map((n) => {
            const isSelected = !isCustomCuotas && cantidadCuotas === n
            const planN = planMap.get(n)
            return (
              <button
                type="button"
                key={n}
                className={`${styles.planOptionCard} ${isSelected ? styles.planOptionCardActive : ''}`}
                onClick={() => {
                  setIsCustomOverride(false)
                  setCuotaDraft(null)
                  onFieldChange('cantidadCuotas', n)
                  const cuotaAjustada = ajustarCuotaPorCantidad(n, cuotaInicial)
                  if (cuotaAjustada !== cuotaInicial) {
                    onFieldChange('cuotaInicial', cuotaAjustada)
                  }
                }}
              >
                <span className={styles.planCuotasNum}>{n}</span>
                <span className={styles.planCuotasLbl}>{n === 1 ? 'pago' : 'cuotas'}</span>
                {n > 1 && monto && planN ? (
                  <span className={styles.planCuotasAmt}>
                    <MontoFit
                      completo={`${formatMonto(planN.monto_cuota, moneda)}/mes`}
                      corto={`${formatMontoCorto(planN.monto_cuota, moneda)}/mes`}
                    />
                  </span>
                ) : null}
              </button>
            )
          })}

          <button
            type="button"
            className={`${styles.planCustomBtn} ${isCustomCuotas ? styles.planCustomBtnActive : ''}`}
            onClick={() => {
              if (!isCustomCuotas) {
                setIsCustomOverride(true)
                const nextVal = [1, 3, 6, 12].includes(cantidadCuotas) ? 18 : cantidadCuotas
                onFieldChange('cantidadCuotas', nextVal)
              }
            }}
          >
            <span className={styles.planCustomBtnLabel}>
              {isCustomCuotas ? `${cantidadCuotas} cuotas` : 'Otra...'}
            </span>
          </button>
        </div>

        {/* Stepper inline al elegir cantidad personalizada */}
        {isCustomCuotas && (
          <div className={styles.customStepperRow}>
            <IconButton
              variant="subtle"
              size="md"
              onClick={() => {
                const val = Math.max(1, cantidadCuotas - 1)
                setCuotaDraft(null)
                onFieldChange('cantidadCuotas', val)
                const cuotaAjustada = ajustarCuotaPorCantidad(val, cuotaInicial)
                if (cuotaAjustada !== cuotaInicial) {
                  onFieldChange('cuotaInicial', cuotaAjustada)
                }
              }}
              disabled={cantidadCuotas <= 1}
              aria-label="Menos cuotas"
            >
              <Minus size={14} aria-hidden="true" />
            </IconButton>
            <span className={styles.stepperValue}>
              {cantidadCuotas} {cantidadCuotas === 1 ? 'pago' : 'cuotas'}
            </span>
            <IconButton
              variant="subtle"
              size="md"
              onClick={() => {
                const val = Math.min(120, cantidadCuotas + 1)
                onFieldChange('cantidadCuotas', val)
              }}
              disabled={cantidadCuotas >= 120}
              aria-label="Más cuotas"
            >
              <Plus size={14} aria-hidden="true" />
            </IconButton>
          </div>
        )}
      </div>

      {/* 2. Pregunta directa: ¿Es una compra anterior? (solo si tiene más de 1 cuota) */}
      {cantidadCuotas > 1 && (
        <div className={styles.compraAnteriorWrap}>
          <button
            type="button"
            role="switch"
            aria-checked={esCompraAnterior}
            aria-label="¿Es una compra anterior?"
            className={`${styles.compraAnteriorToggle} ${
              esCompraAnterior ? styles.compraAnteriorToggleActive : ''
            }`}
            onClick={handleToggleCompraAnterior}
          >
            <div
              className={`${styles.compraAnteriorIcon} ${
                esCompraAnterior ? styles.compraAnteriorIconActive : ''
              }`}
            >
              <History size={16} />
            </div>
            <div className={styles.compraAnteriorTexts}>
              <span className={styles.compraAnteriorTitle}>¿Es una compra anterior?</span>
              <span className={styles.compraAnteriorSub}>
                {esCompraAnterior
                  ? sinTarjeta
                    ? `La próxima es la cuota ${cuotaInicial} de ${cantidadCuotas}`
                    : `En el resumen actual entra la cuota ${cuotaInicial} de ${cantidadCuotas}`
                  : sinTarjeta
                    ? SUBTITULO_YA_VENIAS_PAGANDO_APAGADO
                    : SUBTITULO_COMPRA_ANTERIOR_APAGADO}
              </span>
            </div>
            <span
              className={`${styles.compraAnteriorSwitch} ${
                esCompraAnterior ? styles.compraAnteriorSwitchOn : ''
              }`}
              aria-hidden="true"
            >
              <span className={styles.compraAnteriorKnob} />
            </span>
          </button>

          {esCompraAnterior && (
            <div className={styles.compraAnteriorDrawer}>
              <label htmlFor="cuota-actual-num" className={styles.compraAnteriorDrawerLabel}>
                {sinTarjeta ? '¿Cuál es la próxima cuota?' : '¿Qué cuota entra en el resumen actual?'}
              </label>

              <div className={styles.cuotaActualStepperRow}>
                <IconButton
                  variant="subtle"
                  size="md"
                  onClick={() => handleStepCuota(-1)}
                  disabled={cuotaInicial <= 2}
                  aria-label="Cuota anterior"
                >
                  <Minus size={14} aria-hidden="true" />
                </IconButton>

                <div className={styles.cuotaActualInputWrap}>
                  <input
                    id="cuota-actual-num"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={cuotaDraft !== null ? cuotaDraft : String(cuotaInicial)}
                    onChange={(e) => handleCuotaInputChange(e.target.value)}
                    onBlur={handleCuotaInputBlur}
                    aria-label="Número de cuota actual"
                    className={styles.cuotaActualInput}
                  />
                  <span className={styles.cuotaActualDe}>de {cantidadCuotas}</span>
                </div>

                <IconButton
                  variant="subtle"
                  size="md"
                  onClick={() => handleStepCuota(1)}
                  disabled={cuotaInicial >= cantidadCuotas}
                  aria-label="Cuota siguiente"
                >
                  <Plus size={14} aria-hidden="true" />
                </IconButton>
              </div>

              <p className={styles.compraAnteriorHint}>
                {textoCuotasPagadas(cuotaInicial)}{' '}
                {sinTarjeta ? (
                  <>
                    La próxima es la cuota <strong>{cuotaInicial}/{cantidadCuotas}</strong>.
                  </>
                ) : vencimientoEfectivoAnterior ? (
                  <>
                    En el resumen actual (vence el <strong>{vencimientoEfectivoAnterior}</strong>) entra la cuota <strong>{cuotaInicial}/{cantidadCuotas}</strong>.
                  </>
                ) : (
                  <>
                    En el resumen actual entra la cuota <strong>{cuotaInicial}/{cantidadCuotas}</strong>.
                  </>
                )}
              </p>
            </div>
          )}
        </div>
      )}

      {/* 3. Sin tarjeta: cuándo sale la primera cuota (o la próxima, si ya venía pagando) */}
      {sinTarjeta && (
        <div className={styles.formField} data-modal-field>
          <label htmlFor="cuota-primer-vencimiento" className={styles.fieldLabel}>
            {esCompraAnterior
              ? `¿Cuándo sale la cuota ${cuotaInicial}?`
              : cantidadCuotas === 1
                ? '¿Cuándo sale el pago?'
                : '¿Cuándo sale la primera cuota?'}
          </label>
          <DateInput
            id="cuota-primer-vencimiento"
            name="primer_vencimiento_manual"
            value={primerVencimiento}
            onChange={(val) => onPrimerVencimientoChange?.(val)}
            min={fechaCompra || undefined}
            max={fechaMaxima || undefined}
            error={errorPrimerVencimiento}
            className={styles.fieldInput}
          />
        </div>
      )}

      {/* 3. Resumen de compra (para compras nuevas; para compras anteriores ya se muestra el resumen actual arriba) */}
      {!sinTarjeta && !esCompraAnterior && (
        <ResumenDeCompraInfo
          resumen={resumenCompra}
          loading={loadingResumenCompra}
          error={errorResumenCompra}
          proximoResumen={proximoResumen}
          onChangeProximoResumen={(value) => onFieldChange('proximoResumen', value)}
        />
      )}

      {/* 4. Tarjeta Hero de Resumen */}
      <div className={styles.heroFinancingCard}>
        <div className={styles.heroFinancingTop}>
          <div>
            <span className={styles.heroInstallmentAmount}>
              {currentPlan
                ? formatMonto(currentPlan.monto_cuota, moneda)
                : error
                  ? 'No se pudo calcular'
                  : 'Calculando…'}
            </span>
            <span className={styles.heroInstallmentSuffix}>
              {cantidadCuotas === 1 ? ' pago único' : '/mes'}
            </span>
          </div>
          {cantidadCuotas > 1 && tasaInteres > 0 && currentPlan && (
            <div className={styles.heroTotalBadge}>
              Total: {formatMonto(currentPlan.total_financiado, moneda)}
            </div>
          )}
        </div>

        <p className={styles.heroFinancingNarrative}>
          {sinTarjeta ? (
            cantidadCuotas === 1 ? (
              <>
                Sale solo de <strong>{cuentaNombre}</strong> el <strong>{primeraDDMM}</strong>.
              </>
            ) : esCompraAnterior ? (
              <>
                Te quedan por pagar <strong>{restantes} de {cantidadCuotas} cuotas</strong> (de la {cuotaInicial} a la {cantidadCuotas}). Salen solas de <strong>{cuentaNombre}</strong>; la próxima, el <strong>{primeraDDMM}</strong>.
              </>
            ) : (
              <>
                Pagarás <strong>{cantidadCuotas} cuotas</strong>{' '}
                {tasaInteres > 0 ? `(con ${tasaInteres}% por año)` : '(sin interés)'}.
                Salen solas de <strong>{cuentaNombre}</strong>; la primera, el <strong>{primeraDDMM}</strong>.
              </>
            )
          ) : cantidadCuotas === 1 ? (
            <>
              Se carga en {vencimientoDDMM ? <>el resumen que vence el <strong>{vencimientoDDMM}</strong></> : <strong>el próximo resumen</strong>}.
            </>
          ) : esCompraAnterior ? (
            <>
              Te quedan por pagar <strong>{restantes} de {cantidadCuotas} cuotas</strong> (de la {cuotaInicial} a la {cantidadCuotas}) a partir del {vencimientoEfectivoAnterior ? <>resumen actual que vence el <strong>{vencimientoEfectivoAnterior}</strong></> : <strong>resumen actual</strong>}.
            </>
          ) : (
            <>
              Pagarás <strong>{cantidadCuotas} cuotas</strong>{' '}
              {tasaInteres > 0 ? `(con ${tasaInteres}% por año)` : '(sin interés)'},
              empezando en{' '}
              {vencimientoDDMM ? (
                <>el resumen que vence el <strong>{vencimientoDDMM}</strong></>
              ) : (
                <strong>el próximo resumen</strong>
              )}.
            </>
          )}
        </p>
      </div>

      {/* 5. Opciones avanzadas (Interés y Precio de contado alineados dentro del padding del modal) */}
      {cantidadCuotas > 1 && (
        <>
          <button
            type="button"
            className={styles.advancedToggleBtn}
            onClick={() => setShowAdvanced(!showAdvanced)}
          >
            <SlidersHorizontal size={13} />
            <span>
              {showAdvanced
                ? 'Ocultar interés y precio de contado'
                : 'Interés o precio de contado (opcional)'}
            </span>
          </button>

          {showAdvanced && (
            <div className={styles.advancedDrawer}>
              <div className={styles.advField}>
                <label htmlFor="cuota-interes-anual" className={styles.advLabel}>
                  Interés por año (%)
                </label>
                <input
                  id="cuota-interes-anual"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min={0}
                  max={3000}
                  placeholder="0% (Sin interés)"
                  value={tasaInteres === 0 ? '' : tasaInteres}
                  onChange={(e) => {
                    const val = e.target.value === '' ? 0 : parseFloat(e.target.value) || 0
                    onFieldChange('tasaInteres', val)
                  }}
                  onWheel={(e) => e.currentTarget.blur()}
                  className={styles.advInput}
                />
              </div>

              <PrecioContadoCampo
                value={precioContado}
                onChange={onPrecioContadoChange}
                moneda={moneda}
                labelClassName={styles.advLabel}
                wrapperClassName={styles.advField}
              />
            </div>
          )}
        </>
      )}
    </div>
  )
})

export default CalculoCuotasResumen
