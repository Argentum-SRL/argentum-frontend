import { useState, useEffect, useCallback, useId, useRef } from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'
import { Banknote, Calendar, CreditCard, Sparkles } from '@/components/ui/icons'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { Button, Collapsible, CollapseToggle, EmptyState, ErrorState, MontoFit } from '@/components/ui'
import { sileo } from 'sileo'
import { getErrorMessage, isRequestCanceled } from '@/utils/errorMessages'
import analisisService, {
  type MonedaModoAnalisis,
  type ProyeccionCompromisosResponse,
} from '@/services/analisis.service'
import { formatMonto, formatMontoCorto } from '@/utils/format'
import {
  CHART_ANIMATION_DURATION,
  CHART_ANIMATION_EASING,
  usePrefersReducedMotion,
} from '@/utils/chartMotion'
import { useViewport } from '@/hooks/useViewport'
import ChartBarShadowFilter from '@/components/ui/ChartShadowFilter/ChartShadowFilter'
import ChartLoadingState from './ChartLoadingState'
import { origenDelPlan, textoPlanesEnCurso, textoPlanesQueTerminan } from './deudasAnalisis'
import styles from './ProyeccionCuotasCard.module.css'

interface ProyeccionCuotasCardProps {
  monedaModo: MonedaModoAnalisis
  monedaVisual: 'ARS' | 'USD'
  billeteraId?: string
  tarjetaId?: string
  horizonteExterno?: '6' | '12'
  onHorizonteChange?: (h: '6' | '12') => void
  vistaInternaExterna?: 'grafico' | 'planes'
  onVistaInternaChange?: (v: 'grafico' | 'planes') => void
  ocultarControlesHeader?: boolean
  collapsible?: boolean
}

export default function ProyeccionCuotasCard({
  monedaModo,
  monedaVisual,
  billeteraId,
  tarjetaId,
  horizonteExterno,
  onHorizonteChange,
  vistaInternaExterna,
  onVistaInternaChange,
  ocultarControlesHeader = false,
  collapsible = false,
}: ProyeccionCuotasCardProps) {
  const { esCelular } = useViewport()
  const svgIdPrefix = useId().replace(/:/g, '')
  const cuotasGradId = `${svgIdPrefix}-cuotasGrad`
  const subsGradId = `${svgIdPrefix}-subsGrad`
  const barDepthId = `${svgIdPrefix}-barDepthEffect`
  const cuotasBarColor = 'var(--chart-accent-a-end)'
  const subsBarColor = 'var(--chart-subs)'
  const [horizonteInterno, setHorizonteInterno] = useState<'6' | '12'>('6')
  const [vistaInternaState, setVistaInternaState] = useState<'grafico' | 'planes'>('grafico')
  const [mostrarTodosPlanes, setMostrarTodosPlanes] = useState<boolean>(false)
  const [isExpanded, setIsExpanded] = useState<boolean>(true)
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const horizonte = horizonteExterno ?? horizonteInterno
  const vistaInterna = vistaInternaExterna ?? vistaInternaState

  const handleCambiarHorizonte = (h: '6' | '12') => {
    setHorizonteInterno(h)
    onHorizonteChange?.(h)
  }
  const handleCambiarVistaInterna = (v: 'grafico' | 'planes') => {
    setVistaInternaState(v)
    onVistaInternaChange?.(v)
  }
  const [data, setData] = useState<ProyeccionCompromisosResponse | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const prefersReducedMotion = usePrefersReducedMotion()

  const [loadError, setLoadError] = useState<string | null>(null)
  const hasDataRef = useRef(false)

  const fetchProyeccion = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true)
      setLoadError(null)
      const minLoaderDelay = new Promise<void>((resolve) => {
        const t = setTimeout(resolve, 260)
        signal?.addEventListener('abort', () => {
          clearTimeout(t)
          resolve()
        })
      })
      try {
        const [res] = await Promise.all([
          analisisService.getProyeccionCompromisos(
            {
              moneda_modo: monedaModo,
              meses: Number(horizonte),
              billetera_id: billeteraId,
              tarjeta_id: tarjetaId,
            },
            signal
          ),
          minLoaderDelay,
        ])
        if (!signal?.aborted) {
          setData(res)
          hasDataRef.current = true
        }
      } catch (err) {
        if (isRequestCanceled(err, signal)) {
          return
        }
        console.error('Error al cargar proyección de cuotas:', err)
        const msg = getErrorMessage(err, 'No se pudo cargar la proyección. Probá de nuevo.')
        if (hasDataRef.current) {
          sileo.error({ title: msg })
        } else {
          setLoadError(msg)
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false)
        }
      }
    },
    [monedaModo, horizonte, billeteraId, tarjetaId]
  )

  const handleRetryProyeccion = useCallback(() => {
    if (loading) return
    setLoadError(null)
    void fetchProyeccion()
  }, [loading, fetchProyeccion])

  useEffect(() => {
    const controller = new AbortController()
    const timer = setTimeout(() => {
      void fetchProyeccion(controller.signal)
    }, 0)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [fetchProyeccion])

  const alivio = data?.kpis.mes_mayor_alivio ?? null
  // 7.1 T7b: las cuotas de préstamos y adelantos ya vienen sumadas en las cuotas
  const conPrestamos = (data?.kpis.total_deudas_ventana ?? 0) > 0
  const mostrarControlesHeader = !ocultarControlesHeader && isExpanded

  return (
    <section className={styles.card} aria-label="Proyección de tarjetas y cuotas futuras">
      <header className={styles.header}>
        <div className={styles.titleGroup}>
          <div className={styles.titleRow}>
            <div className={styles.titleLine}>
              <Calendar size={18} className={styles.titleIcon} aria-hidden="true" />
              <h2 className={styles.title}>Proyección de Cuotas y Suscripciones</h2>
            </div>
            {collapsible && esCelular && (
              <CollapseToggle
                expanded={isExpanded}
                onToggle={() => setIsExpanded((prev) => !prev)}
                ariaLabel={isExpanded ? 'Ocultar proyección de cuotas' : 'Mostrar proyección de cuotas'}
              />
            )}
          </div>
          <p className={styles.subtitle}>
            {esCelular
              ? 'Cuotas y suscripciones futuras'
              : 'Tus cuotas y suscripciones activas, y cuándo se liberan.'}
          </p>
        </div>

        {(mostrarControlesHeader || (collapsible && !esCelular)) && (
          <div className={styles.controlsRow}>
            {mostrarControlesHeader && (
              <>
                <SegmentedControl
                  options={[
                    { value: '6', label: '6 meses' },
                    { value: '12', label: '12 meses' },
                  ]}
                  value={horizonte}
                  onChange={(v: string) => handleCambiarHorizonte(v as '6' | '12')}
                  ariaLabel="Horizonte de proyección"
                  layout="inline"
                  fullWidth={esCelular}
                  size="sm"
                />

                <SegmentedControl
                  options={[
                    { value: 'grafico', label: 'Por ciclo' },
                    { value: 'planes', label: 'Planes activos' },
                  ]}
                  value={vistaInterna}
                  onChange={(v: string) => handleCambiarVistaInterna(v as 'grafico' | 'planes')}
                  ariaLabel="Modo de vista de proyección"
                  layout="inline"
                  fullWidth={esCelular}
                  size="sm"
                />
              </>
            )}

            {collapsible && !esCelular && (
              <CollapseToggle
                expanded={isExpanded}
                onToggle={() => setIsExpanded((prev) => !prev)}
                ariaLabel={isExpanded ? 'Ocultar proyección de cuotas' : 'Mostrar proyección de cuotas'}
              />
            )}
          </div>
        )}
      </header>

      <Collapsible open={isExpanded}>
        <>
          {/* Mini números de compromiso futuro */}
          {data && (
            <div className={styles.metricsStrip}>
              <div className={styles.metricItem}>
                <span className={styles.metricLabel}>Compromiso este mes</span>
                <span className={styles.metricVal}>
                  <MontoFit
                    completo={formatMonto(data.kpis.compromiso_mes_actual, monedaVisual)}
                    corto={formatMontoCorto(data.kpis.compromiso_mes_actual, monedaVisual)}
                  />
                </span>
              </div>

              <div className={styles.metricItem}>
                <span className={styles.metricLabel}>Total cuotas en ventana</span>
                <span className={styles.metricVal}>
                  <MontoFit
                    completo={formatMonto(data.kpis.total_cuotas_ventana, monedaVisual)}
                    corto={formatMontoCorto(data.kpis.total_cuotas_ventana, monedaVisual)}
                  />
                </span>
                {conPrestamos && (
                  <span className={styles.metricLabel}>
                    De préstamos: {formatMonto(data.kpis.total_deudas_ventana ?? 0, monedaVisual)}
                  </span>
                )}
              </div>

              <div className={styles.metricItem}>
                <span className={styles.metricLabel}>Planes en curso</span>
                <span className={styles.metricVal}>
                  {textoPlanesEnCurso(data.kpis.cantidad_planes_activos, conPrestamos)}
                </span>
              </div>

              {alivio && (
                <div className={styles.reliefBanner}>
                  <Sparkles size={14} />
                  <span>
                    En <strong>{alivio.mes_texto}</strong> terminás{' '}
                    <strong>
                      {textoPlanesQueTerminan(alivio.planes_finalizados, conPrestamos)}
                    </strong>{' '}
                    y liberás <strong>{formatMonto(alivio.monto_liberado, monedaVisual)}/mes</strong>
                  </span>
                </div>
              )}
            </div>
          )}

          {!data && loading ? (
            <ChartLoadingState
              label="Calculando proyección"
              sublabel="Proyectando cuotas y suscripciones..."
            />
          ) : loadError && !data ? (
            <ErrorState
              variant="compact"
              title="No se pudo cargar la proyección."
              description={loadError}
              onRetry={handleRetryProyeccion}
              retrying={loading}
            />
          ) : !data ? (
            <EmptyState
              variant="compact"
              icon={CreditCard}
              title="Sin compromisos proyectados"
              description="No se pudieron proyectar compromisos en este momento."
            />
          ) : (
            <div className={styles.bodyContentWrap}>
              {loading && (
                <ChartLoadingState
                  overlay
                  label="Actualizando proyección"
                  sublabel="Recalculando horizonte futuro..."
                />
              )}
              {vistaInterna === 'grafico' ? (
                <>
                  <div className={styles.chartWrap}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={data.serie_mensual}
                        margin={{ top: 8, right: 8, left: 0, bottom: 4 }}
                        onMouseMove={(state) => {
                          if (state && typeof state.activeTooltipIndex === 'number') {
                            setActiveIndex(state.activeTooltipIndex)
                          }
                        }}
                        onMouseLeave={() => setActiveIndex(null)}
                      >
                        <defs>
                          {/* Gradiente Cuotas */}
                          <linearGradient id={cuotasGradId} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--chart-accent-a-start)" />
                            <stop offset="100%" stopColor="var(--chart-accent-a-end)" />
                          </linearGradient>

                          {/* Gradiente Suscripciones */}
                          <linearGradient id={subsGradId} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--chart-subs)" stopOpacity={0.82} />
                            <stop offset="100%" stopColor="var(--chart-subs)" stopOpacity={1} />
                          </linearGradient>

                          {/* Sombra neutra limpia centralizada para barra activa (tokens de elevation.css) */}
                          <ChartBarShadowFilter id={barDepthId} />
                        </defs>

                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke="var(--chart-grid)"
                        />
                        <XAxis
                          dataKey="etiqueta"
                          tickLine={false}
                          axisLine={false}
                          tick={{ fill: 'var(--chart-axis)', fontSize: 12 }}
                        />
                        <YAxis
                          tickLine={false}
                          axisLine={false}
                          tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                          tickFormatter={(val: number) => formatMontoCorto(val, monedaVisual)}
                          width={66}
                        />
                        <Tooltip
                          cursor={false}
                          content={({ active, payload }) => {
                            if (!active || !payload || payload.length === 0) return null
                            const p = payload[0].payload
                            return (
                              <div className={styles.tooltipCard}>
                                <p className={styles.tooltipTitle}>{p.rango_texto || p.mes_nombre}</p>
                                <div className={styles.tooltipRow}>
                                  <span>Cuotas ({p.cantidad_cuotas}):</span>
                                  <strong>{formatMonto(p.monto_cuotas, monedaVisual)}</strong>
                                </div>
                                {p.monto_deudas > 0 && (
                                  <div className={styles.tooltipRow}>
                                    <span>De préstamos:</span>
                                    <strong>{formatMonto(p.monto_deudas, monedaVisual)}</strong>
                                  </div>
                                )}
                                <div className={styles.tooltipRow}>
                                  <span>Suscripciones:</span>
                                  <strong>{formatMonto(p.monto_suscripciones, monedaVisual)}</strong>
                                </div>
                                <div className={styles.tooltipDivider} />
                                <div className={styles.tooltipRow}>
                                  <span>Total proyectado:</span>
                                  <strong>{formatMonto(p.monto_total, monedaVisual)}</strong>
                                </div>
                                {p.planes_que_finalizan > 0 && (
                                  <div className={styles.tooltipRelief}>
                                    Finalizan {p.planes_que_finalizan} planes (se liberan{' '}
                                    {formatMonto(p.monto_que_se_libera, monedaVisual)})
                                  </div>
                                )}
                              </div>
                            )
                          }}
                        />
                        <Bar
                          dataKey="monto_cuotas"
                          stackId="compromiso"
                          radius={[0, 0, 4, 4]}
                          maxBarSize={34}
                          isAnimationActive={!prefersReducedMotion}
                          animationDuration={CHART_ANIMATION_DURATION}
                          animationEasing={CHART_ANIMATION_EASING}
                        >
                          {data.serie_mensual.map((_, idx) => {
                            const isHovered = activeIndex === idx
                            const isAnyHovered = activeIndex !== null
                            return (
                              <Cell
                                key={`cuota-${idx}`}
                                fill={`url(#${cuotasGradId})`}
                                style={{
                                  opacity: isAnyHovered ? (isHovered ? 1 : 0.38) : 1,
                                  filter: isHovered ? `url(#${barDepthId})` : undefined,
                                  transform: isHovered ? 'translateY(-2px)' : 'none',
                                  transformOrigin: 'bottom',
                                  transition: prefersReducedMotion ? 'none' : 'opacity 0.2s ease, transform 0.2s ease, filter 0.2s ease',
                                }}
                              />
                            )
                          })}
                        </Bar>
                        <Bar
                          dataKey="monto_suscripciones"
                          stackId="compromiso"
                          radius={[6, 6, 0, 0]}
                          maxBarSize={34}
                          isAnimationActive={!prefersReducedMotion}
                          animationDuration={CHART_ANIMATION_DURATION}
                          animationEasing={CHART_ANIMATION_EASING}
                        >
                          {data.serie_mensual.map((_, idx) => {
                            const isHovered = activeIndex === idx
                            const isAnyHovered = activeIndex !== null
                            return (
                              <Cell
                                key={`sub-${idx}`}
                                fill={`url(#${subsGradId})`}
                                style={{
                                  opacity: isAnyHovered ? (isHovered ? 1 : 0.38) : 1,
                                  filter: isHovered ? `url(#${barDepthId})` : undefined,
                                  transform: isHovered ? 'translateY(-2px)' : 'none',
                                  transformOrigin: 'bottom',
                                  transition: prefersReducedMotion ? 'none' : 'opacity 0.2s ease, transform 0.2s ease, filter 0.2s ease',
                                }}
                              />
                            )
                          })}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className={styles.legendRow}>
                    <span className={styles.legendItem}>
                      <span className={styles.dot} style={{ background: cuotasBarColor }} />
                      {conPrestamos ? 'Cuotas de compras y préstamos' : 'Cuotas de compras'}
                    </span>
                    <span className={styles.legendItem}>
                      <span className={styles.dot} style={{ background: subsBarColor }} />
                      Suscripciones activas
                    </span>
                  </div>
                </>
              ) : data.planes_activos.length === 0 ? (
                <EmptyState
                  variant="compact"
                  icon={CreditCard}
                  title="Sin cuotas pendientes"
                  description="No tenés planes de cuotas pendientes en esta moneda."
                />
              ) : (
                <div className={styles.plansList}>
                  {(mostrarTodosPlanes ? data.planes_activos : data.planes_activos.slice(0, 8)).map((plan) => (
                    <div key={plan.id} className={styles.planRow}>
                      <div className={styles.planLeft}>
                        <div className={styles.planIconBox}>
                          {plan.es_deuda ? <Banknote size={16} /> : <CreditCard size={16} />}
                        </div>
                        <div className={styles.planTexts}>
                          <span className={styles.planTitle} title={plan.descripcion}>{plan.descripcion}</span>
                          <span className={styles.planSub}>
                            {origenDelPlan(plan)} · Restan {plan.cuotas_restantes} de {plan.cantidad_cuotas}{' '}
                            cuotas · Termina en <strong>{plan.ultimo_mes_texto}</strong>
                          </span>
                          <div className={styles.progressTrack}>
                            <div
                              className={styles.progressFill}
                              style={{ width: `${plan.progreso_pct}` + '%' }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className={styles.planRight}>
                        <span className={styles.planPending}>
                          <MontoFit
                            completo={formatMonto(plan.saldo_pendiente, monedaVisual)}
                            corto={formatMontoCorto(plan.saldo_pendiente, monedaVisual)}
                          />
                        </span>
                        <span className={styles.planInstallment}>
                          <MontoFit
                            completo={`${formatMonto(plan.monto_cuota, monedaVisual)} / mes`}
                            corto={`${formatMontoCorto(plan.monto_cuota, monedaVisual)} / mes`}
                          />
                        </span>
                      </div>
                    </div>
                  ))}
                  {data.planes_activos.length > 8 && (
                    <div className={styles.verMasWrap}>
                      <Button
                        variant="ghost"
                        size="sm"
                        shape="pill"
                        onClick={() => setMostrarTodosPlanes(!mostrarTodosPlanes)}
                      >
                        {mostrarTodosPlanes ? 'Ver menos' : `Ver todas (${data.planes_activos.length})`}
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      </Collapsible>
    </section>
  )
}
