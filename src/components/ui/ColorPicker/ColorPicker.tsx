import React, { useState, useRef, useEffect, useCallback, useLayoutEffect, useId } from 'react'
import { createPortal } from 'react-dom'
import { Check } from '@/components/ui/icons'
import Modal from '@/components/ui/Modal/Modal'
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence'
import { POPOVER_EXIT_MS } from '@/utils/motionTimings'
import { useDevolverFoco } from '@/hooks/useDevolverFoco'
import { useViewport } from '@/hooks/useViewport'
import { esColorClaro } from '@/styles/contraste'
import styles from './ColorPicker.module.css'

const VIEWPORT_MARGIN = 8

const PRESET_COLORS = [
  '#EF4444', '#F97316', '#EAB308', '#22C55E',
  '#14B8A6', '#3B82F6', '#8B5CF6', '#EC4899',
  '#DC2626', '#EA580C', '#CA8A04', '#16A34A',
  '#0F766E', '#2563EB', '#7C3AED', '#DB2777',
]

interface ColorPickerProps {
  value: string
  onChange: (value: string) => void
  label?: string
  className?: string
  id?: string
}

export const ColorPicker: React.FC<ColorPickerProps> = ({
  value,
  onChange,
  label,
  className,
  id,
}) => {
  const generatedId = useId()
  const triggerId = id ?? generatedId
  const [open, setOpen] = useState(false)
  useDevolverFoco(open)
  const { esCelular: isMobile } = useViewport()
  const {
    shouldRender: shouldRenderPanel,
    isClosing: isClosingPanel,
    onAnimationEnd: onPanelAnimationEnd,
  } = useAnimatedPresence(open && !isMobile, POPOVER_EXIT_MS + 60)
  const [panelStyle, setPanelStyle] = useState<React.CSSProperties>({})
  const [placement, setPlacement] = useState<'bottom' | 'top'>('bottom')
  const [prevValue, setPrevValue] = useState(value)
  const [hexInput, setHexInput] = useState(value)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  if (value !== prevValue) {
    setPrevValue(value)
    setHexInput(value)
  }

  // Calcular posición del popover en escritorio acotada al viewport
  const calcPosition = useCallback(() => {
    if (isMobile || !wrapperRef.current) return
    const rect = wrapperRef.current.getBoundingClientRect()
    const panelRect = panelRef.current?.getBoundingClientRect()
    const panelHeight = panelRect?.height || 220
    const panelWidth = 240
    const spaceBelow = window.innerHeight - rect.bottom - VIEWPORT_MARGIN
    const spaceAbove = rect.top - VIEWPORT_MARGIN
    const opensBelow = spaceBelow >= panelHeight || spaceBelow >= spaceAbove
    const rawTop = opensBelow
      ? rect.bottom + 4
      : rect.top - panelHeight - 4
    const maxTop = Math.max(VIEWPORT_MARGIN, window.innerHeight - VIEWPORT_MARGIN - panelHeight)
    const top = Math.max(VIEWPORT_MARGIN, Math.min(rawTop, maxTop))
    let left = rect.left
    if (left + panelWidth > window.innerWidth - VIEWPORT_MARGIN) {
      left = window.innerWidth - panelWidth - VIEWPORT_MARGIN
    }
    if (left < VIEWPORT_MARGIN) left = VIEWPORT_MARGIN
    setPlacement(opensBelow ? 'bottom' : 'top')
    setPanelStyle({ top, left, width: panelWidth })
  }, [isMobile])

  useLayoutEffect(() => {
    if (open && !isMobile) calcPosition()
  }, [open, isMobile, calcPosition])

  useEffect(() => {
    if (!open || isMobile) return
    const handleScrollOrResize = () => calcPosition()
    window.addEventListener('scroll', handleScrollOrResize, true)
    window.addEventListener('resize', handleScrollOrResize)
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true)
      window.removeEventListener('resize', handleScrollOrResize)
    }
  }, [open, isMobile, calcPosition])

  // Escape key handler
  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open])

  // Desktop click outside
  useEffect(() => {
    if (!open || isMobile) return
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(target) &&
        panelRef.current &&
        !panelRef.current.contains(target)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open, isMobile])

  const isValidHex = (hex: string) => /^#[0-9A-Fa-f]{6}$/.test(hex)

  const handleHexChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.trim()
    if (!val.startsWith('#')) val = '#' + val
    setHexInput(val)
    if (isValidHex(val)) onChange(val)
  }

  const handlePresetClick = (c: string) => {
    onChange(c)
    setHexInput(c)
  }

  const renderContent = (size: 'mobile' | 'desktop') => (
    <>
      <div className={styles.presetGrid}>
        {PRESET_COLORS.map(c => {
          const isSelected = value.toLowerCase() === c.toLowerCase()
          return (
            <button
              key={c}
              type="button"
              className={[
                styles.presetBtn,
                isSelected ? styles.presetBtnActive : '',
              ].filter(Boolean).join(' ')}
              style={{ backgroundColor: c }}
              onClick={() => handlePresetClick(c)}
              aria-label={`Color ${c}`}
              aria-pressed={isSelected}
            >
              {isSelected && (
                <Check
                  size={size === 'mobile' ? 14 : 12}
                  strokeWidth={3}
                  className={esColorClaro(c) ? styles.checkIconOnLight : styles.checkIconOnDark}
                  aria-hidden="true"
                />
              )}
            </button>
          )
        })}
      </div>

      <div className={styles.separator} />

      <div className={styles.hexRow}>
        <div 
          className={styles.hexPreview} 
          style={{ backgroundColor: isValidHex(hexInput) ? hexInput : value }} 
        />
        <input
          type="text"
          className={styles.hexInput}
          value={hexInput}
          onChange={handleHexChange}
          maxLength={7}
          autoComplete="off"
          spellCheck={false}
          placeholder="#000000"
          aria-label="Código hexadecimal"
        />
      </div>

      <button
        type="button"
        className={styles.doneBtn}
        onClick={() => setOpen(false)}
      >
        Listo
      </button>
    </>
  )

  return (
    <div
      className={[styles.wrapper, className].filter(Boolean).join(' ')}
      ref={wrapperRef}
    >
      {label && <label htmlFor={triggerId} className={styles.label}>{label}</label>}
      
      <button
        id={triggerId}
        type="button"
        className={[styles.trigger, open ? styles.triggerOpen : ''].filter(Boolean).join(' ')}
        onClick={() => setOpen(prev => !prev)}
        aria-label={label ? `Elegir ${label}` : 'Elegir color'}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <span 
          className={styles.swatch} 
          style={{ backgroundColor: value }} 
        />
        <span className={styles.hexDisplay}>{value.toUpperCase()}</span>
      </button>

      {/* Desktop Popover */}
      {shouldRenderPanel && !isMobile && typeof document !== 'undefined' &&
        createPortal(
          <div 
            ref={panelRef} 
            className={styles.panel}
            data-placement={placement}
            data-closing={isClosingPanel ? 'true' : undefined}
            onAnimationEnd={onPanelAnimationEnd}
            style={{
              top: panelStyle.top !== undefined ? `${panelStyle.top}px` : undefined,
              left: panelStyle.left !== undefined ? `${panelStyle.left}px` : undefined,
              width: panelStyle.width !== undefined ? `${panelStyle.width}px` : 240,
            }}
            role="dialog"
            aria-modal="false"
          >
            <div className={styles.panelInner}>
              {renderContent('desktop')}
            </div>
          </div>,
          document.body
        )}

      {/* Mobile Bottom Sheet */}
      {isMobile && (
        <Modal
          isOpen={open}
          onClose={() => setOpen(false)}
          variant="sheet"
          title={label || 'Color distintivo'}
          size="sm"
        >
          <div className={styles.contentWrap} data-modal-block>
            {renderContent('mobile')}
          </div>
        </Modal>
      )}
    </div>
  )
}

export default ColorPicker
