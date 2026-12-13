import React from 'react';
import { Calendar, Coins } from '@/components/ui/icons';
import { Button, MontoInput, TextoConAyuda } from '@/components/ui';
import SegmentedControl from '@/components/ui/SegmentedControl';
import { MAX_MONTO_INTEGRIDAD } from '@/lib/constants/limits';
import { useAuth } from '@/hooks/useAuth';
import { getUsaDolaresContexto } from '@/services/toolsService';
import {
  OPCIONES_MODO_PAGO,
  etiquetaMonto,
  mostrarSelectorMoneda,
  descripcionImporteMoneda,
} from '@/utils/permitirse';
import { TEXTO_AYUDA_PERMITIRSE } from './permitirseAyuda';
import canAffordStyles from './CanAffordForm.module.css';
import styles from './ToolsComponents.module.css';

const QUICK_CUOTAS = [3, 6, 12, 18, 24, 36];

const MODO_CONFIG = {
  contado: { label: 'De contado', icon: <Coins size={15} /> },
  cuotas: { label: 'En cuotas', icon: <Calendar size={15} /> },
} as const;

const MODO_OPTIONS = OPCIONES_MODO_PAGO.map((modo) => ({
  value: modo,
  label: MODO_CONFIG[modo].label,
  icon: MODO_CONFIG[modo].icon,
}));

const MONEDA_OPTIONS: { value: 'ARS' | 'USD'; label: string }[] = [
  { value: 'ARS', label: 'Pesos' },
  { value: 'USD', label: 'Dólares' },
];

interface CanAffordFormProps {
  formData: {
    precio_total: number | null;
    modo: 'contado' | 'cuotas';
    cantidad_cuotas: number | null;
    moneda?: 'ARS' | 'USD';
  };
  setFormData: React.Dispatch<React.SetStateAction<{
    precio_total: number | null;
    modo: 'contado' | 'cuotas';
    cantidad_cuotas: number | null;
    moneda?: 'ARS' | 'USD';
  }>>;
  calculando: boolean;
  calcular: () => void;
  tieneInteres: boolean;
  setTieneInteres: (val: boolean) => void;
  tna: string;
  setTna: (val: string) => void;
}

export const CanAffordForm: React.FC<CanAffordFormProps> = ({
  formData,
  setFormData,
  calculando,
  calcular,
  tieneInteres,
  setTieneInteres,
  tna,
  setTna,
}) => {
  const { usuario } = useAuth();
  const monedaLabelId = 'can-afford-moneda-label';
  const modoLabelId = 'can-afford-modo-label';
  const interesLabelId = 'can-afford-interes-label';
  const monedaDefault: 'ARS' | 'USD' = usuario?.moneda_principal === 'USD' ? 'USD' : 'ARS';
  const monedaActual: 'ARS' | 'USD' = formData.moneda ?? monedaDefault;
  const verSelectorMoneda = mostrarSelectorMoneda(
    getUsaDolaresContexto(),
    usuario?.moneda_principal,
  );

  const handleChange = (field: string, value: string | number | null) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const isFormInvalid =
    formData.precio_total === null ||
    formData.precio_total <= 0 ||
    formData.precio_total > MAX_MONTO_INTEGRIDAD ||
    (formData.modo === 'cuotas' && (
      formData.cantidad_cuotas === null ||
      isNaN(formData.cantidad_cuotas) ||
      formData.cantidad_cuotas < 2 ||
      formData.cantidad_cuotas > 120
    )) ||
    (formData.modo === 'cuotas' && tieneInteres && (
      !tna || isNaN(parseFloat(tna)) || parseFloat(tna) < 0.1 || parseFloat(tna) > 3000
    ));

  return (
    <div className={styles.card}>
      <div className={`${styles.cardHeader} ${canAffordStyles.cardHeaderCentered}`}>
        <h2 className={styles.cardTitle}>¿Qué estás pensando comprar?</h2>
        <p className={styles.cardSubtitle}>
          <TextoConAyuda
            texto="Analizá si podés permitirte esta compra"
            ayuda={{
              titulo: '¿Me lo puedo permitir?',
              intro: TEXTO_AYUDA_PERMITIRSE,
            }}
          />
        </p>
      </div>

      <div className={styles.formGrid1}>
        {/* ── Bloque principal: Precio & Modo ── */}
        <div className={styles.formCol}>
          {/* Precio con etiqueta dinámica */}
          <div className={styles.formGroup}>
            <label className={styles.label} htmlFor="ca_precio_total">
              {etiquetaMonto(formData.modo)}
            </label>
            <MontoInput
              id="ca_precio_total"
              variant="outlined"
              size="lg"
              placeholder="0"
              value={formData.precio_total}
              onChange={(val) => handleChange('precio_total', val)}
              allowDecimals
            />
            <span className={styles.inputDesc}>
              {descripcionImporteMoneda(monedaActual)}
            </span>
          </div>

          {/* Selector Pesos | Dólares si usa dólares o tiene moneda principal en dólares */}
          {verSelectorMoneda && (
            <div className={styles.formGroup} role="group" aria-labelledby={monedaLabelId}>
              <span id={monedaLabelId} className={styles.label}>Moneda</span>
              <SegmentedControl<'ARS' | 'USD'>
                className={styles.modoPagoSelector}
                options={MONEDA_OPTIONS}
                value={monedaActual}
                onChange={(v) => handleChange('moneda', v)}
                ariaLabel="Moneda"
                fullWidth
                size="lg"
              />
            </div>
          )}

          {/* Modo pago */}
          <div className={styles.formGroup} role="group" aria-labelledby={modoLabelId}>
            <span id={modoLabelId} className={styles.label}>¿Cómo lo vas a pagar?</span>
            <SegmentedControl<'contado' | 'cuotas'>
              className={styles.modoPagoSelector}
              options={MODO_OPTIONS}
              value={formData.modo}
              onChange={(v) => handleChange('modo', v)}
              ariaLabel="¿Cómo lo vas a pagar?"
              fullWidth
              size="lg"
            />
          </div>
        </div>

        {/* ── Columna Derecha: Cuotas e Interés (solo cuando modo es cuotas) ── */}
        {formData.modo === 'cuotas' && (
          <div className={styles.formCol}>
            <>
              {/* Cantidad de cuotas */}
              <div className={`${styles.formGroup} ${styles.animateFadeIn}`}>
                <label className={styles.label} htmlFor="ca_cuotas">¿En cuántas cuotas?</label>

                <div className={styles.chipsRow}>
                  {QUICK_CUOTAS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`${styles.chip} ${formData.cantidad_cuotas === n ? styles.chipActive : ''}`}
                      onClick={() => handleChange('cantidad_cuotas', n)}
                    >
                      {n}x
                    </button>
                  ))}
                </div>

                <input
                  id="ca_cuotas"
                  type="number"
                  placeholder="Ej: 12"
                  value={formData.cantidad_cuotas === null || isNaN(formData.cantidad_cuotas) ? '' : formData.cantidad_cuotas}
                  onChange={(e) => {
                    const val = e.target.value === '' ? null : parseInt(e.target.value, 10);
                    handleChange('cantidad_cuotas', val);
                  }}
                  min="2"
                  max="120"
                  step="1"
                  className={styles.cuotasInput}
                  inputMode="numeric"
                  onWheel={(e) => e.currentTarget.blur()}
                />
                {formData.cantidad_cuotas !== null && !isNaN(formData.cantidad_cuotas) &&
                  (formData.cantidad_cuotas < 2 || formData.cantidad_cuotas > 120) && (
                    <span className={styles.errorText}>Entre 2 y 120 cuotas</span>
                  )}
              </div>

              {/* Interés */}
              <div className={`${styles.formGroup} ${styles.animateFadeIn}`} role="group" aria-labelledby={interesLabelId}>
                <span id={interesLabelId} className={styles.label}>¿Las cuotas tienen interés?</span>
                <SegmentedControl<'sin' | 'con'>
                  className={styles.interesSelector}
                  options={[
                    { value: 'sin', label: 'Sin interés' },
                    { value: 'con', label: 'Con interés' },
                  ]}
                  value={tieneInteres ? 'con' : 'sin'}
                  onChange={(v) => setTieneInteres(v === 'con')}
                  ariaLabel="¿Las cuotas tienen interés?"
                  fullWidth
                  size="lg"
                />
              </div>

              {/* TNA */}
              {tieneInteres && (
                <div className={`${styles.formGroup} ${styles.animateFadeIn}`}>
                  <label className={styles.label} htmlFor="ca_tna">Tasa anual</label>
                  <div className={styles.tnaWrapper}>
                    <input
                      id="ca_tna"
                      type="number"
                      step="0.1"
                      min="0.1"
                      max="3000"
                      placeholder="Ej: 120"
                      value={tna}
                      onChange={(e) => setTna(e.target.value)}
                      className={styles.tnaInput}
                      inputMode="decimal"
                      onWheel={(e) => e.currentTarget.blur()}
                    />
                    <span className={styles.tnaUnit}>%</span>
                  </div>
                  {tna !== '' && (isNaN(parseFloat(tna)) || parseFloat(tna) < 0.1 || parseFloat(tna) > 3000) && (
                    <span className={styles.errorText}>La tasa tiene que estar entre 0,1% y 3.000%</span>
                  )}
                  <span className={styles.inputDesc}>
                    Figura en el sitio del comercio. Ej: 120% anual.
                  </span>
                </div>
              )}
            </>
          </div>
        )}
      </div>

      <Button
        variant="primary"
        fullWidth
        loading={calculando}
        disabled={isFormInvalid}
        onClick={calcular}
        type="button"
      >
        Analizar compra
      </Button>
    </div>
  );
};

export default CanAffordForm;
