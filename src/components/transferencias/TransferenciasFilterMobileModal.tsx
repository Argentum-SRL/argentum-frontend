import React, { useState } from 'react'
import { Check, Wallet, Banknote, ChevronDown, Star, TrendingUp } from '@/components/ui/icons'
import Modal from '@/components/ui/Modal/Modal'
import { Button, ModalFooter } from '@/components/ui'
import type { Billetera } from '@/types'
import { getBankLogoUrl, sortBilleteras, bancoDeCuenta } from '@/lib/utils/billeteras.utils'
import { formatMonto } from '@/utils/format'
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence'
import { POPOVER_EXIT_MS } from '@/utils/motionTimings'
import SegmentedControl from '@/components/ui/SegmentedControl'
import type { TipoOperacionFilter, PeriodoPresetFilter } from './TransferenciasFilterBar'
import styles from './TransferenciasFilterBar.module.css'
import { nombreCuenta } from '@/lib/utils/cuentas.utils'

interface TransferenciasFilterMobileModalProps {
  isOpen: boolean
  onClose: () => void
  tipoOperacion: TipoOperacionFilter
  onTipoOperacionChange: (val: TipoOperacionFilter) => void
  billeteraId: string | undefined
  onBilleteraChange: (id: string | undefined) => void
  periodoPreset?: PeriodoPresetFilter
  onPeriodoPresetChange?: (preset: PeriodoPresetFilter) => void
  billeteras?: Billetera[]
  hasActiveFilters: boolean
  onClear: () => void
}

export const TransferenciasFilterMobileModal: React.FC<TransferenciasFilterMobileModalProps> = ({
  isOpen,
  onClose,
  tipoOperacion,
  onTipoOperacionChange,
  billeteraId,
  onBilleteraChange,
  periodoPreset = 'ciclo',
  onPeriodoPresetChange,
  billeteras = [],
  hasActiveFilters,
  onClear,
}) => {
  const [localTipo, setLocalTipo] = useState<TipoOperacionFilter>(tipoOperacion)
  const [localBilleteraId, setLocalBilleteraId] = useState<string | undefined>(billeteraId)
  const [localPeriodoPreset, setLocalPeriodoPreset] = useState<PeriodoPresetFilter>(periodoPreset)
  const [isAccountsOpen, setIsAccountsOpen] = useState(false)
  const {
    shouldRender: shouldRenderAccounts,
    isClosing: isClosingAccounts,
    onAnimationEnd: onAccountsAnimationEnd,
  } = useAnimatedPresence(isAccountsOpen, POPOVER_EXIT_MS + 60)

  // Sincronizar estado local al abrir el modal sin causar renders en cascada
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen)
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen)
    if (isOpen) {
      setLocalTipo(tipoOperacion)
      setLocalBilleteraId(billeteraId)
      setLocalPeriodoPreset(periodoPreset)
      setIsAccountsOpen(false)
    }
  }

  const handleApply = () => {
    onTipoOperacionChange(localTipo)
    onBilleteraChange(localBilleteraId)
    if (onPeriodoPresetChange) {
      onPeriodoPresetChange(localPeriodoPreset)
    }
    onClose()
  }

  const handleClearAll = () => {
    onClear()
    setLocalTipo('todas')
    setLocalBilleteraId(undefined)
    setLocalPeriodoPreset('ciclo')
    onClose()
  }

  const activeWallets = sortBilleteras(billeteras.filter((b) => b.estado === 'activa'))

  const canClear =
    hasActiveFilters ||
    localTipo !== 'todas' ||
    localBilleteraId !== undefined ||
    localPeriodoPreset !== 'ciclo'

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
              disabled={!canClear}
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
          {/* ── Período ── */}
        <div data-modal-block>
          <div className={styles.drawerSectionTitle}>Período</div>
          <SegmentedControl<'ciclo' | 'ciclo_anterior' | 'ultimos_30d' | 'todos'>
            options={[
              { value: 'ciclo', label: 'Este ciclo' },
              { value: 'ciclo_anterior', label: 'Ciclo anterior' },
              { value: 'ultimos_30d', label: 'Últimos 30 días' },
              { value: 'todos', label: 'Todos' },
            ]}
            value={localPeriodoPreset}
            onChange={setLocalPeriodoPreset}
            fullWidth
            size="lg"
            ariaLabel="Período"
          />
        </div>

        {/* ── Tipo de Operación ── */}
        <div data-modal-block>
          <div className={styles.drawerSectionTitle}>Tipo de transferencia</div>
          <SegmentedControl<'todas' | 'cuentas' | 'fx'>
            options={[
              { value: 'todas', label: 'Todas' },
              { value: 'cuentas', label: 'Entre cuentas' },
              { value: 'fx', label: 'Compra/Venta Dólares' },
            ]}
            value={localTipo}
            onChange={setLocalTipo}
            fullWidth
            size="lg"
            ariaLabel="Tipo de transferencia"
          />
        </div>

        {/* ── Cuenta / Billetera (Diseño Dashboard) ── */}
        <div data-modal-block>
          <div className={styles.drawerSectionTitle}>Cuenta / Billetera</div>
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
                  <span className={styles.triggerText}>
                    {!localBilleteraId
                      ? `Todas las cuentas (${activeWallets.length})`
                      : activeWallets.filter((b) => b.id === localBilleteraId).map(nombreCuenta)[0]
                          ?? '1 cuenta'}
                  </span>
                </div>
                <ChevronDown
                  size={14}
                  className={`${styles.chevron} ${isAccountsOpen ? styles.chevronOpen : ''}`}
                />
              </div>
            </button>

            {/* Panel Desplegable */}
            {shouldRenderAccounts && (
              <div
                className={styles.accountsDropdown}
                data-closing={isClosingAccounts ? 'true' : undefined}
                onAnimationEnd={onAccountsAnimationEnd}
              >
                <div className={styles.dropdownHeader}>
                  <span className={styles.dropdownTitle}>Filtrar cuentas</span>
                  <button
                    type="button"
                    className={`${styles.resetBtn} ${!localBilleteraId ? styles.resetBtnActive : ''}`}
                    onClick={() => setLocalBilleteraId(undefined)}
                  >
                    Todas ({activeWallets.length})
                  </button>
                </div>

                <div className={styles.accountsList} role="listbox" aria-label="Filtrar por billetera">
                  {activeWallets.map((b) => {
                    const isSelected = localBilleteraId === b.id
                    const bank = bancoDeCuenta(b)
                    const logoUrl = bank ? getBankLogoUrl(bank.logoPath) : ''

                    return (
                      <button
                        key={b.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        className={`${styles.accountRow} ${isSelected ? styles.rowSelected : ''}`}
                        onClick={() => setLocalBilleteraId(isSelected ? undefined : b.id)}
                        title={`Alternar ${nombreCuenta(b)}`}
                      >
                        <div className={styles.rowLeft}>
                          <div className={`${styles.checkbox} ${isSelected ? styles.checkboxChecked : ''}`}>
                            {isSelected && <Check size={10} strokeWidth={3} />}
                          </div>
                          {b.es_efectivo ? (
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
                          <span className={styles.accountName}>{nombreCuenta(b)}</span>
                          {b.es_principal && (
                            <Star size={12} strokeWidth={2.2} className={styles.starIcon} title="Billetera principal" />
                          )}
                          {b.es_inversion && (
                            <TrendingUp size={12} strokeWidth={2.2} className={styles.inversionIcon} title="Cuenta de inversión" />
                          )}
                        </div>
                        <span className={styles.accountAmount}>
                          {formatMonto(b.saldo_actual, b.moneda)}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
        </div>
      </div>
    </Modal>
  )
}

export default TransferenciasFilterMobileModal
