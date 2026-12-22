import { useEffect, useState } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

export type RouteDirection = 'forward' | 'back' | 'none'

interface RouteRank {
  zone: 'auth' | 'app' | 'public'
  order: number
}

function getRouteRank(pathname: string): RouteRank {
  if (pathname === '/login') return { zone: 'auth', order: 0 }
  if (pathname === '/register') return { zone: 'auth', order: 1 }
  if (pathname === '/login/telefono') return { zone: 'auth', order: 1 }
  if (pathname === '/auth/recuperar-password') return { zone: 'auth', order: 2 }
  if (pathname === '/reset-password') return { zone: 'auth', order: 3 }
  if (pathname === '/auth/verificar-email') return { zone: 'auth', order: 3 }
  if (pathname === '/auth/verificar-telefono') return { zone: 'auth', order: 4 }
  if (pathname === '/onboarding') return { zone: 'auth', order: 5 }
  if (pathname === '/terminos') return { zone: 'public', order: 6 }

  if (pathname === '/app/dashboard') return { zone: 'app', order: 0 }
  if (pathname === '/app/billeteras') return { zone: 'app', order: 1 }
  if (pathname.startsWith('/app/billeteras/')) return { zone: 'app', order: 1.5 }
  if (pathname === '/app/transacciones') return { zone: 'app', order: 2 }
  if (pathname === '/app/analisis') return { zone: 'app', order: 3 }
  if (pathname === '/app/presupuestos') return { zone: 'app', order: 4 }
  if (pathname === '/app/metas') return { zone: 'app', order: 5 }
  if (pathname.startsWith('/app/metas/')) return { zone: 'app', order: 5.5 }
  if (pathname === '/app/suscripciones') return { zone: 'app', order: 6 }
  if (pathname === '/app/deudas') return { zone: 'app', order: 6.5 }
  if (pathname === '/app/lo-que-se-repite') return { zone: 'app', order: 7 }
  if (pathname === '/app/herramientas') return { zone: 'app', order: 8 }
  if (pathname === '/app/perfil') return { zone: 'app', order: 9 }
  if (pathname === '/admin') return { zone: 'app', order: 10 }
  if (pathname.includes('/diseno/')) return { zone: 'app', order: 11 }

  return { zone: 'public', order: 12 }
}

const routeMemory: { lastCommittedPath: string | null; authPrefetchDone: boolean } = {
  lastCommittedPath: null,
  authPrefetchDone: false,
}

function computeDirection(
  prevPath: string | null,
  nextPath: string,
  navType: string
): RouteDirection {
  if (!prevPath || prevPath === nextPath) return 'none'

  const prev = getRouteRank(prevPath)
  const next = getRouteRank(nextPath)

  if (prev.zone === next.zone) {
    if (next.order > prev.order) return 'forward'
    if (next.order < prev.order) return 'back'
    return navType === 'POP' ? 'back' : 'forward'
  }

  // Cambio entre zonas (p. ej. auth -> app es avanzar; app -> login es volver)
  if (next.zone === 'auth' && next.order === 0) return 'back'
  if (navType === 'POP') return 'back'
  return 'forward'
}

/**
 * Devuelve la dirección espacial de la navegación actual (`forward`, `back` o `none`)
 * para animar transiciones entre pantallas con consistencia direccional.
 * Debe invocarse dentro de un `<Router>`.
 */
export function useRouteDirection(): { pathname: string; direction: RouteDirection } {
  const { pathname } = useLocation()
  const navType = useNavigationType()

  const [state, setState] = useState<{ path: string; direction: RouteDirection }>(() => ({
    path: pathname,
    direction: computeDirection(routeMemory.lastCommittedPath, pathname, navType),
  }))

  if (state.path !== pathname) {
    setState({
      path: pathname,
      direction: computeDirection(state.path, pathname, navType),
    })
  }

  useEffect(() => {
    routeMemory.lastCommittedPath = pathname
  }, [pathname])

  return {
    pathname,
    direction: state.direction,
  }
}

/**
 * Precarga silenciosamente en tiempo ocioso los chunks livianos de las pantallas
 * hermanas de autenticación para que pasar de /login a /register o /auth/recuperar-password
 * ocurra al instante y sin destellos del fallback de Suspense.
 */
export function usePrefetchAuthRoutes() {
  useEffect(() => {
    if (routeMemory.authPrefetchDone || typeof window === 'undefined') return
    routeMemory.authPrefetchDone = true

    const warm = () => {
      void import('@/pages/auth/login/LoginPage')
      void import('@/pages/auth/register/RegisterPage')
      void import('@/pages/auth/recuperar-password/RecuperarPassword')
      void import('@/pages/auth/phone-login/PhoneLoginPage')
      void import('@/pages/auth/verificar-email/VerificarEmail')
      void import('@/pages/auth/reset-password/ResetPasswordPage')
    }

    const ric = (window as Window & { requestIdleCallback?: (cb: () => void) => number })
      .requestIdleCallback
    if (typeof ric === 'function') {
      ric(warm)
      return
    }
    const timer = window.setTimeout(warm, 300)
    return () => window.clearTimeout(timer)
  }, [])
}
