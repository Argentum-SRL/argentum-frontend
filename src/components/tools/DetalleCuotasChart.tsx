import React, { useId } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { DetalleCuota } from '@/types/tools';
import {
  CHART_ANIMATION_DURATION,
  CHART_ANIMATION_EASING,
  usePrefersReducedMotion,
} from '@/utils/chartMotion';
import styles from './ToolsComponents.module.css';

type ResultadoCuotas = 'conviene_cuotas' | 'conviene_contado' | 'indiferente';

interface TooltipPayloadItem {
  value: number;
  payload: { mes: string; 'Cuota que pagás': number; 'Valor Real': number };
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  formatValue: (v: number) => string;
  resultado: ResultadoCuotas;
}

function etiquetaEstadoValorReal(resultado: ResultadoCuotas): string {
  if (resultado === 'conviene_cuotas') return 'conviene cuotas';
  if (resultado === 'conviene_contado') return 'conviene contado';
  return 'equivalente';
}

function colorValorReal(resultado: ResultadoCuotas): string {
  if (resultado === 'conviene_cuotas') return 'var(--success)';
  if (resultado === 'conviene_contado') return 'var(--error)';
  return 'var(--text-3)';
}

/**
 * Muestra visual de serie para leyenda y tooltip (sólida vs. rayado diagonal),
 * garantizando diferenciación accesible para daltonismo (WCAG 1.4.1).
 */
const MuestraSerieBarra: React.FC<{ color: string; rayado?: boolean }> = ({
  color,
  rayado = false,
}) => (
  <svg
    width="12"
    height="12"
    viewBox="0 0 12 12"
    overflow="visible"
    aria-hidden="true"
    style={{ flexShrink: 0, borderRadius: 3 }}
  >
    <rect x="0.5" y="0.5" width="11" height="11" rx="2.5" fill={color} />
    {rayado && (
      <g stroke="var(--surface)" strokeWidth="1.5" strokeOpacity="0.65">
        <line x1="-1" y1="5" x2="5" y2="-1" />
        <line x1="0" y1="12" x2="12" y2="0" />
        <line x1="7" y1="13" x2="13" y2="7" />
      </g>
    )}
  </svg>
);

const CustomTooltip: React.FC<CustomTooltipProps> = ({ active, payload, formatValue, resultado }) => {
  if (!active || !payload || payload.length < 2) return null;

  const nominal = payload[0].value;
  const real = payload[1].value;
  const diff = Math.abs(nominal - real);
  const realColor = colorValorReal(resultado);
  const estadoTexto = etiquetaEstadoValorReal(resultado);

  return (
    <div className={styles.chartTooltip}>
      <p className={styles.tooltipLabel}>{payload[0].payload.mes}</p>
      <div className={styles.tooltipRows}>
        <div className={styles.tooltipRow}>
          <span className={styles.tooltipKeyWithSwatch}>
            <MuestraSerieBarra color="var(--chart-nominal)" />
            Cuota que pagás:
          </span>
          <strong className={styles.tooltipVal}>{formatValue(nominal)}</strong>
        </div>
        <div className={styles.tooltipRow}>
          <span className={styles.tooltipKeyWithSwatch}>
            <MuestraSerieBarra color={realColor} rayado />
            Valor real ({estadoTexto}):
          </span>
          <strong style={{ color: realColor }}>{formatValue(real)}</strong>
        </div>
        <div className={`${styles.tooltipRow} ${styles.tooltipRowDivider}`}>
          <span className={styles.tooltipKey}>Diferencia:</span>
          <strong className={styles.tooltipVal}>{formatValue(diff)}</strong>
        </div>
      </div>
    </div>
  );
};

interface DetalleCuotasChartProps {
  detallePorMes: DetalleCuota[];
  resultado: ResultadoCuotas;
}

export const DetalleCuotasChart: React.FC<DetalleCuotasChartProps> = ({
  detallePorMes,
  resultado,
}) => {
  const prefersReducedMotion = usePrefersReducedMotion();
  const rawUid = useId();
  const realPatternId = `cuotas-real-pattern-${rawUid.replace(/:/g, '')}`;

  const formatValue = (value: number) =>
    new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);

  const realBarColor = colorValorReal(resultado);
  const realEstadoTexto = etiquetaEstadoValorReal(resultado);
  const nominalBarColor = 'var(--chart-nominal)';

  const chartData = detallePorMes.map((item) => ({
    mes: `Mes ${item.mes}`,
    'Cuota que pagás': item.cuota_nominal,
    'Valor Real': item.cuota_valor_presente,
  }));

  const totalMeses = chartData.length;
  const xAxisInterval =
    totalMeses <= 6
      ? 0
      : totalMeses <= 12
      ? 1
      : totalMeses <= 24
      ? 2
      : Math.ceil(totalMeses / 8);

  return (
    <div className={styles.chartContainer}>
      <h3 className={styles.chartTitle}>¿Cómo pierde valor cada cuota con el tiempo?</h3>
      <p className={styles.chartSubtitle}>
        Cuánto pagás cada mes vs. cuánto vale en plata de hoy.
      </p>

      <div className={styles.chartWrapper}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <pattern
                id={realPatternId}
                width="6"
                height="6"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <rect width="6" height="6" fill={realBarColor} />
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="6"
                  stroke="var(--surface)"
                  strokeWidth="2"
                  strokeOpacity="0.45"
                />
              </pattern>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
            <XAxis
              dataKey="mes"
              interval={xAxisInterval}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11, fill: 'var(--chart-axis)' }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => `$${v.toLocaleString('es-AR')}`}
              tick={{ fontSize: 11, fill: 'var(--chart-axis)' }}
            />
            <Tooltip
              content={<CustomTooltip formatValue={formatValue} resultado={resultado} />}
              cursor={{ fill: 'var(--chart-cursor)' }}
            />
            <Bar
              dataKey="Cuota que pagás"
              fill={nominalBarColor}
              radius={[4, 4, 0, 0]}
              isAnimationActive={!prefersReducedMotion}
              animationDuration={CHART_ANIMATION_DURATION}
              animationEasing={CHART_ANIMATION_EASING}
            />
            <Bar
              dataKey="Valor Real"
              fill={`url(#${realPatternId})`}
              radius={[4, 4, 0, 0]}
              isAnimationActive={!prefersReducedMotion}
              animationDuration={CHART_ANIMATION_DURATION}
              animationEasing={CHART_ANIMATION_EASING}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className={styles.chartLegend} role="list" aria-label="Leyenda del gráfico de cuotas">
        <span className={styles.chartLegendItem} role="listitem">
          <MuestraSerieBarra color={nominalBarColor} />
          <span>Cuota que pagás</span>
        </span>
        <span className={styles.chartLegendItem} role="listitem">
          <MuestraSerieBarra color={realBarColor} rayado />
          <span>Valor real ({realEstadoTexto})</span>
        </span>
      </div>
    </div>
  );
};

export default DetalleCuotasChart;
