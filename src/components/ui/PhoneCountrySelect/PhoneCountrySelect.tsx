import React, { useState, useRef, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, Check } from '@/components/ui/icons'
import Modal from '@/components/ui/Modal/Modal'
import { useViewport } from '@/hooks/useViewport'
import styles from './PhoneCountrySelect.module.css'

export interface Country {
  codigo: string
  bandera: string
  nombre?: string
}

interface PhoneCountrySelectProps {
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
  const [open, setOpen] = useState(false)
  const { esCelular: isMobile } = useViewport()
  const wrapperRef = useRef<HTMLDivElement>(null)
  const panelElRef = useRef<HTMLDivElement | null>(null)

  // Calcula y actualiza la posición fija del panel desktop acotada al viewport
  const updatePosition = useCallback(() => {
    if (isMobile || !wrapperRef.current || !panelElRef.current) return
    const rect = wrapperRef.current.getBoundingClientRect()
    const panelHeight = Math.min(countries.length * 44 + 8, 280)
    const spaceBelow = window.innerHeight - rect.bottom
    const spaceAbove = rect.top
    const rawTop = spaceBelow >= panelHeight || spaceBelow >= spaceAbove
      ? rect.bottom + 4
      : rect.top - panelHeight - 4
    const top = Math.max(8, Math.min(rawTop, window.innerHeight - 8 - panelHeight))
    let left = rect.left
    const panelWidth = 200
    if (left + panelWidth > window.innerWidth - 8) left = window.innerWidth - panelWidth - 8
    if (left < 8) left = 8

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
      ) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  const selected = countries.find(c => c.codigo === value)

  const optionsList = (
    <div className={styles.optionsList} data-modal-block>
      {countries.map(c => (
        <button
          key={c.codigo}
          type="button"
          className={[styles.option, c.codigo === value ? styles.optionSelected : ''].filter(Boolean).join(' ')}
          onClick={() => { onChange(c.codigo); setOpen(false) }}
        >
          <span className={styles.optionFlag}>{c.bandera}</span>
          <span className={styles.optionCode}>{c.codigo}</span>
          {c.nombre && <span className={styles.optionName} title={c.nombre}>{c.nombre}</span>}
          {c.codigo === value && <Check size={13} className={styles.optionCheck} />}
        </button>
      ))}
    </div>
  )

  const panel = open ? (
    isMobile ? (
      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        variant="sheet"
        title="Código de país"
        size="sm"
      >
        {optionsList}
      </Modal>
    ) : (
      typeof document !== 'undefined' ? createPortal(
        <div ref={panelRef} className={styles.panel}>
          {optionsList}
        </div>,
        document.body,
      ) : null
    )
  ) : null

  return (
    <div className={styles.wrapper} ref={wrapperRef}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen(prev => !prev)}
        className={[styles.trigger, open ? styles.triggerOpen : ''].filter(Boolean).join(' ')}
      >
        <span className={styles.flag}>{selected?.bandera}</span>
        <span className={styles.code}>{selected?.codigo}</span>
        <ChevronDown size={13} className={[styles.chevron, open ? styles.chevronOpen : ''].filter(Boolean).join(' ')} />
      </button>
      {panel}
    </div>
  )
}

export default PhoneCountrySelect
