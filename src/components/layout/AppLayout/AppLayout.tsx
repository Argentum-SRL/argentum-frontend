import {
  useId,
  useState,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useCallback,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Wallet, ArrowUpDown, Activity, PieChart, Target, RefreshCw, Repeat,
  Banknote, Bell, Search, Sun, Moon, LogOut, ChevronDown, User,
  Calculator, Shield
} from '@/components/ui/icons'
import { IconButton } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/hooks/useTheme'
import { useNotificaciones } from '@/hooks/useNotificaciones'
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence'
import { useDevolverFoco } from '@/hooks/useDevolverFoco'
import { PopoverPortal } from '@/components/ui/PopoverPortal/PopoverPortal'
import { POPOVER_EXIT_MS } from '@/utils/motionTimings'
import { useViewport } from '@/hooks/useViewport'
import { PanelNotificacionesContext } from '@/context/PanelNotificacionesContext'
import NotificacionesDrawer from '@/components/notificaciones/NotificacionesDrawer'
import SearchModal from './SearchModal'
import MobileBottomNav from '@/components/layout/MobileBottomNav/MobileBottomNav'
import MobileMoreSheet from '@/components/layout/MobileBottomNav/MobileMoreSheet'
import { getFotoUrl } from '@/utils/fotoUrl'
import usoService from '@/services/uso.service'
import suscripcionService from '@/services/suscripcion.service'
import styles from './AppLayout.module.css'

// ── Icons ──────────────────────────────────────────────────────────────────

const SIDEBAR_ICON_SIZE = 18
const DESKTOP_SCRUB_THRESHOLD_PX = 7

function rubberbandDesktop(overshoot: number, dimension: number, constant = 0.35): number {
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot))
}

function MoonIcon({ size = 28, color = 'currentColor' }: { size?: number, color?: string } = {}) {
  const maskId = `moon-${useId().replace(/[^a-z0-9]/gi, '')}`
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" overflow="visible" style={{ flexShrink: 0 }} aria-hidden="true">
      <defs>
        <mask id={maskId}>
          <circle cx="50" cy="50" r="24" fill="white" />
          <circle cx="58" cy="50" r="19" fill="black" />
        </mask>
      </defs>
      <circle cx="50" cy="50" r="24" fill={color} mask={`url(#${maskId})`} />
    </svg>
  )
}

// ── Nav config ─────────────────────────────────────────────────────────────

const NAV_BASE = [
  { label: 'Inicio',         path: '/app/dashboard',      Icon: LayoutDashboard },
  { label: 'Billeteras',     path: '/app/billeteras',     Icon: Wallet          },
  { label: 'Transacciones',  path: '/app/transacciones',  Icon: ArrowUpDown     },
  { label: 'Presupuestos',   path: '/app/presupuestos',   Icon: PieChart        },
  { label: 'Metas',          path: '/app/metas',          Icon: Target          },
  { label: 'Suscripciones',  path: '/app/suscripciones',  Icon: RefreshCw       },
  { label: 'Deudas',         path: '/app/deudas',         Icon: Banknote        },
]


// ── AppLayout ──────────────────────────────────────────────────────────────

interface AppLayoutProps {
  children: ReactNode
}

export default function AppLayout({ children }: AppLayoutProps) {
  const { usuario, logout, isLoggingOut, is_admin } = useAuth()

  useEffect(() => {
    if (usuario?.id) {
      void suscripcionService.getSuscripciones()
    }
  }, [usuario?.id])
  const { theme, toggleTheme } = useTheme()
  const { esCelular } = useViewport()
  const { unreadCount } = useNotificaciones()
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const abrirPanelNotificaciones = useCallback(() => setIsDrawerOpen(true), [])
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const [isMoreOpen, setIsMoreOpen] = useState(false)
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  useDevolverFoco(isProfileOpen)
  const {
    shouldRender: shouldRenderProfile,
    isClosing: isClosingProfile,
    onAnimationEnd: onProfileAnimationEnd,
  } = useAnimatedPresence(isProfileOpen, POPOVER_EXIT_MS + 60)
  const profileRef = useRef<HTMLDivElement>(null)
  const profileBtnRef = useRef<HTMLButtonElement>(null)
  const profileDropdownRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const [desktopScrolled, setDesktopScrolled] = useState(false)
  const [prevPath, setPrevPath] = useState(location.pathname)
  const [hoveredNav, setHoveredNav] = useState<string | null>(null)
  const [hoveredBtn, setHoveredBtn] = useState<string | null>(null)

  const desktopTrackRef = useRef<HTMLDivElement | null>(null)
  const desktopIndicatorRef = useRef<HTMLDivElement | null>(null)
  const desktopItemRefs = useRef<(HTMLAnchorElement | null)[]>([])
  const [isDesktopScrubbing, setIsDesktopScrubbing] = useState(false)
  const [desktopScrubIndex, setDesktopScrubIndex] = useState<number | null>(null)
  const desktopDragRef = useRef<{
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
  const suppressDesktopClickRef = useRef(false)

  useEffect(() => {
    // Registrar evento de visita de forma transparente sin bloquear ni alertar al usuario
    usoService.registrarVisita().catch(() => {
      // Silencioso: la medición de uso interna nunca debe interrumpir la navegación ni alertar al usuario
    })
  }, [])

  // Restablece el scroll al inicio al cambiar de módulo sin interferir con anclas #hash
  useEffect(() => {
    if (location.hash) return
    if (contentRef.current) {
      contentRef.current.scrollTo({ top: 0, behavior: 'auto' })
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    }
  }, [location.pathname, location.hash])

  // Revela el velo superior en escritorio/tablet únicamente al scrollear .content (> 4px)
  useEffect(() => {
    if (esCelular) return
    const el = contentRef.current
    if (!el) return

    const onScroll = () => {
      const scrolled = el.scrollTop > 4
      setDesktopScrolled((prev) => (prev === scrolled ? prev : scrolled))
    }

    const rafId = window.requestAnimationFrame(onScroll)
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.cancelAnimationFrame(rafId)
      el.removeEventListener('scroll', onScroll)
    }
  }, [esCelular, location.pathname])

  useEffect(() => {
    if (!isProfileOpen) return
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node | null
      if (
        target &&
        ((profileRef.current && profileRef.current.contains(target)) ||
          (profileDropdownRef.current && profileDropdownRef.current.contains(target)))
      ) {
        return
      }
      setIsProfileOpen(false)
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isProfileOpen])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setIsSearchOpen(prev => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  if (location.pathname !== prevPath) {
    setPrevPath(location.pathname)
    setIsMoreOpen(false)
  }

  function isActive(path: string) {
    return location.pathname === path
  }

  const mostrarMobileTopBlend = esCelular && !isActive('/app/dashboard')

  const inicial = usuario?.nombre?.charAt(0)?.toUpperCase() ?? 'U'

  const fotoUrl = getFotoUrl(usuario?.foto_url)
  const [fotoError, setFotoError] = useState(false)

  const [prevFotoUrl, setPrevFotoUrl] = useState(fotoUrl)
  if (fotoUrl !== prevFotoUrl) {
    setPrevFotoUrl(fotoUrl)
    setFotoError(false)
  }

  const desktopNavItems = useMemo(() => [
    ...NAV_BASE,
    { label: 'Herramientas', path: '/app/herramientas', Icon: Calculator },
    { label: 'Análisis', path: '/app/analisis', Icon: Activity },
    ...(is_admin ? [
      { label: 'Lo que se repite', path: '/app/lo-que-se-repite', Icon: Repeat },
      { label: 'Admin', path: '/admin', Icon: Shield },
    ] : []),
  ], [is_admin])

  const desktopActiveIndex = useMemo(
    () => desktopNavItems.findIndex((item) => location.pathname === item.path),
    [desktopNavItems, location.pathname],
  )

  const desktopVisualActiveIndex =
    isDesktopScrubbing && desktopScrubIndex !== null ? desktopScrubIndex : desktopActiveIndex

  const syncDesktopIndicator = useCallback((slotIndex: number) => {
    const indicator = desktopIndicatorRef.current
    if (!indicator) return
    const target = slotIndex >= 0 ? desktopItemRefs.current[slotIndex] : null
    if (target) {
      indicator.style.opacity = '1'
      indicator.style.width = `${Math.round(target.offsetWidth)}px`
      indicator.style.transform = `translate3d(${Math.round(target.offsetLeft)}px, 0, 0)`
    } else {
      indicator.style.opacity = '0'
    }
  }, [])

  useLayoutEffect(() => {
    if (esCelular || isDesktopScrubbing) return
    syncDesktopIndicator(desktopActiveIndex)
  }, [esCelular, desktopActiveIndex, desktopNavItems.length, isDesktopScrubbing, syncDesktopIndicator])

  useEffect(() => {
    if (esCelular) return
    const track = desktopTrackRef.current
    if (!track) return
    const handleSync = () => {
      if (!desktopDragRef.current.isDragging) {
        syncDesktopIndicator(desktopActiveIndex)
      }
    }
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(handleSync)
      observer.observe(track)
      return () => observer.disconnect()
    }
    window.addEventListener('resize', handleSync)
    return () => window.removeEventListener('resize', handleSync)
  }, [esCelular, desktopActiveIndex, syncDesktopIndicator])

  const getDesktopClosestSlot = useCallback((clientX: number): { slot: number; indicatorX: number } => {
    const track = desktopTrackRef.current
    const total = desktopNavItems.length
    const firstItem = desktopItemRefs.current[0]
    const lastItem = desktopItemRefs.current[total - 1]
    if (!track || !firstItem || !lastItem) {
      return { slot: desktopActiveIndex >= 0 ? desktopActiveIndex : 0, indicatorX: 0 }
    }

    const trackRect = track.getBoundingClientRect()
    const itemWidth = firstItem.offsetWidth
    const minLeft = firstItem.offsetLeft
    const maxLeft = lastItem.offsetLeft
    const rawCenterX = clientX - trackRect.left
    const desiredLeft = rawCenterX - itemWidth / 2

    let indicatorX = desiredLeft
    if (desiredLeft < minLeft) {
      indicatorX = minLeft + rubberbandDesktop(desiredLeft - minLeft, itemWidth)
    } else if (desiredLeft > maxLeft) {
      indicatorX = maxLeft + rubberbandDesktop(desiredLeft - maxLeft, itemWidth)
    }

    let closestSlot = 0
    let closestDistance = Number.POSITIVE_INFINITY
    for (let i = 0; i < total; i++) {
      const el = desktopItemRefs.current[i]
      if (!el) continue
      const center = el.offsetLeft + el.offsetWidth / 2
      const dist = Math.abs(rawCenterX - center)
      if (dist < closestDistance) {
        closestDistance = dist
        closestSlot = i
      }
    }

    return { slot: closestSlot, indicatorX }
  }, [desktopActiveIndex, desktopNavItems.length])

  const handleDesktopPointerDown = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return
    desktopDragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      isDragging: false,
      currentSlot: desktopActiveIndex,
    }
  }, [desktopActiveIndex])

  const handleDesktopPointerMove = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = desktopDragRef.current
    if (!drag.active || e.pointerId !== drag.pointerId) return

    if (!drag.isDragging) {
      if (Math.abs(e.clientX - drag.startX) < DESKTOP_SCRUB_THRESHOLD_PX) return
      drag.isDragging = true
      setIsDesktopScrubbing(true)
      try {
        desktopTrackRef.current?.setPointerCapture(e.pointerId)
      } catch {
        // Ignorar
      }
    }

    const { slot, indicatorX } = getDesktopClosestSlot(e.clientX)
    const indicator = desktopIndicatorRef.current
    if (indicator) {
      indicator.style.opacity = '1'
      indicator.style.transform = `translate3d(${indicatorX}px, 0, 0) scale(1.04)`
    }

    if (slot !== drag.currentSlot) {
      drag.currentSlot = slot
      setDesktopScrubIndex(slot)
    }
  }, [getDesktopClosestSlot])

  const finishDesktopScrub = useCallback((e: ReactPointerEvent<HTMLDivElement>, commit: boolean) => {
    const drag = desktopDragRef.current
    if (!drag.active || e.pointerId !== drag.pointerId) return

    const wasDragging = drag.isDragging
    const targetSlot = drag.currentSlot

    drag.active = false
    drag.isDragging = false
    drag.pointerId = -1

    if (!wasDragging) return

    try {
      if (desktopTrackRef.current?.hasPointerCapture(e.pointerId)) {
        desktopTrackRef.current.releasePointerCapture(e.pointerId)
      }
    } catch {
      // Ignorar
    }

    suppressDesktopClickRef.current = true
    window.setTimeout(() => {
      suppressDesktopClickRef.current = false
    }, 80)

    setIsDesktopScrubbing(false)
    setDesktopScrubIndex(null)

    if (!commit || targetSlot < 0) {
      syncDesktopIndicator(desktopActiveIndex)
      return
    }

    syncDesktopIndicator(targetSlot)
    const targetItem = desktopNavItems[targetSlot]
    if (targetItem && location.pathname !== targetItem.path) {
      navigate(targetItem.path)
    }
  }, [desktopActiveIndex, desktopNavItems, location.pathname, navigate, syncDesktopIndicator])

  const handleDesktopLinkClick = useCallback((e: ReactMouseEvent<HTMLAnchorElement>) => {
    if (suppressDesktopClickRef.current) {
      e.preventDefault()
    }
  }, [])

  return (
    <PanelNotificacionesContext.Provider value={abrirPanelNotificaciones}>
    <div className={styles.root} data-logging-out={isLoggingOut ? 'true' : undefined}>

      {/* ── Top Header Desktop & Tablet ─────────────────── */}
      {!esCelular && (
      <header className={styles.desktopHeader}>
        {/* Left: Brand Logo */}
        <div className={styles.headerLeft}>
          <Link
            to="/app/dashboard"
            className={styles.standaloneLogo}
            aria-label="Ir al Inicio"
            title="Argentum"
          >
            <MoonIcon size={24} color="currentColor" />
            <span className={styles.logoTitle}>Argentum</span>
          </Link>
        </div>

        {/* Center: Top Navigation */}
        <nav className={styles.headerCenter} aria-label="Navegación principal">
          <div
            className={[
              styles.topNavPill,
              isDesktopScrubbing ? styles.topNavPillScrubbing : '',
            ].filter(Boolean).join(' ')}
          >
            <div
              ref={desktopTrackRef}
              className={styles.topNavTrack}
              onPointerDown={handleDesktopPointerDown}
              onPointerMove={handleDesktopPointerMove}
              onPointerUp={(e) => finishDesktopScrub(e, true)}
              onPointerCancel={(e) => finishDesktopScrub(e, false)}
            >
              <div
                ref={desktopIndicatorRef}
                className={[
                  styles.desktopIndicator,
                  isDesktopScrubbing ? styles.desktopIndicatorDragging : '',
                ].filter(Boolean).join(' ')}
                aria-hidden="true"
              />
              {desktopNavItems.map(({ label, path, Icon }, idx) => {
                const isVisualActive = desktopVisualActiveIndex === idx
                return (
                  <Link
                    key={path}
                    to={path}
                    ref={(el) => { desktopItemRefs.current[idx] = el }}
                    className={[
                      styles.navItem,
                      isVisualActive ? styles.navItemActive : '',
                    ].filter(Boolean).join(' ')}
                    title={label}
                    aria-label={label}
                    aria-current={isActive(path) ? 'page' : undefined}
                    draggable={false}
                    onClick={handleDesktopLinkClick}
                    onMouseEnter={() => setHoveredNav(path)}
                    onMouseLeave={() => setHoveredNav(null)}
                  >
                    <span className={styles.navIcon}>
                      <Icon
                        size={SIDEBAR_ICON_SIZE}
                        strokeWidth={isVisualActive ? 2 : 1.75}
                        isHovered={hoveredNav === path || isVisualActive}
                      />
                    </span>
                  </Link>
                )
              })}
            </div>
          </div>
        </nav>

        {/* Right: Actions and Profile */}
        <div className={styles.headerRight}>
          {/* Pill 1: Controls */}
          <div className={styles.actionPill}>
            <IconButton
              variant="ghost"
              size="md"
              className={styles.topBarIcon}
              onClick={() => setIsSearchOpen(true)}
              title="Buscar"
              aria-label="Buscar"
              onMouseEnter={() => setHoveredBtn('search')}
              onMouseLeave={() => setHoveredBtn(null)}
            >
              <Search size={18} strokeWidth={1.75} isHovered={hoveredBtn === 'search'} />
            </IconButton>
            <IconButton
              variant="ghost"
              size="md"
              className={styles.topBarIcon}
              onClick={() => setIsDrawerOpen(true)}
              title="Notificaciones"
              aria-label={unreadCount > 0 ? `Notificaciones (${unreadCount} sin leer)` : 'Notificaciones'}
              onMouseEnter={() => setHoveredBtn('bell')}
              onMouseLeave={() => setHoveredBtn(null)}
            >
              <Bell size={18} strokeWidth={1.75} isHovered={hoveredBtn === 'bell'} />
              {unreadCount > 0 && <span className={styles.notifDot} />}
            </IconButton>
            <IconButton
              variant="ghost"
              size="md"
              className={styles.topBarIcon}
              onClick={(e) => toggleTheme(e)}
              title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
              aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              onMouseEnter={() => setHoveredBtn('theme')}
              onMouseLeave={() => setHoveredBtn(null)}
            >
              {theme === 'dark' ? (
                <Sun size={18} strokeWidth={1.75} isHovered={hoveredBtn === 'theme'} />
              ) : (
                <Moon size={18} strokeWidth={1.75} isHovered={hoveredBtn === 'theme'} />
              )}
            </IconButton>
          </div>

          {/* Pill 2: User Profile */}
          <div className={styles.profileWrapper} ref={profileRef}>
            <button
              ref={profileBtnRef}
              type="button"
              className={styles.profilePill}
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              title={usuario?.nombre ? `${usuario.nombre} (${usuario.email || ''})` : 'Perfil'}
              aria-expanded={isProfileOpen}
              aria-haspopup="menu"
              onMouseEnter={() => setHoveredBtn('profile')}
              onMouseLeave={() => setHoveredBtn(null)}
            >
              <div className={styles.topBarAvatar}>
                {fotoUrl && !fotoError
                  ? <img src={fotoUrl} alt="avatar" referrerPolicy="no-referrer" onError={() => setFotoError(true)} />
                  : <span>{inicial}</span>
                }
              </div>
              <div className={styles.topBarUserInfo}>
                <span className={styles.topBarUserName} title={usuario?.nombre ?? undefined}>{usuario?.nombre}</span>
                {usuario?.email && <span className={styles.topBarUserEmail} title={usuario.email}>{usuario.email}</span>}
              </div>
              <ChevronDown
                size={16}
                strokeWidth={1.75}
                className={`${styles.profileChevron} ${isProfileOpen ? styles.profileChevronOpen : ''}`}
                isHovered={hoveredBtn === 'profile'}
              />
            </button>
            
            <PopoverPortal
              isOpen={shouldRenderProfile && !esCelular}
              isClosing={isClosingProfile}
              onAnimationEnd={onProfileAnimationEnd}
              triggerRef={profileBtnRef}
              popoverRef={profileDropdownRef}
              align="end"
              offset={8}
              margin={12}
              preferredMaxHeight={300}
              portalName="profile-menu"
              className={styles.profileDropdown}
              role="menu"
            >
              <Link to="/app/perfil" role="menuitem" className={styles.dropdownItem} onClick={() => setIsProfileOpen(false)}>
                <User size={16} />
                <span>Mi perfil</span>
              </Link>
              <button type="button" role="menuitem" className={styles.dropdownItem} onClick={() => { setIsProfileOpen(false); void logout(); }}>
                <LogOut size={16} />
                <span>Cerrar sesión</span>
              </button>
            </PopoverPortal>
          </div>
        </div>
      </header>
      )}

      {/* ── Mobile bottom nav y hoja Más (solo en celular) ── */}
      {esCelular && (
        <>
          <MobileBottomNav isMoreOpen={isMoreOpen} onToggleMore={() => setIsMoreOpen((v) => !v)} />
          <MobileMoreSheet
            isOpen={isMoreOpen}
            onClose={() => setIsMoreOpen(false)}
            isAdmin={!!is_admin}
            theme={theme}
            toggleTheme={toggleTheme}
            onLogout={() => void logout()}
            currentPath={location.pathname}
          />
        </>
      )}

      {/* ── Main content ─────────────────────────── */}
      {!esCelular && (
        <div
          className={`${styles.desktopTopBlend} ${desktopScrolled ? styles.desktopTopBlendVisible : ''}`}
          aria-hidden="true"
        />
      )}
      {mostrarMobileTopBlend && (
        <div className={styles.mobileTopBlend} aria-hidden="true" />
      )}
      <main className={styles.main}>
        <div ref={contentRef} className={styles.content}>
          {children}
        </div>
      </main>

      <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
      <NotificacionesDrawer open={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} />

    </div>
    </PanelNotificacionesContext.Provider>
  )
}
