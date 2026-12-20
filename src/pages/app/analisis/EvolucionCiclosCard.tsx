import { useState, useMemo, useId } from 'react'
import {
  ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ReferenceLine, Cell,
} from 'recharts'
import { TrendingUp, Activity, Sparkles } from '@/components/ui/icons'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { Button, Collapsible, CollapseToggle, EmptyState, MontoFit } from '@/components/ui'
import type {
  AnalisisCicloPunto,
  AnalisisPesosDeHoy,
  SerieEvolucionPersonalizada,
} from '@/services/analisis.service'
import { conSigno, formatMonto, formatPorcentaje, formatMontoCorto } from '@/utils/format'
import {
  CHART_ANIMATION_DURATION,
  CHART_ANIMATION_EASING,
  usePrefersReducedMotion,
} from '@/utils/chartMotion'
import { obtenerEstiloSerieDaltonismo, type FormaMarcadorSerie } from '@/styles/chartPalette'
import { useViewport } from '@/hooks/useViewport'
import ChartLoadingState from './ChartLoadingState'
import EvolucionLeyenda from './EvolucionLeyenda'
import { DotSerieSvg, EvolucionPatronesDefs, SerieIndicadorSvg } from './EvolucionMarcador'
import EvolucionTooltip from './EvolucionTooltip'
import SelectorMontos from './SelectorMontos'
import selectorStyles from './SelectorMontos.module.css'
import styles from './EvolucionCiclosCard.module.css'

interface EvolucionChartItem extends AnalisisCicloPunto {
  __sum_serie: number | null
  [key: string]: unknown
}

interface EvolucionCiclosCardProps {
  serie: AnalisisCicloPunto[]
  monedaVisual: 'ARS' | 'USD'
  promedioHistoricoGastos: number | null
  modoGrafico?: 'combinado' | 'barras' | 'lineas'
  onModoGraficoChange?: (m: 'combinado' | 'barras' | 'lineas') => void
  modoBarrasCustomExterno?: 'separadas' | 'apiladas'
  onModoBarrasCustomChange?: (m: 'separadas' | 'apiladas') => void
  seriesPersonalizadas?: SerieEvolucionPersonalizada[]
  loading?: boolean
  onOpenEditorSeries?: () => void
  onResetSeries?: () => void
  ocultarControlesHeader?: boolean
  collapsible?: boolean
  pesosDeHoy?: boolean
  onPesosDeHoyChange?: (valor: boolean) => void
  pesosDeHoyInfo?: AnalisisPesosDeHoy
}

/**
 * C-4: Eje Y: si hay valores negativos, el piso es el valor más bajo redondeado hacia
 * abajo a una marca redonda que no pase de 1,5 veces ese valor.
 */
function calcularPisoNegativo(minVal: number): number {
  if (minVal >= 0) return 0
  const abs = Math.abs(minVal)
  const step = Math.pow(10, Math.floor(Math.log10(abs)))
  const subStep = abs / (step / 2) <= 10 ? step / 2 : step
  const rounded = Math.ceil(abs / subStep) * subStep
  return rounded <= 1.5 * abs ? -rounded : -abs
}

export default function EvolucionCiclosCard({
  serie,
  monedaVisual,
  promedioHistoricoGastos,
  modoGrafico = 'combinado',
  onModoGraficoChange,
  modoBarrasCustomExterno,
  onModoBarrasCustomChange,
  seriesPersonalizadas = [],
  loading = false,
  onOpenEditorSeries,
  onResetSeries,
  ocultarControlesHeader = false,
  collapsible = false,
  pesosDeHoy = false,
  onPesosDeHoyChange,
  pesosDeHoyInfo,
}: EvolucionCiclosCardProps) {
  const { esCelular } = useViewport()
  const rawUid = useId()
  const chartUid = rawUid.replace(/:/g, '')
  const gastosPatternId = `evo-gastos-${chartUid}`
  const esModoPersonalizado = seriesPersonalizadas.length > 0

  const [hiddenKeys, setHiddenKeys] = useState<string[]>([])
  const [isExpanded, setIsExpanded] = useState(true)
  const [modoBarrasCustomInterno, setModoBarrasCustomInterno] = useState<'separadas' | 'apiladas'>('separadas')
  const modoBarrasCustom = modoBarrasCustomExterno ?? modoBarrasCustomInterno
  const setModoBarrasCustom = (m: 'separadas' | 'apiladas') => {
    setModoBarrasCustomInterno(m)
    onModoBarrasCustomChange?.(m)
  }

  const visibleSeries = useMemo(() => {
    const filtered = seriesPersonalizadas.filter((s) => !hiddenKeys.includes(s.key))
    return filtered.length > 0 ? filtered : seriesPersonalizadas
  }, [seriesPersonalizadas, hiddenKeys])

  const sharedParentName = useMemo(() => {
    if (seriesPersonalizadas.length < 2) return null
    const firstParent = seriesPersonalizadas[0]?.categoriaPadreNombre
    if (!firstParent) return null
    const allSame = seriesPersonalizadas.every((s) => s.categoriaPadreNombre === firstParent)
    return allSame ? firstParent : null
  }, [seriesPersonalizadas])

  const toggleSerieVisibility = (key: string) => {
    setHiddenKeys((prev) => {
      if (prev.includes(key)) {
        return prev.filter((k) => k !== key)
      }
      if (seriesPersonalizadas.length - prev.length <= 1) {
        return prev
      }
      return [...prev, key]
    })
  }

  // C-5: Puntos sin datos tienen valores null para no unir líneas ni dibujar barras
  const chartData = useMemo<EvolucionChartItem[]>(() => {
    if (!esModoPersonalizado) {
      return serie.map((p): EvolucionChartItem => {
        if (p.sin_datos) {
          return { ...p, ingresos: null, gastos: 0, balance: null, __sum_serie: null }
        }
        return { ...p, __sum_serie: 0 }
      })
    }
    return serie.map((punto, idx): EvolucionChartItem => {
      if (punto.sin_datos) {
        const extraNull: Record<string, number | null> = {}
        for (const s of seriesPersonalizadas) {
          extraNull[s.key] = null
          extraNull[`__prev_${s.key}`] = 0
        }
        return {
          ...punto,
          ...extraNull,
          __sum_serie: null,
          ingresos: null,
          gastos: 0,
          balance: null,
        }
      }
      const prevPunto = idx > 0 ? serie[idx - 1] : null
      const extra: Record<string, number> = {}
      let sumVisible = 0

      for (const s of seriesPersonalizadas) {
        const currVal =
          s.tipo === 'categoria'
            ? (punto.por_categoria?.[s.id] ?? 0)
            : (punto.por_subcategoria?.[s.id] ?? 0)
        const prevVal = prevPunto
          ? s.tipo === 'categoria'
            ? (prevPunto.por_categoria?.[s.id] ?? 0)
            : (prevPunto.por_subcategoria?.[s.id] ?? 0)
          : 0

        extra[s.key] = currVal
        extra[`__prev_${s.key}`] = prevVal

        if (!hiddenKeys.includes(s.key)) {
          sumVisible += currVal
        }
      }

      return { ...punto, ...extra, __sum_serie: sumVisible }
    })
  }, [serie, esModoPersonalizado, seriesPersonalizadas, hiddenKeys])

  // C-5: El promedio de las series elegidas usa solo ciclos terminados con datos
  const avgCustomSeries = useMemo(() => {
    if (!esModoPersonalizado || chartData.length === 0) return 0
    const terminadosConDatos = chartData.filter((row) => !row.sin_datos && !row.es_actual)
    if (terminadosConDatos.length === 0) return 0
    let acc = 0
    for (const row of terminadosConDatos) {
      acc += Number(row.__sum_serie ?? 0)
    }
    return acc / terminadosConDatos.length
  }, [esModoPersonalizado, chartData])

  // C-4: Dominio Y con piso redondeado para valores negativos
  const { minY } = useMemo(() => {
    let min = 0
    for (const row of chartData) {
      if (row.sin_datos) continue
      if (esModoPersonalizado) {
        const sum = Number(row.__sum_serie ?? 0)
        if (sum < min) min = sum
        for (const s of visibleSeries) {
          const v = Number(row[s.key] ?? 0)
          if (v < min) min = v
        }
      } else {
        const bal = Number(row.balance ?? 0)
        if (bal < min) min = bal
      }
    }
    return { minY: min < 0 ? calcularPisoNegativo(min) : 0 }
  }, [chartData, esModoPersonalizado, visibleSeries])

  // Solo remonta cuando cambia la estructura incompatible de series (modo personalizado/gráfico/stack)
  const chartStructureKey = `${esModoPersonalizado ? 'custom' : 'default'}-${modoGrafico}-${modoBarrasCustom}`
  const prefersReducedMotion = usePrefersReducedMotion()

  const gridStroke = 'var(--chart-grid)'
  const axisColor = 'var(--chart-axis)'
  const incomeColor = 'var(--chart-income)'
  const expenseColor = 'var(--chart-expense)'
  const balanceLineColor = 'var(--chart-balance)'
  const avgLineColor = 'var(--chart-avg)'

  const renderDot = (color: string, forma: FormaMarcadorSerie, radio = 4) =>
    (props: { cx?: number; cy?: number; index?: number; payload?: { sin_datos?: boolean } }) => (
      <DotSerieSvg
        key={`dot-${forma}-${props.index ?? 0}`}
        cx={props.cx}
        cy={props.cy}
        payload={props.payload}
        color={color}
        forma={forma}
        radio={radio}
      />
    )

  return (
    <section className={styles.card} aria-label="Evolución por ciclos">
      <header className={styles.header}>
        <div className={styles.headerTopRow}>
          <div className={styles.titleGroup}>
            <div className={styles.titleRow}>
              <div className={styles.titleLine}>
                <TrendingUp size={18} className={styles.titleIcon} aria-hidden="true" />
                <h2 className={styles.title}>
                  {esModoPersonalizado
                    ? `Evolución Personalizada (${visibleSeries.length} de ${seriesPersonalizadas.length})`
                    : 'Evolución por Ciclos'}
                </h2>
                {sharedParentName && (
                  <span className={styles.parentCategoryBadge}>{sharedParentName}</span>
                )}
              </div>
              {collapsible && esCelular && (
                <CollapseToggle
                  expanded={isExpanded}
                  onToggle={() => setIsExpanded((prev) => !prev)}
                  ariaLabel={isExpanded ? 'Ocultar evolución por ciclos' : 'Mostrar evolución por ciclos'}
                />
              )}
            </div>
            <p className={styles.subtitle}>
              {esModoPersonalizado ? (
                <MontoFit
                  completo={`Promedio selección: ${formatMonto(avgCustomSeries, monedaVisual)}/ciclo`}
                  corto={`Promedio selección: ${formatMontoCorto(avgCustomSeries, monedaVisual)}/ciclo`}
                />
              ) : promedioHistoricoGastos !== null ? (
                <MontoFit
                  completo={`Promedio de gastos: ${formatMonto(promedioHistoricoGastos, monedaVisual)}`}
                  corto={`Promedio de gastos: ${formatMontoCorto(promedioHistoricoGastos, monedaVisual)}`}
                />
              ) : null}
            </p>
          </div>

          {(!ocultarControlesHeader || (collapsible && !esCelular)) && (
            <div className={styles.headerControls}>
              {!ocultarControlesHeader && (
                <>
                  {!esModoPersonalizado && onModoGraficoChange && (
                    <SegmentedControl<'combinado' | 'barras' | 'lineas'>
                      options={[{ value: 'combinado', label: 'Combinado' }, { value: 'barras', label: 'Barras' }, { value: 'lineas', label: 'Líneas' }]}
                      value={modoGrafico}
                      onChange={onModoGraficoChange}
                      ariaLabel="Tipo de gráfico de evolución"
                      size="sm"
                    />
                  )}

                  {esModoPersonalizado && modoGrafico !== 'lineas' && seriesPersonalizadas.length > 1 && (
                    <SegmentedControl<'separadas' | 'apiladas'>
                      options={[{ value: 'separadas', label: 'Separadas' }, { value: 'apiladas', label: 'Apiladas' }]}
                      value={modoBarrasCustom}
                      onChange={setModoBarrasCustom}
                      ariaLabel="Disposición de barras"
                      size="sm"
                    />
                  )}

                  {onOpenEditorSeries && (
                    <Button variant="secondary" size="sm" shape="pill" leftIcon={<Sparkles size={14} />} onClick={onOpenEditorSeries}>
                      {esModoPersonalizado ? 'Editar series' : 'Elegir categorías'}
                    </Button>
                  )}

                  {esModoPersonalizado && onResetSeries && (
                    <Button variant="ghost" size="sm" shape="pill" onClick={() => { setHiddenKeys([]); onResetSeries() }}>
                      Ver general
                    </Button>
                  )}
                </>
              )}

              {collapsible && !esCelular && (
                <CollapseToggle
                  expanded={isExpanded}
                  onToggle={() => setIsExpanded((prev) => !prev)}
                  ariaLabel={isExpanded ? 'Ocultar evolución por ciclos' : 'Mostrar evolución por ciclos'}
                />
              )}
            </div>
          )}
        </div>
      </header>

      <Collapsible open={isExpanded}>
        <>
          {!ocultarControlesHeader && onPesosDeHoyChange ? (
            <SelectorMontos
              pesosDeHoy={pesosDeHoy}
              onChange={onPesosDeHoyChange}
              disponible={pesosDeHoyInfo?.disponible}
              aplicado={pesosDeHoyInfo?.aplicado}
              texto={pesosDeHoyInfo?.texto}
              labelTalCual="Tal cual"
              labelPesosHoy="En pesos de hoy"
            />
          ) : pesosDeHoyInfo?.aplicado && pesosDeHoyInfo?.texto ? (
            <p className={selectorStyles.nota}>{pesosDeHoyInfo.texto}</p>
          ) : null}

          {serie.length === 0 && loading ? (
        <ChartLoadingState
          label="Cargando evolución"
          sublabel="Procesando ciclos y movimientos..."
        />
      ) : serie.length === 0 ? (
        <EmptyState
          variant="compact"
          icon={Activity}
          title="Sin datos para mostrar"
          description="No hay datos registrados para los filtros seleccionados."
          actionLabel={esModoPersonalizado && onResetSeries ? 'Ver general' : undefined}
          onActionClick={esModoPersonalizado && onResetSeries ? () => { setHiddenKeys([]); onResetSeries() } : undefined}
        />
      ) : (
        <div className={styles.chartContainer}>
          {loading && (
            <ChartLoadingState
              overlay
              label="Actualizando evolución"
              sublabel="Recalculando ciclos del período..."
            />
          )}
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              key={chartStructureKey}
              data={chartData}
              margin={{ top: 8, right: 8, left: 0, bottom: 4 }}
              barGap={modoBarrasCustom === 'apiladas' ? 0 : 4}
              barCategoryGap="20%"
            >
              <EvolucionPatronesDefs
                chartUid={chartUid}
                gastosPatternId={gastosPatternId}
                expenseColor={expenseColor}
                esModoPersonalizado={esModoPersonalizado}
                visibleSeries={visibleSeries}
              />
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="etiqueta"
                height={38}
                axisLine={{ stroke: gridStroke }}
                tickLine={false}
                tick={({ x, y, payload }: { x?: string | number; y?: string | number; payload?: { value?: string | number } }) => {
                  const pto = chartData.find(
                    (p) => p.etiqueta === payload?.value || p.clave === payload?.value
                  )
                  return (
                    <g transform={`translate(${x ?? 0},${y ?? 0})`}>
                      <text x={0} y={0} dy={14} textAnchor="middle" fill={axisColor} fontSize={11} fontWeight={600}>
                        {pto?.etiqueta ?? (payload?.value ? String(payload.value) : '')}
                      </text>
                      {(pto?.sin_datos || pto?.es_actual) && (
                        <text x={0} y={0} dy={26} textAnchor="middle" fill="var(--text-3)" fontSize={11}>
                          {pto?.sin_datos ? 'Sin datos' : 'En curso'}
                        </text>
                      )}
                    </g>
                  )
                }}
              />
              <YAxis
                domain={[minY, 'auto']}
                tickCount={5}
                tickFormatter={(val: number) => formatMontoCorto(val, monedaVisual)}
                tick={{ fill: axisColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={66}
              />
              <Tooltip
                cursor={{
                  fill: 'var(--chart-cursor)',
                  radius: 8,
                }}
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null
                  const row = payload[0].payload as AnalisisCicloPunto & Record<string, number>

                  if (row.sin_datos) {
                    return (
                      <div className={styles.tooltipCard}>
                        <div className={styles.tooltipHeader}>
                          <span className={styles.tooltipTitle}>{row.etiqueta}</span>
                          <span className={styles.tooltipRange}>{row.rango_texto}</span>
                        </div>
                        <p className={styles.tooltipSinDatos}>No hay movimientos en este ciclo.</p>
                      </div>
                    )
                  }

                  return (
                    <div className={styles.tooltipCard}>
                      <div className={styles.tooltipHeader}>
                        <span className={styles.tooltipTitle}>{row.etiqueta}</span>
                        <span className={styles.tooltipRange}>{row.rango_texto}</span>
                      </div>
                      {esModoPersonalizado ? (
                        <EvolucionTooltip
                          row={row}
                          visibleSeries={visibleSeries}
                          sharedParentName={sharedParentName}
                          modoGrafico={modoGrafico}
                          monedaVisual={monedaVisual}
                        />
                      ) : (
                        <>
                          <div className={styles.tooltipRow}>
                            <span className={styles.tooltipLabel}>
                              <SerieIndicadorSvg color={incomeColor} modo={modoGrafico === 'lineas' ? 'linea' : 'barra'} forma="circle" trama="solido" />
                              Ingresos
                            </span>
                            <span className={styles.tooltipValPositive}>
                              {row.ingresos !== null && row.ingresos !== undefined ? conSigno(row.ingresos, monedaVisual) : '—'}
                            </span>
                          </div>
                          <div className={styles.tooltipRow}>
                            <span className={styles.tooltipLabel}>
                              <SerieIndicadorSvg color={expenseColor} modo={modoGrafico === 'lineas' ? 'linea' : 'barra'} forma="square" strokeDasharray="8 4" trama="diagonal" />
                              Gastos
                            </span>
                            <span className={styles.tooltipVal}>
                              {row.gastos > 0 ? `−${formatMonto(row.gastos, monedaVisual)}` : formatMonto(0, monedaVisual)}
                            </span>
                          </div>
                          <div className={styles.tooltipDivider} />
                          <div className={styles.tooltipRow}>
                            <span className={styles.tooltipLabel}>
                              {modoGrafico !== 'barras' && (
                                <SerieIndicadorSvg color={balanceLineColor} modo="linea" forma="diamond" strokeDasharray="6 3 2 3" />
                              )}
                              Te quedó
                            </span>
                            <span
                              className={
                                row.balance === null || row.balance === undefined
                                  ? undefined
                                  : row.balance >= 0
                                    ? styles.tooltipValPositive
                                    : styles.tooltipValNegative
                              }
                            >
                              {row.balance !== null && row.balance !== undefined ? conSigno(row.balance, monedaVisual) : '—'}
                            </span>
                          </div>
                          <div className={styles.tooltipRow}>
                            <span className={styles.tooltipLabel}>Te quedó (%)</span>
                            <span className={styles.tooltipBadge}>
                              {row.tasa_ahorro_pct !== null && row.tasa_ahorro_pct !== undefined ? formatPorcentaje(row.tasa_ahorro_pct) : '—'}
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  )
                }}
              />

              {!esModoPersonalizado && promedioHistoricoGastos !== null && promedioHistoricoGastos > 0 && (
                <ReferenceLine y={promedioHistoricoGastos} stroke={avgLineColor} strokeDasharray="5 5" strokeWidth={1.5} />
              )}
              {esModoPersonalizado && avgCustomSeries > 0 && (
                <ReferenceLine y={avgCustomSeries} stroke={avgLineColor} strokeDasharray="5 5" strokeWidth={1.5} />
              )}

              {esModoPersonalizado ? (
                modoGrafico === 'lineas' ? (
                  visibleSeries.map((s, idx) => {
                    const estilo = obtenerEstiloSerieDaltonismo(idx)
                    return (
                      <Line
                        key={s.key}
                        type="monotone"
                        dataKey={s.key}
                        name={s.nombre}
                        stroke={s.color}
                        strokeWidth={2.5}
                        strokeDasharray={estilo.strokeDasharray}
                        connectNulls={false}
                        dot={renderDot(s.color, estilo.forma, 4)}
                        activeDot={{ r: 6 }}
                        isAnimationActive={!prefersReducedMotion}
                        animationDuration={CHART_ANIMATION_DURATION}
                        animationEasing={CHART_ANIMATION_EASING}
                      />
                    )
                  })
                ) : (
                  <>
                    {visibleSeries.map((s, idx) => {
                      const estilo = obtenerEstiloSerieDaltonismo(idx)
                      const fillBar =
                        estilo.patronBarra === 'solido'
                          ? s.color
                          : `url(#evo-custom-${chartUid}-${idx})`
                      const isTopOfStack =
                        modoBarrasCustom === 'apiladas' && idx === visibleSeries.length - 1
                      const barRadius: [number, number, number, number] =
                        modoBarrasCustom === 'apiladas'
                          ? isTopOfStack
                            ? [6, 6, 0, 0]
                            : [0, 0, 0, 0]
                          : [6, 6, 0, 0]

                      return (
                        <Bar
                          key={s.key}
                          dataKey={s.key}
                          name={s.nombre}
                          stackId={modoBarrasCustom === 'apiladas' ? 'custom-stack' : undefined}
                          fill={fillBar}
                          radius={barRadius}
                          maxBarSize={modoBarrasCustom === 'apiladas' ? 46 : 34}
                          minPointSize={modoBarrasCustom === 'separadas' ? 3 : 0}
                          isAnimationActive={!prefersReducedMotion}
                          animationDuration={CHART_ANIMATION_DURATION}
                          animationEasing={CHART_ANIMATION_EASING}
                        >
                          {chartData.map((entry, index) => (
                            <Cell
                              key={`cell-custom-${s.key}-${index}`}
                              fill={fillBar}
                              opacity={entry.es_actual ? 0.55 : 1}
                            />
                          ))}
                        </Bar>
                      )
                    })}

                    {modoGrafico === 'combinado' &&
                      modoBarrasCustom === 'separadas' &&
                      visibleSeries.length > 1 && (
                        <Line
                          type="monotone"
                          dataKey="__sum_serie"
                          name="Suma selección"
                          stroke={balanceLineColor}
                          strokeWidth={2.2}
                          strokeDasharray="6 3 2 3"
                          connectNulls={false}
                          dot={renderDot(balanceLineColor, 'diamond', 3.5)}
                          activeDot={{ r: 5.5 }}
                          isAnimationActive={!prefersReducedMotion}
                          animationDuration={CHART_ANIMATION_DURATION}
                          animationEasing={CHART_ANIMATION_EASING}
                        />
                      )}
                  </>
                )
              ) : modoGrafico !== 'lineas' ? (
                <>
                  <Bar
                    dataKey="ingresos"
                    name="Ingresos"
                    fill={incomeColor}
                    radius={[6, 6, 0, 0]}
                    maxBarSize={38}
                    isAnimationActive={!prefersReducedMotion}
                    animationDuration={CHART_ANIMATION_DURATION}
                    animationEasing={CHART_ANIMATION_EASING}
                  >
                    {chartData.map((entry, index) => (
                      <Cell
                        key={`cell-ing-${index}`}
                        fill={incomeColor}
                        opacity={entry.es_actual ? 0.55 : 1}
                      />
                    ))}
                  </Bar>
                  <Bar
                    dataKey="gastos"
                    name="Gastos"
                    fill={`url(#${gastosPatternId})`}
                    radius={[6, 6, 0, 0]}
                    maxBarSize={38}
                    isAnimationActive={!prefersReducedMotion}
                    animationDuration={CHART_ANIMATION_DURATION}
                    animationEasing={CHART_ANIMATION_EASING}
                  >
                    {chartData.map((entry, index) => (
                      <Cell
                        key={`cell-gas-${index}`}
                        fill={`url(#${gastosPatternId})`}
                        opacity={entry.es_actual ? 0.55 : 1}
                      />
                    ))}
                  </Bar>
                </>
              ) : (
                <>
                  <Line
                    type="monotone"
                    dataKey="ingresos"
                    name="Ingresos"
                    stroke={incomeColor}
                    strokeWidth={2.4}
                    connectNulls={false}
                    dot={renderDot(incomeColor, 'circle', 4)}
                    isAnimationActive={!prefersReducedMotion}
                    animationDuration={CHART_ANIMATION_DURATION}
                    animationEasing={CHART_ANIMATION_EASING}
                  />
                  <Line
                    type="monotone"
                    dataKey="gastos"
                    name="Gastos"
                    stroke={expenseColor}
                    strokeWidth={2.4}
                    strokeDasharray="8 4"
                    connectNulls={false}
                    dot={renderDot(expenseColor, 'square', 4)}
                    isAnimationActive={!prefersReducedMotion}
                    animationDuration={CHART_ANIMATION_DURATION}
                    animationEasing={CHART_ANIMATION_EASING}
                  />
                </>
              )}
              {!esModoPersonalizado && modoGrafico !== 'barras' && (
                <Line
                  type="monotone"
                  dataKey="balance"
                  name="Balance"
                  stroke={balanceLineColor}
                  strokeWidth={2.4}
                  strokeDasharray="6 3 2 3"
                  connectNulls={false}
                  dot={renderDot(balanceLineColor, 'diamond', 4)}
                  activeDot={{ r: 6 }}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={CHART_ANIMATION_DURATION}
                  animationEasing={CHART_ANIMATION_EASING}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Leyenda centrada al pie del gráfico */}
      <EvolucionLeyenda
        esModoPersonalizado={esModoPersonalizado}
        seriesPersonalizadas={seriesPersonalizadas}
        hiddenKeys={hiddenKeys}
        sharedParentName={sharedParentName}
        onToggleSerieVisibility={toggleSerieVisibility}
        incomeColor={incomeColor}
        expenseColor={expenseColor}
        balanceLineColor={balanceLineColor}
        avgLineColor={avgLineColor}
        modoGrafico={modoGrafico}
        promedioHistoricoGastos={promedioHistoricoGastos}
      />
        </>
      </Collapsible>
    </section>
  )
}
