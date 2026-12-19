import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import type { DetalleCuota } from '@/types/tools';
import {
  CHART_ANIMATION_DURATION,
  CHART_ANIMATION_EASING,
  usePrefersReducedMotion,
} from '@/utils/chartMotion';
import styles from './ToolsComponents.module.css';

interface TooltipPayloadItem {
  value: number;
  payload: { mes: string; 'Cuota que pagás': number; 'Valor Real': number };
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  formatValue: (v: number) => string;
  resultado: 'conviene_cuotas' | 'conviene_contado' | 'indiferente';
}

const CustomTooltip: React.FC<CustomTooltipProps> = ({ active, payload, formatValue, resultado }) => {
  if (!active || !payload || payload.length < 2) return null;

  const nominal = payload[0].value;
  const real = payload[1].value;
  const diff = Math.abs(nominal - real);

  const realColor =
    resultado === 'conviene_cuotas'
      ? 'var(--success)'
      : resultado === 'conviene_contado'
      ? 'var(--error)'
      : 'var(--text-3)';

  return (
    <div className={styles.chartTooltip}>
      <p className={styles.tooltipLabel}>{payload[0].payload.mes}</p>
      <div className={styles.tooltipRows}>
        <div className={styles.tooltipRow}>
          <span className={styles.tooltipKey}>Cuota que pagás:</span>
          <strong className={styles.tooltipVal}>{formatValue(nominal)}</strong>
        </div>
        <div className={styles.tooltipRow}>
          <span className={styles.tooltipKey}>Valor real ajustado:</span>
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
  resultado: 'conviene_cuotas' | 'conviene_contado' | 'indiferente';
}

export const DetalleCuotasChart: React.FC<DetalleCuotasChartProps> = ({
  detallePorMes,
  resultado,
}) => {
  const prefersReducedMotion = usePrefersReducedMotion();
  const formatValue = (value: number) =>
    new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);

  const realBarColor =
    resultado === 'conviene_cuotas'
      ? 'var(--success)'
      : resultado === 'conviene_contado'
      ? 'var(--error)'
      : 'var(--text-3)';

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
            <Legend iconSize={9} iconType="circle" wrapperStyle={{ fontSize: 11, paddingTop: 12, color: 'var(--text-2)' }} />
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
              fill={realBarColor}
              radius={[4, 4, 0, 0]}
              isAnimationActive={!prefersReducedMotion}
              animationDuration={CHART_ANIMATION_DURATION}
              animationEasing={CHART_ANIMATION_EASING}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default DetalleCuotasChart;
