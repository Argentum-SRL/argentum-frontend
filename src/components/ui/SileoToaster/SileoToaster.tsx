import { useEffect } from 'react'
import { sileo, Toaster } from 'sileo'
import { useTheme } from '@/hooks/useTheme'
import { useViewport } from '@/hooks/useViewport'
import { instalarFormatoSileo } from '@/utils/formatoNotificacion'

instalarFormatoSileo(sileo)

/**
 * Componente Toaster de Sileo adaptado al ecosistema de Argentum.
 * Toaster principal y único del sistema de notificaciones de la aplicación.
 */
export function SileoToaster() {
  const { theme } = useTheme()
  const { esCelular } = useViewport()
  const isDesktop = !esCelular

  // En iOS/Android con teclado abierto o zoom, visualViewport.offsetTop desplaza
  // el área visible; mantener --toast-vv-top evita que el aviso quede fuera de pantalla
  // o detrás del notch/Dynamic Island.
  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return
    const vv = window.visualViewport
    const root = document.documentElement

    const sincronizar = () => {
      const desplazamiento = Math.max(0, Math.round(vv.offsetTop))
      root.style.setProperty('--toast-vv-top', `${desplazamiento}px`)
    }

    sincronizar()
    vv.addEventListener('resize', sincronizar)
    vv.addEventListener('scroll', sincronizar)
    return () => {
      vv.removeEventListener('resize', sincronizar)
      vv.removeEventListener('scroll', sincronizar)
      root.style.removeProperty('--toast-vv-top')
    }
  }, [])

  return (
    <Toaster
      theme={theme}
      position={isDesktop ? 'bottom-right' : 'top-center'}
      offset={
        isDesktop
          ? {
              bottom: 'max(32px, calc(16px + env(safe-area-inset-bottom, 0px)))',
              right: 'max(32px, calc(16px + env(safe-area-inset-right, 0px)))',
            }
          : {
              top: 'calc(var(--mobile-top-clearance, 48px) + env(safe-area-inset-top, 0px))',
            }
      }
      options={{
        duration: 3500,
        roundness: 22,
      }}
    />
  )
}

export default SileoToaster
