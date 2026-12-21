import React, { useState, useMemo, useRef, useLayoutEffect, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import {
  Bell,
  Check,
  Trash2,
  Clock,
  Settings,
  ShieldAlert,
  Calendar,
  PieChart,
  AlertTriangle,
  CreditCard,
  Target,
  Smile,
  Info,
  MoreVertical,
  Receipt,
  Wallet,
} from '@/components/ui/icons'
import { useNotificaciones } from '@/hooks/useNotificaciones'
import { useViewport } from '@/hooks/useViewport'
import { prefersReducedMotionNow, useAnimatedPresence } from '@/hooks/useAnimatedPresence'
import { DISMISS_ROW_MS, POPOVER_EXIT_MS } from '@/utils/motionTimings'
import type { Notificacion, TipoNotificacion } from '@/types'
import Modal from '@/components/ui/Modal/Modal'
import { Button, EmptyState, IconButton, Skeleton } from '@/components/ui'
import { formatHora } from '@/utils/format'
import { parsearAviso } from '@/utils/avisoNotificacion'
import { posicionMenuAviso, type PosicionMenuAviso } from './menuAviso'
import styles from './NotificacionesDrawer.module.css'

interface NotificacionesDrawerProps {
  open: boolean
  onClose: () => void
}

const NotificacionesDrawer: React.FC<NotificacionesDrawerProps> = ({ open, onClose }) => {
  const navigate = useNavigate()
  const { esCelular } = useViewport()
  const {
    notificaciones,
    unreadCount,
    isLoading,
    marcarLeida,
    marcarNoLeida,
    silenciar,
    eliminar,
    marcarTodasLeidas,
  } = useNotificaciones()

  const [activeSilenceId, setActiveSilenceId] = useState<string | null>(null)
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null)
  const [menuPos, setMenuPos] = useState<PosicionMenuAviso | null>(null)
  const [dismissingIds, setDismissingIds] = useState<Set<string>>(() => new Set())
  const [prevOpen, setPrevOpen] = useState(open)
  const menuElRef = useRef<HTMLDivElement | null>(null)
  const [menuBtnEl, setMenuBtnEl] = useState<HTMLButtonElement | null>(null)
  const dismissTimersRef = useRef<Map<string, number>>(new Map())

  useEffect(() => {
    const timers = dismissTimersRef.current
    return () => {
      for (const timerId of timers.values()) {
        window.clearTimeout(timerId)
      }
      timers.clear()
    }
  }, [])

  if (open !== prevOpen) {
    setPrevOpen(open)
    if (!open) {
      setActiveMenuId(null)
      setActiveSilenceId(null)
      setMenuPos(null)
      setMenuBtnEl(null)
    }
  }

  const cerrarMenus = useCallback(() => {
    setActiveMenuId(null)
    setActiveSilenceId(null)
    setMenuPos(null)
    setMenuBtnEl(null)
  }, [])

  const handleClose = useCallback(() => {
    cerrarMenus()
    onClose()
  }, [cerrarMenus, onClose])

  // Mide botón y menú fuera del flujo (portal fixed) antes de mostrarlo
  useLayoutEffect(() => {
    if (!open || (!activeMenuId && !activeSilenceId)) return
    const menuEl = menuElRef.current
    const btnEl = menuBtnEl
    if (!menuEl || !btnEl) return
    const btnRect = btnEl.getBoundingClientRect()
    const menuRect = menuEl.getBoundingClientRect()
    setMenuPos(
      posicionMenuAviso(
        { top: btnRect.top, bottom: btnRect.bottom, right: btnRect.right },
        menuRect.height,
        menuRect.width,
        window.innerWidth,
        window.innerHeight,
      ),
    )
  }, [open, activeMenuId, activeSilenceId, menuBtnEl])

  const hayMenuAbierto = open && (activeMenuId !== null || activeSilenceId !== null)

  useEffect(() => {
    if (!hayMenuAbierto) return
    window.addEventListener('resize', cerrarMenus)
    return () => window.removeEventListener('resize', cerrarMenus)
  }, [hayMenuAbierto, cerrarMenus])

  const handleToggleMobileMenu = useCallback(
    (id: string, e: React.MouseEvent<HTMLButtonElement>) => {
      setActiveSilenceId(null)
      if (activeMenuId === id) {
        cerrarMenus()
        return
      }
      setMenuBtnEl(e.currentTarget)
      setMenuPos(null)
      setActiveMenuId(id)
    },
    [activeMenuId, cerrarMenus]
  )

  // Agrupar notificaciones por fecha
  const groupedNotifications = useMemo(() => {
    const groups: { [key: string]: Notificacion[] } = {
      Hoy: [],
      Ayer: [],
      'Esta semana': [],
      'Más antiguas': [],
    }

    const hoy = new Date()
    const ayer = new Date()
    ayer.setDate(hoy.getDate() - 1)

    notificaciones.forEach((n) => {
      const d = new Date(n.created_at)
      if (d.toDateString() === hoy.toDateString()) {
        groups['Hoy'].push(n)
      } else if (d.toDateString() === ayer.toDateString()) {
        groups['Ayer'].push(n)
      } else {
        const diffTime = Math.abs(hoy.getTime() - d.getTime())
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
        if (diffDays <= 7) {
          groups['Esta semana'].push(n)
        } else {
          groups['Más antiguas'].push(n)
        }
      }
    })

    // Eliminar grupos vacíos
    return Object.keys(groups).reduce((acc, key) => {
      if (groups[key].length > 0) {
        acc[key] = groups[key]
      }
      return acc
    }, {} as { [key: string]: Notificacion[] })
  }, [notificaciones])

  // Icono según tipo de notificación
  const getIcon = (tipo: TipoNotificacion) => {
    switch (tipo) {
      case 'CAMBIO_CONTRASENA':
      case 'INTENTOS_LOGIN_FALLIDOS':
      case 'NUEVO_DISPOSITIVO':
      case 'WHATSAPP_NUEVO_VINCULADO':
      case 'CAMBIO_EMAIL':
        return <ShieldAlert size={18} />
      case 'CUOTA_VENCE':
        return <Calendar size={18} />
      case 'PRESUPUESTO_AGOTADO':
      case 'PRESUPUESTO_LIMITE':
        return <PieChart size={18} />
      case 'SALDO_CERO':
      case 'GASTO_INUSUAL':
      case 'PROYECCION_NEGATIVA':
        return <AlertTriangle size={18} />
      case 'SUSCRIPCION_HOY':
      case 'SUSCRIPCION_PROXIMA':
        return <CreditCard size={18} />
      case 'META_ALCANZADA':
        return <Target size={18} />
      case 'AVISO_CUENTA':
        return <Wallet size={18} />
      case 'INACTIVIDAD':
        return <Smile size={18} />
      case 'FACTURA_VENCE':
        return <Receipt size={18} />
      default:
        return <Info size={18} />
    }
  }

  // Formatear hora local
  const formatTime = (dateStr: string) => {
    const hora = formatHora(dateStr)
    return hora ? `${hora} hs` : ''
  }

  const handleNotificationClick = async (n: Notificacion) => {
    if (!n.leida) {
      await marcarLeida(n.id)
    }
    if (n.deep_link) {
      navigate(n.deep_link)
      onClose()
    }
  }

  const handleSilenceClick = (id: string, e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation()
    setActiveMenuId(null)
    if (activeSilenceId === id) {
      cerrarMenus()
      return
    }
    setMenuBtnEl(e.currentTarget)
    setMenuPos(null)
    setActiveSilenceId(id)
  }

  const handleSelectSilence = async (id: string, horas: number, e: React.MouseEvent) => {
    e.stopPropagation()
    await silenciar(id, horas)
    cerrarMenus()
  }

  const handleDismissNotification = useCallback(
    (id: string) => {
      if (dismissTimersRef.current.has(id)) return
      if (prefersReducedMotionNow()) {
        void eliminar(id)
        return
      }
      setDismissingIds((prev) => {
        if (prev.has(id)) return prev
        const next = new Set(prev)
        next.add(id)
        return next
      })
      const timerId = window.setTimeout(() => {
        dismissTimersRef.current.delete(id)
        void eliminar(id)
        setDismissingIds((prev) => {
          if (!prev.has(id)) return prev
          const next = new Set(prev)
          next.delete(id)
          return next
        })
      }, DISMISS_ROW_MS)
      dismissTimersRef.current.set(id, timerId)
    },
    [eliminar]
  )

  const activeMobileNotif = activeMenuId
    ? notificaciones.find((item) => item.id === activeMenuId) ?? null
    : null
  const activeSilenceNotif = activeSilenceId
    ? notificaciones.find((item) => item.id === activeSilenceId) ?? null
    : null

  const silencePresence = useAnimatedPresence(open && Boolean(activeSilenceNotif), POPOVER_EXIT_MS + 60)
  const mobileMenuPresence = useAnimatedPresence(open && Boolean(activeMobileNotif), POPOVER_EXIT_MS + 60)

  const [lastSilenceNotif, setLastSilenceNotif] = useState<Notificacion | null>(null)
  const [lastMobileNotif, setLastMobileNotif] = useState<Notificacion | null>(null)
  const [lastMenuPos, setLastMenuPos] = useState<PosicionMenuAviso | null>(null)

  if (activeSilenceNotif && activeSilenceNotif !== lastSilenceNotif) {
    setLastSilenceNotif(activeSilenceNotif)
  }
  if (activeMobileNotif && activeMobileNotif !== lastMobileNotif) {
    setLastMobileNotif(activeMobileNotif)
  }
  if (menuPos && menuPos !== lastMenuPos) {
    setLastMenuPos(menuPos)
  }

  const displaySilenceNotif = activeSilenceNotif ?? (silencePresence.isClosing ? lastSilenceNotif : null)
  const displayMobileNotif = activeMobileNotif ?? (mobileMenuPresence.isClosing ? lastMobileNotif : null)
  const isAnyMenuClosing = silencePresence.isClosing || mobileMenuPresence.isClosing
  const effectiveMenuPos = menuPos ?? (isAnyMenuClosing ? lastMenuPos : null)

  const menuEstilo: React.CSSProperties = effectiveMenuPos
    ? { top: effectiveMenuPos.top, left: effectiveMenuPos.left }
    : { top: 0, left: 0, visibility: 'hidden', animation: 'none' }

  return (
    <>
      <Modal
        isOpen={open}
        onClose={handleClose}
        showHeader={false}
        noPadding
        size="md"
        ariaLabel="Notificaciones"
      >
        <div className={styles.formContainer} data-modal-frame>
          {/* Cabecera con estética de TransaccionModal */}
          <div className={styles.formHeader}>
            <div className={styles.titleArea}>
              <h2 className={styles.headerTitle}>Notificaciones</h2>
              {unreadCount > 0 && <span className={styles.unreadBadge}>{unreadCount} no leídas</span>}
            </div>
            <div className={styles.headerActions}>
              <IconButton
                variant="close"
                size="md"
                onClick={handleClose}
                title="Cerrar"
                aria-label="Cerrar notificaciones"
              />
            </div>
          </div>

          {/* Subcabecera para acciones */}
          <div className={styles.actionsSubheader}>
            {notificaciones.length > 0 && unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<Check size={14} />}
                onClick={marcarTodasLeidas}
                disabled={isLoading}
                title="Marcar todas como leídas"
              >
                Marcar todas como leídas
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              className={styles.configTextBtn}
              leftIcon={<Settings size={14} />}
              onClick={() => {
                onClose()
                navigate('/app/perfil?tab=notificaciones')
              }}
            >
              Configurar avisos
            </Button>
          </div>

          {/* Cuerpo del modal / Lista scrollable */}
          <div className={styles.formBody} data-modal-stack>
            <div
              className={styles.scrollArea}
              onScroll={hayMenuAbierto ? cerrarMenus : undefined}
            >
              {isLoading && notificaciones.length === 0 ? (
                <div
                  role="status"
                  aria-label="Cargando notificaciones..."
                  className={styles.list}
                >
                  {[1, 2, 3].map((i) => (
                    <div key={i} className={styles.card} aria-hidden="true">
                      <Skeleton variant="rounded" width={36} height={36} borderRadius={10} />
                      <div className={styles.cardBody}>
                        <Skeleton variant="text" width="60%" height={14} />
                        <Skeleton variant="text" width="85%" height={12} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : notificaciones.length === 0 ? (
                <EmptyState
                  variant="compact"
                  icon={Bell}
                  title="Sin notificaciones"
                  description="Te mantendremos al tanto de tu actividad financiera y de seguridad cuando ocurra algo."
                />
              ) : (
                Object.entries(groupedNotifications).map(([groupName, items]) => (
                  <div key={groupName} className={styles.group}>
                    <h4 className={styles.groupTitle}>{groupName}</h4>
                    <div className={styles.list}>
                      {items.map((n) => {
                        const aviso = parsearAviso(n.mensaje)
                        const isDismissing = dismissingIds.has(n.id)
                        return (
                        <div
                          key={n.id}
                          className={`${styles.cardCollapseWrap} ${
                            isDismissing ? styles.cardCollapseClosing : ''
                          }`}
                        >
                        <div className={styles.cardCollapseInner}>
                        <div
                          className={`${styles.card} ${!n.leida ? styles.cardUnread : ''} ${
                            styles[`nivel${n.nivel}`]
                          } ${n.deep_link || !n.leida ? styles.cardClickable : ''} ${
                            activeMenuId === n.id || activeSilenceId === n.id ? styles.cardActiveMenu : ''
                          }`}
                          role="button"
                          tabIndex={0}
                          onClick={() => handleNotificationClick(n)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault()
                              handleNotificationClick(n)
                            }
                          }}
                        >
                          <div className={styles.iconWrapper}>{getIcon(n.tipo)}</div>
                          <div className={styles.cardBody}>
                            <div className={styles.titleRow}>
                              <p className={styles.messageTitle}>{aviso.titulo}</p>
                              <span className={styles.time}>{formatTime(n.created_at)}</span>
                            </div>
                            {aviso.bloques.map((b, idx) =>
                              b.tipo === 'lista' ? (
                                <ul key={idx} className={styles.messageList}>
                                  {b.items?.map((item, itemIdx) => (
                                    <li key={itemIdx}>{item}</li>
                                  ))}
                                </ul>
                              ) : (
                                <p key={idx} className={styles.messageText}>
                                  {b.texto}
                                </p>
                              )
                            )}
                          </div>

                          {esCelular ? (
                            /* Acciones móviles (botón de 3 puntos y menú desplegable) */
                            <div className={styles.mobileActions} onClick={(e) => e.stopPropagation()}>
                              <IconButton
                                variant="ghost"
                                size="sm"
                                onClick={(e) => handleToggleMobileMenu(n.id, e)}
                                aria-label="Opciones de notificación"
                              >
                                <MoreVertical size={16} aria-hidden="true" />
                              </IconButton>
                            </div>
                          ) : (
                            /* Acciones de escritorio y tablet (íconos en línea al pasar el mouse) */
                            <div className={styles.desktopActions} onClick={(e) => e.stopPropagation()}>
                              {!n.leida ? (
                                <IconButton
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => marcarLeida(n.id)}
                                  title="Marcar como leída"
                                  aria-label="Marcar como leída"
                                >
                                  <Check size={14} aria-hidden="true" />
                                </IconButton>
                              ) : (
                                <IconButton
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => marcarNoLeida(n.id)}
                                  title="Marcar como no leída"
                                  aria-label="Marcar como no leída"
                                >
                                  <Bell size={14} aria-hidden="true" />
                                </IconButton>
                              )}
                              <div className={styles.relativeContainer}>
                                <IconButton
                                  variant="ghost"
                                  size="sm"
                                  onClick={(e) => handleSilenceClick(n.id, e)}
                                  title="Silenciar temporalmente"
                                  aria-label="Silenciar notificación"
                                >
                                  <Clock size={14} aria-hidden="true" />
                                </IconButton>
                              </div>
                              <IconButton
                                variant="danger-ghost"
                                size="sm"
                                onClick={() => handleDismissNotification(n.id)}
                                title="Eliminar"
                                aria-label="Eliminar notificación"
                              >
                                <Trash2 size={14} aria-hidden="true" />
                              </IconButton>
                            </div>
                          )}
                        </div>
                        </div>
                        </div>
                        )
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </Modal>
      {(silencePresence.shouldRender || mobileMenuPresence.shouldRender) &&
        (displayMobileNotif || displaySilenceNotif) &&
        typeof document !== 'undefined' &&
        createPortal(
          <>
            {(activeMobileNotif || activeSilenceNotif) && (
              <div
                className={styles.menuBackdrop}
                role="presentation"
                tabIndex={-1}
                onClick={(e) => {
                  e.stopPropagation()
                  cerrarMenus()
                }}
              />
            )}
            {silencePresence.shouldRender && displaySilenceNotif && (
              <div
                ref={menuElRef}
                className={styles.silenceMenu}
                data-placement={effectiveMenuPos?.arriba ? 'top' : 'bottom'}
                data-closing={silencePresence.isClosing ? 'true' : undefined}
                onAnimationEnd={silencePresence.onAnimationEnd}
                style={menuEstilo}
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  className={styles.silenceOption}
                  onClick={(e) => handleSelectSilence(displaySilenceNotif.id, 1, e)}
                >
                  1 hora
                </button>
                <button
                  type="button"
                  className={styles.silenceOption}
                  onClick={(e) => handleSelectSilence(displaySilenceNotif.id, 24, e)}
                >
                  24 horas
                </button>
                <button
                  type="button"
                  className={styles.silenceOption}
                  onClick={(e) => handleSelectSilence(displaySilenceNotif.id, 168, e)}
                >
                  7 días
                </button>
              </div>
            )}
            {mobileMenuPresence.shouldRender && displayMobileNotif && (
              <div
                ref={menuElRef}
                className={styles.mobileMenu}
                data-placement={effectiveMenuPos?.arriba ? 'top' : 'bottom'}
                data-closing={mobileMenuPresence.isClosing ? 'true' : undefined}
                onAnimationEnd={mobileMenuPresence.onAnimationEnd}
                style={menuEstilo}
                onClick={(e) => e.stopPropagation()}
              >
                {!displayMobileNotif.leida ? (
                  <button
                    type="button"
                    className={styles.mobileMenuOption}
                    onClick={() => {
                      marcarLeida(displayMobileNotif.id)
                      cerrarMenus()
                    }}
                  >
                    <Check size={14} /> Marcar como leída
                  </button>
                ) : (
                  <button
                    type="button"
                    className={styles.mobileMenuOption}
                    onClick={() => {
                      marcarNoLeida(displayMobileNotif.id)
                      cerrarMenus()
                    }}
                  >
                    <Bell size={14} /> Marcar no leída
                  </button>
                )}

                <div className={styles.mobileMenuDivider} />
                <span className={styles.mobileMenuLabel}>Silenciar:</span>
                <div className={styles.mobileSilenceRow}>
                  <Button
                    variant="secondary"
                    size="sm"
                    className={styles.mobileSilenceItem}
                    onClick={(e) => {
                      handleSelectSilence(displayMobileNotif.id, 1, e)
                      cerrarMenus()
                    }}
                  >
                    1h
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    className={styles.mobileSilenceItem}
                    onClick={(e) => {
                      handleSelectSilence(displayMobileNotif.id, 24, e)
                      cerrarMenus()
                    }}
                  >
                    24h
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    className={styles.mobileSilenceItem}
                    onClick={(e) => {
                      handleSelectSilence(displayMobileNotif.id, 168, e)
                      cerrarMenus()
                    }}
                  >
                    7d
                  </Button>
                </div>

                <div className={styles.mobileMenuDivider} />
                <button
                  type="button"
                  className={`${styles.mobileMenuOption} ${styles.mobileMenuOptionDanger}`}
                  onClick={() => {
                    handleDismissNotification(displayMobileNotif.id)
                    cerrarMenus()
                  }}
                >
                  <Trash2 size={14} /> Eliminar
                </button>
              </div>
            )}
          </>,
          document.body,
        )}
    </>
  )
}

export default NotificacionesDrawer
