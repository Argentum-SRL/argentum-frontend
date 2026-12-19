import React, { useState, useEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { Calendar, Landmark, Clock, Check, AlertCircle, ChevronDown } from '@/components/ui/icons'
import { LunarLoader, Modal, WheelPicker, type WheelPickerOption } from '@/components/ui'
import { useViewport } from '@/hooks/useViewport'
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence'
import { useScrollFade } from '@/hooks/useScrollFade'
import { POPOVER_EXIT_MS } from '@/utils/motionTimings'
import { getPreviewFechaCobro } from '@/services/onboarding.service'
import { REGLAS_CICLO } from '@/lib/utils/ciclo'
import { formatFechaCorta } from '@/utils/format'
import SegmentedControl from '@/components/ui/SegmentedControl'
import styles from './CicloFinancieroSelector.module.css'

export interface CicloValue {
  tipo: 'dia_fijo' | 'regla'
  valor: string
  direccion: 'anterior' | 'posterior' | null
}

interface Props {
  value: CicloValue
  onChange: (val: CicloValue) => void
  disabled?: boolean
}

// Opciones de regla bancaria
// Opción 1: 1° día hábil del mes, Opción 2: Último día hábil del mes.
// Opción 3: Desplegable con el resto de opciones.
const OTHER_BUSINESS_DAYS = REGLAS_CICLO.filter(
  (opt) => opt.id !== 'primer_dia_habil' && opt.id !== 'ultimo_dia_habil'
)

const OTHER_BUSINESS_OPTIONS = OTHER_BUSINESS_DAYS.map((o) => ({
  value: o.id,
  label: o.title,
}))

// 31 días del mes para el selector de rueda unificado
const DAY_OPTIONS: ReadonlyArray<WheelPickerOption<number>> = Array.from(
  { length: 31 },
  (_, i) => ({
    value: i + 1,
    label: `Día ${i + 1}`,
  })
)

export const CicloFinancieroSelector: React.FC<Props> = ({
  value,
  onChange,
  disabled = false,
}) => {
  const { tipo, valor, direccion } = value

  // Preview state
  const [preview, setPreview] = useState<{
    proxima_fecha_cobro: string
    fue_ajustada: boolean
  } | null>(null)
  const [loadingPreview, setLoadingPreview] = useState(false)

  const num = tipo === 'dia_fijo' ? parseInt(valor, 10) : 0
  const isValid = tipo === 'dia_fijo' ? !isNaN(num) && num >= 1 && num <= 31 : Boolean(valor)

  // Live preview effect with debouncing
  useEffect(() => {
    if (!isValid) return

    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setLoadingPreview(true)
      try {
        const data = await getPreviewFechaCobro(
          {
            tipo,
            valor,
            direccion: tipo === 'regla' ? null : direccion,
          },
          controller.signal
        )
        setPreview(data)
      } catch (err) {
        if (err instanceof Error && (err.name === 'AbortError' || err.name === 'CanceledError')) {
          return
        }
        setPreview(null)
      } finally {
        if (!controller.signal.aborted) {
          setLoadingPreview(false)
        }
      }
    }, 200)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [isValid, tipo, valor, direccion])

  // Handlers de cambio de modalidad
  const handleModeChange = (newTipo: 'dia_fijo' | 'regla') => {
    if (disabled || newTipo === tipo) return
    if (newTipo === 'regla') {
      const isExistingRule = Boolean(valor && REGLAS_CICLO.some((r) => r.id === valor))
      onChange({
        tipo: 'regla',
        valor: isExistingRule ? valor : 'primer_dia_habil',
        direccion: null,
      })
    } else {
      onChange({
        tipo: 'dia_fijo',
        valor: valor && !isNaN(parseInt(valor, 10)) ? valor : '1',
        direccion: direccion || 'anterior',
      })
    }
  }

  const handleDaySelect = (dayNum: number) => {
    if (disabled) return
    const clamped = Math.max(1, Math.min(31, dayNum))
    onChange({
      ...value,
      tipo: 'dia_fijo',
      valor: String(clamped),
    })
  }

  const handleContingencyChange = (newDir: 'anterior' | 'posterior' | 'mismo') => {
    if (disabled) return
    onChange({
      ...value,
      direccion: newDir === 'mismo' ? null : newDir,
    })
  }

  const handleBusinessDaySelect = (ruleId: string) => {
    if (disabled) return
    onChange({
      tipo: 'regla',
      valor: ruleId,
      direccion: null,
    })
  }

  // Formato legible de fecha
  const getFormattedDate = (isoDate: string) => {
    try {
      const dt = new Date(isoDate + 'T12:00:00')
      const weekday = dt.toLocaleDateString('es-AR', { weekday: 'long' })
      return `${weekday} ${formatFechaCorta(isoDate)}`
    } catch {
      return formatFechaCorta(isoDate) || isoDate
    }
  }

  const isOtherSelected =
    tipo === 'regla' && valor !== 'primer_dia_habil' && valor !== 'ultimo_dia_habil'

  const lastOtherValueRef = useRef<string>(isOtherSelected ? valor : 'dia_habil_4')
  const otherRowRef = useRef<HTMLButtonElement | null>(null)
  const panelElRef = useRef<HTMLDivElement | null>(null)
  const pickerListRef = useRef<HTMLDivElement | null>(null)
  const [isPickerOpen, setIsPickerOpen] = useState(false)
  const { esCelular: isMobile } = useViewport()
  const {
    shouldRender: shouldRenderPickerPanel,
    isClosing: isClosingPickerPanel,
    onAnimationEnd: onPickerPanelAnimationEnd,
  } = useAnimatedPresence(isPickerOpen && !isMobile, POPOVER_EXIT_MS + 60)

  useScrollFade(pickerListRef, 'y', 'sm', isPickerOpen && !isMobile)

  useEffect(() => {
    if (isOtherSelected) {
      lastOtherValueRef.current = valor
    }
  }, [isOtherSelected, valor])

  const selectedOtherOption = OTHER_BUSINESS_OPTIONS.find((o) => o.value === valor)

  const updatePanelPosition = useCallback(() => {
    if (isMobile || !otherRowRef.current || !panelElRef.current) return
    const rect = otherRowRef.current.getBoundingClientRect()
    const panelHeight = Math.min(OTHER_BUSINESS_OPTIONS.length * 42 + 16, 260)
    const spaceBelow = window.innerHeight - rect.bottom
    const top =
      spaceBelow >= panelHeight || spaceBelow >= rect.top
        ? rect.bottom + 4
        : Math.max(8, rect.top - panelHeight - 4)

    let left = rect.left
    const panelWidth = Math.max(rect.width, 240)
    if (left + panelWidth > window.innerWidth - 8) {
      left = window.innerWidth - panelWidth - 8
    }
    if (left < 8) left = 8

    panelElRef.current.style.top = `${top}px`
    panelElRef.current.style.left = `${left}px`
    panelElRef.current.style.width = `${rect.width}px`
  }, [isMobile])

  const panelRefCallback = useCallback(
    (node: HTMLDivElement | null) => {
      panelElRef.current = node
      if (node) {
        updatePanelPosition()
      }
    },
    [updatePanelPosition]
  )

  useEffect(() => {
    if (!isPickerOpen) return
    const handleScrollOrResize = () => {
      updatePanelPosition()
    }
    window.addEventListener('resize', handleScrollOrResize)
    window.addEventListener('scroll', handleScrollOrResize, true)
    return () => {
      window.removeEventListener('resize', handleScrollOrResize)
      window.removeEventListener('scroll', handleScrollOrResize, true)
    }
  }, [isPickerOpen, updatePanelPosition])

  useEffect(() => {
    if (!isPickerOpen) return
    const handleClickOutside = (e: MouseEvent) => {
      if (
        otherRowRef.current &&
        !otherRowRef.current.contains(e.target as Node) &&
        panelElRef.current &&
        !panelElRef.current.contains(e.target as Node)
      ) {
        setIsPickerOpen(false)
      }
    }
    const handleKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsPickerOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isPickerOpen])

  const numValor = Math.max(1, Math.min(31, parseInt(valor, 10) || 1))

  return (
    <div className={styles.container}>
      {/* ── 1. Selector de Modalidad (Día hábil a la izquierda y por defecto) ── */}
      <div className={styles.modeTrack}>
        <SegmentedControl
          options={[
            {
              value: 'regla',
              label: 'Día hábil bancario',
              icon: <Landmark size={15} />,
            },
            {
              value: 'dia_fijo',
              label: 'Día del mes',
              icon: <Calendar size={15} />,
            },
          ]}
          value={tipo}
          onChange={(val) => handleModeChange(val as 'dia_fijo' | 'regla')}
          ariaLabel="Modalidad de ciclo de cobro"
          fullWidth
          size="md"
        />
      </div>

      {/* ── 2. Opciones de Cobro ── */}
      <div className={styles.configCard}>
        {tipo === 'regla' ? (
          <>
            {/* Opción 1: 1° día hábil del mes */}
            <button
              type="button"
              disabled={disabled}
              onClick={() => handleBusinessDaySelect('primer_dia_habil')}
              className={styles.businessOptionRow}
              aria-checked={valor === 'primer_dia_habil'}
              role="radio"
            >
              <div className={styles.businessLeft}>
                <div className={styles.checkCircle}>
                  {valor === 'primer_dia_habil' && <Check size={14} />}
                </div>
                <span className={styles.rowTitle}>1° día hábil del mes</span>
              </div>
            </button>

            {/* Opción 2: Último día hábil del mes */}
            <button
              type="button"
              disabled={disabled}
              onClick={() => handleBusinessDaySelect('ultimo_dia_habil')}
              className={styles.businessOptionRow}
              aria-checked={valor === 'ultimo_dia_habil'}
              role="radio"
            >
              <div className={styles.businessLeft}>
                <div className={styles.checkCircle}>
                  {valor === 'ultimo_dia_habil' && <Check size={14} />}
                </div>
                <span className={styles.rowTitle}>Último día hábil del mes</span>
              </div>
            </button>

            {/* Opción 3: Otro día hábil (Fila limpia idéntica a opciones 1 y 2, sin cajas anidadas) */}
            <button
              type="button"
              id="select-otro-dia-habil"
              ref={otherRowRef}
              disabled={disabled}
              onClick={() => {
                if (!isOtherSelected) {
                  handleBusinessDaySelect(lastOtherValueRef.current || 'dia_habil_4')
                }
                setIsPickerOpen((prev) => !prev)
              }}
              className={styles.businessOptionRow}
              aria-checked={isOtherSelected}
              role="radio"
              aria-haspopup="listbox"
              aria-expanded={isPickerOpen}
            >
              <div className={styles.businessLeft}>
                <div className={styles.checkCircle}>
                  {isOtherSelected && <Check size={14} />}
                </div>
                <span className={styles.rowTitle}>
                  {isOtherSelected ? (selectedOtherOption?.label ?? 'Otro día hábil') : 'Otro día hábil...'}
                </span>
              </div>
              <ChevronDown
                size={16}
                className={`${styles.rowChevron} ${isPickerOpen ? styles.rowChevronOpen : ''}`}
              />
            </button>

            {/* Selector de opciones: Bottom Sheet en móvil / Popover flotante en desktop */}
            {isMobile && (
              <Modal
                isOpen={isPickerOpen}
                onClose={() => setIsPickerOpen(false)}
                variant="sheet"
                title="Elegir día hábil"
                size="sm"
              >
                <div className={styles.pickerOptionsList} data-modal-block role="listbox" aria-label="Elegir día hábil">
                  {OTHER_BUSINESS_OPTIONS.map((opt) => {
                    const isSelected = valor === opt.value
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        className={`${styles.pickerOption} ${isSelected ? styles.pickerOptionSelected : ''}`}
                        onClick={() => {
                          handleBusinessDaySelect(opt.value)
                          setIsPickerOpen(false)
                        }}
                        role="option"
                        aria-selected={isSelected}
                      >
                        <span className={styles.pickerOptionLabel}>{opt.label}</span>
                        {isSelected && (
                          <span className={styles.pickerOptionCheck}>
                            <Check size={16} />
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </Modal>
            )}
            {!isMobile && shouldRenderPickerPanel && typeof document !== 'undefined' && createPortal(
              <div
                ref={panelRefCallback}
                className={styles.pickerPanel}
                data-closing={isClosingPickerPanel ? 'true' : undefined}
                onAnimationEnd={onPickerPanelAnimationEnd}
              >
                <div ref={pickerListRef} className={styles.pickerOptionsList} role="listbox" aria-label="Elegir día hábil">
                  {OTHER_BUSINESS_OPTIONS.map((opt) => {
                    const isSelected = valor === opt.value
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        className={`${styles.pickerOption} ${isSelected ? styles.pickerOptionSelected : ''}`}
                        onClick={() => {
                          handleBusinessDaySelect(opt.value)
                          setIsPickerOpen(false)
                        }}
                        role="option"
                        aria-selected={isSelected}
                      >
                        <span className={styles.pickerOptionLabel}>{opt.label}</span>
                        {isSelected && (
                          <span className={styles.pickerOptionCheck}>
                            <Check size={14} />
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>,
              document.body
            )}
          </>
        ) : (
          <div className={styles.fixedDaySection}>
            <WheelPicker
              options={DAY_OPTIONS}
              value={numValor}
              onChange={handleDaySelect}
              visibleRows={isMobile ? 3 : 5}
              disabled={disabled}
              ariaLabel="Día del mes del 1 al 31"
              className={styles.dayWheel}
            />

            <div className={styles.wheelSummary}>
              <span className={styles.wheelSummaryTitle}>Cobro el día {numValor} de cada mes</span>
              <span className={styles.wheelSummaryHint}>
                <span className={styles.hintDesktop}>Si cobrás en un rango (ej: del 1 al 10), seleccioná el día en que preferís que se reinicie tu mes.</span>
                <span className={styles.hintMobile}>Cobro por rango (ej: 1 al 10): elegí el día de corte</span>
              </span>
            </div>

            {/* Ajuste por feriado simplificado (Adaptativo a ancho completo en móvil) */}
            <div className={styles.contingencyRow}>
              <div className={styles.contingencyLabelGroup}>
                <Clock size={16} className={styles.contingencyIcon} />
                <span className={styles.contingencyLabel}>Si cae fin de semana:</span>
              </div>
              <div className={styles.contingencyControlWrap}>
                <SegmentedControl
                  options={[
                    { value: 'anterior', label: 'Antes' },
                    { value: 'mismo', label: 'Mismo día' },
                    { value: 'posterior', label: 'Después' },
                  ]}
                  value={direccion === null ? 'mismo' : direccion}
                  onChange={(v) => handleContingencyChange(v as 'anterior' | 'posterior' | 'mismo')}
                  ariaLabel="Ajuste por feriado"
                  fullWidth
                  size="md"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── 3. Indicador de Próximo Reinicio (Limpio y directo) ── */}
      <div className={styles.previewLine}>
        {loadingPreview ? (
          <div className={styles.previewLoading}>
            <LunarLoader size={14} />
            <span>Calculando próximo cobro...</span>
          </div>
        ) : preview?.proxima_fecha_cobro ? (
          <div className={styles.previewContent}>
            <span className={styles.previewPrefix}>Próximo reinicio de mes:</span>
            <span className={styles.previewDate}>
              {getFormattedDate(preview.proxima_fecha_cobro)}
            </span>
            {preview.fue_ajustada && (
              <span className={styles.previewAdjustBadge}>
                <AlertCircle size={11} /> Ajustado por feriado
              </span>
            )}
          </div>
        ) : null}
      </div>
    </div>
  )
}

export default CicloFinancieroSelector
