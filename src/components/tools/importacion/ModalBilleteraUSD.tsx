import React, { useState, useEffect } from 'react'
import { AlertCircle } from '@/components/ui/icons'
import Modal from '@/components/ui/Modal/Modal'
import { Button, ModalFooter } from '@/components/ui'
import type { Billetera } from '@/types'
import { sortBilleteras } from '@/lib/utils/billeteras.utils'
import styles from './ModalesImportacion.module.css'

interface ModalBilleteraUSDProps {
  isOpen: boolean
  onClose: () => void
  billeteras: Billetera[]
  selectedBilleteraUsdId: string | null
  onChange: (id: string | null) => void
  onConfirm: () => void
  onBack: () => void
  onCancelImport: () => void
  currentStep: number
  totalSteps: number
}

export const ModalBilleteraUSD: React.FC<ModalBilleteraUSDProps> = ({
  isOpen,
  onClose,
  billeteras,
  selectedBilleteraUsdId,
  onChange,
  onConfirm,
  onBack,
  onCancelImport,
  currentStep,
  totalSteps,
}) => {
  // Filtrar billeteras USD activas (ordenadas con principal primero y luego mayor a menor saldo)
  const usdWallets = sortBilleteras(
    billeteras.filter(b => b.moneda === 'USD' && b.estado === 'activa'),
    'USD'
  )

  const hasUsdWallets = usdWallets.length > 0

  // Estado local para manejar si se importa o se ignora
  const [option, setOption] = useState<'import' | 'ignore'>(
    selectedBilleteraUsdId && hasUsdWallets ? 'import' : 'ignore'
  )

  // Billetera seleccionada localmente si se elije importar
  const [localBilleteraId, setLocalBilleteraId] = useState<string>(() => {
    if (selectedBilleteraUsdId && hasUsdWallets) {
      return selectedBilleteraUsdId
    }
    // Buscar la principal USD, o la primera
    const principalUsd = usdWallets.find(b => b.es_principal)
    return principalUsd?.id || usdWallets[0]?.id || ''
  })

  // Sincronizar cambios en los controles con la propiedad de cambio superior
  useEffect(() => {
    if (option === 'ignore') {
      onChange(null)
    } else {
      onChange(localBilleteraId)
    }
  }, [option, localBilleteraId, onChange])

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      showHeader={true}
      title="Tenés gastos en dólares"
      size="md"
      stepDots={totalSteps > 1 ? { total: totalSteps, current: currentStep } : undefined}
    >
      <div className={styles.formContainer} data-modal-frame>
        <div className={styles.formBody} data-modal-stack>
          <p className={styles.modalText}>
            Detectamos transacciones en dólares en tu resumen. ¿Cómo querés gestionarlas?
          </p>

          {!hasUsdWallets ? (
            /* Caso sin billeteras USD */
            <div className={styles.alertBox}>
              <div className={styles.alertTitle}>
                <AlertCircle size={16} />
                No tenés billeteras en dólares
              </div>
              <p className={styles.alertDesc}>
                Para importar gastos en dólares, necesitás tener creada al menos una billetera en dólares. Se pre-seleccionará la opción de ignorar estas transacciones.
              </p>
            </div>
          ) : (
            /* Caso con billeteras USD */
            <div data-modal-block>
            <div className={styles.radioGroup} data-modal-options>
              {/* Opción Importar */}
              <div
                className={`${styles.checkboxItem} ${
                  option === 'import' ? styles.checkboxItemActive : ''
                }`}
                role="button"
                tabIndex={0}
                onClick={() => setOption('import')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setOption('import')
                  }
                }}
              >
                <input
                  id="usd-opt-import"
                  type="radio"
                  name="usd_option"
                  className={styles.checkboxInput}
                  checked={option === 'import'}
                  onChange={() => setOption('import')}
                />
                <div className={styles.optionContent}>
                  <label htmlFor="usd-opt-import" className={styles.checkboxLabel}>Importar los gastos en dólares</label>
                  {option === 'import' && (
                    <div className={styles.walletDropdownSelectContainer} onClick={e => e.stopPropagation()}>
                      <label htmlFor="usd-wallet-select" className={styles.label}>Seleccionar Billetera en Dólares</label>
                      <select
                        id="usd-wallet-select"
                        className={styles.selectField}
                        value={localBilleteraId}
                        onChange={e => setLocalBilleteraId(e.target.value)}
                      >
                        {usdWallets.map(b => (
                          <option key={b.id} value={b.id}>
                            {b.nombre} (Dólares)
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>

              {/* Opción Ignorar */}
              <div
                className={`${styles.checkboxItem} ${
                  option === 'ignore' ? styles.checkboxItemActive : ''
                }`}
                role="button"
                tabIndex={0}
                onClick={() => setOption('ignore')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setOption('ignore')
                  }
                }}
              >
                <input
                  id="usd-opt-ignore"
                  type="radio"
                  name="usd_option"
                  className={styles.checkboxInput}
                  checked={option === 'ignore'}
                  onChange={() => setOption('ignore')}
                />
                <label htmlFor="usd-opt-ignore" className={styles.checkboxLabel}>Ignorar transacciones en dólares</label>
              </div>
            </div>
            </div>
          )}
        </div>

        <div className={styles.formFooter}>
          <ModalFooter
            secondary={
              <Button type="button" variant="secondary" fullWidth onClick={onBack}>
                Atrás
              </Button>
            }
            primary={
              <Button
                type="button"
                variant="primary"
                fullWidth
                onClick={onConfirm}
                disabled={option === 'import' && !localBilleteraId}
              >
                Continuar
              </Button>
            }
          />
          <Button
            type="button"
            variant="danger-ghost"
            size="sm"
            fullWidth
            onClick={onCancelImport}
          >
            Cancelar importación completa
          </Button>
        </div>
      </div>
    </Modal>
  )
}

export default ModalBilleteraUSD
