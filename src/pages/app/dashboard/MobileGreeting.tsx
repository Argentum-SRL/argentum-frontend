import { memo, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Modal } from '@/components/ui/Modal'
import { IconButton } from '@/components/ui'
import { Bell, LogOut, Moon, Sun, User } from '@/components/ui/icons'
import { useAbrirPanelNotificaciones } from '@/context/PanelNotificacionesContext'
import { useAuth } from '@/hooks/useAuth'
import { useNotificaciones } from '@/hooks/useNotificaciones'
import { useTheme } from '@/hooks/useTheme'
import type { Usuario } from '@/types'
import { getFotoUrl } from '@/utils/fotoUrl'
import { etiquetaCampanita, mostrarPuntito } from './avisosInicio'
import styles from './DashboardPage.module.css'

// Saludo superior del Inicio en celular, con acceso a avisos y a la hoja Mi Cuenta.
const MobileGreeting = memo(({
  usuario,
  variant = 'default',
}: {
  usuario: Usuario | null
  variant?: 'default' | 'hero'
}) => {
  const isHero = variant === 'hero'
  const { logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const { unreadCount } = useNotificaciones()
  const abrirPanel = useAbrirPanelNotificaciones()
  const navigate = useNavigate()
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  const greeting = useMemo(() => {
    const hour = new Date().getHours()
    if (hour >= 6 && hour < 12) return 'Buenos días'
    if (hour >= 12 && hour < 20) return 'Buenas tardes'
    return 'Buenas noches'
  }, [])

  const inicial = usuario?.nombre?.charAt(0)?.toUpperCase() ?? 'U'
  const fotoUrlRaw = getFotoUrl(usuario?.foto_url)
  const [fotoError, setFotoError] = useState(false)
  const fotoUrl = fotoError ? null : fotoUrlRaw

  const [prevFotoUrlRaw, setPrevFotoUrlRaw] = useState(fotoUrlRaw)
  if (fotoUrlRaw !== prevFotoUrlRaw) {
    setPrevFotoUrlRaw(fotoUrlRaw)
    setFotoError(false)
  }

  return (
    <>
      <div className={`${styles.mobileGreetingWrap} ${isHero ? styles.mobileGreetingWrapHero : ''}`}>
        <div className={styles.mobileGreetingText}>
          <span className={styles.mobileGreetingSubtitle}>{greeting},</span>
          <span className={styles.mobileGreetingName}>{usuario?.nombre}</span>
        </div>
        <div className={styles.mobileGreetingActions}>
          <IconButton
            variant="subtle"
            size="lg"
            className={isHero ? styles.mobileBellHero : styles.mobileBellSurface}
            onClick={abrirPanel}
            aria-label={etiquetaCampanita(unreadCount)}
          >
            <Bell size={20} strokeWidth={1.8} aria-hidden="true" />
            {mostrarPuntito(unreadCount) && (
              <span className={styles.mobileBellDot} aria-hidden="true" />
            )}
          </IconButton>
          <button
            type="button"
            className={styles.mobileAvatarBtn}
            onClick={() => setIsMenuOpen(true)}
            aria-label="Menú de perfil"
          >
            <div className={styles.mobileAvatar}>
              {fotoUrl ? (
                <img
                  src={fotoUrl}
                  alt="avatar"
                  referrerPolicy="no-referrer"
                  onError={() => setFotoError(true)}
                />
              ) : (
                <span>{inicial}</span>
              )}
            </div>
          </button>
        </div>
      </div>

      <Modal
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        variant="sheet"
        title="Mi Cuenta"
        size="sm"
      >
        <div data-modal-options>
          <button
            type="button"
            className={styles.profileSheetItem}
            onClick={() => {
              setIsMenuOpen(false)
              navigate('/app/perfil')
            }}
          >
            <User size={18} />
            <span>Editar Perfil</span>
          </button>

          <button
            type="button"
            className={styles.profileSheetItem}
            onClick={(e) => {
              toggleTheme(e)
            }}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            <span>Cambiar a Modo {theme === 'dark' ? 'Claro' : 'Oscuro'}</span>
          </button>

          <button
            type="button"
            className={`${styles.profileSheetItem} ${styles.profileSheetItemDanger}`}
            onClick={() => {
              setIsMenuOpen(false)
              void logout()
            }}
          >
            <LogOut size={18} />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </Modal>
    </>
  )
})
MobileGreeting.displayName = 'MobileGreeting'

export default MobileGreeting
