import React from 'react'

const CHART_BAR_SHADOW_FILTER = {
  x: '-30%',
  y: '-20%',
  width: '160%',
  height: '150%',
  dx: 0,
  dy: 4,
  stdDeviation: 4,
  floodColorVar: 'var(--svg-shadow-color)',
  floodOpacityVar: 'var(--svg-shadow-opacity)',
} as const

export interface ChartBarShadowFilterProps {
  /** Identificador SVG único generado con useId() */
  id: string
}

/**
 * Filtro SVG canónico para la elevación de barras activas en gráficos.
 * Consume exclusivamente tokens de src/styles/elevation.css (--svg-shadow-color
 * y --svg-shadow-opacity), con paridad automática entre Modo Claro y Tinta Nocturna y Plata.
 */
export const ChartBarShadowFilter: React.FC<ChartBarShadowFilterProps> = ({ id }) => (
  <filter
    id={id}
    x={CHART_BAR_SHADOW_FILTER.x}
    y={CHART_BAR_SHADOW_FILTER.y}
    width={CHART_BAR_SHADOW_FILTER.width}
    height={CHART_BAR_SHADOW_FILTER.height}
  >
    <feDropShadow
      dx={CHART_BAR_SHADOW_FILTER.dx}
      dy={CHART_BAR_SHADOW_FILTER.dy}
      stdDeviation={CHART_BAR_SHADOW_FILTER.stdDeviation}
      style={{
        floodColor: CHART_BAR_SHADOW_FILTER.floodColorVar,
        floodOpacity: CHART_BAR_SHADOW_FILTER.floodOpacityVar,
      }}
    />
  </filter>
)

export default ChartBarShadowFilter
