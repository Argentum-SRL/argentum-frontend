import React, { useState, useRef, useEffect, useLayoutEffect, useMemo } from 'react'
import { esPunteroFino } from '@/utils/foco'
import { X, Search, ChevronDown, Filter, Calendar, Wallet, Banknote, DollarSign, Check, Star, TrendingUp } from '@/components/ui/icons'
import styles from './FilterBar.module.css'
import type { TransaccionFilters } from '@/services/transaccion.service'
import type { Billetera, Categoria } from '@/types'
import { CategoriaIcon } from '@/components/ui/CategoriaIcon'
import { useModal } from '@/hooks/useModal'
import { usePeriodoActual } from '@/hooks/usePeriodoActual'
import { getBankLogoUrl, sortBilleteras, bancoDeCuenta } from '@/lib/utils/billeteras.utils'
import { DateInput, IconButton } from '@/components/ui'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { toISODateString } from '@/utils/format'
import { useViewport } from '@/hooks/useViewport'
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence'
import { POPOVER_EXIT_MS } from '@/utils/motionTimings'
import { nombreCuenta } from '@/lib/utils/cuentas.utils'
import { useScrollFade } from '@/hooks/useScrollFade'

interface FilterBarProps {
  filters: TransaccionFilters
  onFilterChange: (newFilters: TransaccionFilters) => void
  onClear: () => void
  billeteras: Billetera[]
  categorias: Categoria[]
  hasActiveFilters: boolean
  showMonedaFilter?: boolean
}

const POPOVER_VIEWPORT_MARGIN = 12

// Acota popovers absolutos al ancho visible para evitar desbordes laterales en tablet (768px)
function usePopoverViewportClamp(
  isOpen: boolean,
  popoverRef: React.RefObject<HTMLDivElement | null>,
) {
  useLayoutEffect(() => {
    if (!isOpen) return
    const el = popoverRef.current
    if (!el) return

    const clamp = () => {
      el.style.left = ''
      el.style.right = ''
      const rect = el.getBoundingClientRect()
      const parentLeft = rect.left - el.offsetLeft
      const maxRight = window.innerWidth - POPOVER_VIEWPORT_MARGIN

      if (rect.right > maxRight || rect.left < POPOVER_VIEWPORT_MARGIN) {
        const targetViewportLeft = Math.max(
          POPOVER_VIEWPORT_MARGIN,
          Math.min(rect.left, maxRight - rect.width),
        )
        el.style.left = `${targetViewportLeft - parentLeft}px`
        el.style.right = 'auto'
      }
    }

    clamp()
    window.addEventListener('resize', clamp)
    return () => {
      window.removeEventListener('resize', clamp)
    }
  }, [isOpen, popoverRef])
}

function useClickOutside(
  ref: React.RefObject<HTMLElement | null>,
  handler: () => void,
  ignoreSelector?: string
) {
  useEffect(() => {
    const listener = (e: MouseEvent | TouchEvent) => {
      const target = e.target as HTMLElement | null
      if (!target || !ref.current) return
      if (e.composedPath && e.composedPath().includes(ref.current)) return
      if (ref.current.contains(target)) return
      const element = target instanceof Element ? target : (target as Node).parentElement
      if (ignoreSelector && element?.closest(ignoreSelector)) return
      handler()
    }
    document.addEventListener('click', listener)
    return () => {
      document.removeEventListener('click', listener)
    }
  }, [ref, handler, ignoreSelector])
}

export default function FilterBar({
  filters,
  onFilterChange,
  onClear,
  billeteras,
  categorias,
  hasActiveFilters,
  showMonedaFilter = false
}: FilterBarProps) {
  const { esCelular } = useViewport()
  const { periodo: periodoActual } = usePeriodoActual()

  const [walletPopoverOpen, setWalletPopoverOpen] = useState(false)
  const [catPopoverOpen, setCatPopoverOpen] = useState(false)
  const [catSearch, setCatSearch] = useState('')
  const [datePopoverOpen, setDatePopoverOpen] = useState(false)
  const [monedaPopoverOpen, setMonedaPopoverOpen] = useState(false)
  const walletPresence = useAnimatedPresence(walletPopoverOpen, POPOVER_EXIT_MS + 60)
  const catPresence = useAnimatedPresence(catPopoverOpen, POPOVER_EXIT_MS + 60)
  const datePresence = useAnimatedPresence(datePopoverOpen, POPOVER_EXIT_MS + 60)
  const monedaPresence = useAnimatedPresence(monedaPopoverOpen, POPOVER_EXIT_MS + 60)
  const [localSearch, setLocalSearch] = useState(filters.busqueda || '')
  const [mobileSearchOpen, setMobileSearchOpen] = useState(Boolean(filters.busqueda))
  const searchInputRef = useRef<HTMLInputElement>(null)
  const walletListRef = useRef<HTMLDivElement | null>(null)
  const catListRef = useRef<HTMLDivElement | null>(null)
  const monedaListRef = useRef<HTMLDivElement | null>(null)
  const { open } = useModal()

  useScrollFade(walletListRef, 'y', 'sm', walletPopoverOpen)
  useScrollFade(catListRef, 'y', 'sm', catPopoverOpen)
  useScrollFade(monedaListRef, 'y', 'sm', monedaPopoverOpen)

  const [localDesde, setLocalDesde] = useState(filters.fecha_desde || '')
  const [localHasta, setLocalHasta] = useState(filters.fecha_hasta || '')

  const [prevDesde, setPrevDesde] = useState(filters.fecha_desde || '')
  if ((filters.fecha_desde || '') !== prevDesde) {
    setPrevDesde(filters.fecha_desde || '')
    setLocalDesde(filters.fecha_desde || '')
  }

  const [prevHasta, setPrevHasta] = useState(filters.fecha_hasta || '')
  if ((filters.fecha_hasta || '') !== prevHasta) {
    setPrevHasta(filters.fecha_hasta || '')
    setLocalHasta(filters.fecha_hasta || '')
  }

  const walletRef = useRef<HTMLDivElement>(null)
  const catRef = useRef<HTMLDivElement>(null)
  const dateRef = useRef<HTMLDivElement>(null)
  const monedaRef = useRef<HTMLDivElement>(null)
  const walletPopoverRef = useRef<HTMLDivElement>(null)
  const catPopoverRef = useRef<HTMLDivElement>(null)
  const datePopoverRef = useRef<HTMLDivElement>(null)
  const monedaPopoverRef = useRef<HTMLDivElement>(null)

  usePopoverViewportClamp(walletPopoverOpen, walletPopoverRef)
  usePopoverViewportClamp(catPopoverOpen, catPopoverRef)
  usePopoverViewportClamp(datePopoverOpen, datePopoverRef)
  usePopoverViewportClamp(monedaPopoverOpen, monedaPopoverRef)

  useClickOutside(walletRef, () => setWalletPopoverOpen(false))
  useClickOutside(catRef, () => {
    setCatPopoverOpen(false)
    setCatSearch('')
  })
  useClickOutside(dateRef, () => setDatePopoverOpen(false), '[data-portal="date-picker"]')
  useClickOutside(monedaRef, () => setMonedaPopoverOpen(false))

  const toggleWalletPopover = (e: React.MouseEvent) => {
    e.stopPropagation()
    setWalletPopoverOpen(prev => {
      const next = !prev
      if (next) {
        setCatPopoverOpen(false)
        setCatSearch('')
        setDatePopoverOpen(false)
        setMonedaPopoverOpen(false)
      }
      return next
    })
  }

  const toggleCatPopover = (e: React.MouseEvent) => {
    e.stopPropagation()
    setCatPopoverOpen(prev => {
      const next = !prev
      if (next) {
        setWalletPopoverOpen(false)
        setDatePopoverOpen(false)
        setMonedaPopoverOpen(false)
      } else {
        setCatSearch('')
      }
      return next
    })
  }

  const toggleDatePopover = (e: React.MouseEvent) => {
    e.stopPropagation()
    setDatePopoverOpen(prev => {
      const next = !prev
      if (next) {
        setWalletPopoverOpen(false)
        setCatPopoverOpen(false)
        setCatSearch('')
        setMonedaPopoverOpen(false)
      }
      return next
    })
  }

  const toggleMonedaPopover = (e: React.MouseEvent) => {
    e.stopPropagation()
    setMonedaPopoverOpen(prev => {
      const next = !prev
      if (next) {
        setWalletPopoverOpen(false)
        setCatPopoverOpen(false)
        setCatSearch('')
        setDatePopoverOpen(false)
      }
      return next
    })
  }

  // Debounce para la búsqueda
  useEffect(() => {
    const timer = setTimeout(() => {
      if (localSearch !== (filters.busqueda || '')) {
        onFilterChange({ ...filters, busqueda: localSearch || undefined })
      }
    }, 400)
    return () => clearTimeout(timer)
  }, [localSearch, filters, onFilterChange])

  const [prevBusqueda, setPrevBusqueda] = useState(filters.busqueda || '')
  if ((filters.busqueda || '') !== prevBusqueda) {
    setPrevBusqueda(filters.busqueda || '')
    setLocalSearch(filters.busqueda || '')
    if (filters.busqueda) {
      setMobileSearchOpen(true)
    }
  }

  // Filtrar categorías según tipo activo en filtros y búsqueda rápida
  const filteredCategorias = useMemo(() => {
    let list = categorias
    if (filters.tipo) {
      list = list.filter(c => c.tipo === filters.tipo)
    }
    if (catSearch.trim()) {
      const q = catSearch.trim().toLowerCase()
      list = list.filter(c => c.nombre.toLowerCase().includes(q))
    }
    return list
  }, [categorias, filters.tipo, catSearch])

  const egresoCategorias = useMemo(() => {
    return filteredCategorias.filter(c => c.tipo === 'egreso')
  }, [filteredCategorias])

  const ingresoCategorias = useMemo(() => {
    return filteredCategorias.filter(c => c.tipo === 'ingreso')
  }, [filteredCategorias])

  const sortedBilleteras = useMemo(() => {
    return sortBilleteras(billeteras)
  }, [billeteras])

  const handleTipoChange = (tipo: 'ingreso' | 'egreso' | undefined) => {
    let nextCatId = filters.categoria_id
    let nextCatIds = filters.categoria_ids

    // Limpiar categorías seleccionadas que no pertenezcan al nuevo tipo
    if (tipo && (nextCatId || (nextCatIds && nextCatIds.length > 0))) {
      const allowedCats = categorias.filter(c => c.tipo === tipo).map(c => c.id)
      if (nextCatId && !allowedCats.includes(nextCatId)) {
        nextCatId = undefined
      }
      if (nextCatIds) {
        nextCatIds = nextCatIds.filter(id => allowedCats.includes(id))
        if (nextCatIds.length === 0) nextCatIds = undefined
      }
    }

    onFilterChange({ 
      ...filters, 
      tipo,
      categoria_id: nextCatId,
      categoria_ids: nextCatIds
    })
  }

  const handleBilleteraSelect = (billeteraId?: string) => {
    onFilterChange({ ...filters, billetera_id: billeteraId })
    setWalletPopoverOpen(false)
  }

  const handleBilleteraRemove = () => {
    onFilterChange({ ...filters, billetera_id: undefined })
    setWalletPopoverOpen(false)
  }

  const handleCategoriaSelect = (catId?: string) => {
    onFilterChange({
      ...filters,
      categoria_id: catId,
      categoria_ids: catId ? [catId] : undefined
    })
    setCatPopoverOpen(false)
    setCatSearch('')
  }

  const isCustomDate = Boolean(
    (filters.fecha_desde && (filters.fecha_desde !== periodoActual?.fecha_inicio)) ||
    (filters.fecha_hasta && (filters.fecha_hasta !== periodoActual?.fecha_fin))
  )

  const handleResetDate = () => {
    const desde = periodoActual?.fecha_inicio
    const hasta = periodoActual?.fecha_fin
    setLocalDesde(desde || '')
    setLocalHasta(hasta || '')
    onFilterChange({ ...filters, fecha_desde: desde, fecha_hasta: hasta })
    setDatePopoverOpen(false)
  }

  const handleApplyPreset = (preset: 'ciclo' | 'ciclo_anterior' | 'ultimos_30d') => {
    const today = new Date()
    let desde: string
    let hasta: string

    if (preset === 'ciclo') {
      if (periodoActual?.fecha_inicio && periodoActual?.fecha_fin) {
        desde = periodoActual.fecha_inicio
        hasta = periodoActual.fecha_fin
      } else {
        const firstDay = new Date(today.getFullYear(), today.getMonth(), 1)
        const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0)
        desde = toISODateString(firstDay)
        hasta = toISODateString(lastDay)
      }
    } else if (preset === 'ciclo_anterior') {
      if (periodoActual?.ciclo_anterior_inicio && periodoActual?.ciclo_anterior_fin) {
        desde = periodoActual.ciclo_anterior_inicio
        hasta = periodoActual.ciclo_anterior_fin
      } else {
        const firstDay = new Date(today.getFullYear(), today.getMonth() - 1, 1)
        const lastDay = new Date(today.getFullYear(), today.getMonth(), 0)
        desde = toISODateString(firstDay)
        hasta = toISODateString(lastDay)
      }
    } else {
      const past = new Date(today)
      past.setDate(today.getDate() - 30)
      desde = toISODateString(past)
      hasta = toISODateString(today)
    }

    setLocalDesde(desde)
    setLocalHasta(hasta)
    onFilterChange({ ...filters, fecha_desde: desde, fecha_hasta: hasta })
    setDatePopoverOpen(false)
  }

  const handleDateSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    onFilterChange({ ...filters, fecha_desde: localDesde || undefined, fecha_hasta: localHasta || undefined })
    setDatePopoverOpen(false)
  }

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLocalSearch(e.target.value)
  }

  const handleOpenMobileSearch = () => {
    setMobileSearchOpen(true)
    setTimeout(() => {
      searchInputRef.current?.focus()
    }, 50)
  }

  const handleCloseMobileSearch = () => {
    setMobileSearchOpen(false)
    setLocalSearch('')
    onFilterChange({ ...filters, busqueda: undefined })
  }

  const activeBilletera = billeteras.find(b => b.id === filters.billetera_id)
  const activeCategoria = categorias.find(c => c.id === filters.categoria_id)

  const renderBilleterasList = () => (
    <div ref={walletListRef} className={styles.popoverList}>
      <button
        type="button"
        className={`${styles.popoverItem} ${!filters.billetera_id ? styles.popoverItemActive : ''}`}
        onClick={() => handleBilleteraSelect(undefined)}
      >
        Todas las billeteras
      </button>
      {sortedBilleteras.map(bill => {
        const bank = bancoDeCuenta(bill)
        const logoUrl = bank ? getBankLogoUrl(bank.logoPath) : ''
        return (
          <button
            key={bill.id}
            type="button"
            className={`${styles.popoverItem} ${filters.billetera_id === bill.id ? styles.popoverItemActive : ''}`}
            onClick={() => handleBilleteraSelect(bill.id)}
          >
            {bill.es_efectivo ? (
              <Banknote size={15} />
            ) : logoUrl ? (
              <img
                src={logoUrl}
                alt=""
                aria-hidden="true"
                style={{ width: 15, height: 15, objectFit: 'contain' }}
              />
            ) : (
              <Wallet size={15} />
            )}
            <span
              className={styles.popoverItemText}
              title={nombreCuenta(bill)}
            >
              {nombreCuenta(bill)}
            </span>
            {bill.es_principal && (
              <Star size={12} strokeWidth={2.2} className={styles.starIcon} title="Billetera principal" />
            )}
            {bill.es_inversion && (
              <TrendingUp size={12} strokeWidth={2.2} className={styles.inversionIcon} title="Cuenta de inversión" />
            )}
          </button>
        )
      })}
    </div>
  )

  const renderCategoriasList = () => {
    const isAllSelected = !filters.categoria_id && (!filters.categoria_ids || filters.categoria_ids.length === 0)

    return (
      <div className={styles.catPopoverContent}>
        {/* Barra de búsqueda rápida de categorías */}
        <div className={styles.popoverSearchBox}>
          <Search size={13} className={styles.popoverSearchIcon} />
          <input
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            className={styles.popoverSearchInput}
            placeholder="Buscar categoría..."
            aria-label="Buscar categoría"
            value={catSearch}
            onChange={(e) => setCatSearch(e.target.value)}
            autoFocus={esPunteroFino()}
          />
          {catSearch && (
            <IconButton
              variant="ghost"
              size="sm"
              onClick={() => setCatSearch('')}
              aria-label="Limpiar búsqueda de categoría"
            >
              <X size={12} aria-hidden="true" />
            </IconButton>
          )}
        </div>

        <div ref={catListRef} className={styles.popoverList}>
          {!catSearch && (
            <button
              type="button"
              className={`${styles.popoverItem} ${isAllSelected ? styles.popoverItemActive : ''}`}
              onClick={() => handleCategoriaSelect(undefined)}
            >
              <span className={styles.popoverItemText}>Todas las categorías</span>
              {isAllSelected && <Check size={14} className={styles.itemCheck} />}
            </button>
          )}

          {/* Si filters.tipo está definido, renderizar lista directa */}
          {filters.tipo ? (
            filteredCategorias.length === 0 ? (
              <div className={styles.popoverEmpty}>No se encontraron categorías</div>
            ) : (
              filteredCategorias.map(cat => {
                const isSelected = filters.categoria_id === cat.id || filters.categoria_ids?.includes(cat.id)
                return (
                  <button
                    key={cat.id}
                    type="button"
                    className={`${styles.popoverItem} ${isSelected ? styles.popoverItemActive : ''}`}
                    onClick={() => handleCategoriaSelect(cat.id)}
                  >
                    <CategoriaIcon nombre={cat.nombre} size={16} />
                    <span className={styles.popoverItemText}>{cat.nombre}</span>
                    {isSelected && <Check size={14} className={styles.itemCheck} />}
                  </button>
                )
              })
            )
          ) : (
            /* Si no hay tipo seleccionado (Todos), agrupar por Gastos e Ingresos para eliminar ambigüedad */
            <>
              {egresoCategorias.length > 0 && (
                <div className={styles.catGroup}>
                  <div className={styles.catGroupHeader}>
                    <span>Gastos</span>
                    <span className={styles.catGroupCount}>{egresoCategorias.length}</span>
                  </div>
                  {egresoCategorias.map(cat => {
                    const isSelected = filters.categoria_id === cat.id || filters.categoria_ids?.includes(cat.id)
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        className={`${styles.popoverItem} ${isSelected ? styles.popoverItemActive : ''}`}
                        onClick={() => handleCategoriaSelect(cat.id)}
                      >
                        <CategoriaIcon nombre={cat.nombre} size={16} />
                        <span className={styles.popoverItemText}>{cat.nombre}</span>
                        {isSelected && <Check size={14} className={styles.itemCheck} />}
                      </button>
                    )
                  })}
                </div>
              )}

              {ingresoCategorias.length > 0 && (
                <div className={styles.catGroup}>
                  <div className={styles.catGroupHeader}>
                    <span>Ingresos</span>
                    <span className={styles.catGroupCount}>{ingresoCategorias.length}</span>
                  </div>
                  {ingresoCategorias.map(cat => {
                    const isSelected = filters.categoria_id === cat.id || filters.categoria_ids?.includes(cat.id)
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        className={`${styles.popoverItem} ${isSelected ? styles.popoverItemActive : ''}`}
                        onClick={() => handleCategoriaSelect(cat.id)}
                      >
                        <CategoriaIcon nombre={cat.nombre} size={16} />
                        <span className={styles.popoverItemText}>{cat.nombre}</span>
                        {isSelected && <Check size={14} className={styles.itemCheck} />}
                      </button>
                    )
                  })}
                </div>
              )}

              {filteredCategorias.length === 0 && (
                <div className={styles.popoverEmpty}>No se encontraron categorías</div>
              )}
            </>
          )}
        </div>
      </div>
    )
  }

  const renderDateForm = () => (
    <div className={styles.datePopoverContainer}>
      <div className={styles.desktopPresetsRow}>
        <button type="button" className={styles.desktopPresetBtn} onClick={() => handleApplyPreset('ciclo')}>
          Este ciclo
        </button>
        <button type="button" className={styles.desktopPresetBtn} onClick={() => handleApplyPreset('ciclo_anterior')}>
          Ciclo anterior
        </button>
        <button
          type="button"
          className={styles.desktopPresetBtn}
          style={{ gridColumn: '1 / -1' }}
          onClick={() => handleApplyPreset('ultimos_30d')}
        >
          Últimos 30 días
        </button>
      </div>

      <form onSubmit={handleDateSubmit} noValidate className={styles.dateGroup}>
        <DateInput
          id="filter-desde"
          label="Desde"
          name="desde"
          value={localDesde}
          onChange={(val) => setLocalDesde(val)}
        />
        <DateInput
          id="filter-hasta"
          label="Hasta"
          name="hasta"
          value={localHasta}
          onChange={(val) => setLocalHasta(val)}
        />
        <button type="submit" className={styles.dateSubmitBtn}>
          Aplicar
        </button>
      </form>
    </div>
  )

  return (
    <>
      <div className={styles.filterBar}>
        {esCelular ? (
          <>
            {/* Mobile Filter Controls Bar (Visible only on mobile when search is NOT expanded) */}
            <div className={`${styles.mobileControlsBar} ${mobileSearchOpen ? styles.mobileControlsHidden : ''}`}>
              <div className={styles.mobileLeftActions}>
                <button
                  type="button"
                  className={styles.mobileFilterBtn}
                  onClick={() => open('transaccionFilters', {
                    data: {
                      filters,
                      onFilterChange,
                      onClear,
                      billeteras,
                      categorias,
                      hasActiveFilters,
                      showMonedaFilter,
                    },
                  })}
                  aria-label="Abrir filtros"
                >
                  <Filter size={16} />
                  <span>Filtros</span>
                </button>

                {hasActiveFilters && (
                  <button type="button" className={styles.clearBtnMobileInline} onClick={onClear}>
                    Limpiar
                  </button>
                )}
              </div>

              <IconButton
                variant="subtle"
                size="md"
                onClick={handleOpenMobileSearch}
                aria-label="Buscar"
              >
                <Search size={16} aria-hidden="true" />
              </IconButton>
            </div>

            {/* Mobile Expanded Search Bar */}
            <div className={`${styles.mobileExpandedSearch} ${mobileSearchOpen ? styles.mobileExpandedSearchActive : ''}`}>
              <Search size={16} className={styles.mobileExpandedSearchIcon} />
              <input
                ref={searchInputRef}
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                className={styles.mobileExpandedSearchInput}
                aria-label="Buscar transacciones"
                placeholder="Buscar transacciones..."
                value={localSearch}
                onChange={handleSearchChange}
              />
              <IconButton
                variant="close"
                size="sm"
                className={styles.mobileExpandedSearchDismissPos}
                onClick={handleCloseMobileSearch}
                aria-label="Cerrar búsqueda"
              />
            </div>
          </>
        ) : (
          <>
            {/* Desktop-only filters group */}
            <div className={styles.desktopFilterGroup}>
          <SegmentedControl<'todos' | 'egreso' | 'ingreso'>
            options={[
              { value: 'todos', label: 'Todos' },
              { value: 'egreso', label: 'Egresos' },
              { value: 'ingreso', label: 'Ingresos' },
            ]}
            value={filters.tipo ?? 'todos'}
            onChange={(v) => handleTipoChange(v === 'todos' ? undefined : v)}
            ariaLabel="Filtrar por tipo"
            size="sm"
          />

          {/* Billetera Popover */}
          <div className={`${styles.pill} ${styles.pillRelative} ${activeBilletera ? styles.pillActive : ''}`} ref={walletRef}>
            <button 
              type="button"
              className={styles.pillIconFlex} 
              onClick={toggleWalletPopover}
              aria-expanded={walletPopoverOpen}
              aria-haspopup="dialog"
            >
              <Wallet size={14} className={styles.pillIcon} />
              <span
                className={styles.pillText}
                title={activeBilletera ? (nombreCuenta(activeBilletera)) : 'Billetera'}
              >
                {activeBilletera 
                  ? (nombreCuenta(activeBilletera))
                  : 'Billetera'}
              </span>
              <ChevronDown size={14} className={styles.pillChevron} />
            </button>
            {activeBilletera && (
              <IconButton
                variant="ghost"
                size="sm"
                className={styles.pillRemoveTone}
                onClick={(e) => { e.stopPropagation(); handleBilleteraRemove(); }}
                aria-label="Remover filtro de billetera"
              >
                <X size={13} aria-hidden="true" />
              </IconButton>
            )}
            {walletPresence.shouldRender && (
              <div
                ref={walletPopoverRef}
                className={`${styles.popover} ${styles.popoverDesktopOnly}`}
                data-placement="bottom"
                data-closing={walletPresence.isClosing ? 'true' : undefined}
                onAnimationEnd={walletPresence.onAnimationEnd}
              >
                <div className={styles.popoverTitle}>Billetera / Cuenta</div>
                {renderBilleterasList()}
              </div>
            )}
          </div>

          {/* Categoría Popover */}
          <div 
            className={`${styles.pill} ${styles.pillRelative} ${((filters.categoria_ids && filters.categoria_ids.length > 0) || activeCategoria) ? styles.pillActive : ''}`} 
            ref={catRef}
          >
            <button
              type="button"
              className={styles.pillIconFlex} 
              onClick={toggleCatPopover}
              aria-expanded={catPopoverOpen}
              aria-haspopup="dialog"
            >
              <CategoriaIcon 
                nombre={activeCategoria?.nombre} 
                size={14} 
              />
              <span
                className={styles.pillText}
                title={filters.categoria_ids && filters.categoria_ids.length > 1
                  ? `${filters.categoria_ids.length} categorías`
                  : activeCategoria
                  ? activeCategoria.nombre
                  : 'Categoría'}
              >
                {filters.categoria_ids && filters.categoria_ids.length > 1
                  ? `${filters.categoria_ids.length} cat.`
                  : activeCategoria
                  ? activeCategoria.nombre
                  : 'Categoría'}
              </span>
              <ChevronDown size={14} className={styles.pillChevron} />
            </button>
            {((filters.categoria_ids && filters.categoria_ids.length > 0) || activeCategoria) && (
              <IconButton
                variant="ghost"
                size="sm"
                className={styles.pillRemoveTone}
                onClick={(e) => {
                  e.stopPropagation()
                  handleCategoriaSelect(undefined)
                }}
                aria-label="Remover filtro de categoría"
              >
                <X size={13} aria-hidden="true" />
              </IconButton>
            )}
            {catPresence.shouldRender && (
              <div
                ref={catPopoverRef}
                className={`${styles.popover} ${styles.popoverDesktopOnly} ${styles.catPopover}`}
                data-placement="bottom"
                data-closing={catPresence.isClosing ? 'true' : undefined}
                onAnimationEnd={catPresence.onAnimationEnd}
              >
                <div className={styles.popoverTitleRow}>
                  <div className={styles.popoverTitle}>
                    {filters.tipo === 'egreso' ? 'Categorías de gasto' : filters.tipo === 'ingreso' ? 'Categorías de ingreso' : 'Categorías'}
                  </div>
                  {((filters.categoria_ids && filters.categoria_ids.length > 0) || activeCategoria) && (
                    <button
                      type="button"
                      className={styles.popoverClearBtn}
                      onClick={() => handleCategoriaSelect(undefined)}
                    >
                      Limpiar
                    </button>
                  )}
                </div>
                {renderCategoriasList()}
              </div>
            )}
          </div>

          {/* Período Popover */}
          <div className={`${styles.pill} ${styles.pillRelative} ${isCustomDate ? styles.pillActive : ''}`} ref={dateRef}>
            <button
              type="button"
              className={styles.pillIconFlex} 
              onClick={toggleDatePopover}
              aria-expanded={datePopoverOpen}
              aria-haspopup="dialog"
            >
              <Calendar size={14} className={styles.pillIcon} />
              <span className={styles.pillText}>Período</span>
              <ChevronDown size={14} className={styles.pillChevron} />
            </button>
            {isCustomDate && (
              <IconButton
                variant="ghost"
                size="sm"
                className={styles.pillRemoveTone}
                onClick={(e) => {
                  e.stopPropagation()
                  handleResetDate()
                }}
                aria-label="Restablecer período al ciclo actual"
              >
                <X size={13} aria-hidden="true" />
              </IconButton>
            )}
            {datePresence.shouldRender && (
              <div
                ref={datePopoverRef}
                className={`${styles.popover} ${styles.popoverDesktopOnly} ${styles.popoverRight}`}
                data-placement="bottom"
                data-closing={datePresence.isClosing ? 'true' : undefined}
                onAnimationEnd={datePresence.onAnimationEnd}
              >
                <div className={styles.popoverTitle}>Rango de fechas</div>
                {renderDateForm()}
              </div>
            )}
          </div>

          {/* Moneda Popover */}
          {showMonedaFilter && (
            <div className={`${styles.pill} ${styles.pillRelative} ${filters.moneda ? styles.pillActive : ''}`} ref={monedaRef}>
              <button
                type="button"
                className={styles.pillIconFlex} 
                onClick={toggleMonedaPopover}
                aria-expanded={monedaPopoverOpen}
                aria-haspopup="dialog"
              >
                <DollarSign size={14} className={styles.pillIcon} />
                <span className={styles.pillText}>
                  {filters.moneda ? (filters.moneda === 'ARS' ? 'Pesos' : 'Dólares') : 'Moneda'}
                </span>
                <ChevronDown size={14} className={styles.pillChevron} />
              </button>
              {filters.moneda && (
                <IconButton
                  variant="ghost"
                  size="sm"
                  className={styles.pillRemoveTone}
                  onClick={(e) => {
                    e.stopPropagation()
                    onFilterChange({ ...filters, moneda: undefined })
                    setMonedaPopoverOpen(false)
                  }}
                  aria-label="Remover filtro de moneda"
                >
                  <X size={13} aria-hidden="true" />
                </IconButton>
              )}
              {monedaPresence.shouldRender && (
                <div
                  ref={monedaPopoverRef}
                  className={`${styles.popover} ${styles.popoverDesktopOnly} ${styles.popoverRight}`}
                  data-placement="bottom"
                  data-closing={monedaPresence.isClosing ? 'true' : undefined}
                  onAnimationEnd={monedaPresence.onAnimationEnd}
                >
                  <div className={styles.popoverTitle}>Moneda</div>
                  <div ref={monedaListRef} className={styles.popoverList}>
                    <button
                      type="button"
                      className={`${styles.popoverItem} ${!filters.moneda ? styles.popoverItemActive : ''}`}
                      onClick={() => { onFilterChange({ ...filters, moneda: undefined }); setMonedaPopoverOpen(false); }}
                    >
                      Todas las monedas
                    </button>
                    <button
                      type="button"
                      className={`${styles.popoverItem} ${filters.moneda === 'ARS' ? styles.popoverItemActive : ''}`}
                      onClick={() => { onFilterChange({ ...filters, moneda: 'ARS' }); setMonedaPopoverOpen(false); }}
                    >
                      Pesos
                    </button>
                    <button
                      type="button"
                      className={`${styles.popoverItem} ${filters.moneda === 'USD' ? styles.popoverItemActive : ''}`}
                      onClick={() => { onFilterChange({ ...filters, moneda: 'USD' }); setMonedaPopoverOpen(false); }}
                    >
                      Dólares
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {filters.estado_verificacion === 'pendiente' && (
            <div className={`${styles.pill} ${styles.pillActive}`}>
              <span className={styles.pillText}>Pendientes IA</span>
              <IconButton
                variant="ghost"
                size="sm"
                className={styles.pillRemoveTone}
                onClick={() => onFilterChange({ ...filters, estado_verificacion: undefined })}
                aria-label="Remover filtro"
              >
                <X size={14} aria-hidden="true" />
              </IconButton>
            </div>
          )}

          {hasActiveFilters && (
            <button type="button" className={`${styles.clearBtn} ${styles.desktopOnlyBtn}`} onClick={onClear}>
              Limpiar filtros
            </button>
          )}
        </div>

            {/* Search input (Desktop only) */}
            <div className={styles.searchContainerDesktop} data-has-value={Boolean(localSearch)}>
              <Search size={14} className={styles.searchIcon} />
              <input
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                className={styles.searchInput}
                placeholder="Buscar..."
                aria-label="Buscar transacciones"
                title="Buscar transacción"
                value={localSearch}
                onChange={handleSearchChange}
              />
              {localSearch && (
                <IconButton
                  variant="close"
                  size="sm"
                  className={styles.clearSearchPos}
                  onClick={() => {
                    setLocalSearch('')
                    onFilterChange({ ...filters, busqueda: undefined })
                  }}
                  aria-label="Limpiar búsqueda"
                >
                  <X size={12} aria-hidden="true" />
                </IconButton>
              )}
            </div>
          </>
        )}
      </div>
    </>
  )
}
