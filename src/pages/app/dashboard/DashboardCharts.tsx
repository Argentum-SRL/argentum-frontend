import { useState, useMemo, useCallback, memo, useRef } from 'react'
import { ChevronUp, MoreHorizontal, PieChart as PieChartIcon } from '@/components/ui/icons'
import { useScrollFade } from '@/hooks/useScrollFade'
import { getCategoriaColor } from '@/lib/utils/categoriaColores'
import type { CategoriaGastoItem, SubcategoriaGasto } from '@/types'
import { formatMonto } from '@/utils/format'
import { SubcategoriaIcon } from '@/components/ui/SubcategoriaIcon'
import { CategoriaIcon } from '@/components/ui/CategoriaIcon'
import styles from './DashboardPage.module.css'

// Gráficos de categorías y subcategorías del inicio (separados de DashboardPage.tsx
// para que ningún archivo pase las 1.300 líneas).

const fmt = (n: number, moneda: 'ARS' | 'USD' = 'ARS') => {
  return formatMonto(n, moneda)
}

export const CategoriasChart = memo(({
  data,
  totalServidor,
  restoServidor,
  showPercent,
  moneda = 'ARS',
  onSelectCategory,
}: {
  data: CategoriaGastoItem[]
  totalServidor?: number
  restoServidor?: { cantidad: number; monto: number; porcentaje: number } | null
  showPercent: boolean
  moneda?: 'ARS' | 'USD'
  onSelectCategory: (id: string, nombre: string) => void
}) => {
  const [showAll, setShowAll] = useState(false)
  const barWrapRef = useRef<HTMLDivElement>(null)

  const activeCategories = useMemo(() => {
    return data
      .filter(c => c.monto > 0)
      .sort((a, b) => b.monto - a.monto)
  }, [data])

  const total = Number(totalServidor ?? 0)

  const chartData = useMemo(() => {
    if (showAll || activeCategories.length <= 6) {
      return activeCategories
    }
    return activeCategories.slice(0, 5)
  }, [activeCategories, showAll])

  const remainingData = useMemo(() => {
    if (showAll || !restoServidor) return null
    return {
      count: restoServidor.cantidad,
      sum: Number(restoServidor.monto),
      pct: restoServidor.porcentaje,
    }
  }, [showAll, restoServidor])

  useScrollFade(barWrapRef, 'y', 'sm', activeCategories.length > 0)
  if (!activeCategories || activeCategories.length === 0) {
    return (
      <div className={styles.dashboardEmptyState}>
        <div className={styles.dashboardEmptyIconWrap}>
          <PieChartIcon size={24} strokeWidth={1.75} />
        </div>
        <h4 className={styles.dashboardEmptyTitle}>Sin gastos por ahora</h4>
      </div>
    )
  }

  const maxVal = Math.max(...activeCategories.map(entry => Number(entry.monto)), 0)

  const dynamicCSS = activeCategories.map((entry, idx) => {
    const val = Number(entry.monto)
    const fillPct = maxVal > 0 ? Math.max(0, Math.min(100, (val / maxVal) * 100)) : 0
    const color = getCategoriaColor(entry, idx)
    const classPrefix = moneda === 'ARS' ? 'bar-fill-ars' : 'bar-fill-usd'
    const safeCatId = (entry.categoria_id || entry.categoria_nombre).replace(/[^a-zA-Z0-9_-]/g, '')
    return `.${classPrefix}-${safeCatId}{width:${fillPct.toFixed(2)}%;background:${color}}`
  }).join('')

  return (
    <div ref={barWrapRef} className={styles.barChartWrap}>
      <style>{dynamicCSS}</style>
      {chartData.map((entry) => {
        const val = entry.monto
        const pct = total > 0 ? Math.max(0, Math.min(100, Math.round((val / total) * 100))) : 0
        const safeCatId = (entry.categoria_id || entry.categoria_nombre).replace(/[^a-zA-Z0-9_-]/g, '')
        const fillClass = moneda === 'ARS' ? `bar-fill-ars-${safeCatId}` : `bar-fill-usd-${safeCatId}`
        const canDrillDown = Boolean(entry.categoria_id)

        return (
          <div
            key={entry.categoria_id || entry.categoria_nombre}
            className={`${styles.barItem} ${canDrillDown ? styles.clickable : ''}`}
            role={canDrillDown ? 'button' : 'presentation'}
            tabIndex={canDrillDown ? 0 : -1}
            onClick={() => {
              if (canDrillDown && entry.categoria_id) {
                onSelectCategory(entry.categoria_id, entry.categoria_nombre)
              }
            }}
            onKeyDown={(e) => {
              if (
                canDrillDown &&
                entry.categoria_id &&
                (e.key === 'Enter' || e.key === ' ')
              ) {
                e.preventDefault()
                onSelectCategory(entry.categoria_id, entry.categoria_nombre)
              }
            }}
          >
            <div className={styles.barIconWrap}>
              <CategoriaIcon nombre={entry.categoria_nombre} size={28} />
            </div>
            <div className={styles.barContent}>
              <div className={styles.barHeader}>
                <div className={styles.barTitleGroup}>
                  <span className={styles.barName}>{entry.categoria_nombre}</span>
                </div>
                <span className={styles.barAmount}>
                  {showPercent ? `${pct}%` : fmt(val, moneda)}
                </span>
              </div>
              <div className={styles.barTrack}>
                <div className={`${styles.barFill} ${fillClass}`} />
              </div>
            </div>
          </div>
        )
      })}

      {remainingData && (
        <button
          type="button"
          className={styles.barItemMore}
          onClick={() => setShowAll(true)}
          title="Ver todas las categorías"
        >
          <div className={styles.barItemMoreLeft}>
            <MoreHorizontal size={16} />
            <span>+ {remainingData.count} {remainingData.count === 1 ? 'categoría más' : 'categorías más'}</span>
          </div>
          <span className={styles.barItemMoreAmount}>
            {showPercent ? `${remainingData.pct}%` : fmt(remainingData.sum, moneda)}
          </span>
        </button>
      )}

      {showAll && activeCategories.length > 6 && (
        <button
          type="button"
          className={styles.barCollapseBtn}
          onClick={() => setShowAll(false)}
        >
          <span>Mostrar menos</span>
          <ChevronUp size={14} />
        </button>
      )}
    </div>
  )
})
CategoriasChart.displayName = 'CategoriasChart'

export const SubcategoriasChart = memo(({ 
  data, 
  showPercent, 
  parentCategoryName,
  parentCategoryId,
  moneda = 'ARS'
}: { 
  data: SubcategoriaGasto[], 
  showPercent: boolean,
  parentCategoryName: string,
  parentCategoryId?: string | null,
  moneda?: 'ARS' | 'USD'
}) => {
  const [showAll, setShowAll] = useState(false)
  const subBarWrapRef = useRef<HTMLDivElement>(null)

  const activeSubcats = useMemo(() => {
    return data
      .filter(c => moneda === 'ARS' ? c.gasto_actual_ciclo.ars > 0 : c.gasto_actual_ciclo.usd > 0)
      .sort((a, b) => {
        const aVal = moneda === 'ARS' ? a.gasto_actual_ciclo.ars : a.gasto_actual_ciclo.usd
        const bVal = moneda === 'ARS' ? b.gasto_actual_ciclo.ars : b.gasto_actual_ciclo.usd
        return bVal - aVal
      })
  }, [data, moneda])

  const getVal = useCallback((entry: SubcategoriaGasto) => moneda === 'ARS' ? entry.gasto_actual_ciclo.ars : entry.gasto_actual_ciclo.usd, [moneda])
  const total = useMemo(() => activeSubcats.reduce((acc, curr) => acc + getVal(curr), 0), [activeSubcats, getVal])

  const chartData = useMemo(() => {
    if (showAll || activeSubcats.length <= 6) {
      return activeSubcats
    }
    return activeSubcats.slice(0, 5)
  }, [activeSubcats, showAll])

  const remainingData = useMemo(() => {
    if (showAll || activeSubcats.length <= 6) return null
    const remaining = activeSubcats.slice(5)
    const sum = remaining.reduce((acc, curr) => acc + getVal(curr), 0)
    const pct = total > 0 ? Math.round((sum / total) * 100) : 0
    return { count: remaining.length, sum, pct }
  }, [activeSubcats, showAll, total, getVal])

  useScrollFade(subBarWrapRef, 'y', 'sm', activeSubcats.length > 0)
  if (activeSubcats.length === 0) {
    return (
      <div className={styles.dashboardEmptyState}>
        <div className={styles.dashboardEmptyIconWrap}>
          <PieChartIcon size={24} strokeWidth={1.75} />
        </div>
        <h4 className={styles.dashboardEmptyTitle}>Sin gastos en subcategorías</h4>
      </div>
    )
  }

  const maxVal = getVal(activeSubcats[0]) || 0
  const parentColor = getCategoriaColor({ categoria_id: parentCategoryId ?? undefined, categoria_nombre: parentCategoryName })
  const fillPrefix = moneda === 'ARS' ? 'subbar-fill-ars' : 'subbar-fill-usd'

  const dynamicCSS = activeSubcats.map((entry) => {
    const val = getVal(entry)
    const fillPct = maxVal > 0 ? Math.max(0, Math.min(100, (val / maxVal) * 100)) : 0
    const safeSubId = (entry.subcategoria_id || entry.subcategoria_nombre).replace(/[^a-zA-Z0-9_-]/g, '')
    return `.${fillPrefix}-${safeSubId}{width:${fillPct.toFixed(2)}%;background:${parentColor}}`
  }).join('')

  return (
    <div ref={subBarWrapRef} className={styles.barChartWrap}>
      <style>{dynamicCSS}</style>
      {chartData.map((entry) => {
        const val = getVal(entry)
        const pct = total > 0 ? Math.max(0, Math.min(100, Math.round((val / total) * 100))) : 0
        const safeSubId = (entry.subcategoria_id || entry.subcategoria_nombre).replace(/[^a-zA-Z0-9_-]/g, '')

        return (
          <div key={entry.subcategoria_id} className={styles.barItem}>
            <div className={styles.barIconWrap}>
              <SubcategoriaIcon 
                nombre={entry.subcategoria_nombre === 'Otros' || entry.subcategoria_nombre === 'General' ? null : entry.subcategoria_nombre} 
                parentCategory={parentCategoryName} 
                size={28} 
              />
            </div>
            <div className={styles.barContent}>
              <div className={styles.barHeader}>
                <span className={styles.barName}>{entry.subcategoria_nombre}</span>
                <span className={styles.barAmount}>
                  {showPercent ? `${pct}%` : fmt(val, moneda)}
                </span>
              </div>
              <div className={styles.barTrack}>
                <div className={`${styles.barFill} ${fillPrefix}-${safeSubId}`} />
              </div>
            </div>
          </div>
        )
      })}

      {remainingData && (
        <button
          type="button"
          className={styles.barItemMore}
          onClick={() => setShowAll(true)}
          title="Ver todas las subcategorías"
        >
          <div className={styles.barItemMoreLeft}>
            <MoreHorizontal size={16} />
            <span>+ {remainingData.count} {remainingData.count === 1 ? 'subcategoría más' : 'subcategorías más'}</span>
          </div>
          <span className={styles.barItemMoreAmount}>
            {showPercent ? `${remainingData.pct}%` : fmt(remainingData.sum, moneda)}
          </span>
        </button>
      )}

      {showAll && activeSubcats.length > 6 && (
        <button
          type="button"
          className={styles.barCollapseBtn}
          onClick={() => setShowAll(false)}
        >
          <span>Mostrar menos</span>
          <ChevronUp size={14} />
        </button>
      )}
    </div>
  )
})
SubcategoriasChart.displayName = 'SubcategoriasChart'
