import React, { useState, useRef, useEffect, useCallback, useId } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, Check } from '@/components/ui/icons'
import Modal from '@/components/ui/Modal/Modal'
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence'
import { POPOVER_EXIT_MS } from '@/utils/motionTimings'
import { useDevolverFoco } from '@/hooks/useDevolverFoco'
import { useViewport } from '@/hooks/useViewport'
import { useScrollFade } from '@/hooks/useScrollFade'
import styles from './PhoneCountrySelect.module.css'

export interface Country {
  codigo: string
  bandera: string
  nombre?: string
}

export interface PhoneCountrySelectProps {
  value: string
  onChange: (value: string) => void
  countries: Country[]
  disabled?: boolean
}

export const PhoneCountrySelect: React.FC<PhoneCountrySelectProps> = ({
  value,
  onChange,
  countries,
  disabled,
}) => {
  const listboxId = useId()
  const [open, setOpen] = useState(false)
  useDevolverFoco(open)
  const { esCelular: isMobile } = useViewport()
  const {
    shouldRender: shouldRenderPanel,
    isClosing: isClosingPanel,
    onAnimationEnd: onPanelAnimationEnd,
  } = useAnimatedPresence(open && !isMobile, POPOVER_EXIT_MS + 60)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const panelElRef = useRef<HTMLDivElement | null>(null)
  const optionsListRef = useRef<HTMLDivElement | null>(null)

  useScrollFade(optionsListRef, 'y', 'sm', open && !isMobile)

  const closePanel = useCallback(() => {
    setOpen(false)
  }, [])

  // Calcula y actualiza la posición fija del panel desktop acotada al viewport
  const updatePosition = useCallback(() => {
    if (isMobile || !wrapperRef.current || !panelElRef.current) return
    const rect = wrapperRef.current.getBoundingClientRect()
    const panelHeight = Math.min(countries.length * 44 + 8, 280)
    const spaceBelow = window.innerHeight - rect.bottom
    const spaceAbove = rect.top
    const opensBelow = spaceBelow >= panelHeight || spaceBelow >= spaceAbove
    const rawTop = opensBelow
      ? rect.bottom + 4
      : rect.top - panelHeight - 4
    const top = Math.max(8, Math.min(rawTop, window.innerHeight - 8 - panelHeight))
    let left = rect.left
    const panelWidth = 200
    if (left + panelWidth > window.innerWidth - 8) left = window.innerWidth - panelWidth - 8
    if (left < 8) left = 8

    panelElRef.current.dataset.placement = opensBelow ? 'bottom' : 'top'
    panelElRef.current.style.top = `${top}px`
    panelElRef.current.style.left = `${left}px`
    panelElRef.current.style.width = `${panelWidth}px`
  }, [isMobile, countries.length])

  const panelRef = useCallback((node: HTMLDivElement | null) => {
    panelElRef.current = node
    if (node) {
      updatePosition()
    }
  }, [updatePosition])

  useEffect(() => {
    if (!open || isMobile) return
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [open, isMobile, updatePosition])

  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (
        wrapperRef.current && !wrapperRef.current.contains(e.target as Node) &&
        panelElRef.current && !panelElRef.current.contains(e.target as Node)
      ) closePanel()
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open, closePanel])

  // Cierre por Escape en escritorio
  useEffect(() => {
    if (!open || isMobile) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        closePanel()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, isMobile, closePanel])

  const selected = countries.find(c => c.codigo === value)

  const optionsList = (
    <div
      ref={isMobile ? undefined : optionsListRef}
      id={listboxId}
      role="listbox"
      aria-label="Código de país"
      className={styles.optionsList}
      data-modal-block
    >
      {countries.map(c => {
        const isSelected = c.codigo === value
        return (
          <button
            key={c.codigo}
            type="button"
            role="option"
            aria-selected={isSelected}
            className={[styles.option, isSelected ? styles.optionSelected : ''].filter(Boolean).join(' ')}
            onClick={() => {
              onChange(c.codigo)
              closePanel()
            }}
          >
            <span className={styles.optionFlag} aria-hidden="true">{c.bandera}</span>
            <span className={styles.optionCode}>{c.codigo}</span>
            {c.nombre && <span className={styles.optionName} title={c.nombre}>{c.nombre}</span>}
            {isSelected && <Check size={13} className={styles.optionCheck} aria-hidden="true" />}
          </button>
        )
      })}
    </div>
  )

  const panel = isMobile ? (
    <Modal
      isOpen={open}
      onClose={closePanel}
      variant="sheet"
      title="Código de país"
      size="sm"
    >
      {optionsList}
    </Modal>
  ) : shouldRenderPanel && typeof document !== 'undefined' ? createPortal(
    <div
      ref={panelRef}
      className={styles.panel}
      data-closing={isClosingPanel ? 'true' : undefined}
      onAnimationEnd={onPanelAnimationEnd}
    >
      {optionsList}
    </div>,
    document.body,
  ) : null

  return (
    <div className={styles.wrapper} ref={wrapperRef}>
      <button
        type="button"
        disabled={disabled}
        aria-label="Código de país"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        onClick={() => !disabled && setOpen(prev => !prev)}
        className={[styles.trigger, open ? styles.triggerOpen : ''].filter(Boolean).join(' ')}
      >
        <span className={styles.flag} aria-hidden="true">{selected?.bandera}</span>
        <span className={styles.code}>{selected?.codigo}</span>
        <ChevronDown
          size={13}
          aria-hidden="true"
          className={[styles.chevron, open ? styles.chevronOpen : ''].filter(Boolean).join(' ')}
        />
      </button>
      {panel}
    </div>
  )
}

export default PhoneCountrySelect
