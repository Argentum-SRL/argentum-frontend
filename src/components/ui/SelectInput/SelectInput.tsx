import React, { useState, useRef, useEffect, useCallback, useMemo, useId } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, Check, AlertCircle, Search, X } from '@/components/ui/icons'
import { IconButton } from '@/components/ui/IconButton/IconButton'
import Modal from '@/components/ui/Modal/Modal'
import { useViewport } from '@/hooks/useViewport'
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence'
import { POPOVER_EXIT_MS } from '@/utils/motionTimings'
import { useScrollFade } from '@/hooks/useScrollFade'
import styles from './SelectInput.module.css'

export interface SelectOption {
  value: string
  label: string
  icon?: React.ReactNode
  searchText?: string
}

export interface SelectInputProps {
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  label?: string
  sheetTitle?: string
  placeholder?: string
  searchable?: boolean
  searchPlaceholder?: string
  emptySearchText?: string
  error?: string | null
  disabled?: boolean
  className?: string
  id?: string
  size?: 'default' | 'sm'
}

function normalizarTexto(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export const SelectInput: React.FC<SelectInputProps> = ({
  value,
  onChange,
  options,
  label,
  sheetTitle,
  placeholder = 'Seleccionar...',
  searchable = false,
  searchPlaceholder = 'Buscar...',
  emptySearchText = 'No hay opciones con ese nombre.',
  error,
  disabled,
  className,
  id,
  size = 'default',
}) => {
  const generatedId = useId()
  const triggerId = id ?? generatedId
  const labelId = `${triggerId}-label`
  const listboxId = `${triggerId}-listbox`
  const errorId = `${triggerId}-error`

  const [open, setOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState<number>(-1)
  const { esCelular: isMobile } = useViewport()
  const {
    shouldRender: shouldRenderPanel,
    isClosing: isClosingPanel,
    onAnimationEnd: onPanelAnimationEnd,
  } = useAnimatedPresence(open && !isMobile, POPOVER_EXIT_MS + 60)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelElRef = useRef<HTMLDivElement | null>(null)
  const optionsListRef = useRef<HTMLDivElement | null>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([])

  useScrollFade(optionsListRef, 'y', 'sm', open)

  const closePanel = useCallback((restoreFocus = false) => {
    setOpen(false)
    setSearchQuery('')
    setActiveIndex(-1)
    if (restoreFocus) {
      requestAnimationFrame(() => {
        triggerRef.current?.focus()
      })
    }
  }, [])

  const filteredOptions = useMemo(() => {
    if (!searchable) return options
    const q = normalizarTexto(searchQuery)
    if (!q) return options
    return options.filter((opt) => {
      const target = normalizarTexto(`${opt.label} ${opt.searchText ?? ''}`)
      return target.includes(q)
    })
  }, [options, searchable, searchQuery])

  const updatePosition = useCallback(() => {
    if (isMobile || !wrapperRef.current || !panelElRef.current) return
    const rect = wrapperRef.current.getBoundingClientRect()
    const extraSearchHeight = searchable ? 44 : 0
    const panelHeight = Math.min(filteredOptions.length * 44 + 8 + extraSearchHeight, 320)
    const spaceBelow = window.innerHeight - rect.bottom
    const spaceAbove = rect.top
    const opensBelow = spaceBelow >= panelHeight || spaceBelow >= spaceAbove
    const top = opensBelow
      ? rect.bottom + 4
      : Math.max(8, rect.top - panelHeight - 4)

    let left = rect.left
    const panelWidth = Math.max(rect.width, 200)
    if (left + panelWidth > window.innerWidth - 8) {
      left = window.innerWidth - panelWidth - 8
    }
    if (left < 8) left = 8

    panelElRef.current.dataset.placement = opensBelow ? 'bottom' : 'top'
    panelElRef.current.style.top = `${top}px`
    panelElRef.current.style.left = `${left}px`
    panelElRef.current.style.width = `${panelWidth}px`
  }, [isMobile, filteredOptions.length, searchable])

  const panelRef = useCallback((node: HTMLDivElement | null) => {
    panelElRef.current = node
    if (node) {
      updatePosition()
    }
  }, [updatePosition])

  useEffect(() => {
    if (!open) return
    const handleScrollOrResize = () => {
      updatePosition()
    }
    window.addEventListener('resize', handleScrollOrResize)
    window.addEventListener('scroll', handleScrollOrResize, true)
    return () => {
      window.removeEventListener('resize', handleScrollOrResize)
      window.removeEventListener('scroll', handleScrollOrResize, true)
    }
  }, [open, updatePosition])

  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (
        wrapperRef.current && !wrapperRef.current.contains(e.target as Node) &&
        panelElRef.current && !panelElRef.current.contains(e.target as Node)
      ) {
        closePanel(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open, closePanel])

  // Cierre por Escape en panel desktop
  useEffect(() => {
    if (!open || isMobile) return
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        closePanel(true)
      }
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [open, isMobile, closePanel])

  // Mantener visible la opción activa al navegar con teclado
  useEffect(() => {
    if (!open || activeIndex < 0) return
    const optEl = optionRefs.current[activeIndex]
    optEl?.scrollIntoView({ block: 'nearest' })
  }, [open, activeIndex])

  const selectedOption = options.find(o => o.value === value)
  const displayValue = selectedOption?.label ?? ''

  const handleSelect = useCallback((optValue: string) => {
    onChange(optValue)
    closePanel(true)
  }, [onChange, closePanel])

  const abrirConIndice = useCallback((preferirUltimo = false) => {
    const selectedIdx = options.findIndex((o) => o.value === value)
    if (selectedIdx >= 0) {
      setActiveIndex(selectedIdx)
    } else if (options.length > 0) {
      setActiveIndex(preferirUltimo ? options.length - 1 : 0)
    } else {
      setActiveIndex(-1)
    }
    setOpen(true)
  }, [options, value])

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return
    const cantidad = filteredOptions.length

    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        abrirConIndice(false)
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        abrirConIndice(true)
      } else if (e.key === 'Home') {
        e.preventDefault()
        setActiveIndex(cantidad > 0 ? 0 : -1)
        setOpen(true)
      } else if (e.key === 'End') {
        e.preventDefault()
        setActiveIndex(cantidad > 0 ? cantidad - 1 : -1)
        setOpen(true)
      }
      return
    }

    if (e.key === 'Escape') {
      e.preventDefault()
      closePanel(true)
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (cantidad > 0) {
        setActiveIndex((prev) => (prev < 0 ? 0 : (prev + 1) % cantidad))
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (cantidad > 0) {
        setActiveIndex((prev) => (prev <= 0 ? cantidad - 1 : prev - 1))
      }
    } else if (e.key === 'Home') {
      e.preventDefault()
      if (cantidad > 0) setActiveIndex(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      if (cantidad > 0) setActiveIndex(cantidad - 1)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (activeIndex >= 0 && activeIndex < cantidad) {
        handleSelect(filteredOptions[activeIndex].value)
      } else {
        closePanel(true)
      }
    }
  }

  const handleOptionKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const cantidad = filteredOptions.length
    if (cantidad === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      const next = (idx + 1) % cantidad
      setActiveIndex(next)
      optionRefs.current[next]?.focus()
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      const prev = idx <= 0 ? cantidad - 1 : idx - 1
      setActiveIndex(prev)
      optionRefs.current[prev]?.focus()
    } else if (e.key === 'Home') {
      e.preventDefault()
      setActiveIndex(0)
      optionRefs.current[0]?.focus()
    } else if (e.key === 'End') {
      e.preventDefault()
      const last = cantidad - 1
      setActiveIndex(last)
      optionRefs.current[last]?.focus()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      closePanel(true)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      handleSelect(filteredOptions[idx].value)
    }
  }

  const searchBar = searchable ? (
    <div className={styles.searchBox}>
      <div className={styles.inlineSearchWrap}>
        <Search size={14} strokeWidth={1.9} className={styles.inlineSearchIcon} aria-hidden="true" />
        <input
          ref={searchInputRef}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          className={styles.inlineSearchInput}
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value)
            setActiveIndex(0)
          }}
          onKeyDown={(e) => {
            const cantidad = filteredOptions.length
            if (e.key === 'Escape') {
              e.stopPropagation()
              if (searchQuery) {
                setSearchQuery('')
              } else {
                closePanel(true)
              }
            } else if (e.key === 'ArrowDown' && cantidad > 0) {
              e.preventDefault()
              const next = activeIndex < 0 ? 0 : (activeIndex + 1) % cantidad
              setActiveIndex(next)
            } else if (e.key === 'ArrowUp' && cantidad > 0) {
              e.preventDefault()
              const prev = activeIndex <= 0 ? cantidad - 1 : activeIndex - 1
              setActiveIndex(prev)
            } else if (e.key === 'Home' && cantidad > 0 && !searchQuery) {
              e.preventDefault()
              setActiveIndex(0)
            } else if (e.key === 'End' && cantidad > 0 && !searchQuery) {
              e.preventDefault()
              setActiveIndex(cantidad - 1)
            } else if (e.key === 'Enter' && activeIndex >= 0 && activeIndex < cantidad) {
              e.preventDefault()
              handleSelect(filteredOptions[activeIndex].value)
            }
          }}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
        />
        {searchQuery && (
          <IconButton
            variant="close"
            size="sm"
            className={styles.inlineSearchClearPos}
            onClick={() => {
              setSearchQuery('')
              setActiveIndex(0)
              searchInputRef.current?.focus()
            }}
            aria-label="Limpiar búsqueda"
            title="Limpiar búsqueda"
          >
            <X size={13} strokeWidth={2.2} aria-hidden="true" />
          </IconButton>
        )}
      </div>
    </div>
  ) : null

  const optionsList = (
    <div
      ref={optionsListRef}
      id={listboxId}
      role="listbox"
      aria-labelledby={label ? labelId : undefined}
      aria-label={!label ? (sheetTitle || placeholder) : undefined}
      className={styles.optionsList}
    >
      {filteredOptions.length === 0 ? (
        <p className={styles.searchEmpty}>{emptySearchText}</p>
      ) : (
        filteredOptions.map((opt, idx) => {
          const isSelected = opt.value === value
          const isActive = idx === activeIndex
          return (
            <button
              key={opt.value}
              ref={(el) => {
                optionRefs.current[idx] = el
              }}
              type="button"
              role="option"
              aria-selected={isSelected}
              className={[
                styles.option,
                isSelected ? styles.optionSelected : '',
                isActive ? styles.optionActive : '',
              ].filter(Boolean).join(' ')}
              onClick={() => handleSelect(opt.value)}
              onMouseEnter={() => setActiveIndex(idx)}
              onKeyDown={(e) => handleOptionKeyDown(e, idx)}
            >
              {opt.icon && <span className={styles.optionIcon}>{opt.icon}</span>}
              <span className={styles.optionLabel} title={opt.label}>{opt.label}</span>
              {isSelected && (
                <span className={styles.optionCheck}>
                  <Check size={14} aria-hidden="true" />
                </span>
              )}
            </button>
          )
        })
      )}
    </div>
  )

  const panel = isMobile ? (
    <Modal
      isOpen={open}
      onClose={() => closePanel(true)}
      variant="sheet"
      title={sheetTitle || label || 'Seleccionar opción'}
      size="sm"
    >
      <div className={styles.optionsWrap} data-modal-block>
        {searchBar}
        {optionsList}
      </div>
    </Modal>
  ) : shouldRenderPanel && typeof document !== 'undefined' ? createPortal(
    <div
      ref={panelRef}
      className={styles.panel}
      data-closing={isClosingPanel ? 'true' : undefined}
      onAnimationEnd={onPanelAnimationEnd}
    >
      {searchBar}
      {optionsList}
    </div>,
    document.body
  ) : null

  return (
    <div
      className={[
        styles.wrapper,
        size === 'sm' ? styles.sm : '',
        className,
      ].filter(Boolean).join(' ')}
      ref={wrapperRef}
    >
      {label && (
        <label id={labelId} htmlFor={triggerId} className={styles.label}>{label}</label>
      )}
      <div className={styles.triggerWrap}>
        <button
          ref={triggerRef}
          id={triggerId}
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listboxId : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onClick={() => {
            if (disabled) return
            if (open) {
              closePanel(false)
            } else {
              abrirConIndice(false)
            }
          }}
          onKeyDown={handleTriggerKeyDown}
          title={displayValue || undefined}
          className={[
            styles.trigger,
            error ? styles.triggerError : '',
            disabled ? styles.triggerDisabled : '',
            !displayValue ? styles.triggerPlaceholder : '',
          ].filter(Boolean).join(' ')}
        >
          <span className={styles.triggerText}>{displayValue || placeholder}</span>
        </button>
        <span
          className={[
            styles.chevron,
            open ? styles.chevronOpen : '',
            error ? styles.chevronError : '',
          ].filter(Boolean).join(' ')}
          aria-hidden="true"
        >
          <ChevronDown size={16} aria-hidden="true" />
        </span>
      </div>
      {error && (
        <span id={errorId} role="alert" className={styles.errorMsg}>
          <AlertCircle size={14} aria-hidden="true" className={styles.errorIcon} />
          <span>{error}</span>
        </span>
      )}
      {panel}
    </div>
  )
}

export default SelectInput
