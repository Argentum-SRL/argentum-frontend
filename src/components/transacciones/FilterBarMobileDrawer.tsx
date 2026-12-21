import { useState, useMemo } from 'react'
import { Check, X, Wallet, Banknote, ArrowUpRight, ArrowDownLeft, ChevronDown, Star, TrendingUp } from '@/components/ui/icons'
import Modal from '@/components/ui/Modal/Modal'
import { CategoriaIcon } from '@/components/ui/CategoriaIcon'
import type { TransaccionFilters } from '@/services/transaccion.service'
import type { Billetera, Categoria } from '@/types'
import { usePeriodoActual } from '@/hooks/usePeriodoActual'
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence'
import { POPOVER_EXIT_MS } from '@/utils/motionTimings'
import { getBankLogoUrl, sortBilleteras, bancoDeCuenta } from '@/lib/utils/billeteras.utils'
import styles from './FilterBar.module.css'
import { DateInput, Button, IconButton, ModalFooter, Collapsible } from '@/components/ui'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { toISODateString, formatMonto } from '@/utils/format'
import { nombreCuenta } from '@/lib/utils/cuentas.utils'

/**
 * Función pura que calcula el rango de fechas {desde, hasta} para cada preset.
 */
function calcularRangoPreset(
  preset: 'ciclo' | 'ciclo_anterior' | 'ultimos_30d',
  periodoActual?: {
    fecha_inicio?: string
    fecha_fin?: string
    ciclo_anterior_inicio?: string
    ciclo_anterior_fin?: string
  } | null
): { desde: string; hasta: string } {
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
    // ultimos_30d
    const past = new Date(today)
    past.setDate(today.getDate() - 30)
    desde = toISODateString(past)
    hasta = toISODateString(today)
  }

  return { desde, hasta }
}

interface FilterBarMobileDrawerProps {
  isOpen: boolean
  onClose: () => void
  filters?: TransaccionFilters
  onFilterChange: (newFilters: TransaccionFilters) => void
  onClear: () => void
  billeteras?: Billetera[]
  categorias?: Categoria[]
  hasActiveFilters?: boolean
  showMonedaFilter?: boolean
}

export default function FilterBarMobileDrawer({
  isOpen,
  onClose,
  filters = {},
  onFilterChange,
  onClear,
  billeteras = [],
  categorias = [],
  hasActiveFilters = false,
  showMonedaFilter = false,
}: FilterBarMobileDrawerProps) {
  const { periodo: periodoActual } = usePeriodoActual()

  const safeBilleteras = useMemo(() => sortBilleteras(Array.isArray(billeteras) ? billeteras : []), [billeteras])
  const safeCategorias = useMemo(() => (Array.isArray(categorias) ? categorias : []), [categorias])

  const [prevIsOpen, setPrevIsOpen] = useState(isOpen)
  const [localFilters, setLocalFilters] = useState<TransaccionFilters>(() => ({ ...filters }))
  const [isAccountsOpen, setIsAccountsOpen] = useState(false)
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false)
  const accountsPresence = useAnimatedPresence(isAccountsOpen, POPOVER_EXIT_MS + 60)
  const categoriesPresence = useAnimatedPresence(isCategoriesOpen, POPOVER_EXIT_MS + 60)

  // Sincronizar estado local al abrir el modal (render-phase adjustment)
  if (prevIsOpen !== isOpen) {
    setPrevIsOpen(isOpen)
    if (isOpen) {
      setLocalFilters({ ...filters })
      setIsAccountsOpen(false)
      setIsCategoriesOpen(false)
    }
  }

  const handleTipoChange = (tipo: 'ingreso' | 'egreso' | undefined) => {
    setLocalFilters((prev) => {
      let nextCatId = prev.categoria_id
      let nextCatIds = prev.categoria_ids

      if (tipo && (nextCatId || (nextCatIds && nextCatIds.length > 0))) {
        const allowedCats = safeCategorias.filter((c) => c && c.tipo === tipo).map((c) => c.id)
        if (nextCatId && !allowedCats.includes(nextCatId)) {
          nextCatId = undefined
        }
        if (nextCatIds) {
          nextCatIds = nextCatIds.filter((id) => allowedCats.includes(id))
          if (nextCatIds.length === 0) nextCatIds = undefined
        }
      }

      return {
        ...prev,
        tipo,
        categoria_id: nextCatId,
        categoria_ids: nextCatIds,
      }
    })
  }

  const handleBilleteraSelect = (billeteraId?: string) => {
    setLocalFilters((prev) => ({ ...prev, billetera_id: billeteraId }))
  }

  const handleToggleCategory = (catId: string) => {
    setLocalFilters((prev) => {
      const current = prev.categoria_ids || (prev.categoria_id ? [prev.categoria_id] : [])
      const next = current.includes(catId)
        ? current.filter((id) => id !== catId)
        : [...current, catId]
      return {
        ...prev,
        categoria_id: next.length === 1 ? next[0] : undefined,
        categoria_ids: next.length > 0 ? next : undefined,
      }
    })
  }

  const handleClearCategories = () => {
    setLocalFilters((prev) => ({
      ...prev,
      categoria_id: undefined,
      categoria_ids: undefined,
    }))
  }

  const handleApplyPreset = (preset: 'ciclo' | 'ciclo_anterior' | 'ultimos_30d') => {
    const { desde, hasta } = calcularRangoPreset(preset, periodoActual)
    setLocalFilters((prev) => ({
      ...prev,
      fecha_desde: desde,
      fecha_hasta: hasta,
    }))
  }

  const presetActual = useMemo<'ciclo' | 'ciclo_anterior' | 'ultimos_30d' | ''>(() => {
    const presets: ('ciclo' | 'ciclo_anterior' | 'ultimos_30d')[] = ['ciclo', 'ciclo_anterior', 'ultimos_30d']
    for (const p of presets) {
      const r = calcularRangoPreset(p, periodoActual)
      if (r.desde === localFilters.fecha_desde && r.hasta === localFilters.fecha_hasta) {
        return p
      }
    }
    return ''
  }, [periodoActual, localFilters.fecha_desde, localFilters.fecha_hasta])

  const handleApply = () => {
    const catIds = localFilters.categoria_ids || (localFilters.categoria_id ? [localFilters.categoria_id] : [])
    const singleCatId = catIds.length === 1 ? catIds[0] : undefined

    onFilterChange({
      ...localFilters,
      categoria_id: singleCatId,
      categoria_ids: catIds.length > 0 ? catIds : undefined,
    })
    onClose()
  }

  const handleClearAll = () => {
    setLocalFilters({
      tipo: undefined,
      moneda: undefined,
      fecha_desde: periodoActual?.fecha_inicio,
      fecha_hasta: periodoActual?.fecha_fin,
      billetera_id: undefined,
      categoria_id: undefined,
      categoria_ids: undefined,
      estado_verificacion: undefined,
      busqueda: undefined,
    })
    onClear()
    onClose()
  }

  const hasLocalActive = useMemo(() => {
    return Object.entries(localFilters).some(([k, v]) => {
      if (k === 'fecha_desde') return periodoActual?.fecha_inicio ? v !== periodoActual.fecha_inicio : Boolean(v)
      if (k === 'fecha_hasta') return periodoActual?.fecha_fin ? v !== periodoActual.fecha_fin : Boolean(v)
      if (Array.isArray(v)) return v.length > 0
      return v !== undefined && v !== ''
    })
  }, [localFilters, periodoActual])

  const selectedCategoriesCount = (localFilters.categoria_ids && Array.isArray(localFilters.categoria_ids) && localFilters.categoria_ids.length > 0)
    ? localFilters.categoria_ids.length
    : (localFilters.categoria_id ? 1 : 0)

  const isAllCategoriesSelected = selectedCategoriesCount === 0

  const visibleCategorias = useMemo(() => {
    return localFilters.tipo 
      ? safeCategorias.filter((c) => c && c.tipo === localFilters.tipo) 
      : safeCategorias
  }, [localFilters.tipo, safeCategorias])

  const egresoCatsMobile = useMemo(() => visibleCategorias.filter((c) => c && c.tipo === 'egreso'), [visibleCategorias])
  const ingresoCatsMobile = useMemo(() => visibleCategorias.filter((c) => c && c.tipo === 'ingreso'), [visibleCategorias])

  const selectedWallet = useMemo(() => {
    return localFilters.billetera_id
      ? safeBilleteras.find((b) => b && b.id === localFilters.billetera_id)
      : undefined
  }, [localFilters.billetera_id, safeBilleteras])

  const walletTriggerLabel = !selectedWallet
    ? `Todas las billeteras (${safeBilleteras.length})`
    : selectedWallet.es_efectivo
      ? `Efectivo ${selectedWallet.moneda === 'ARS' ? 'Pesos' : 'Dólares'}`
      : nombreCuenta(selectedWallet)

  const categoryTriggerLabel = isAllCategoriesSelected
    ? `Todas las categorías (${visibleCategorias.length})`
    : selectedCategoriesCount === 1
      ? (() => {
          const catId = localFilters.categoria_ids?.[0] || localFilters.categoria_id
          const c = safeCategorias.find((x) => x && x.id === catId)
          return c ? c.nombre : '1 categoría'
        })()
      : `${selectedCategoriesCount} categorías seleccionadas`

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Filtros"
      footer={
        <ModalFooter
          secondary={
            <Button
              type="button"
              variant="secondary"
              fullWidth
              onClick={handleClearAll}
              disabled={!(hasActiveFilters || hasLocalActive)}
            >
              Limpiar
            </Button>
          }
          primary={
            <Button
              type="button"
              variant="primary"
              fullWidth
              onClick={handleApply}
            >
              Aplicar Filtros
            </Button>
          }
        />
      }
    >
      <div className={styles.mobileDrawerContainer} data-modal-frame>
        <div className={styles.mobileDrawerBody} data-modal-stack>
          {/* Active Pill for Pendientes IA */}
        {localFilters.estado_verificacion === 'pendiente' && (
          <div className={styles.activePillsRowMobile}>
            <div className={`${styles.pill} ${styles.pillActive}`}>
              Pendientes IA
              <IconButton
                variant="ghost"
                size="sm"
                className={styles.pillRemoveTone}
                onClick={() => setLocalFilters((prev) => ({ ...prev, estado_verificacion: undefined }))}
                aria-label="Remover filtro"
              >
                <X size={14} aria-hidden="true" />
              </IconButton>
            </div>
          </div>
        )}

        {/* Tipo Selector */}
        <div data-modal-block>
          <div className={styles.popoverTitle}>Tipo de movimiento</div>
          <SegmentedControl<'todos' | 'egreso' | 'ingreso'>
            options={[
              { value: 'todos', label: 'Todos' },
              { value: 'egreso', label: 'Egresos', icon: <ArrowUpRight size={15} strokeWidth={2.2} /> },
              { value: 'ingreso', label: 'Ingresos', icon: <ArrowDownLeft size={15} strokeWidth={2.2} /> },
            ]}
            value={localFilters.tipo ?? 'todos'}
            onChange={(v) => handleTipoChange(v === 'todos' ? undefined : v)}
            fullWidth
            size="lg"
            ariaLabel="Tipo de movimiento"
          />
        </div>

        {/* Moneda Selector */}
        {showMonedaFilter && (
          <div data-modal-block>
            <div className={styles.popoverTitle}>Moneda</div>
            <SegmentedControl<'todas' | 'ARS' | 'USD'>
              options={[
                { value: 'todas', label: 'Todas' },
                { value: 'ARS', label: 'Pesos' },
                { value: 'USD', label: 'Dólares' },
              ]}
              value={(localFilters.moneda === 'ARS' || localFilters.moneda === 'USD') ? localFilters.moneda : 'todas'}
              onChange={(v) => setLocalFilters((prev) => ({ ...prev, moneda: v === 'todas' ? undefined : v }))}
              fullWidth
              size="lg"
              ariaLabel="Moneda"
            />
          </div>
        )}

        {/* Billetera Selector (Collapsible Dashboard Style) */}
        <div>
          <div className={styles.popoverTitle}>Billetera / Cuenta</div>
          <div className={styles.accountsSection}>
            <button
              type="button"
              className={`${styles.accountsTrigger} ${isAccountsOpen ? styles.triggerActive : ''}`}
              onClick={() => setIsAccountsOpen(!isAccountsOpen)}
              aria-expanded={isAccountsOpen}
              title={isAccountsOpen ? 'Contraer cuentas' : 'Filtrar cuentas'}
            >
              <div className={styles.triggerContent}>
                <div className={styles.triggerLeft}>
                  <span className={styles.triggerDot} />
                  <span className={styles.triggerText}>{walletTriggerLabel}</span>
                </div>
                <ChevronDown
                  size={14}
                  className={`${styles.chevron} ${isAccountsOpen ? styles.chevronOpen : ''}`}
                />
              </div>
            </button>

            <Collapsible open={isAccountsOpen}>
              {accountsPresence.shouldRender && (
              <div
                className={styles.accountsDropdown}
                data-closing={accountsPresence.isClosing ? 'true' : undefined}
                onAnimationEnd={accountsPresence.onAnimationEnd}
              >
                <div className={styles.dropdownHeader}>
                  <span className={styles.dropdownTitle}>Filtrar cuentas</span>
                  <button
                    type="button"
                    className={`${styles.resetBtn} ${!localFilters.billetera_id ? styles.resetBtnActive : ''}`}
                    onClick={() => handleBilleteraSelect(undefined)}
                  >
                    Todas ({safeBilleteras.length})
                  </button>
                </div>

                <div className={styles.accountsList} role="listbox" aria-label="Filtrar por billetera">
                  {safeBilleteras.map((bill) => {
                    if (!bill) return null
                    const isSelected = localFilters.billetera_id === bill.id
                    const bank = bancoDeCuenta(bill)
                    const logoUrl = bank ? getBankLogoUrl(bank.logoPath) : ''

                    return (
                      <button
                        key={bill.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        className={`${styles.accountRow} ${isSelected ? styles.rowSelected : ''}`}
                        onClick={() => handleBilleteraSelect(isSelected ? undefined : bill.id)}
                        title={`Alternar ${nombreCuenta(bill)}`}
                      >
                        <div className={styles.rowLeft}>
                          <div className={`${styles.checkbox} ${isSelected ? styles.checkboxChecked : ''}`}>
                            {isSelected && <Check size={10} strokeWidth={3} />}
                          </div>
                          {bill.es_efectivo ? (
                            <Banknote size={15} className={styles.bankIconMini} />
                          ) : logoUrl ? (
                            <img
                              src={logoUrl}
                              alt=""
                              aria-hidden="true"
                              className={styles.bankIconMini}
                            />
                          ) : (
                            <Wallet size={15} className={styles.bankIconMini} />
                          )}
                          <span className={styles.accountName}>
                            {nombreCuenta(bill)}
                          </span>
                          {bill.es_principal && (
                            <Star size={12} strokeWidth={2.2} className={styles.starIcon} title="Billetera principal" />
                          )}
                          {bill.es_inversion && (
                            <TrendingUp size={12} strokeWidth={2.2} className={styles.inversionIcon} title="Cuenta de inversión" />
                          )}
                        </div>
                        {bill.saldo_actual !== undefined && (
                          <span className={styles.accountAmount}>
                            {formatMonto(bill.saldo_actual, bill.moneda)}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
              )}
            </Collapsible>
          </div>
        </div>

        {/* Categoría Selector (Collapsible Dashboard Style with Multi-Selection) */}
        <div>
          <div className={styles.popoverTitle}>
            {localFilters.tipo === 'egreso' ? 'Categorías de gasto' : localFilters.tipo === 'ingreso' ? 'Categorías de ingreso' : 'Categorías'}
          </div>
          <div className={styles.accountsSection}>
            <button
              type="button"
              className={`${styles.accountsTrigger} ${isCategoriesOpen ? styles.triggerActive : ''}`}
              onClick={() => setIsCategoriesOpen(!isCategoriesOpen)}
              aria-expanded={isCategoriesOpen}
              title={isCategoriesOpen ? 'Contraer categorías' : 'Filtrar categorías'}
            >
              <div className={styles.triggerContent}>
                <div className={styles.triggerLeft}>
                  <span className={`${styles.triggerDot} ${styles.triggerDotCategory}`} />
                  <span className={styles.triggerText}>{categoryTriggerLabel}</span>
                </div>
                <ChevronDown
                  size={14}
                  className={`${styles.chevron} ${isCategoriesOpen ? styles.chevronOpen : ''}`}
                />
              </div>
            </button>

            <Collapsible open={isCategoriesOpen}>
              {categoriesPresence.shouldRender && (
              <div
                className={styles.accountsDropdown}
                data-closing={categoriesPresence.isClosing ? 'true' : undefined}
                onAnimationEnd={categoriesPresence.onAnimationEnd}
              >
                <div className={styles.dropdownHeader}>
                  <span className={styles.dropdownTitle}>
                    {localFilters.tipo === 'egreso'
                      ? 'Categorías de gasto'
                      : localFilters.tipo === 'ingreso'
                        ? 'Categorías de ingreso'
                        : 'Filtrar categorías'}
                  </span>
                  <button
                    type="button"
                    className={`${styles.resetBtn} ${isAllCategoriesSelected ? styles.resetBtnActive : ''}`}
                    onClick={handleClearCategories}
                  >
                    Todas ({visibleCategorias.length})
                  </button>
                </div>

                <div className={styles.accountsList} role="listbox" aria-label="Filtrar por categoría">
                  {localFilters.tipo ? (
                    visibleCategorias.map((cat) => {
                      const isSelected = localFilters.categoria_ids?.includes(cat.id) || localFilters.categoria_id === cat.id
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          className={`${styles.accountRow} ${isSelected ? styles.rowSelected : ''}`}
                          onClick={() => handleToggleCategory(cat.id)}
                          title={`Alternar ${cat.nombre}`}
                        >
                          <div className={styles.rowLeft}>
                            <div className={`${styles.checkbox} ${isSelected ? styles.checkboxChecked : ''}`}>
                              {isSelected && <Check size={10} strokeWidth={3} />}
                            </div>
                            <CategoriaIcon nombre={cat.nombre} size={16} />
                            <span className={styles.accountName}>{cat.nombre}</span>
                          </div>
                        </button>
                      )
                    })
                  ) : (
                    <>
                      {egresoCatsMobile.length > 0 && (
                        <div className={styles.catGroupMobile}>
                          <div className={styles.catGroupHeaderMobile}>Gastos ({egresoCatsMobile.length})</div>
                          {egresoCatsMobile.map((cat) => {
                            const isSelected = localFilters.categoria_ids?.includes(cat.id) || localFilters.categoria_id === cat.id
                            return (
                              <button
                                key={cat.id}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                className={`${styles.accountRow} ${isSelected ? styles.rowSelected : ''}`}
                                onClick={() => handleToggleCategory(cat.id)}
                                title={`Alternar ${cat.nombre}`}
                              >
                                <div className={styles.rowLeft}>
                                  <div className={`${styles.checkbox} ${isSelected ? styles.checkboxChecked : ''}`}>
                                    {isSelected && <Check size={10} strokeWidth={3} />}
                                  </div>
                                  <CategoriaIcon nombre={cat.nombre} size={16} />
                                  <span className={styles.accountName}>{cat.nombre}</span>
                                </div>
                              </button>
                            )
                          })}
                        </div>
                      )}

                      {ingresoCatsMobile.length > 0 && (
                        <div className={styles.catGroupMobile}>
                          <div className={styles.catGroupHeaderMobile}>Ingresos ({ingresoCatsMobile.length})</div>
                          {ingresoCatsMobile.map((cat) => {
                            const isSelected = localFilters.categoria_ids?.includes(cat.id) || localFilters.categoria_id === cat.id
                            return (
                              <button
                                key={cat.id}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                className={`${styles.accountRow} ${isSelected ? styles.rowSelected : ''}`}
                                onClick={() => handleToggleCategory(cat.id)}
                                title={`Alternar ${cat.nombre}`}
                              >
                                <div className={styles.rowLeft}>
                                  <div className={`${styles.checkbox} ${isSelected ? styles.checkboxChecked : ''}`}>
                                    {isSelected && <Check size={10} strokeWidth={3} />}
                                  </div>
                                  <CategoriaIcon nombre={cat.nombre} size={16} />
                                  <span className={styles.accountName}>{cat.nombre}</span>
                                </div>
                              </button>
                            )
                          })}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
              )}
            </Collapsible>
          </div>
        </div>

        {/* Período (Presets + Dates) */}
        <div>
          <div className={styles.popoverTitle}>Período</div>
          
          <SegmentedControl<'ciclo' | 'ciclo_anterior' | 'ultimos_30d' | ''>
            options={[
              { value: 'ciclo', label: 'Este ciclo' },
              { value: 'ciclo_anterior', label: 'Ciclo anterior' },
              { value: 'ultimos_30d', label: 'Últimos 30 días' },
            ]}
            value={presetActual}
            onChange={(v) => {
              if (v) handleApplyPreset(v)
            }}
            fullWidth
            size="lg"
            ariaLabel="Atajos de período"
          />

          <div className={styles.dateInputsRowMobile}>
            <DateInput
              id="mobile-filter-desde"
              label="Desde"
              value={localFilters.fecha_desde || ''}
              onChange={(val) => setLocalFilters((prev) => ({ ...prev, fecha_desde: val || undefined }))}
              className={styles.dateFieldMobile}
            />
            <DateInput
              id="mobile-filter-hasta"
              label="Hasta"
              value={localFilters.fecha_hasta || ''}
              onChange={(val) => setLocalFilters((prev) => ({ ...prev, fecha_hasta: val || undefined }))}
              className={styles.dateFieldMobile}
            />
          </div>
        </div>
        </div>
      </div>
    </Modal>
  )
}