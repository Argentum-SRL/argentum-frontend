import React, { useState, useRef, useEffect, useLayoutEffect, useCallback, useMemo, useId } from 'react'
import { createPortal } from 'react-dom'
import { Clock, AlertCircle } from '@/components/ui/icons'
import { WheelPicker, type WheelPickerOption } from '@/components/ui/WheelPicker'
import Modal from '@/components/ui/Modal/Modal'
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence'
import { POPOVER_EXIT_MS } from '@/utils/motionTimings'
import { useDevolverFoco } from '@/hooks/useDevolverFoco'
import { useViewport } from '@/hooks/useViewport'
import styles from './TimeInput.module.css'

const VIEWPORT_MARGIN = 12

export interface TimeInputProps {
  value: string // Formato "HH:mm"
  onChange: (value: string) => void
  label?: string
  error?: string | null
  disabled?: boolean
  className?: string
  id?: string
  name?: string
  ariaLabel?: string
}

export const TimeInput: React.FC<TimeInputProps> = ({
  value,
  onChange,
  label,
  error,
  disabled,
  className,
  id,
  name,
  ariaLabel,
}) => {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`
  // Parsear valor inicial "HH:mm"
  const [horaNum, minutoNum] = useMemo(() => {
    if (!value || !value.includes(':')) return [9, 0]
    const parts = value.split(':')
    const h = parseInt(parts[0], 10)
    const m = parseInt(parts[1], 10)
    return [isNaN(h) ? 9 : Math.max(0, Math.min(23, h)), isNaN(m) ? 0 : Math.max(0, Math.min(59, m))]
  }, [value])

  const [open, setOpen] = useState(false)
  useDevolverFoco(open)
  const { esCelular: isMobile } = useViewport()
  const {
    shouldRender: shouldRenderPopover,
    isClosing: isClosingPopover,
    onAnimationEnd: onPopoverAnimationEnd,
  } = useAnimatedPresence(open && !isMobile, POPOVER_EXIT_MS + 60)
  const [selectedHour, setSelectedHour] = useState<number>(horaNum)
  const [selectedMinute, setSelectedMinute] = useState<number>(minutoNum)
  const [prevValue, setPrevValue] = useState(value)

  const wrapperRef = useRef<HTMLDivElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)
  const hourColRef = useRef<HTMLDivElement>(null)
  const minuteColRef = useRef<HTMLDivElement>(null)

  const hourLabelId = `${inputId}-wheel-hour`
  const minuteLabelId = `${inputId}-wheel-minute`

  // Sincronizar estado interno si cambia externamente (patrón recomendado por React sin useEffect)
  if (value !== prevValue) {
    setPrevValue(value)
    setSelectedHour(horaNum)
    setSelectedMinute(minutoNum)
  }

  // Posicionamiento dinámico del popover en desktop
  const updatePosition = useCallback(() => {
    if (isMobile || !popoverRef.current || !wrapperRef.current) return

    const triggerRect = wrapperRef.current.getBoundingClientRect()
    const popover = popoverRef.current
    const popoverRect = popover.getBoundingClientRect()
    const popoverWidth = popoverRect.width || 240
    const popoverHeight = popoverRect.height || 270

    let left = triggerRect.left
    if (left + popoverWidth > window.innerWidth - VIEWPORT_MARGIN) {
      left = triggerRect.right - popoverWidth
    }
    if (left < VIEWPORT_MARGIN) left = VIEWPORT_MARGIN

    const spaceBelow = window.innerHeight - triggerRect.bottom - VIEWPORT_MARGIN
    const spaceAbove = triggerRect.top - VIEWPORT_MARGIN
    const opensBelow = spaceBelow >= popoverHeight || spaceBelow >= spaceAbove
    const rawTop = opensBelow
      ? triggerRect.bottom + 6
      : triggerRect.top - popoverHeight - 6
    const maxTop = Math.max(VIEWPORT_MARGIN, window.innerHeight - VIEWPORT_MARGIN - popoverHeight)
    const top = Math.max(VIEWPORT_MARGIN, Math.min(rawTop, maxTop))

    popover.dataset.placement = opensBelow ? 'bottom' : 'top'
    popover.style.top = `${top}px`
    popover.style.left = `${left}px`
    popover.style.visibility = 'visible'
  }, [isMobile])

  useLayoutEffect(() => {
    if (open && !isMobile) {
      updatePosition()
    }
  }, [open, isMobile, updatePosition])

  // Scroll and resize listeners
  useEffect(() => {
    if (!open || isMobile) return
    const handleScrollOrResize = () => updatePosition()
    window.addEventListener('scroll', handleScrollOrResize, true)
    window.addEventListener('resize', handleScrollOrResize)
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true)
      window.removeEventListener('resize', handleScrollOrResize)
    }
  }, [open, isMobile, updatePosition])

  // Click outside y cierre por Escape en desktop
  useEffect(() => {
    if (!open || isMobile) return
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(target) &&
        popoverRef.current &&
        !popoverRef.current.contains(target)
      ) {
        setOpen(false)
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, isMobile])

  // Generar opciones de horas (00 a 23)
  const hourOptions: WheelPickerOption<number>[] = useMemo(() => {
    return Array.from({ length: 24 }, (_, i) => ({
      value: i,
      label: String(i).padStart(2, '0'),
    }))
  }, [])

  // Generar opciones de minutos (00 a 59)
  const minuteOptions: WheelPickerOption<number>[] = useMemo(() => {
    return Array.from({ length: 60 }, (_, i) => ({
      value: i,
      label: String(i).padStart(2, '0'),
    }))
  }, [])

  const commitChange = useCallback((h: number, m: number) => {
    setSelectedHour(h)
    setSelectedMinute(m)
    const formatted = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
    onChange(formatted)
  }, [onChange])

  const handleHourChange = useCallback((h: number) => {
    commitChange(h, selectedMinute)
  }, [commitChange, selectedMinute])

  const handleMinuteChange = useCallback((m: number) => {
    commitChange(selectedHour, m)
  }, [commitChange, selectedHour])

  const handleNow = () => {
    const now = new Date()
    commitChange(now.getHours(), now.getMinutes())
    setOpen(false)
  }

  const displayText = `${String(selectedHour).padStart(2, '0')}:${String(selectedMinute).padStart(2, '0')}`

  const pickerContent = (
    <div className={styles.wheelPickerContainer}>
      <div className={styles.wheelHeaderLabels}>
        <span id={hourLabelId} className={styles.wheelHeaderLabel}>Hora</span>
        <span id={minuteLabelId} className={styles.wheelHeaderLabel}>Minutos</span>
      </div>

      <div className={styles.wheelWrapper}>
        <WheelPicker
          value={selectedHour}
          onChange={handleHourChange}
          options={hourOptions}
          ariaLabel="Hora"
          ariaLabelledBy={hourLabelId}
          listboxRef={hourColRef}
          onNavigateColumn={(dir) => {
            if (dir === 'next') minuteColRef.current?.focus()
          }}
          disabled={disabled}
        />
        <WheelPicker
          value={selectedMinute}
          onChange={handleMinuteChange}
          options={minuteOptions}
          ariaLabel="Minutos"
          ariaLabelledBy={minuteLabelId}
          listboxRef={minuteColRef}
          onNavigateColumn={(dir) => {
            if (dir === 'prev') hourColRef.current?.focus()
          }}
          disabled={disabled}
        />
      </div>

      <div className={styles.pickerFooter}>
        <button type="button" className={styles.nowBtn} onClick={handleNow}>
          Ahora
        </button>
        <button type="button" className={styles.doneBtn} onClick={() => setOpen(false)}>
          Listo
        </button>
      </div>
    </div>
  )

  return (
    <div className={[styles.wrapper, className].filter(Boolean).join(' ')} ref={wrapperRef}>
      {label && (
        <label htmlFor={inputId} className={styles.label}>
          {label}
        </label>
      )}
      <div className={styles.inputWrap}>
        <button
          type="button"
          id={inputId}
          aria-label={ariaLabel ?? (!label ? 'Seleccionar horario' : undefined)}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          disabled={disabled}
          className={[
            styles.input,
            error ? styles.inputError : '',
            disabled ? styles.inputDisabled : '',
          ].filter(Boolean).join(' ')}
          onClick={() => !disabled && setOpen((prev) => !prev)}
        >
          {displayText}
        </button>
        <span className={styles.icon} aria-hidden="true">
          <Clock size={16} aria-hidden="true" />
        </span>
      </div>

      {error && (
        <span id={errorId} role="alert" className={styles.errorMsg}>
          <AlertCircle size={14} aria-hidden="true" className={styles.errorIcon} />
          <span>{error}</span>
        </span>
      )}

      {name && <input type="hidden" name={name} value={displayText} />}

      {/* Popover Desktop */}
      {shouldRenderPopover && !isMobile && typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            className={styles.popover}
            data-closing={isClosingPopover ? 'true' : undefined}
            onAnimationEnd={onPopoverAnimationEnd}
            role="dialog"
            aria-label="Seleccionar hora"
          >
            {pickerContent}
          </div>,
          document.body
        )}

      {/* Bottom Sheet Mobile */}
      {isMobile && (
        <Modal
          isOpen={open}
          onClose={() => setOpen(false)}
          variant="sheet"
          showHeader={false}
          noPadding
        >
          <div className={styles.bottomSheetContent} data-modal-block>
            {pickerContent}
          </div>
        </Modal>
      )}
    </div>
  )
}
