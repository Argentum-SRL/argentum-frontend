import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, Check, AlertCircle, Search, X } from '@/components/ui/icons'
import { IconButton } from '@/components/ui/IconButton/IconButton'
import Modal from '@/components/ui/Modal/Modal'
import { useViewport } from '@/hooks/useViewport'
import styles from './SelectInput.module.css'

export interface SelectOption {
  value: string
  label: string
  icon?: React.ReactNode
  searchText?: string
}

interface SelectInputProps {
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
  const [open, setOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const { esCelular: isMobile } = useViewport()
  const wrapperRef = useRef<HTMLDivElement>(null)
  const panelElRef = useRef<HTMLDivElement | null>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const closePanel = useCallback(() => {
    setOpen(false)
    setSearchQuery('')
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
    const top = spaceBelow >= panelHeight || spaceBelow >= spaceAbove
      ? rect.bottom + 4
      : Math.max(8, rect.top - panelHeight - 4)

    let left = rect.left
    const panelWidth = Math.max(rect.width, 200)
    if (left + panelWidth > window.innerWidth - 8) {
      left = window.innerWidth - panelWidth - 8
    }
    if (left < 8) left = 8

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
        closePanel()
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open, closePanel])

  const selectedOption = options.find(o => o.value === value)
  const displayValue = selectedOption?.label ?? ''

  const handleSelect = (optValue: string) => {
    onChange(optValue)
    closePanel()
  }

  const searchBar = searchable ? (
    <div className={styles.searchBox}>
      <div className={styles.inlineSearchWrap}>
        <Search size={14} strokeWidth={1.9} className={styles.inlineSearchIcon} aria-hidden="true" />
        <input
          ref={searchInputRef}
          type="text"
          className={styles.inlineSearchInput}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation()
              if (searchQuery) {
                setSearchQuery('')
              } else {
                closePanel()
              }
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
    <div className={styles.optionsList}>
      {filteredOptions.length === 0 ? (
        <p className={styles.searchEmpty}>{emptySearchText}</p>
      ) : (
        filteredOptions.map(opt => (
          <button
            key={opt.value}
            type="button"
            className={[
              styles.option,
              opt.value === value ? styles.optionSelected : '',
            ].filter(Boolean).join(' ')}
            onClick={() => handleSelect(opt.value)}
          >
            {opt.icon && <span className={styles.optionIcon}>{opt.icon}</span>}
            <span className={styles.optionLabel} title={opt.label}>{opt.label}</span>
            {opt.value === value && (
              <span className={styles.optionCheck}>
                <Check size={14} />
              </span>
            )}
          </button>
        ))
      )}
    </div>
  )

  const panel = open ? (
    isMobile ? (
      <Modal
        isOpen={open}
        onClose={closePanel}
        variant="sheet"
        title={sheetTitle || label || 'Seleccionar opción'}
        size="sm"
      >
        <div className={styles.optionsWrap} data-modal-block>
          {searchBar}
          {optionsList}
        </div>
      </Modal>
    ) : (
      typeof document !== 'undefined' ? createPortal(
        <div
          ref={panelRef}
          className={styles.panel}
        >
          {searchBar}
          {optionsList}
        </div>,
        document.body
      ) : null
    )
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
        <label htmlFor={id} className={styles.label}>{label}</label>
      )}
      <div className={styles.triggerWrap}>
        <button
          id={id}
          type="button"
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={error && id ? `${id}-error` : undefined}
          onClick={() => {
            if (disabled) return
            if (open) {
              closePanel()
            } else {
              setOpen(true)
            }
          }}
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
        <span className={[
          styles.chevron,
          open ? styles.chevronOpen : '',
          error ? styles.chevronError : '',
        ].filter(Boolean).join(' ')}>
          <ChevronDown size={16} />
        </span>
      </div>
      {error && (
        <span id={id ? `${id}-error` : undefined} className={styles.errorMsg}>
          <AlertCircle size={12} />
          {error}
        </span>
      )}
      {panel}
    </div>
  )
}

export default SelectInput
