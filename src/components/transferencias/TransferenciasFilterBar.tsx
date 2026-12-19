import React, { useState, useRef, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { Search, X, Filter, Calendar, ChevronDown } from '@/components/ui/icons'
import { IconButton } from '@/components/ui'
import type { Billetera } from '@/types'
import { TransferenciasFilterMobileModal } from './TransferenciasFilterMobileModal'
import SegmentedControl from '@/components/ui/SegmentedControl'
import styles from './TransferenciasFilterBar.module.css'
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence'
import { POPOVER_EXIT_MS } from '@/utils/motionTimings'
import { useViewport } from '@/hooks/useViewport'

function useClickOutside(
  triggerRef: React.RefObject<HTMLElement | null>,
  popoverRef: React.RefObject<HTMLElement | null>,
  handler: () => void,
  active: boolean,
) {
  useEffect(() => {
    if (!active) return
    const listener = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node
      if (
        (triggerRef.current && triggerRef.current.contains(target)) ||
        (popoverRef.current && popoverRef.current.contains(target))
      ) {
        return
      }
      handler()
    }
    const keyListener = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handler()
    }
    document.addEventListener('mousedown', listener)
    document.addEventListener('touchstart', listener)
    document.addEventListener('keydown', keyListener)
    return () => {
      document.removeEventListener('mousedown', listener)
      document.removeEventListener('touchstart', listener)
      document.removeEventListener('keydown', keyListener)
    }
  }, [triggerRef, popoverRef, handler, active])
}

export type TipoOperacionFilter = 'todas' | 'cuentas' | 'fx'
export type PeriodoPresetFilter = 'ciclo' | 'ciclo_anterior' | 'ultimos_30d' | 'todos'

export interface TransferenciasFilterBarProps {
  busqueda: string
  onBusquedaChange: (val: string) => void
  tipoOperacion: TipoOperacionFilter
  onTipoOperacionChange: (val: TipoOperacionFilter) => void
  billeteraId?: string | undefined
  onBilleteraChange?: (id: string | undefined) => void
  periodoPreset?: PeriodoPresetFilter
  onPeriodoPresetChange?: (preset: PeriodoPresetFilter) => void
  billeteras?: Billetera[]
  counts?: { total: number; cuentas: number; fx: number }
  hasActiveFilters?: boolean
  onClearFilters?: () => void
  totalARS?: number
  totalUSD?: number
  hasCicloConfigurado?: boolean
}

export const TransferenciasFilterBar: React.FC<TransferenciasFilterBarProps> = ({
  busqueda,
  onBusquedaChange,
  tipoOperacion,
  onTipoOperacionChange,
  billeteraId,
  onBilleteraChange,
  periodoPreset = 'ciclo',
  onPeriodoPresetChange,
  billeteras = [],
  hasActiveFilters = false,
  onClearFilters,
}) => {
  const { esCelular } = useViewport()
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false)
  const [datePopoverOpen, setDatePopoverOpen] = useState(false)
  const {
    shouldRender: shouldRenderDatePopover,
    isClosing: isClosingDatePopover,
    onAnimationEnd: onDatePopoverAnimationEnd,
  } = useAnimatedPresence(datePopoverOpen && !esCelular, POPOVER_EXIT_MS + 60)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const dateRef = useRef<HTMLDivElement>(null)
  const datePopoverRef = useRef<HTMLDivElement | null>(null)

  const closeDatePopover = useCallback(() => setDatePopoverOpen(false), [])

  // Calcula posición fija del popover de período acotada al viewport
  const updateDatePopoverPosition = useCallback(() => {
    if (esCelular || !dateRef.current || !datePopoverRef.current) return
    const triggerRect = dateRef.current.getBoundingClientRect()
    const popoverRect = datePopoverRef.current.getBoundingClientRect()
    const margin = 8
    const gap = 8
    const popWidth = popoverRect.width || 250
    const popHeight = popoverRect.height || 130

    const spaceBelow = window.innerHeight - triggerRect.bottom - margin
    const spaceAbove = triggerRect.top - margin
    const openUp = spaceBelow < popHeight && spaceAbove > spaceBelow
    const rawTop = openUp ? triggerRect.top - gap - popHeight : triggerRect.bottom + gap
    const top = Math.max(margin, Math.min(rawTop, window.innerHeight - margin - popHeight))
    const left = Math.max(margin, Math.min(triggerRect.left, window.innerWidth - margin - popWidth))

    datePopoverRef.current.dataset.placement = openUp ? 'top' : 'bottom'
    datePopoverRef.current.style.top = `${top}px`
    datePopoverRef.current.style.left = `${left}px`
  }, [esCelular])

  const datePopoverCallbackRef = useCallback((node: HTMLDivElement | null) => {
    datePopoverRef.current = node
    if (node) {
      updateDatePopoverPosition()
    }
  }, [updateDatePopoverPosition])

  useClickOutside(dateRef, datePopoverRef, closeDatePopover, datePopoverOpen && !esCelular)

  useEffect(() => {
    if (!datePopoverOpen || esCelular) return
    updateDatePopoverPosition()
    window.addEventListener('resize', updateDatePopoverPosition)
    window.addEventListener('scroll', updateDatePopoverPosition, true)
    return () => {
      window.removeEventListener('resize', updateDatePopoverPosition)
      window.removeEventListener('scroll', updateDatePopoverPosition, true)
    }
  }, [datePopoverOpen, esCelular, updateDatePopoverPosition])

  const getPeriodoLabel = (preset: PeriodoPresetFilter) => {
    switch (preset) {
      case 'ciclo':
        return 'Este ciclo'
      case 'ciclo_anterior':
        return 'Ciclo anterior'
      case 'ultimos_30d':
        return 'Últimos 30 días'
      case 'todos':
        return 'Todos'
      default:
        return 'Período'
    }
  }

  const handleOpenMobileSearch = () => {
    setMobileSearchOpen(true)
    setTimeout(() => {
      searchInputRef.current?.focus()
    }, 50)
  }

  const handleCloseMobileSearch = () => {
    setMobileSearchOpen(false)
    onBusquedaChange('')
  }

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
                  className={`${styles.mobileFilterBtn} ${hasActiveFilters ? styles.mobileFilterBtnActive : ''}`}
                  onClick={() => setIsFilterModalOpen(true)}
                  aria-label="Abrir filtros"
                >
                  <Filter size={16} />
                  <span>Filtros</span>
                  {hasActiveFilters && <span className={styles.filterBadgeDot} />}
                </button>

                {hasActiveFilters && onClearFilters && (
                  <button
                    type="button"
                    className={styles.clearBtnMobileInline}
                    onClick={onClearFilters}
                  >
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
                aria-label="Buscar transferencias"
                placeholder="Buscar..."
                title="Buscar"
                value={busqueda}
                onChange={(e) => onBusquedaChange(e.target.value)}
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
            {/* Desktop Filter Group (matching transacciones style) */}
            <div className={styles.desktopFilterGroup}>
          <SegmentedControl<TipoOperacionFilter>
            options={[
              { value: 'todas', label: 'Todas' },
              { value: 'cuentas', label: 'Entre mis cuentas' },
              { value: 'fx', label: 'Compra/Venta Dólares' },
            ]}
            value={tipoOperacion}
            onChange={onTipoOperacionChange}
            ariaLabel="Filtrar por tipo de transferencia"
            size="sm"
          />

          {/* Período Dropdown Pill (matching Transacciones) */}
          {onPeriodoPresetChange && (
            <div
              className={`${styles.pill} ${periodoPreset !== 'ciclo' ? styles.pillActive : ''}`}
              ref={dateRef}
            >
              <div
                className={styles.pillIconFlex}
                onClick={() => setDatePopoverOpen(!datePopoverOpen)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setDatePopoverOpen(!datePopoverOpen)
                  }
                }}
                aria-haspopup="true"
                aria-expanded={datePopoverOpen}
              >
                <Calendar size={14} className={styles.pillIcon} />
                <span className={styles.pillText} title={getPeriodoLabel(periodoPreset)}>{getPeriodoLabel(periodoPreset)}</span>
                <ChevronDown size={14} className={styles.pillChevron} />
              </div>

              {periodoPreset !== 'ciclo' && (
                <IconButton
                  variant="ghost"
                  size="sm"
                  className={styles.pillRemoveTone}
                  onClick={(e) => {
                    e.stopPropagation()
                    onPeriodoPresetChange('ciclo')
                  }}
                  aria-label="Restablecer período al ciclo actual"
                >
                  <X size={13} aria-hidden="true" />
                </IconButton>
              )}

              {shouldRenderDatePopover && typeof document !== 'undefined' && createPortal(
                <div
                  ref={datePopoverCallbackRef}
                  className={`${styles.popover} ${styles.popoverDate}`}
                  data-closing={isClosingDatePopover ? 'true' : undefined}
                  onAnimationEnd={onDatePopoverAnimationEnd}
                >
                  <div className={styles.popoverTitle}>Período</div>
                  <div className={styles.desktopPresetsRow}>
                    <button
                      type="button"
                      className={`${styles.desktopPresetBtn} ${periodoPreset === 'ciclo' ? styles.desktopPresetBtnActive : ''}`}
                      onClick={() => {
                        onPeriodoPresetChange('ciclo')
                        setDatePopoverOpen(false)
                      }}
                    >
                      Este ciclo
                    </button>
                    <button
                      type="button"
                      className={`${styles.desktopPresetBtn} ${periodoPreset === 'ciclo_anterior' ? styles.desktopPresetBtnActive : ''}`}
                      onClick={() => {
                        onPeriodoPresetChange('ciclo_anterior')
                        setDatePopoverOpen(false)
                      }}
                    >
                      Ciclo anterior
                    </button>
                    <button
                      type="button"
                      className={`${styles.desktopPresetBtn} ${periodoPreset === 'ultimos_30d' ? styles.desktopPresetBtnActive : ''}`}
                      onClick={() => {
                        onPeriodoPresetChange('ultimos_30d')
                        setDatePopoverOpen(false)
                      }}
                    >
                      Últimos 30 días
                    </button>
                    <button
                      type="button"
                      className={`${styles.desktopPresetBtn} ${periodoPreset === 'todos' ? styles.desktopPresetBtnActive : ''}`}
                      onClick={() => {
                        onPeriodoPresetChange('todos')
                        setDatePopoverOpen(false)
                      }}
                    >
                      Todos
                    </button>
                  </div>
                </div>,
                document.body,
              )}
            </div>
          )}
        </div>

            {/* Search Input (Desktop) */}
            <div className={styles.searchContainerDesktop} data-has-value={!!busqueda}>
              <Search size={14} className={styles.searchIcon} />
              <input
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                className={styles.searchInput}
                aria-label="Buscar transferencias"
                placeholder="Buscar..."
                title="Buscar"
                value={busqueda}
                onChange={(e) => onBusquedaChange(e.target.value)}
              />
              {busqueda && (
                <IconButton
                  variant="close"
                  size="sm"
                  className={styles.clearSearchPos}
                  onClick={() => onBusquedaChange('')}
                  aria-label="Limpiar búsqueda"
                >
                  <X size={12} aria-hidden="true" />
                </IconButton>
              )}
            </div>
          </>
        )}
      </div>

      {/* Mobile Filters Modal */}
      {esCelular && (
        <TransferenciasFilterMobileModal
          isOpen={isFilterModalOpen}
          onClose={() => setIsFilterModalOpen(false)}
          tipoOperacion={tipoOperacion}
          onTipoOperacionChange={onTipoOperacionChange}
          billeteraId={billeteraId}
          onBilleteraChange={onBilleteraChange || (() => {})}
          periodoPreset={periodoPreset}
          onPeriodoPresetChange={onPeriodoPresetChange}
          billeteras={billeteras}
          hasActiveFilters={hasActiveFilters}
          onClear={onClearFilters || (() => {})}
        />
      )}
    </>
  )
}

export default TransferenciasFilterBar
