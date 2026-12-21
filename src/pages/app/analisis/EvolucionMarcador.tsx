import type { ReactElement } from 'react'
import type { SerieEvolucionPersonalizada } from '@/services/analisis.service'
import { obtenerEstiloSerieDaltonismo, type FormaMarcadorSerie } from '@/styles/chartPalette'

interface DotSerieSvgProps {
  cx?: number
  cy?: number
  index?: number
  payload?: { sin_datos?: boolean }
  color: string
  forma: FormaMarcadorSerie
  radio?: number
}

/**
 * Renderiza un marcador SVG geométrico (círculo, cuadrado, diamante o triángulo)
 * para diferenciar series de líneas independientemente del color (WCAG 1.4.1).
 */
function renderFormaMarcadorSvg(
  cx: number,
  cy: number,
  forma: FormaMarcadorSerie,
  color: string,
  radio = 4
): ReactElement {
  const stroke = 'var(--surface)'
  switch (forma) {
    case 'square': {
      const lado = radio * 1.85
      return (
        <rect
          x={cx - lado / 2}
          y={cy - lado / 2}
          width={lado}
          height={lado}
          rx={1}
          fill={color}
          stroke={stroke}
          strokeWidth={1.2}
        />
      )
    }
    case 'diamond': {
      const r = radio * 1.25
      const pts = `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`
      return (
        <polygon
          points={pts}
          fill={color}
          stroke={stroke}
          strokeWidth={1.2}
        />
      )
    }
    case 'triangle': {
      const r = radio * 1.25
      const pts = `${cx},${cy - r} ${cx + r},${cy + r * 0.85} ${cx - r},${cy + r * 0.85}`
      return (
        <polygon
          points={pts}
          fill={color}
          stroke={stroke}
          strokeWidth={1.2}
        />
      )
    }
    case 'circle':
    default:
      return (
        <circle
          cx={cx}
          cy={cy}
          r={radio}
          fill={color}
          stroke={stroke}
          strokeWidth={1.2}
        />
      )
  }
}

/**
 * Componente de marcador de punto para Recharts `<Line>` con `overflow="visible"`.
 */
export function DotSerieSvg({
  cx,
  cy,
  payload,
  color,
  forma,
  radio = 4,
}: DotSerieSvgProps) {
  if (cx === undefined || cy === undefined || payload?.sin_datos) {
    return <g />
  }
  return (
    <g overflow="visible">
      {renderFormaMarcadorSvg(cx, cy, forma, color, radio)}
    </g>
  )
}

interface SerieIndicadorSvgProps {
  color: string
  modo: 'linea' | 'barra'
  forma?: FormaMarcadorSerie
  strokeDasharray?: string
  trama?: 'solido' | 'diagonal' | 'puntos' | 'diagonal-inversa'
}

/**
 * Muestra visual accesible para leyendas y tooltips que replica el trazo,
 * la forma de marcador o la trama de barra del gráfico.
 */
export function SerieIndicadorSvg({
  color,
  modo,
  forma = 'circle',
  strokeDasharray,
  trama = 'solido',
}: SerieIndicadorSvgProps) {
  if (modo === 'linea') {
    return (
      <svg
        width="22"
        height="12"
        viewBox="0 0 22 12"
        overflow="visible"
        aria-hidden="true"
        style={{ flexShrink: 0 }}
      >
        <line
          x1="1"
          y1="6"
          x2="21"
          y2="6"
          stroke={color}
          strokeWidth="2.2"
          strokeDasharray={strokeDasharray}
          strokeLinecap="round"
        />
        {renderFormaMarcadorSvg(11, 6, forma, color, 3.2)}
      </svg>
    )
  }

  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      overflow="visible"
      aria-hidden="true"
      style={{ flexShrink: 0, borderRadius: 3 }}
    >
      <rect x="0.5" y="0.5" width="11" height="11" rx="2.5" fill={color} />
      {trama === 'diagonal' && (
        <g stroke="var(--surface)" strokeWidth="1.4" strokeOpacity="0.65">
          <line x1="-1" y1="5" x2="5" y2="-1" />
          <line x1="0" y1="12" x2="12" y2="0" />
          <line x1="7" y1="13" x2="13" y2="7" />
        </g>
      )}
      {trama === 'diagonal-inversa' && (
        <g stroke="var(--surface)" strokeWidth="1.4" strokeOpacity="0.65">
          <line x1="7" y1="-1" x2="13" y2="5" />
          <line x1="0" y1="0" x2="12" y2="12" />
          <line x1="-1" y1="7" x2="5" y2="13" />
        </g>
      )}
      {trama === 'puntos' && (
        <g fill="var(--surface)" fillOpacity="0.7">
          <circle cx="4" cy="4" r="1.2" />
          <circle cx="8" cy="4" r="1.2" />
          <circle cx="4" cy="8" r="1.2" />
          <circle cx="8" cy="8" r="1.2" />
        </g>
      )}
    </svg>
  )
}

interface EvolucionPatronesDefsProps {
  chartUid: string
  gastosPatternId: string
  expenseColor: string
  esModoPersonalizado: boolean
  visibleSeries: SerieEvolucionPersonalizada[]
}

/**
 * Definiciones SVG `<defs><pattern>` con IDs únicos por instancia (`useId()`)
 * para diferenciar barras de gastos y series personalizadas sin depender solo del color.
 */
export function EvolucionPatronesDefs({
  chartUid,
  gastosPatternId,
  expenseColor,
  esModoPersonalizado,
  visibleSeries,
}: EvolucionPatronesDefsProps) {
  return (
    <defs>
      <pattern
        id={gastosPatternId}
        width="6"
        height="6"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(45)"
      >
        <rect width="6" height="6" fill={expenseColor} />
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
      {esModoPersonalizado &&
        visibleSeries.map((s, idx) => {
          const estilo = obtenerEstiloSerieDaltonismo(idx)
          if (estilo.patronBarra === 'solido') return null
          const patId = `evo-custom-${chartUid}-${idx}`
          if (estilo.patronBarra === 'puntos') {
            return (
              <pattern
                key={patId}
                id={patId}
                width="6"
                height="6"
                patternUnits="userSpaceOnUse"
              >
                <rect width="6" height="6" fill={s.color} />
                <circle cx="3" cy="3" r="1.2" fill="var(--surface)" fillOpacity="0.55" />
              </pattern>
            )
          }
          return (
            <pattern
              key={patId}
              id={patId}
              width="6"
              height="6"
              patternUnits="userSpaceOnUse"
              patternTransform={estilo.patronBarra === 'diagonal-inversa' ? 'rotate(-45)' : 'rotate(45)'}
            >
              <rect width="6" height="6" fill={s.color} />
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
          )
        })}
    </defs>
  )
}
