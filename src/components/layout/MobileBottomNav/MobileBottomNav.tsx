import {
  useRef,
  useMemo,
  useState,
  useLayoutEffect,
  useEffect,
  useCallback,
  type FC,
  type PointerEvent as ReactPointerEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Wallet,
  ArrowUpDown,
  PieChart,
  MoreHorizontal,
  type LucideIcon,
} from '@/components/ui/icons'
import styles from './MobileBottomNav.module.css'

interface NavItemConfig {
  label: string
  path: string
  Icon: LucideIcon | React.ComponentType<{ size?: number; className?: string; strokeWidth?: number; isHovered?: boolean }>
}

const MOBILE_NAV: NavItemConfig[] = [
  { label: 'Inicio',       path: '/app/dashboard',     Icon: LayoutDashboard },
  { label: 'Billeteras',   path: '/app/billeteras',    Icon: Wallet          },
  { label: 'Gastos',       path: '/app/transacciones', Icon: ArrowUpDown     },
  { label: 'Presupuestos', path: '/app/presupuestos',  Icon: PieChart        },
]

const MORE_SLOT_INDEX = MOBILE_NAV.length
const TOTAL_SLOTS = MOBILE_NAV.length + 1
const SCRUB_THRESHOLD_PX = 7

/** Resistencia elástica progresiva tipo Apple al arrastrar más allá de los bordes */
function rubberband(overshoot: number, dimension: number, constant = 0.35): number {
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot))
}

function triggerHaptic(durationMs = 6): void {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(durationMs)
    } catch {
      // Ignorar en navegadores sin permiso o soporte de vibración
    }
  }
}

interface MobileBottomNavProps {
  isMoreOpen: boolean
  onToggleMore: () => void
}

export const MobileBottomNav: FC<MobileBottomNavProps> = ({ isMoreOpen, onToggleMore }) => {
  const location = useLocation()
  const navigate = useNavigate()

  const navRef = useRef<HTMLElement | null>(null)
  const itemsWrapperRef = useRef<HTMLDivElement | null>(null)
  const indicatorRef = useRef<HTMLDivElement | null>(null)
  const itemRefs = useRef<(HTMLElement | null)[]>([])

  const [isScrubbing, setIsScrubbing] = useState(false)
  const [scrubIndex, setScrubIndex] = useState<number | null>(null)

  const dragStateRef = useRef<{
    active: boolean
    pointerId: number
    startX: number
    isDragging: boolean
    currentSlot: number
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    isDragging: false,
    currentSlot: -1,
  })
  const suppressNextClickRef = useRef(false)

  // Determina el índice activo según la ruta actual o menú "Más" (incluyendo sub-rutas de "Más")
  const activeIndex = useMemo(() => {
    if (isMoreOpen) return MORE_SLOT_INDEX
    const directIndex = MOBILE_NAV.findIndex((item) => location.pathname === item.path)
    if (directIndex >= 0) return directIndex
    if (location.pathname.startsWith('/app/') || location.pathname.startsWith('/admin')) {
      return MORE_SLOT_INDEX
    }
    return -1
  }, [isMoreOpen, location.pathname])

  const visualActiveIndex = isScrubbing && scrubIndex !== null ? scrubIndex : activeIndex

  const syncIndicatorToSlot = useCallback((slotIndex: number) => {
    const indicator = indicatorRef.current
    if (!indicator) return

    if (slotIndex >= 0 && itemRefs.current[slotIndex]) {
      const targetItem = itemRefs.current[slotIndex]!
      indicator.style.opacity = '1'
      indicator.style.width = `${Math.round(targetItem.offsetWidth)}px`
      indicator.style.transform = `translate3d(${Math.round(targetItem.offsetLeft)}px, 0, 0)`
    } else {
      indicator.style.opacity = '0'
    }
  }, [])

  // Sincroniza la píldora física al cambiar de pestaña o soltar el gesto
  useLayoutEffect(() => {
    if (isScrubbing) return
    syncIndicatorToSlot(activeIndex)
  }, [activeIndex, isScrubbing, syncIndicatorToSlot])

  // Mantiene la posición alineada ante cambios de ancho u orientación
  useEffect(() => {
    const wrapper = itemsWrapperRef.current
    if (!wrapper) return

    const handleSync = () => {
      if (!dragStateRef.current.isDragging) {
        syncIndicatorToSlot(activeIndex)
      }
    }

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(handleSync)
      observer.observe(wrapper)
      return () => observer.disconnect()
    }

    window.addEventListener('resize', handleSync)
    return () => window.removeEventListener('resize', handleSync)
  }, [activeIndex, syncIndicatorToSlot])

  const getClosestSlot = useCallback((clientX: number): { slot: number; indicatorX: number } => {
    const wrapper = itemsWrapperRef.current
    const firstItem = itemRefs.current[0]
    const lastItem = itemRefs.current[TOTAL_SLOTS - 1]
    if (!wrapper || !firstItem || !lastItem) {
      return { slot: activeIndex >= 0 ? activeIndex : 0, indicatorX: 0 }
    }

    const wrapperRect = wrapper.getBoundingClientRect()
    const itemWidth = firstItem.offsetWidth
    const minLeft = firstItem.offsetLeft
    const maxLeft = lastItem.offsetLeft
    const rawCenterX = clientX - wrapperRect.left
    const desiredLeft = rawCenterX - itemWidth / 2

    let indicatorX = desiredLeft
    if (desiredLeft < minLeft) {
      indicatorX = minLeft + rubberband(desiredLeft - minLeft, itemWidth)
    } else if (desiredLeft > maxLeft) {
      indicatorX = maxLeft + rubberband(desiredLeft - maxLeft, itemWidth)
    }

    let closestSlot = 0
    let closestDistance = Number.POSITIVE_INFINITY
    for (let i = 0; i < TOTAL_SLOTS; i++) {
      const el = itemRefs.current[i]
      if (!el) continue
      const center = el.offsetLeft + el.offsetWidth / 2
      const dist = Math.abs(rawCenterX - center)
      if (dist < closestDistance) {
        closestDistance = dist
        closestSlot = i
      }
    }

    return { slot: closestSlot, indicatorX }
  }, [activeIndex])

  const handlePointerDown = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      isDragging: false,
      currentSlot: activeIndex,
    }
  }, [activeIndex])

  const handlePointerMove = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current
    if (!drag.active || e.pointerId !== drag.pointerId) return

    const deltaX = Math.abs(e.clientX - drag.startX)
    if (!drag.isDragging) {
      if (deltaX < SCRUB_THRESHOLD_PX) return
      drag.isDragging = true
      setIsScrubbing(true)
      try {
        itemsWrapperRef.current?.setPointerCapture(e.pointerId)
      } catch {
        // Ignorar si el navegador no soporta captura para este evento
      }
    }

    const { slot, indicatorX } = getClosestSlot(e.clientX)
    const indicator = indicatorRef.current
    if (indicator) {
      indicator.style.opacity = '1'
      indicator.style.transform = `translate3d(${indicatorX}px, 0, 0) scale(1.04)`
    }

    if (slot !== drag.currentSlot) {
      drag.currentSlot = slot
      setScrubIndex(slot)
      triggerHaptic(6)
    }
  }, [getClosestSlot])

  const finishScrub = useCallback((e: ReactPointerEvent<HTMLDivElement>, commit: boolean) => {
    const drag = dragStateRef.current
    if (!drag.active || e.pointerId !== drag.pointerId) return

    const wasDragging = drag.isDragging
    const targetSlot = drag.currentSlot

    drag.active = false
    drag.isDragging = false
    drag.pointerId = -1

    if (!wasDragging) return

    try {
      if (itemsWrapperRef.current?.hasPointerCapture(e.pointerId)) {
        itemsWrapperRef.current.releasePointerCapture(e.pointerId)
      }
    } catch {
      // Ignorar
    }

    suppressNextClickRef.current = true
    window.setTimeout(() => {
      suppressNextClickRef.current = false
    }, 80)

    setIsScrubbing(false)
    setScrubIndex(null)

    if (!commit || targetSlot < 0) {
      syncIndicatorToSlot(activeIndex)
      return
    }

    syncIndicatorToSlot(targetSlot)

    if (targetSlot === MORE_SLOT_INDEX) {
      if (!isMoreOpen) {
        onToggleMore()
      }
    } else {
      const targetItem = MOBILE_NAV[targetSlot]
      if (targetItem) {
        if (isMoreOpen) onToggleMore()
        if (location.pathname !== targetItem.path) {
          navigate(targetItem.path)
        }
      }
    }
  }, [activeIndex, isMoreOpen, location.pathname, navigate, onToggleMore, syncIndicatorToSlot])

  const handleLinkClick = useCallback((e: ReactMouseEvent<HTMLAnchorElement>) => {
    if (suppressNextClickRef.current) {
      e.preventDefault()
      return
    }
    triggerHaptic(6)
    if (isMoreOpen) {
      onToggleMore()
    }
  }, [isMoreOpen, onToggleMore])

  const handleToggleMore = useCallback((e: ReactMouseEvent<HTMLButtonElement>) => {
    if (suppressNextClickRef.current) {
      e.preventDefault()
      return
    }
    triggerHaptic(8)
    onToggleMore()
  }, [onToggleMore])

  return (
    <>
      {/* Degradado suave en el borde inferior (Scroll Edge Effect) */}
      <div className={styles.bottomScrim} aria-hidden="true" />

      <nav
        ref={navRef}
        className={styles.mobileNav}
        aria-label="Navegación principal inferior"
      >
        <div
          ref={itemsWrapperRef}
          className={styles.itemsWrapper}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(e) => finishScrub(e, true)}
          onPointerCancel={(e) => finishScrub(e, false)}
        >
          {/* Píldora activa deslizable */}
          <div
            ref={indicatorRef}
            className={[
              styles.indicator,
              isScrubbing ? styles.indicatorDragging : '',
            ].filter(Boolean).join(' ')}
            aria-hidden="true"
          />

          {/* 4 destinos principales */}
          {MOBILE_NAV.map(({ label, path, Icon }, idx) => {
            const isCurrentRoute = activeIndex === idx
            const isVisualActive = visualActiveIndex === idx

            return (
              <Link
                key={path}
                to={path}
                ref={(el) => { itemRefs.current[idx] = el }}
                className={[
                  styles.mobileNavItem,
                  isVisualActive ? styles.mobileNavItemActive : '',
                ].filter(Boolean).join(' ')}
                onClick={handleLinkClick}
                draggable={false}
                aria-label={label}
                aria-current={isCurrentRoute ? 'page' : undefined}
              >
                <span className={styles.mobileNavIcon}>
                  <Icon
                    size={20}
                    strokeWidth={isVisualActive ? 2 : 1.75}
                    isHovered={isVisualActive}
                  />
                </span>
              </Link>
            )
          })}

          {/* 5to slot: Más opciones */}
          <button
            ref={(el) => { itemRefs.current[MORE_SLOT_INDEX] = el }}
            className={[
              styles.mobileNavItem,
              visualActiveIndex === MORE_SLOT_INDEX ? styles.mobileNavItemActive : '',
            ].filter(Boolean).join(' ')}
            onClick={handleToggleMore}
            aria-label="Más opciones"
            aria-expanded={isMoreOpen}
            type="button"
          >
            <span className={styles.mobileNavIcon}>
              <MoreHorizontal
                size={20}
                strokeWidth={visualActiveIndex === MORE_SLOT_INDEX ? 2 : 1.75}
                isHovered={visualActiveIndex === MORE_SLOT_INDEX}
              />
            </span>
          </button>
        </div>
      </nav>
    </>
  )
}

export default MobileBottomNav
