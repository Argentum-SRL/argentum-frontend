import React, { useState, useId } from 'react';
import { esPunteroFino } from '@/utils/foco';
import {
  RefreshCcw,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  CheckCircle,
  Lightbulb,
  HelpCircle,
  Edit3,
} from '@/components/ui/icons';
import { Button, MontoInput, Skeleton, StepTransition, Switch, TextoConAyuda, type StepTransitionDirection } from '@/components/ui';
import SegmentedControl from '@/components/ui/SegmentedControl';
import type { InflacionEsperadaData, ConvenienciaResult as IConvenienciaResult } from '@/types/tools';
import { MAX_MONTO_INTEGRIDAD } from '@/lib/constants/limits';
import { formatMonto, formatPorcentaje } from '@/utils/format';
import {
  TEXTO_AYUDA_CUOTAS_CONTADO,
  TEXTO_AYUDA_INFLACION_ESPERADA,
  textoContadoResultado,
  esCuotaEstimadaFormulario,
} from './conveniencia';
import type { ConvenienciaFormState } from './ConvenienciaWizard';
import DetalleCuotasChart from './DetalleCuotasChart';
import ExplicacionCalculo from './ExplicacionCalculo';
import styles from './ConvenienciaForm.module.css';
import cStyles from './Conveniencia.module.css';

const QUICK_CUOTAS = [3, 6, 12, 18, 24, 36];

const MONEDA_OPTIONS: { value: 'ARS' | 'USD'; label: string }[] = [
  { value: 'ARS', label: 'Pesos' },
  { value: 'USD', label: 'Dólares' },
];

export interface ConvenienciaFormProps {
  currentStep: 1 | 2 | 3;
  setCurrentStep: (step: 1 | 2 | 3) => void;
  canGoToStep2: boolean;
  canGoToStep3: boolean;
  canCalculate: boolean;
  formData: ConvenienciaFormState;
  handleChange: (field: string, value: string | number | boolean | null) => void;
  ipcData: InflacionEsperadaData | null;
  ipcLoading: boolean;
  ipcError: boolean;
  isIpcOfficialUsed: boolean;
  syncIpc: () => void;
  isRotating: boolean;
  isCustomCuotas: boolean;
  setIsCustomCuotas: (val: boolean) => void;
  fixedMode: 'total' | 'cuota';
  setFixedMode: (val: 'total' | 'cuota') => void;
  cuotaInputValue: number | null;
  handleCuotaValChange: (val: number | null) => void;
  handleTotalValChange: (val: number | null) => void;
  handleCuotasCountChange: (n: number | null) => void;
  cuotaEstimada: number | null;
  totalFinanciadoDisplay: number | null;
  calculando: boolean;
  onCalcular: () => void;
  resultado: IConvenienciaResult | null;
  onReset: () => void;
  showDetailedReport?: boolean;
  setShowDetailedReport?: React.Dispatch<React.SetStateAction<boolean>>;
}

export const ConvenienciaForm: React.FC<ConvenienciaFormProps> = ({
  currentStep,
  setCurrentStep,
  canGoToStep2,
  canGoToStep3,
  canCalculate,
  formData,
  handleChange,
  ipcData,
  ipcLoading,
  ipcError,
  isIpcOfficialUsed,
  syncIpc,
  isRotating,
  isCustomCuotas,
  setIsCustomCuotas,
  fixedMode,
  setFixedMode,
  cuotaInputValue,
  handleCuotaValChange,
  handleTotalValChange,
  handleCuotasCountChange,
  cuotaEstimada,
  totalFinanciadoDisplay,
  calculando,
  onCalcular,
  resultado,
  onReset,
}) => {
  const [step3View, setStep3View] = useState<'resultado' | 'grafico'>('resultado');
  const [slideDirection, setSlideDirection] = useState<StepTransitionDirection>('forward');
  const [prevStep, setPrevStep] = useState<1 | 2 | 3>(currentStep);
  const [stepDirection, setStepDirection] = useState<StepTransitionDirection>('forward');
  if (currentStep !== prevStep) {
    setStepDirection(currentStep > prevStep ? 'forward' : 'backward');
    setPrevStep(currentStep);
  }
  const uid = useId();
  const cuotasLabelId = `${uid}-cuotas`;
  const investSwitchId = `${uid}-invest-switch`;

  const isContadoExceeded =
    formData.precio_contado !== null && formData.precio_contado > MAX_MONTO_INTEGRIDAD;
  const isCuotasExceeded =
    formData.precio_total_cuotas !== null && formData.precio_total_cuotas > MAX_MONTO_INTEGRIDAD;

  const monedaContadoActual: 'ARS' | 'USD' = formData.moneda_contado === 'USD' ? 'USD' : 'ARS';
  const monedaCuotasEfectiva: 'ARS' | 'USD' = formData.sin_interes
    ? monedaContadoActual
    : (formData.moneda_cuotas === 'USD' ? 'USD' : 'ARS');
  const monedaResultado: 'ARS' | 'USD' =
    resultado?.moneda === 'USD' ? 'USD' : monedaCuotasEfectiva;
  const esCuotaEstimada = esCuotaEstimadaFormulario({
    tiene_interes: formData.tiene_interes,
    sin_interes: formData.sin_interes,
    fixedMode,
  });
  const contadoDisplay = resultado
    ? textoContadoResultado(resultado, monedaContadoActual, monedaResultado)
    : null;

  // ── Configuración del Veredicto Oficial (D-T2.3) ────────────────────────────
  const isCuotas = resultado?.resultado === 'conviene_cuotas';
  const isContado = resultado?.resultado === 'conviene_contado';

  const verdictConfig = resultado
    ? isCuotas
      ? {
          title: resultado.titulo || 'Te conviene en cuotas.',
          line2: resultado.linea_2 || '',
          line3: resultado.linea_3 || '',
          icon: CheckCircle,
          amountColor: cStyles.toneSuccess,
        }
      : isContado
      ? {
          title: resultado.titulo || 'Te conviene de contado.',
          line2: resultado.linea_2 || '',
          line3: resultado.linea_3 || '',
          icon: Lightbulb,
          amountColor: cStyles.toneWarning,
        }
      : {
          title: resultado.titulo || 'Da casi lo mismo.',
          line2: resultado.linea_2 || '',
          line3: resultado.linea_3 || '',
          icon: HelpCircle,
          amountColor: cStyles.toneNeutral,
        }
    : null;

  return (
    <div className={cStyles.formCard}>
      {/* ── Stepper Superior de Navegación ── */}
      <div className={cStyles.stepperWrap}>
        <nav aria-label="Progreso de la simulación" className={cStyles.stepperNav}>
          <ol className={`${cStyles.stepperList} ${styles.stepperList}`}>
            {/* Paso 1: Contado */}
            <li className={cStyles.stepperItem}>
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className={`${cStyles.stepperButton} ${styles.stepperBtn}`}
              >
                <span
                  className={`${styles.stepperCircle} ${cStyles.stepperCircle} ${
                    currentStep === 1
                      ? cStyles.stepperCircleActive
                      : currentStep > 1
                      ? cStyles.stepperCircleDone
                      : cStyles.stepperCirclePending
                  }`}
                >
                  {currentStep > 1 ? '✓' : '1'}
                </span>
                <div className={cStyles.stepperTextGroup}>
                  <span className={`${styles.stepperKicker} ${cStyles.stepperKicker}`}>
                    Paso 1
                  </span>
                  <span
                    className={`${styles.stepperLabel} ${cStyles.stepperLabel} ${
                      currentStep === 1
                        ? cStyles.stepperLabelActive
                        : currentStep > 1
                        ? cStyles.stepperLabelDone
                        : cStyles.stepperLabelPending
                    }`}
                  >
                    Contado
                  </span>
                </div>
              </button>
              <div
                className={`${styles.stepperLine} ${cStyles.stepperLine} ${
                  currentStep >= 2 ? cStyles.stepperLineDone : ''
                }`}
              />
            </li>

            {/* Paso 2: Financiación */}
            <li className={cStyles.stepperItem}>
              <button
                type="button"
                disabled={!canGoToStep2}
                onClick={() => canGoToStep2 && setCurrentStep(2)}
                className={`${cStyles.stepperButton} ${styles.stepperBtn} ${
                  !canGoToStep2 ? cStyles.stepperButtonDisabled : ''
                }`}
              >
                <span
                  className={`${styles.stepperCircle} ${cStyles.stepperCircle} ${
                    currentStep === 2
                      ? cStyles.stepperCircleActive
                      : currentStep > 2
                      ? cStyles.stepperCircleDone
                      : cStyles.stepperCirclePending
                  }`}
                >
                  {currentStep > 2 ? '✓' : '2'}
                </span>
                <div className={cStyles.stepperTextGroup}>
                  <span className={`${styles.stepperKicker} ${cStyles.stepperKicker}`}>
                    Paso 2
                  </span>
                  <span
                    className={`${styles.stepperLabel} ${cStyles.stepperLabel} ${
                      currentStep === 2
                        ? cStyles.stepperLabelActive
                        : currentStep > 2
                        ? cStyles.stepperLabelDone
                        : cStyles.stepperLabelPending
                    }`}
                  >
                    Financiación
                  </span>
                </div>
              </button>
              <div
                className={`${styles.stepperLine} ${cStyles.stepperLine} ${
                  currentStep >= 3 ? cStyles.stepperLineDone : ''
                }`}
              />
            </li>

            {/* Paso 3: Análisis */}
            <li className={cStyles.stepperItemEnd}>
              <button
                type="button"
                disabled={!canGoToStep3}
                onClick={() => canGoToStep3 && setCurrentStep(3)}
                className={`${cStyles.stepperButton} ${styles.stepperBtn} ${
                  !canGoToStep3 ? cStyles.stepperButtonDisabled : ''
                }`}
              >
                <span
                  className={`${styles.stepperCircle} ${cStyles.stepperCircle} ${
                    currentStep === 3 && resultado
                      ? cStyles.stepperCircleDone
                      : currentStep === 3
                      ? cStyles.stepperCircleActive
                      : cStyles.stepperCirclePending
                  }`}
                >
                  {currentStep === 3 && resultado ? '✓' : '3'}
                </span>
                <div className={cStyles.stepperTextGroup}>
                  <span className={`${styles.stepperKicker} ${cStyles.stepperKicker}`}>
                    Paso 3
                  </span>
                  <span
                    className={`${styles.stepperLabel} ${cStyles.stepperLabel} ${
                      currentStep === 3
                        ? cStyles.stepperLabelActive
                        : cStyles.stepperLabelPending
                    }`}
                  >
                    Análisis
                  </span>
                </div>
              </button>
            </li>
          </ol>
        </nav>
      </div>

      {/* ── CUERPO DEL PASO ACTIVO (Altura natural sin vacíos) ── */}
      <div className={cStyles.stepBody}>
        <StepTransition stepKey={currentStep} direction={stepDirection}>
        {/* ═══════════════════════════════════════════════════════════════
            PASO 1: PRECIO DE CONTADO
           ═══════════════════════════════════════════════════════════════ */}
        {currentStep === 1 && (
          <div
            className={`${cStyles.stepContainer} ${cStyles.stepContainerNarrow}`}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && canGoToStep2) {
                e.preventDefault();
                setCurrentStep(2);
              }
            }}
          >
            <div className={cStyles.stepHeader}>
              <span className={cStyles.stepEyebrow}>Contado</span>
              <h2 className={cStyles.stepTitle}>¿Cuánto cuesta de contado?</h2>
              <p className={cStyles.stepSubtitle}>
                <TextoConAyuda
                  texto="Poné lo que pagarías hoy en un solo pago."
                  ayuda={{
                    titulo: 'Cuotas vs contado',
                    intro: TEXTO_AYUDA_CUOTAS_CONTADO,
                  }}
                />
              </p>
            </div>

            <div className={cStyles.fieldBlock}>
              <div className={cStyles.fieldRowHeader}>
                <label htmlFor="conv_precio_contado" className={cStyles.fieldLabel}>
                  Precio de contado
                </label>
                <SegmentedControl<'ARS' | 'USD'>
                  options={MONEDA_OPTIONS}
                  value={monedaContadoActual}
                  onChange={(v) => handleChange('moneda_contado', v)}
                  ariaLabel="Moneda del precio de contado"
                  size="lg"
                />
              </div>
              <MontoInput
                id="conv_precio_contado"
                className={cStyles.fullWidthInput}
                variant="outlined"
                size="lg"
                placeholder="0"
                value={formData.precio_contado}
                onChange={(val) => handleChange('precio_contado', val)}
                allowDecimals
                autoFocus={esPunteroFino()}
              />
              {isContadoExceeded && (
                <span className={cStyles.fieldError}>
                  El precio de contado es más alto que el máximo que se puede cargar.
                </span>
              )}
              <span className={cStyles.fieldHint}>
                En efectivo o transferencia, en un solo pago.
              </span>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════
            PASO 2: CONFIGURACIÓN DE LA FINANCIACIÓN
           ═══════════════════════════════════════════════════════════════ */}
        {currentStep === 2 && (
          <div
            className={`${cStyles.stepContainer} ${cStyles.stepContainerNarrow}`}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && canGoToStep3) {
                e.preventDefault();
                setCurrentStep(3);
              }
            }}
          >
            {/* Header del Paso 2 */}
            <div className={cStyles.stepHeader}>
              <span className={cStyles.stepEyebrow}>Cuotas</span>
              <h2 className={cStyles.stepTitle}>¿Cómo te ofrecen financiarlo?</h2>
              <p className={cStyles.stepSubtitle}>
                Poné las cuotas que te ofrece el comercio.
              </p>
            </div>

            {/* A. Selector de cantidad de cuotas */}
            <div className={cStyles.fieldBlock} role="group" aria-labelledby={cuotasLabelId}>
              <div className={cStyles.fieldRowHeader}>
                <span id={cuotasLabelId} className={cStyles.fieldLabel}>Cantidad de cuotas</span>
                {formData.cantidad_cuotas && (
                  <span className={cStyles.fieldMeta}>
                    {formData.cantidad_cuotas} pagos mensuales
                  </span>
                )}
              </div>
              <div className={cStyles.cuotasChipsRow}>
                {QUICK_CUOTAS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`${cStyles.cuotaChip} ${
                      formData.cantidad_cuotas === n && !isCustomCuotas
                        ? cStyles.cuotaChipActive
                        : ''
                    }`}
                    onClick={() => {
                      setIsCustomCuotas(false);
                      handleCuotasCountChange(n);
                    }}
                  >
                    {n}x
                  </button>
                ))}

                {/* Cápsula de "Otra cantidad" in-place */}
                {!isCustomCuotas ? (
                  <button
                    type="button"
                    className={cStyles.cuotaChip}
                    onClick={() => {
                      setIsCustomCuotas(true);
                      handleCuotasCountChange(9);
                    }}
                  >
                    Otra cantidad
                  </button>
                ) : (
                  <div className={cStyles.customCuotasBox}>
                    <input
                      id="conv_cuotas_custom"
                      type="number"
                      aria-label="Cantidad de cuotas"
                      placeholder="N°"
                      value={formData.cantidad_cuotas ?? ''}
                      onChange={(e) => {
                        const val = e.target.value === '' ? null : parseInt(e.target.value, 10);
                        handleCuotasCountChange(val);
                      }}
                      min="1"
                      max="120"
                      step="1"
                      className={cStyles.customCuotasInput}
                      inputMode="numeric"
                      onWheel={(e) => e.currentTarget.blur()}
                      autoFocus={esPunteroFino()}
                    />
                    <span className={cStyles.customCuotasSuffix}>cuotas</span>
                  </div>
                )}
              </div>
            </div>

            {/* B. Valor de cada cuota + "Sin interés" + "Sé la tasa" (D-T2.6) */}
            <div className={cStyles.financingSection}>
              {!formData.tiene_interes ? (
                <div className={cStyles.fieldBlock}>
                  <div className={cStyles.fieldRowHeader}>
                    <label
                      htmlFor={fixedMode === 'total' ? 'conv_total_cuotas' : 'conv_valor_cuota'}
                      className={cStyles.fieldLabel}
                    >
                      {fixedMode === 'total' ? 'Total en cuotas' : 'Valor de cada cuota'}
                    </label>
                    <div className={cStyles.financingActions}>
                      {!formData.sin_interes && (
                        <SegmentedControl<'ARS' | 'USD'>
                          options={MONEDA_OPTIONS}
                          value={monedaCuotasEfectiva}
                          onChange={(v) => handleChange('moneda_cuotas', v)}
                          ariaLabel="Moneda de las cuotas"
                          size="lg"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => handleChange('sin_interes', !formData.sin_interes)}
                        aria-pressed={formData.sin_interes}
                        className={`${cStyles.sinInteresBtn} ${
                          formData.sin_interes ? cStyles.sinInteresBtnActive : ''
                        }`}
                      >
                        Sin interés
                      </button>
                      <button
                        type="button"
                        onClick={() => setFixedMode(fixedMode === 'cuota' ? 'total' : 'cuota')}
                        className={cStyles.inlineLinkBtn}
                      >
                        {fixedMode === 'cuota' ? 'Prefiero poner el total' : 'Prefiero poner cada cuota'}
                      </button>
                    </div>
                  </div>

                  <MontoInput
                    id={fixedMode === 'total' ? 'conv_total_cuotas' : 'conv_valor_cuota'}
                    className={cStyles.fullWidthInput}
                    variant="outlined"
                    placeholder="0"
                    value={fixedMode === 'total' ? formData.precio_total_cuotas : cuotaInputValue}
                    onChange={fixedMode === 'total' ? handleTotalValChange : handleCuotaValChange}
                    allowDecimals
                  />
                  {isCuotasExceeded && (
                    <span className={cStyles.fieldError}>
                      El precio en cuotas es más alto que el máximo que se puede cargar.
                    </span>
                  )}
                  <span className={cStyles.fieldHint}>
                    {formData.sin_interes && cuotaEstimada !== null && formData.cantidad_cuotas
                      ? `${formData.cantidad_cuotas} cuotas sin interés de ${formatMonto(cuotaEstimada, monedaCuotasEfectiva)} cada una.`
                      : fixedMode === 'total'
                      ? formData.cantidad_cuotas && formData.precio_total_cuotas
                        ? `Equivale a ${formData.cantidad_cuotas} cuotas de ~${formatMonto(cuotaEstimada || 0, monedaCuotasEfectiva)} cada una.`
                        : 'Total sumando todas las cuotas.'
                      : formData.cantidad_cuotas && cuotaInputValue
                      ? `${formData.cantidad_cuotas} cuotas de ${formatMonto(cuotaInputValue, monedaCuotasEfectiva)} son ${formatMonto(totalFinanciadoDisplay || 0, monedaCuotasEfectiva)}.`
                      : 'Es lo que te muestra el comercio por mes.'}
                  </span>
                </div>
              ) : (
                <div className={cStyles.fieldBlock}>
                  <div className={cStyles.fieldRowHeader}>
                    <label className={cStyles.fieldLabel} htmlFor="conv_tna">
                      Tasa anual (si la sabés)
                    </label>
                    <SegmentedControl<'ARS' | 'USD'>
                      options={MONEDA_OPTIONS}
                      value={monedaCuotasEfectiva}
                      onChange={(v) => handleChange('moneda_cuotas', v)}
                      ariaLabel="Moneda de las cuotas"
                      size="lg"
                    />
                  </div>
                  <div className={cStyles.compositeInputWrap}>
                    <input
                      id="conv_tna"
                      type="number"
                      step="any"
                      min="0.1"
                      max="3000"
                      placeholder="Ej: 120"
                      value={formData.tna}
                      onChange={(e) => handleChange('tna', e.target.value)}
                      className={cStyles.compositeInput}
                      inputMode="decimal"
                      onWheel={(e) => e.currentTarget.blur()}
                    />
                    <span className={cStyles.compositeSuffix}>% por año</span>
                  </div>
                  {formData.tna !== '' &&
                    (isNaN(parseFloat(formData.tna)) ||
                      parseFloat(formData.tna) < 0.1 ||
                      parseFloat(formData.tna) > 3000) && (
                      <span className={cStyles.fieldError}>
                        Ingresá una tasa de entre 0,1% y 3.000% por año.
                      </span>
                    )}
                  <span className={cStyles.fieldHint}>
                    {cuotaEstimada !== null && formData.cantidad_cuotas
                      ? `Quedan ${formData.cantidad_cuotas} cuotas de ~${formatMonto(
                          cuotaEstimada,
                          monedaCuotasEfectiva
                        )}${totalFinanciadoDisplay !== null ? ` (Total: ${formatMonto(totalFinanciadoDisplay, monedaCuotasEfectiva)})` : ''}`
                      : 'Calcula el valor aproximado de cada cuota.'}
                  </span>
                </div>
              )}

              {/* Opción "Sé la tasa" */}
              <div className={cStyles.rateSwitchRow}>
                <button
                  type="button"
                  role="switch"
                  aria-checked={formData.tiene_interes}
                  aria-label="Calcular con interés"
                  onClick={() => handleChange('tiene_interes', !formData.tiene_interes)}
                  className={cStyles.rateSwitchBtn}
                >
                  <span>{formData.tiene_interes ? 'Volver al valor de cada cuota' : 'Sé la tasa'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════
            PASO 3: SUPUESTOS Y RESULTADO PRINCIPAL INMEDIATO
           ═══════════════════════════════════════════════════════════════ */}
        {currentStep === 3 && (
          <div className={`${cStyles.stepContainer} ${resultado ? '' : cStyles.stepContainerNarrow}`}>
            {/* Si aún no se calculó resultado: pantalla de confirmación y supuestos */}
            {!resultado ? (
              <>
                <div className={cStyles.stepHeader}>
                  <span className={cStyles.stepEyebrow}>Inflación</span>
                  <h2 className={cStyles.stepTitle}>Comparemos las alternativas</h2>
                  <p className={cStyles.stepSubtitle}>
                    Revisá los datos antes de ver qué te conviene.
                  </p>
                </div>

                {/* Resumen Compacto de la Compra Previo al Análisis */}
                <div className={cStyles.recapBanner}>
                  <div className={cStyles.recapItems}>
                    <span>
                      Contado: <strong>{formatMonto(formData.precio_contado || 0, monedaContadoActual)}</strong>
                    </span>
                    <span className={cStyles.recapDot}>·</span>
                    <span>
                      {formData.cantidad_cuotas}x de {esCuotaEstimada ? '~' : ''}<strong>{formatMonto(cuotaEstimada || 0, monedaCuotasEfectiva)}</strong>
                    </span>
                    <span className={cStyles.recapDot}>·</span>
                    <span>
                      Total: <strong>{formatMonto(totalFinanciadoDisplay || 0, monedaCuotasEfectiva)}</strong>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(2)}
                    className={cStyles.recapEditBtn}
                  >
                    <Edit3 size={13} />
                    <span>Modificar</span>
                  </button>
                </div>

                {/* Grilla de Supuestos Económicos (oculta con cuotas en dólares, D-V1.7) */}
                {monedaCuotasEfectiva !== 'USD' ? (
                  <div className={cStyles.assumptionsGrid}>
                    {/* Supuesto 1: Inflación esperada vs propia (D-T2.6) */}
                    <div className={cStyles.assumptionCol}>
                      <span className={cStyles.fieldLabel}>
                        <TextoConAyuda
                          texto="Inflación"
                          ayuda={{
                            titulo: 'La inflación que se espera',
                            intro: TEXTO_AYUDA_INFLACION_ESPERADA,
                          }}
                        />
                      </span>

                      <SegmentedControl<'esperada' | 'propia'>
                        options={[
                          { value: 'esperada', label: 'La que se espera para los próximos meses' },
                          { value: 'propia', label: 'Escribir una propia' },
                        ]}
                        value={formData.usar_inflacion_propia || ipcError ? 'propia' : 'esperada'}
                        onChange={(val) => {
                          handleChange('usar_inflacion_propia', val === 'propia');
                          if (val === 'esperada' && ipcData?.valor_mensual != null) {
                            handleChange('inflacion_mensual', ipcData.valor_mensual.toString());
                          }
                        }}
                        layout="stacked"
                        fullWidth
                        size="lg"
                        ariaLabel="Inflación para el cálculo"
                      />

                      {formData.usar_inflacion_propia || ipcError ? (
                        <div className={cStyles.assumptionRow}>
                          <div className={`${cStyles.compositeInputWrap} ${cStyles.compositeInputWrapCompact}`}>
                            <input
                              id="conv_inflacion"
                              type="number"
                              aria-label="Inflación mensual estimada (%)"
                              step="any"
                              min="0"
                              max="100"
                              placeholder="Ej: 2"
                              value={formData.inflacion_mensual}
                              onChange={(e) => handleChange('inflacion_mensual', e.target.value)}
                              className={cStyles.compositeInput}
                              inputMode="decimal"
                            />
                            <span className={cStyles.compositeSuffix}>% por mes</span>
                          </div>

                          {!isIpcOfficialUsed && ipcData?.valor_mensual != null && (
                            <Button
                              variant="secondary"
                              size="sm"
                              leftIcon={<RefreshCcw size={12} className={isRotating ? cStyles.spinIcon : ''} />}
                              onClick={syncIpc}
                              title="Volver a la inflación que se espera"
                            >
                              {formatPorcentaje(ipcData.valor_mensual)}
                            </Button>
                          )}
                        </div>
                      ) : (
                        <span className={cStyles.fieldHint}>
                          {ipcLoading ? (
                            <Skeleton variant="text" width="60%" height={14} />
                          ) : ipcData?.meses?.length ? (
                            `Usamos la proyección mes a mes (${formatPorcentaje(ipcData.valor_mensual)} el primer mes).`
                          ) : (
                            'Usamos la proyección mensual automática.'
                          )}
                        </span>
                      )}
                    </div>

                    {/* Supuesto 2: Rendimiento alternativo del dinero */}
                    <div className={cStyles.assumptionCol}>
                      <div className={cStyles.fieldRowHeader}>
                        <label htmlFor={investSwitchId} className={cStyles.fieldLabel}>Invertir el dinero hoy</label>
                        <Switch
                          id={investSwitchId}
                          size="sm"
                          checked={formData.hasCapitalToInvest}
                          onChange={(checked) => handleChange('hasCapitalToInvest', checked)}
                          aria-label="Invertir el dinero hoy"
                        />
                      </div>

                      {formData.hasCapitalToInvest ? (
                        <div className={cStyles.assumptionCol}>
                          <div className={`${cStyles.compositeInputWrap} ${cStyles.compositeInputWrapCompact}`}>
                            <input
                              id="conv_tna_billetera"
                              type="number"
                              aria-label="Tasa por año de tu cuenta (%)"
                              step="any"
                              min="0.1"
                              max="3000"
                              placeholder="Ej: 38"
                              value={formData.investmentTna}
                              onChange={(e) => handleChange('investmentTna', e.target.value)}
                              className={cStyles.compositeInput}
                              inputMode="decimal"
                            />
                            <span className={cStyles.compositeSuffix}>% por año</span>
                          </div>
                          <span className={cStyles.fieldHint}>
                            Rendimiento de billetera remunerada o fondo.
                          </span>
                        </div>
                      ) : (
                        <span className={cStyles.fieldHint}>
                          Si dejás la plata invertida mientras pagás las cuotas.
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className={cStyles.usdNotice}>
                    En dólares no hay inflación que achique las cuotas.
                  </div>
                )}
              </>
            ) : (
              /* Si el cálculo ya fue realizado: ALTERNANCIA ENTRE RESULTADO Y GRÁFICO */
              <StepTransition
                stepKey={step3View}
                direction={slideDirection}
                className={styles.viewContainer}
              >
                {step3View === 'resultado' ? (
                  /* ── VISTA A: RESULTADO DEL ANÁLISIS ── */
                  <div className={cStyles.resultStack}>
                    {verdictConfig && (
                      <div className={cStyles.verdictCard}>
                        <div className={cStyles.verdictHeader}>
                          <h3 className={`${cStyles.verdictTitle} ${verdictConfig.amountColor}`}>
                            {verdictConfig.title}
                          </h3>
                          <div className={cStyles.verdictIcon}>
                            {React.createElement(verdictConfig.icon, { size: 22 })}
                          </div>
                        </div>

                        {verdictConfig.line2 && (
                          <p className={cStyles.verdictLead}>{verdictConfig.line2}</p>
                        )}
                        {verdictConfig.line3 && (
                          <p className={cStyles.verdictBody}>{verdictConfig.line3}</p>
                        )}
                        {resultado?.linea_billetera && (
                          <p className={cStyles.verdictBody}>{resultado.linea_billetera}</p>
                        )}
                        {resultado?.linea_cotizacion && (
                          <p className={cStyles.verdictMuted}>{resultado.linea_cotizacion}</p>
                        )}
                      </div>
                    )}

                    {/* 3 Tarjetas Métricas Esenciales */}
                    <div className={cStyles.metricsRow}>
                      <div className={cStyles.metricTile}>
                        <span className={cStyles.metricLabel}>Precio de contado</span>
                        <span className={cStyles.metricAmount}>
                          {contadoDisplay ? contadoDisplay.monto : formatMonto(resultado.precio_contado, monedaContadoActual)}
                        </span>
                        <span className={cStyles.metricSub}>
                          {contadoDisplay ? contadoDisplay.subtitulo : 'Un pago hoy'}
                        </span>
                      </div>

                      <div className={cStyles.metricTile}>
                        <span className={cStyles.metricLabel}>En plata de hoy</span>
                        <span className={cStyles.metricAmount}>
                          {formatMonto(resultado.costo_real_cuotas, monedaResultado)}
                        </span>
                        <span className={cStyles.metricSub}>
                          {monedaResultado === 'USD' ? 'En dólares' : 'Con la inflación elegida'}
                        </span>
                      </div>

                      <div className={cStyles.metricTile}>
                        <span className={cStyles.metricLabel}>
                          {isCuotas ? 'Te ahorrás' : isContado ? 'Pagás de más' : 'Diferencia'}
                        </span>
                        <span
                          className={`${cStyles.metricAmount} ${
                            isCuotas
                              ? cStyles.toneSuccess
                              : isContado
                              ? cStyles.toneWarning
                              : cStyles.toneNeutral
                          }`}
                        >
                          {formatMonto(Math.abs(resultado.ahorro_real), monedaResultado)}
                        </span>
                        <span className={cStyles.metricSub}>
                          {isCuotas
                            ? `${formatPorcentaje(Math.abs(resultado.porcentaje_ahorro))} menos que de contado`
                            : isContado
                            ? `${formatPorcentaje(Math.abs(resultado.porcentaje_ahorro))} más que de contado`
                            : `${formatPorcentaje(Math.abs(resultado.porcentaje_ahorro))} de diferencia`}
                        </span>
                      </div>
                    </div>

                    {/* Botón para acceder al Gráfico */}
                    <div>
                      <button
                        type="button"
                        onClick={() => {
                          setSlideDirection('forward');
                          setStep3View('grafico');
                        }}
                        className={cStyles.chartLinkBtn}
                      >
                        <span>Ver evolución de las cuotas</span>
                        <ArrowRight size={16} className={cStyles.chartLinkIcon} />
                      </button>
                    </div>
                  </div>
                ) : (
                  /* ── VISTA B: GRÁFICO DE EVOLUCIÓN DEDICADO Y DESGLOSE TÉCNICO ── */
                  <div className={cStyles.resultStack}>
                    <div className={cStyles.chartViewHeader}>
                      <button
                        type="button"
                        onClick={() => {
                          setSlideDirection('backward');
                          setStep3View('resultado');
                        }}
                        className={cStyles.backToResultBtn}
                      >
                        <ArrowLeft size={14} />
                        <span>Volver al resultado</span>
                      </button>
                      <span className={cStyles.chartViewTag}>
                        Evolución del poder adquisitivo
                      </span>
                    </div>

                    <div className={cStyles.chartPanel}>
                      <DetalleCuotasChart
                        detallePorMes={resultado.detalle_por_mes}
                        resultado={resultado.resultado}
                      />
                    </div>

                    <div className={cStyles.explainPanel}>
                      <ExplicacionCalculo />
                    </div>
                  </div>
                )}
              </StepTransition>
            )}
          </div>
        )}
        </StepTransition>
      </div>

      {/* ── BARRA INFERIOR DE ACCIONES ── */}
      <div className={cStyles.footerBar}>
        <div>
          {currentStep === 2 && (
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<ArrowLeft size={14} />}
              onClick={() => setCurrentStep(1)}
            >
              Volver a contado
            </Button>
          )}

          {currentStep === 3 && !resultado && (
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<ArrowLeft size={14} />}
              onClick={() => setCurrentStep(2)}
            >
              Volver a financiación
            </Button>
          )}

          {currentStep === 3 && resultado && (
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<ArrowLeft size={14} />}
              onClick={() => {
                setStep3View('resultado');
                setCurrentStep(2);
              }}
            >
              Modificar condiciones
            </Button>
          )}
        </div>

        <div>
          {currentStep === 1 && (
            <Button
              variant="primary"
              size="md"
              disabled={!canGoToStep2}
              rightIcon={<ArrowRight size={14} />}
              onClick={() => canGoToStep2 && setCurrentStep(2)}
            >
              Continuar con la financiación
            </Button>
          )}

          {currentStep === 2 && (
            <Button
              variant="primary"
              size="md"
              disabled={!canGoToStep3}
              rightIcon={<ArrowRight size={14} />}
              onClick={() => canGoToStep3 && setCurrentStep(3)}
            >
              Continuar al análisis
            </Button>
          )}

          {currentStep === 3 && !resultado && (
            <Button
              variant="primary"
              size="md"
              disabled={!canCalculate || calculando}
              loading={calculando}
              rightIcon={<ArrowRight size={14} />}
              onClick={onCalcular}
            >
              Analizar alternativas
            </Button>
          )}

          {currentStep === 3 && resultado && (
            <Button
              variant="secondary"
              size="md"
              leftIcon={<RotateCcw size={13} />}
              onClick={() => {
                setStep3View('resultado');
                onReset();
                setCurrentStep(1);
              }}
            >
              Nueva simulación
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ConvenienciaForm;
