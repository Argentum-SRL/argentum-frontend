import React, { useState, useRef, useEffect, useLayoutEffect, useCallback, useMemo, useId } from 'react'
import { createPortal } from 'react-dom'
import { format, parse, isValid, getDaysInMonth, startOfDay } from 'date-fns'
import { es } from 'date-fns/locale/es'
import { Calendar, AlertCircle, Keyboard } from '@/components/ui/icons'
import { IconButton } from '@/components/ui/IconButton/IconButton'
import { WheelPicker, WheelPickerWrapper, type WheelPickerOption } from '@ncdai/react-wheel-picker'
import '@ncdai/react-wheel-picker/style.css'
import Modal from '@/components/ui/Modal/Modal'
import { useViewport } from '@/hooks/useViewport'
import {
  formatearFechaDateInput,
  parsearTextoDateInput,
  placeholderDateInput,
} from '@/utils/fechaNacimiento'
import styles from './DateInput.module.css'

// Formato interno (lo que se almacena y comunica al padre)
const INTERNAL_FORMAT = 'yyyy-MM-dd'

// Sensibilidad de interacción para los tres wheels
const WHEEL_DRAG_SENSITIVITY = 6
const WHEEL_SCROLL_SENSITIVITY = 10

// Margen de seguridad contra bordes del viewport
const VIEWPORT_MARGIN = 12

/**
 * Dispara feedback háptico sutil (tick de 12ms) al mover un wheel.
 * NOTA: Safari en iOS y macOS no implementa la Vibration API (navigator.vibrate),
 * por lo que el feedback táctil solo se activará en navegadores compatibles (ej: Chromium/Android).
 */
const triggerHapticFeedback = () => {
  if (typeof window !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(12)
    } catch {
      // Silenciar errores en entornos donde la vibración esté bloqueada
    }
  }
}

interface DateInputProps {
  value: string
  onChange: (value: string) => void
  variant?: 'default' | 'compact'
  label?: string
  error?: string | null
  disabled?: boolean
  className?: string
  min?: string
  max?: string
  id?: string
  name?: string
  required?: boolean
  placeholder?: string
  defaultYear?: number
  pedirAnio?: boolean
  onTextChange?: (texto: string) => void
}

export const DateInput: React.FC<DateInputProps> = ({
  value,
  onChange,
  variant = 'default',
  label,
  error,
  disabled,
  className,
  min,
  max,
  id,
  name,
  required,
  placeholder,
  defaultYear,
  pedirAnio = false,
  onTextChange,
}) => {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`
  const placeholderEfectivo = placeholderDateInput(pedirAnio, placeholder)
  // Parsear min/max
  const fromDate = useMemo(() => (min ? parse(min, INTERNAL_FORMAT, new Date()) : undefined), [min])
  const toDate = useMemo(() => (max ? parse(max, INTERNAL_FORMAT, new Date()) : undefined), [max])

  // Parsear value (YYYY-MM-DD) a Date
  const parsedValueDate = useMemo(() => {
    if (!value) return undefined
    const parsed = parse(value, INTERNAL_FORMAT, new Date())
    return isValid(parsed) ? parsed : undefined
  }, [value])

  // Rango de años calculado según min/max o default -100 / +10
  const currentYearNow = useMemo(() => new Date().getFullYear(), [])

  const [open, setOpen] = useState(false)
  const { esCelular: isMobile } = useViewport()
  const [isFocused, setIsFocused] = useState(false)
  const [inputText, setInputText] = useState(
    parsedValueDate
      ? formatearFechaDateInput(parsedValueDate, currentYearNow, pedirAnio)
      : ''
  )
  const [prevValue, setPrevValue] = useState(value)

  const minYear = useMemo(() => (fromDate ? fromDate.getFullYear() : currentYearNow - 100), [fromDate, currentYearNow])
  const maxYear = useMemo(() => (toDate ? toDate.getFullYear() : currentYearNow + 10), [toDate, currentYearNow])

  // Estado interno para las tres columnas del wheel picker
  const today = useMemo(() => new Date(), [])
  const initialDate = parsedValueDate || today

  const initialYear = useMemo(() => {
    if (parsedValueDate) return parsedValueDate.getFullYear()
    if (defaultYear !== undefined) {
      return Math.min(Math.max(defaultYear, minYear), maxYear)
    }
    const currentYear = today.getFullYear()
    if (currentYear > maxYear) return maxYear
    if (currentYear < minYear) return minYear
    return currentYear
  }, [parsedValueDate, defaultYear, minYear, maxYear, today])

  const [selectedYear, setSelectedYear] = useState<number>(initialYear)
  const [selectedMonth, setSelectedMonth] = useState<number>(initialDate.getMonth() + 1)
  const [selectedDay, setSelectedDay] = useState<number>(initialDate.getDate())

  const wrapperRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)

  // Sincronizar estado interno cuando cambia el value externo
  if (value !== prevValue) {
    setPrevValue(value)
    if (value) {
      const parsed = parse(value, INTERNAL_FORMAT, new Date())
      if (isValid(parsed)) {
        setInputText(formatearFechaDateInput(parsed, currentYearNow, pedirAnio))
        setSelectedYear(parsed.getFullYear())
        setSelectedMonth(parsed.getMonth() + 1)
        setSelectedDay(parsed.getDate())
      }
    } else {
      setInputText('')
      setSelectedYear(initialYear)
    }
  }

  // Cerrar y remover foco explícitamente del input
  const closePicker = useCallback(() => {
    setOpen(false)
    inputRef.current?.blur()
  }, [])

  // Calcular posición del popover dinámicamente con useLayoutEffect
  const calcPosition = useCallback(() => {
    if (isMobile || !wrapperRef.current || !popoverRef.current) return
    const wrapperRect = wrapperRef.current.getBoundingClientRect()
    const popoverRect = popoverRef.current.getBoundingClientRect()

    const popoverHeight = popoverRect.height || 290
    const popoverWidth = popoverRect.width || 290

    const spaceBelow = window.innerHeight - wrapperRect.bottom - VIEWPORT_MARGIN
    const spaceAbove = wrapperRect.top - VIEWPORT_MARGIN

    const rawTop = (spaceBelow >= popoverHeight || spaceBelow >= spaceAbove)
      ? wrapperRect.bottom + 6
      : wrapperRect.top - popoverHeight - 6
    const maxTop = Math.max(VIEWPORT_MARGIN, window.innerHeight - VIEWPORT_MARGIN - popoverHeight)
    const top = Math.max(VIEWPORT_MARGIN, Math.min(rawTop, maxTop))

    let left = wrapperRect.left
    if (left + popoverWidth > window.innerWidth - VIEWPORT_MARGIN) {
      left = window.innerWidth - popoverWidth - VIEWPORT_MARGIN
    }
    if (left < VIEWPORT_MARGIN) {
      left = VIEWPORT_MARGIN
    }

    popoverRef.current.style.top = `${top}px`
    popoverRef.current.style.left = `${left}px`
    popoverRef.current.style.visibility = 'visible'
  }, [isMobile])

  // Recalcular posición en resize / scroll mientras esté abierto
  useLayoutEffect(() => {
    if (!open) return

    const handleWindowChange = () => {
      calcPosition()
    }

    calcPosition()

    window.addEventListener('resize', handleWindowChange)
    window.addEventListener('scroll', calcPosition, { capture: true, passive: true })

    return () => {
      window.removeEventListener('resize', handleWindowChange)
      window.removeEventListener('scroll', calcPosition, { capture: true })
    }
  }, [open, calcPosition])

  // Cerrar al hacer clic fuera o presionar Escape en desktop
  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (
        wrapperRef.current && !wrapperRef.current.contains(e.target as Node) &&
        popoverRef.current && !popoverRef.current.contains(e.target as Node)
      ) {
        closePicker()
      }
    }
    const handleEscape = (e: KeyboardEvent) => {
      if (!isMobile && e.key === 'Escape') {
        e.preventDefault()
        closePicker()
      }
    }
    document.addEventListener('mousedown', handler)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handler)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [open, isMobile, closePicker])

  const yearOptions = useMemo<WheelPickerOption<number>[]>(() => {
    const options: WheelPickerOption<number>[] = []
    for (let y = minYear; y <= maxYear; y++) {
      let isDisabled = false
      if (fromDate && y < fromDate.getFullYear()) {
        isDisabled = true
      }
      if (toDate && y > toDate.getFullYear()) {
        isDisabled = true
      }
      options.push({
        value: y,
        label: String(y),
        textValue: String(y),
        disabled: isDisabled,
      })
    }
    return options
  }, [minYear, maxYear, fromDate, toDate])

  const safeYearValue = useMemo(() => {
    const exists = yearOptions.some(o => o.value === selectedYear)
    if (exists) return selectedYear
    if (defaultYear !== undefined && yearOptions.some(o => o.value === defaultYear)) {
      return defaultYear
    }
    if (yearOptions.some(o => o.value === initialYear)) {
      return initialYear
    }
    return yearOptions[yearOptions.length - 1]?.value ?? selectedYear
  }, [yearOptions, selectedYear, defaultYear, initialYear])

  const monthOptions = useMemo<WheelPickerOption<number>[]>(() => {
    const options: WheelPickerOption<number>[] = []
    for (let m = 1; m <= 12; m++) {
      const rawMonthName = format(new Date(safeYearValue, m - 1, 1), 'MMM', { locale: es }).replace('.', '')
      const monthLabel = rawMonthName.charAt(0).toUpperCase() + rawMonthName.slice(1)

      let isDisabled = false
      if (fromDate) {
        if (safeYearValue < fromDate.getFullYear()) {
          isDisabled = true
        } else if (safeYearValue === fromDate.getFullYear() && m < fromDate.getMonth() + 1) {
          isDisabled = true
        }
      }
      if (toDate) {
        if (safeYearValue > toDate.getFullYear()) {
          isDisabled = true
        } else if (safeYearValue === toDate.getFullYear() && m > toDate.getMonth() + 1) {
          isDisabled = true
        }
      }

      options.push({
        value: m,
        label: monthLabel,
        textValue: monthLabel,
        disabled: isDisabled,
      })
    }
    return options
  }, [safeYearValue, fromDate, toDate])

  const daysInSelectedMonth = useMemo(() => {
    return getDaysInMonth(new Date(safeYearValue, selectedMonth - 1, 1))
  }, [safeYearValue, selectedMonth])

  const dayOptions = useMemo<WheelPickerOption<number>[]>(() => {
    const options: WheelPickerOption<number>[] = []
    for (let d = 1; d <= daysInSelectedMonth; d++) {
      const testDate = new Date(safeYearValue, selectedMonth - 1, d)
      let isDisabled = false
      if (fromDate && startOfDay(testDate) < startOfDay(fromDate)) {
        isDisabled = true
      }
      if (toDate && startOfDay(testDate) > startOfDay(toDate)) {
        isDisabled = true
      }
      options.push({
        value: d,
        label: String(d).padStart(2, '0'),
        textValue: String(d),
        disabled: isDisabled,
      })
    }
    return options
  }, [daysInSelectedMonth, safeYearValue, selectedMonth, fromDate, toDate])

  // Función para aplicar cambios de fecha desde los wheels
  const commitWheelChange = useCallback((newYear: number, newMonth: number, newDay: number) => {
    const maxDays = getDaysInMonth(new Date(newYear, newMonth - 1, 1))
    const validDay = Math.min(newDay, maxDays)

    let finalDate = new Date(newYear, newMonth - 1, validDay)
    if (fromDate && startOfDay(finalDate) < startOfDay(fromDate)) {
      finalDate = fromDate
    }
    if (toDate && startOfDay(finalDate) > startOfDay(toDate)) {
      finalDate = toDate
    }

    const clampedYear = finalDate.getFullYear()
    const clampedMonth = finalDate.getMonth() + 1
    const clampedDay = finalDate.getDate()

    setSelectedYear(clampedYear)
    setSelectedMonth(clampedMonth)
    setSelectedDay(clampedDay)

    const internalStr = format(finalDate, INTERNAL_FORMAT)
    const displayStr = formatearFechaDateInput(finalDate, currentYearNow, pedirAnio)

    if (pedirAnio) setPrevValue(internalStr)
    onChange(internalStr)
    setInputText(displayStr)
    onTextChange?.(displayStr)
  }, [fromDate, toDate, onChange, currentYearNow, pedirAnio, onTextChange])

  const handleDayChange = useCallback((newDay: number) => {
    triggerHapticFeedback()
    commitWheelChange(safeYearValue, selectedMonth, newDay)
  }, [commitWheelChange, safeYearValue, selectedMonth])

  const handleMonthChange = useCallback((newMonth: number) => {
    triggerHapticFeedback()
    commitWheelChange(safeYearValue, newMonth, selectedDay)
  }, [commitWheelChange, safeYearValue, selectedDay])

  const handleYearChange = useCallback((newYear: number) => {
    triggerHapticFeedback()
    commitWheelChange(newYear, selectedMonth, selectedDay)
  }, [commitWheelChange, selectedMonth, selectedDay])

  const handleTextInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    let raw = e.target.value

    if (raw === '') {
      setInputText('')
      if (pedirAnio) setPrevValue('')
      onChange('')
      onTextChange?.('')
      return
    }

    // Mantener solo dígitos y barras
    raw = raw.replace(/[^\d/]/g, '')

    // Si el usuario presiona '/' luego de un dígito individual (ej: '5/'), autopad a '05/'
    if (raw.endsWith('/') && !inputText.endsWith('/')) {
      const parts = raw.split('/')
      const prevSegment = parts[parts.length - 2]
      if (prevSegment && prevSegment.length === 1) {
        parts[parts.length - 2] = '0' + prevSegment
        raw = parts.join('/')
      }
    }

    // Extraer dígitos (máximo 8)
    const digits = raw.replace(/\//g, '').slice(0, 8)

    let formatted: string
    if (digits.length <= 2) {
      formatted = digits
    } else if (digits.length <= 4) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`
    } else {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`
    }

    setInputText(formatted)

    const parsed = parsearTextoDateInput(formatted, currentYearNow, pedirAnio)

    if (parsed) {
      const fueraDeRango =
        (fromDate && startOfDay(parsed) < startOfDay(fromDate)) ||
        (toDate && startOfDay(parsed) > startOfDay(toDate))
      if (fueraDeRango) {
        if (pedirAnio) {
          setPrevValue('')
          onChange('')
          onTextChange?.(formatted)
        }
        return
      }
      const nextVal = format(parsed, INTERNAL_FORMAT)
      setSelectedYear(parsed.getFullYear())
      setSelectedMonth(parsed.getMonth() + 1)
      setSelectedDay(parsed.getDate())
      if (pedirAnio) setPrevValue(nextVal)
      onChange(nextVal)
      onTextChange?.(formatted)
    } else if (pedirAnio) {
      // Con pedirAnio lo incompleto o inválido nunca se autocompleta con otro año
      setPrevValue('')
      onChange('')
      onTextChange?.(formatted)
    }
  }

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    if (isMobile) {
      e.target.blur()
      if (!disabled) setOpen(true)
      return
    }
    setIsFocused(true)
    // Auto-seleccionar fecha para sobreescribir fácilmente con el teclado
    e.target.select()
  }

  const handleBlur = () => {
    setIsFocused(false)
    if (pedirAnio) {
      // Conservar lo escrito para que el formulario muestre el error exacto
      if (inputText.length > 0 && parsedValueDate && isValid(parsedValueDate)) {
        setInputText(formatearFechaDateInput(parsedValueDate, currentYearNow, true))
      }
      return
    }
    // Restaurar formato limpio o valor válido si quedó incompleto
    if (inputText.length > 0) {
      if (parsedValueDate && isValid(parsedValueDate)) {
        setInputText(formatearFechaDateInput(parsedValueDate, currentYearNow, false))
      } else {
        setInputText('')
        onChange('')
      }
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      closePicker()
    } else if (e.key === 'ArrowDown' || (e.altKey && e.key === 'ArrowDown')) {
      e.preventDefault()
      if (!disabled) setOpen(true)
    } else if (e.key === 'Enter') {
      if (open) {
        e.preventDefault()
        closePicker()
      }
    }
  }

  const handleCalendarToggle = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (disabled) return
    setOpen(prev => !prev)
  }

  const handleToday = () => {
    const now = new Date()
    commitWheelChange(now.getFullYear(), now.getMonth() + 1, now.getDate())
    closePicker()
  }

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (pedirAnio) setPrevValue('')
    onChange('')
    setInputText('')
    onTextChange?.('')
    closePicker()
  }

  // Clampear valor seleccionado para evitar que quede fuera de rango durante el render
  const safeDayValue = useMemo(() => {
    const exists = dayOptions.some(o => o.value === selectedDay)
    if (exists) return selectedDay
    const maxDays = getDaysInMonth(new Date(selectedYear, selectedMonth - 1, 1))
    return Math.min(selectedDay, maxDays)
  }, [dayOptions, selectedDay, selectedYear, selectedMonth])

  const wheelPickerContent = (
    <div className={styles.wheelPickerContainer}>
      <div className={styles.wheelHeaderLabels}>
        <span className={styles.wheelHeaderLabel}>Día</span>
        <span className={styles.wheelHeaderLabel}>Mes</span>
        <span className={styles.wheelHeaderLabel}>Año</span>
      </div>
      <WheelPickerWrapper className={styles.wheelWrapper}>
        <WheelPicker
          value={safeDayValue}
          onValueChange={handleDayChange}
          options={dayOptions}
          dragSensitivity={WHEEL_DRAG_SENSITIVITY}
          scrollSensitivity={WHEEL_SCROLL_SENSITIVITY}
          optionItemHeight={38}
          visibleCount={16}
          classNames={{
            optionItem: styles.wheelOptionItem,
            highlightWrapper: styles.wheelHighlightWrapper,
            highlightItem: styles.wheelHighlightItem,
          }}
        />
        <WheelPicker
          value={selectedMonth}
          onValueChange={handleMonthChange}
          options={monthOptions}
          dragSensitivity={WHEEL_DRAG_SENSITIVITY}
          scrollSensitivity={WHEEL_SCROLL_SENSITIVITY}
          optionItemHeight={38}
          visibleCount={16}
          classNames={{
            optionItem: styles.wheelOptionItem,
            highlightWrapper: styles.wheelHighlightWrapper,
            highlightItem: styles.wheelHighlightItem,
          }}
        />
        <WheelPicker
          value={safeYearValue}
          onValueChange={handleYearChange}
          options={yearOptions}
          dragSensitivity={WHEEL_DRAG_SENSITIVITY}
          scrollSensitivity={WHEEL_SCROLL_SENSITIVITY}
          optionItemHeight={38}
          visibleCount={16}
          classNames={{
            optionItem: styles.wheelOptionItem,
            highlightWrapper: styles.wheelHighlightWrapper,
            highlightItem: styles.wheelHighlightItem,
          }}
        />
      </WheelPickerWrapper>
    </div>
  )

  const handleConfirm = (e: React.MouseEvent) => {
    e.stopPropagation()
    commitWheelChange(safeYearValue, selectedMonth, safeDayValue)
    closePicker()
  }

  const renderFooter = (inSheet: boolean) => (
    <div className={[styles.calendarFooter, inSheet ? styles.calendarFooterSheet : ''].filter(Boolean).join(' ')}>
      <div className={styles.footerLeft}>
        {parsedValueDate && (
          <button className={styles.clearBtn} onClick={handleClear} type="button">
            Borrar
          </button>
        )}
      </div>
      <div className={styles.footerCenter}>
        <button className={styles.todayBtn} onClick={handleToday} type="button">
          Hoy
        </button>
      </div>
      <div className={styles.footerRight}>
        <button className={styles.confirmBtn} onClick={handleConfirm} type="button">
          Aceptar
        </button>
      </div>
    </div>
  )

  if (variant === 'compact') {
    return (
      <div className={[styles.compactWrapper, className].filter(Boolean).join(' ')} ref={wrapperRef}>
        <div
          id={inputId}
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={[
            styles.compactRow,
            error ? styles.inputError : '',
            disabled ? styles.compactDisabled : '',
          ].filter(Boolean).join(' ')}
          onClick={() => !disabled && setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              if (!disabled) setOpen(true)
            }
          }}
        >
          {label && <span className={styles.compactLabel}>{label}</span>}
          <div className={styles.compactValueGroup}>
            <span className={[styles.compactValue, !inputText ? styles.compactPlaceholder : ''].filter(Boolean).join(' ')}>
              {inputText || placeholderEfectivo}
            </span>
            <span className={styles.compactIcon} aria-hidden="true">
              <Calendar size={15} aria-hidden="true" />
            </span>
          </div>
        </div>
        {name && <input type="hidden" name={name} value={value} required={required} />}
        {error && (
          <span id={errorId} role="alert" className={styles.errorMsg}>
            <AlertCircle size={14} aria-hidden="true" className={styles.errorIcon} />
            <span>{error}</span>
          </span>
        )}
        {open && isMobile && (
          <Modal
            isOpen={open}
            onClose={closePicker}
            variant="sheet"
            showHeader={false}
            noPadding
          >
            <div className={styles.bottomSheetContent} data-modal-block>
              {wheelPickerContent}
            </div>
            {renderFooter(true)}
          </Modal>
        )}
        {open && !isMobile && createPortal(
          <div ref={popoverRef} className={styles.popover} data-portal="date-picker">
            {wheelPickerContent}
            {renderFooter(false)}
          </div>,
          document.body
        )}
      </div>
    )
  }

  return (
    <div className={[styles.wrapper, className].filter(Boolean).join(' ')} ref={wrapperRef}>
      {label && <label htmlFor={inputId} className={styles.label}>{label}</label>}
      {isMobile ? (
        <div className={styles.inputWrap}>
          <button
            type="button"
            id={inputId}
            disabled={disabled}
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            onClick={() => {
              if (!disabled) setOpen(true)
            }}
            className={[
              styles.input,
              styles.mobileTrigger,
              !inputText ? styles.mobilePlaceholder : '',
              error ? styles.inputError : '',
              disabled ? styles.inputDisabled : '',
            ].filter(Boolean).join(' ')}
          >
            {inputText || placeholderEfectivo}
          </button>
          <span
            className={[
              styles.mobileCalendarIcon,
              open ? styles.calendarTriggerActive : '',
              error ? styles.calendarTriggerError : '',
            ].filter(Boolean).join(' ')}
            aria-hidden="true"
          >
            <Calendar size={16} aria-hidden="true" />
          </span>
          {name && <input type="hidden" name={name} value={value} required={required} />}
        </div>
      ) : (
        <div className={styles.inputWrap}>
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            value={inputText}
            placeholder={placeholderEfectivo}
            disabled={disabled}
            required={required}
            inputMode="text"
            onChange={handleTextInput}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            title={`Escribí la fecha (${pedirAnio ? 'DD/MM/AAAA' : 'DD/MM'}) o abrí el calendario`}
            className={[
              styles.input,
              isFocused ? styles.inputFocused : '',
              error ? styles.inputError : '',
              disabled ? styles.inputDisabled : '',
            ].filter(Boolean).join(' ')}
          />
          {name && <input type="hidden" name={name} value={value} required={required} />}

          <IconButton
            variant="ghost"
            size="lg"
            tabIndex={-1}
            aria-haspopup="dialog"
            aria-expanded={open}
            className={[
              styles.calendarTriggerPos,
              open ? styles.calendarTriggerActive : '',
              error ? styles.calendarTriggerError : '',
            ].filter(Boolean).join(' ')}
            onClick={handleCalendarToggle}
            title={open ? 'Cerrar calendario' : 'Abrir calendario'}
            aria-label={open ? 'Cerrar calendario' : 'Abrir calendario'}
            disabled={disabled}
          >
            <Calendar size={16} aria-hidden="true" />
          </IconButton>

          {isFocused && (
            <div className={styles.formatHintBadge} aria-hidden="true">
              <Keyboard size={12} className={styles.formatHintIcon} />
              <span>{pedirAnio ? 'DD/MM/AAAA' : 'DD/MM'}</span>
            </div>
          )}
        </div>
      )}
      {error && (
        <span id={errorId} role="alert" className={styles.errorMsg}>
          <AlertCircle size={14} aria-hidden="true" className={styles.errorIcon} />
          <span>{error}</span>
        </span>
      )}
      {open && isMobile && (
        <Modal
          isOpen={open}
          onClose={closePicker}
          variant="sheet"
          showHeader={false}
          noPadding
        >
          <div className={styles.bottomSheetContent} data-modal-block>
            {wheelPickerContent}
          </div>
          {renderFooter(true)}
        </Modal>
      )}
      {open && !isMobile && createPortal(
        <div ref={popoverRef} className={styles.popover} data-portal="date-picker">
          {wheelPickerContent}
          {renderFooter(false)}
        </div>,
        document.body
      )}
    </div>
  )
}

export default DateInput
