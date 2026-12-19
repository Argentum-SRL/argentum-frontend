import { useState, useEffect, useCallback, useMemo } from 'react'
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts'
import {
  PieChart as PieChartIcon,
  ChevronLeft,
  ChevronRight,
} from '@/components/ui/icons'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { Button, CollapseToggle, EmptyState, IconButton, MontoFit, Skeleton } from '@/components/ui'
import { CategoriaIcon } from '@/components/ui/CategoriaIcon'
import { SubcategoriaIcon } from '@/components/ui/SubcategoriaIcon'
import { MovimientoAvatar } from '@/components/ui/MovimientoAvatar'
import { useViewport } from '@/hooks/useViewport'
import analisisService, {
  type AnalisisCategoriaItem,
  type AnalisisComercioItem,
  type AnalisisMovimientoDrilldown,
  type AnalisisQueryParams,
} from '@/services/analisis.service'
import { formatMonto, formatMontoCorto, formatFecha, formatFechaCorta, formatPorcentaje } from '@/utils/format'
import { getCategoriaColor, getSubcategoriaColor } from '@/lib/utils/categoriaColores'
import ChartLoadingState from './ChartLoadingState'
import ComerciosLista from './ComerciosLista'
import comerciosStyles from './ComerciosLista.module.css'
import styles from './DesgloseCategoriasCard.module.css'

interface DesgloseCategoriasCardProps {
  categorias: AnalisisCategoriaItem[]
  comercios?: AnalisisComercioItem[]
  agruparPor?: 'rubro' | 'comercio'
  onAgruparPorChange?: (modo: 'rubro' | 'comercio') => void
  monedaVisual: 'ARS' | 'USD'
  gastoTotal: number
  queryParams: AnalisisQueryParams
  vistaModoExterno?: 'barras' | 'dona' | 'ranking'
  onVistaModoChange?: (modo: 'barras' | 'dona' | 'ranking') => void
  loading?: boolean
  ocultarControlesHeader?: boolean
  collapsible?: boolean
}

export default function DesgloseCategoriasCard({
  categorias,
  comercios = [],
  agruparPor,
  onAgruparPorChange,
  monedaVisual,
  gastoTotal,
  queryParams,
  vistaModoExterno,
  onVistaModoChange,
  loading = false,
  ocultarControlesHeader = false,
  collapsible = false,
}: DesgloseCategoriasCardProps) {
  const { esCelular } = useViewport()
  const [vistaModoInterno, setVistaModoInterno] = useState<'barras' | 'dona' | 'ranking'>('barras')
  const [agruparInterno, setAgruparInterno] = useState<'rubro' | 'comercio'>('rubro')
  const modoAgrupacion = agruparPor ?? agruparInterno
  const handleCambiarAgrupacion = (nuevo: 'rubro' | 'comercio') => {
    setAgruparInterno(nuevo)
    onAgruparPorChange?.(nuevo)
    if (nuevo === 'comercio') {
      setSelectedCatKey(null)
      setSelectedSubId(null)
    }
  }
  const vistaModo = vistaModoExterno ?? vistaModoInterno
  const handleCambiarVista = (nuevo: 'barras' | 'dona' | 'ranking') => {
    setVistaModoInterno(nuevo)
    onVistaModoChange?.(nuevo)
  }
  const [selectedCatKey, setSelectedCatKey] = useState<string | null>(null)
  const [selectedSubId, setSelectedSubId] = useState<string | null>(null)
  const [mostrarTodas, setMostrarTodas] = useState(false)
  const [isExpanded, setIsExpanded] = useState(true)
  const [movimientos, setMovimientos] = useState<AnalisisMovimientoDrilldown[]>([])
  const [loadingMovs, setLoadingMovs] = useState(false)

  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  const selectedCat = useMemo(() => {
    if (modoAgrupacion === 'comercio' || !selectedCatKey) return null
    return (
      categorias.find((c) => (c.categoria_id ?? 'sin-categoria') === selectedCatKey) ?? null
    )
  }, [categorias, selectedCatKey, modoAgrupacion])

  const animKey = useMemo(
    () =>
      `${queryParams.ciclos ?? 6}-${queryParams.moneda_modo ?? 'solo_ars'}-${
        queryParams.billetera_id ?? 'all'
      }-${queryParams.tarjeta_id ?? 'all'}-${vistaModo}-${gastoTotal}`,
    [queryParams, vistaModo, gastoTotal]
  )

  const fetchDrilldown = useCallback(
    async (catKey: string, subId: string | null, signal?: AbortSignal) => {
      setLoadingMovs(true)
      try {
        const items = await analisisService.getDrilldownMovimientos(
          {
            ...queryParams,
            categoria_id: catKey,
            subcategoria_id: subId ?? undefined,
            limit: 30,
          },
          signal
        )
        if (!signal?.aborted) {
          setMovimientos(items)
        }
      } catch {
        if (!signal?.aborted) {
          setMovimientos([])
        }
      } finally {
        if (!signal?.aborted) {
          setLoadingMovs(false)
        }
      }
    },
    [queryParams]
  )

  useEffect(() => {
    if (!selectedCat) return
    const catKey = selectedCat.categoria_id ?? 'sin-categoria'
    const controller = new AbortController()
    const timer = setTimeout(() => {
      void fetchDrilldown(catKey, selectedSubId, controller.signal)
    }, 0)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [selectedCat, selectedSubId, fetchDrilldown])

  const handleSelectCategoria = (cat: AnalisisCategoriaItem) => {
    setSelectedCatKey(cat.categoria_id ?? 'sin-categoria')
    setSelectedSubId(null)
  }

  const handleBack = () => {
    setSelectedCatKey(null)
    setSelectedSubId(null)
    setMovimientos([])
  }

  const mostrarControlesHeader =
    !ocultarControlesHeader && !selectedCat && isExpanded && modoAgrupacion === 'rubro'

  return (
    <section className={styles.card} aria-label="Desglose por categorías y subcategorías">
      <header className={styles.header}>
        <div className={styles.titleGroup}>
          <div className={styles.titleRow}>
            <div className={styles.titleLine}>
              {selectedCat ? (
                <IconButton
                  variant="subtle"
                  size="md"
                  onClick={handleBack}
                  title="Atrás"
                  aria-label="Atrás"
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                </IconButton>
              ) : (
                <PieChartIcon size={18} className={styles.titleIcon} aria-hidden="true" />
              )}

              <h2 className={styles.title}>
                {selectedCat ? selectedCat.categoria_nombre : 'Desglose por Categorías'}
              </h2>
            </div>

            {collapsible && esCelular && (
              <CollapseToggle
                expanded={isExpanded}
                onToggle={() => setIsExpanded((prev) => !prev)}
                ariaLabel={isExpanded ? 'Ocultar desglose de categorías' : 'Mostrar desglose de categorías'}
              />
            )}
          </div>

          {selectedCat && (
            <p className={styles.subtitle}>
              <span className={styles.subtitleDesktop}>
                <MontoFit
                  completo={`${formatMonto(selectedCat.monto, monedaVisual)} (${formatPorcentaje(selectedCat.porcentaje_del_total)} del total)`}
                  corto={`${formatMontoCorto(selectedCat.monto, monedaVisual)} (${formatPorcentaje(selectedCat.porcentaje_del_total)} del total)`}
                />
              </span>
              <span className={styles.subtitleMobile}>
                <MontoFit
                  completo={`${formatMonto(selectedCat.monto, monedaVisual)} · ${formatPorcentaje(selectedCat.porcentaje_del_total)}`}
                  corto={`${formatMontoCorto(selectedCat.monto, monedaVisual)} · ${formatPorcentaje(selectedCat.porcentaje_del_total)}`}
                />
              </span>
            </p>
          )}
        </div>

        {(mostrarControlesHeader || (collapsible && !esCelular)) && (
          <div className={styles.headerRightActions}>
            {mostrarControlesHeader && (
              <SegmentedControl
                options={[
                  { value: 'barras', label: 'Barras' },
                  { value: 'dona', label: 'Dona' },
                  { value: 'ranking', label: 'Ranking' },
                ]}
                value={vistaModo}
                onChange={(v: string) => handleCambiarVista(v as typeof vistaModo)}
                ariaLabel="Modo de visualización de categorías"
                layout="inline"
                fullWidth={esCelular}
                size="sm"
              />
            )}

            {collapsible && !esCelular && (
              <CollapseToggle
                expanded={isExpanded}
                onToggle={() => setIsExpanded((prev) => !prev)}
                ariaLabel={isExpanded ? 'Ocultar desglose de categorías' : 'Mostrar desglose de categorías'}
              />
            )}
          </div>
        )}
      </header>

      {isExpanded && (
        <>
          {!ocultarControlesHeader && !selectedCat && (
            <div className={comerciosStyles.selectorRow}>
              <SegmentedControl<'rubro' | 'comercio'>
                options={[
                  { value: 'rubro', label: 'Por rubro' },
                  { value: 'comercio', label: 'Por comercio' },
                ]}
                value={modoAgrupacion}
                onChange={handleCambiarAgrupacion}
                ariaLabel="Agrupar gastos"
                layout="inline"
                fullWidth={esCelular}
                size="sm"
              />
            </div>
          )}

          {modoAgrupacion === 'comercio' ? (
            comercios.length === 0 && loading ? (
              <ChartLoadingState
                label="Cargando comercios"
                sublabel="Agrupando gastos del período..."
              />
            ) : comercios.length === 0 ? (
              <EmptyState
                variant="compact"
                icon={PieChartIcon}
                title="Sin gastos en este período"
                description="Sin gastos registrados en el período seleccionado."
              />
            ) : (
              <div className={styles.bodyContentWrap}>
                {loading && (
                  <ChartLoadingState
                    overlay
                    label="Actualizando comercios"
                    sublabel="Recalculando gastos del período..."
                  />
                )}
                <ComerciosLista comercios={comercios} monedaVisual={monedaVisual} />
              </div>
            )
          ) : categorias.length === 0 && loading ? (
          <ChartLoadingState
            label="Cargando categorías"
            sublabel="Agrupando gastos del período..."
          />
        ) : categorias.length === 0 ? (
          <EmptyState
            variant="compact"
            icon={PieChartIcon}
            title="Sin gastos en este período"
            description="Sin gastos registrados en el período seleccionado."
          />
        ) : (
          <div className={styles.bodyContentWrap}>
          {loading && (
            <ChartLoadingState
              overlay
              label="Actualizando categorías"
              sublabel="Recalculando pesos del período..."
            />
          )}
          {selectedCat ? (
        /* ── Nivel 2: Detalle de Subcategorías + Movimientos ── */
        <div className={styles.drilldownLayout}>
          <div className={styles.subcatsSection}>
            <div className={styles.sectionHeaderRow}>
              <span className={styles.subcatsHeading}>Subcategorías</span>
              {selectedSubId && (
                <button
                  type="button"
                  className={styles.clearSubBtn}
                  onClick={() => setSelectedSubId(null)}
                >
                  Ver todas
                </button>
              )}
            </div>

            <div className={styles.subcatList}>
              {selectedCat.subcategorias.map((sub, idx) => {
                const isSelected = selectedSubId === sub.subcategoria_id
                const subColor = getSubcategoriaColor(
                  sub,
                  selectedCat.categoria_nombre,
                  idx
                )
                return (
                  <button
                    key={sub.subcategoria_id}
                    type="button"
                    className={`${styles.subcatRow} ${isSelected ? styles.subcatRowActive : ''}`}
                    onClick={() =>
                      setSelectedSubId((prev) =>
                        prev === sub.subcategoria_id ? null : sub.subcategoria_id
                      )
                    }
                  >
                    <div className={styles.subcatLeft}>
                      <SubcategoriaIcon
                        nombre={sub.subcategoria_nombre}
                        parentCategory={selectedCat.categoria_nombre}
                        size={28}
                      />
                      <div className={styles.subcatMeta}>
                        <div className={styles.subcatTitleRow}>
                          <span
                            className={styles.subcatDot}
                            style={{ backgroundColor: subColor }}
                          />
                          <span className={styles.subcatName}>{sub.subcategoria_nombre}</span>
                        </div>
                        <span className={styles.subcatCount}>
                          {sub.cantidad_movimientos}{' '}
                          {sub.cantidad_movimientos === 1 ? 'movimiento' : 'movimientos'}
                        </span>
                      </div>
                    </div>

                    <div className={styles.subcatRight}>
                      <span className={styles.subcatAmount}>
                        {formatMonto(sub.monto, monedaVisual)}
                      </span>
                      <span className={styles.subcatPct}>
                        {formatPorcentaje(sub.porcentaje_categoria)}
                      </span>
                    </div>

                    <div className={styles.barTrack}>
                      <div
                        className={styles.barFill}
                        style={{
                          width: `${sub.ancho_barra_pct}` + '%',
                          backgroundColor: subColor,
                        }}
                      />
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          <div className={styles.movsSection}>
            <div className={styles.sectionHeaderRow}>
              <span className={styles.subcatsHeading} title="Movimientos que componen este gasto">
                Movimientos que componen este gasto
              </span>
              <span className={styles.movsCountBadge}>{movimientos.length}</span>
            </div>

            {loadingMovs ? (
              <div role="status" aria-label="Cargando movimientos..." className={styles.movsList}>
                {[1, 2, 3].map((i) => (
                  <div key={i} className={styles.movRow} aria-hidden="true">
                    <Skeleton variant="circular" width={28} height={28} />
                    <div className={styles.movInfo}>
                      <Skeleton variant="text" width="55%" height={13} />
                      <Skeleton variant="text" width="40%" height={11} />
                    </div>
                    <Skeleton variant="text" width={64} height={14} />
                  </div>
                ))}
              </div>
            ) : movimientos.length === 0 ? (
              <p className={styles.loadingText}>No se encontraron movimientos para este filtro.</p>
            ) : (
              <div className={styles.movsList}>
                {movimientos.map((mov) => {
                  const detalleMov = `${mov.billetera_nombre}${mov.tarjeta_nombre ? ` (${mov.tarjeta_nombre})` : ''}${mov.cuota_texto ? ` · ${mov.cuota_texto}` : ''}`
                  const movSubTexto = `${formatFechaCorta(mov.fecha)} · ${detalleMov}`
                  const movSubTextoCompleto = `${formatFecha(mov.fecha)} · ${detalleMov}`
                  return (
                    <div key={mov.id} className={styles.movRow}>
                      <div className={styles.movAvatarWrap}>
                        <MovimientoAvatar
                          movimiento={{
                            descripcion: mov.descripcion,
                            categoria_nombre: mov.categoria_nombre,
                            subcategoria_nombre: mov.subcategoria_nombre,
                            tipo: mov.tipo,
                          }}
                          size={28}
                        />
                      </div>
                      <div className={styles.movInfo}>
                        <span className={styles.movDesc} title={mov.descripcion}>{mov.descripcion}</span>
                        <span className={styles.movSub} title={movSubTextoCompleto}>
                          {movSubTexto}
                        </span>
                      </div>
                      <span className={styles.movAmount}>
                        {formatMonto(mov.monto, mov.moneda)}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      ) : vistaModo === 'dona' ? (
        /* ── Nivel 1 (Modo Dona + Leyenda interactiva) ── */
        <div className={styles.donutLayout}>
          <div className={styles.donutChartBox}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart key={animKey}>
                <Pie
                  data={categorias}
                  dataKey="monto"
                  nameKey="categoria_nombre"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={96}
                  paddingAngle={2}
                  stroke="var(--surface)"
                  strokeWidth={2}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={480}
                  animationEasing="ease-out"
                  onClick={(_, index) => {
                    const target = categorias[index]
                    if (target) handleSelectCategoria(target)
                  }}
                >
                  {categorias.map((entry, idx) => (
                    <Cell
                      key={entry.categoria_id ?? entry.categoria_nombre}
                      fill={getCategoriaColor(entry, idx)}
                      style={{ cursor: 'pointer' }}
                    />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || payload.length === 0) return null
                    const item = payload[0].payload as AnalisisCategoriaItem
                    return (
                      <div className={styles.donutTooltip}>
                        <span className={styles.donutTooltipTitle}>{item.categoria_nombre}</span>
                        <span className={styles.donutTooltipVal}>
                          {formatMonto(item.monto, monedaVisual)} ({formatPorcentaje(item.porcentaje_del_total)})
                        </span>
                      </div>
                    )
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className={styles.donutCenterLabel}>
              <span className={styles.donutCenterCaption}>Total</span>
              <span className={styles.donutCenterValue}>
                {formatMonto(gastoTotal, monedaVisual)}
              </span>
            </div>
          </div>

          <div className={styles.donutLegendList}>
            {(mostrarTodas ? categorias : categorias.slice(0, 8)).map((cat, idx) => (
              <button
                key={cat.categoria_id ?? cat.categoria_nombre}
                type="button"
                className={styles.donutLegendItem}
                onClick={() => handleSelectCategoria(cat)}
              >
                <span
                  className={styles.colorSwatch}
                  style={{ backgroundColor: getCategoriaColor(cat, idx) }}
                />
                <span className={styles.donutLegendName} title={cat.categoria_nombre}>
                  {cat.categoria_nombre}
                </span>
                <div className={styles.donutLegendValues}>
                  <span className={styles.donutLegendVal}>
                    <MontoFit
                      completo={formatMonto(cat.monto, monedaVisual)}
                      corto={formatMontoCorto(cat.monto, monedaVisual)}
                    />
                  </span>
                  <span className={styles.donutLegendPct}>
                    {formatPorcentaje(cat.porcentaje_del_total)}
                  </span>
                </div>
                {!esCelular && <ChevronRight size={14} className={styles.chevronIcon} />}
              </button>
            ))}
            {categorias.length > 8 && (
              <div className={styles.verMasWrap}>
                <Button
                  variant="ghost"
                  size="sm"
                  shape="pill"
                  onClick={() => setMostrarTodas(!mostrarTodas)}
                >
                  {mostrarTodas ? 'Ver menos' : `Ver todas (${categorias.length})`}
                </Button>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* ── Nivel 1 (Modo Barras Horizontales / Ranking — Patrón TransferenciaRow) ── */
        <div
          className={`${styles.catList} ${
            vistaModo === 'ranking' ? styles.catListRanking : ''
          }`}
        >
          {(mostrarTodas ? categorias : categorias.slice(0, 8)).map((cat, idx) => {
            const subcatsTexto = `${cat.subcategorias.length} ${
              cat.subcategorias.length === 1 ? 'subcategoría' : 'subcategorías'
            }`
            const movsTexto = `${cat.cantidad_movimientos} mov.`
            const subInfoCompleta = `${subcatsTexto} · ${movsTexto}`

            return (
              <button
                key={cat.categoria_id ?? cat.categoria_nombre}
                type="button"
                className={`${styles.catRow} ${
                  vistaModo === 'ranking' ? styles.catRowRanking : ''
                }`}
                onClick={() => handleSelectCategoria(cat)}
              >
                <div className={styles.catMainRow}>
                  <div className={styles.catLeading}>
                    {vistaModo === 'ranking' && (
                      <span className={styles.rankBadge}>#{idx + 1}</span>
                    )}
                    <span className={styles.catIconWrap}>
                      <CategoriaIcon nombre={cat.categoria_nombre} size={esCelular ? 26 : 28} />
                    </span>
                  </div>

                  <div className={styles.catContent}>
                    <span className={styles.catName} title={cat.categoria_nombre}>
                      {cat.categoria_nombre}
                    </span>
                    <span className={styles.catSubInfo} title={subInfoCompleta}>
                      {esCelular ? movsTexto : subInfoCompleta}
                    </span>
                  </div>

                  <div className={styles.catAmountArea}>
                    <span className={styles.catAmount}>
                      <MontoFit
                        completo={formatMonto(cat.monto, monedaVisual)}
                        corto={formatMontoCorto(cat.monto, monedaVisual)}
                      />
                    </span>
                    <span className={styles.catPctMeta}>
                      {formatPorcentaje(cat.porcentaje_del_total)}
                    </span>
                  </div>

                  {!esCelular && <ChevronRight size={15} className={styles.chevronIcon} />}
                </div>

                {vistaModo === 'barras' && (
                  <div className={styles.barTrack}>
                    <div
                      key={`${animKey}-${cat.categoria_id ?? cat.categoria_nombre}`}
                      className={styles.barFill}
                      style={{
                        width: `${cat.ancho_barra_pct}` + '%',
                        backgroundColor: getCategoriaColor(cat, idx),
                      }}
                    />
                  </div>
                )}
              </button>
            )
          })}
          {categorias.length > 8 && (
            <div className={styles.verMasWrap}>
              <Button
                variant="ghost"
                size="sm"
                shape="pill"
                onClick={() => setMostrarTodas(!mostrarTodas)}
              >
                {mostrarTodas ? 'Ver menos' : `Ver todas (${categorias.length})`}
              </Button>
            </div>
          )}
        </div>
          )}
        </div>
      )}
        </>
      )}
    </section>
  )
}

