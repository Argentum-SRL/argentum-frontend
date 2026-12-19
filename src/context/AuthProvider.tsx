import { useEffect, useState, useCallback, useMemo, useRef, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import type { AxiosRequestConfig } from 'axios'
import api from '../services/api'
import { clearTokens, getToken, setToken } from '../services/api'
import type { Usuario, AuthResponse } from '../types/index'
import { AuthContext } from './AuthContext'
import { setNavigate, setLogoutFn } from '../utils/browserHistory'
import { limpiarSesionCompleta } from '@/utils/sessionCleanup'
import { LOGOUT_EXIT_MS } from '@/utils/motionTimings'

const MSG_CONSULTAR_ADMIN = 'argentum:estado-admin'
const LOGOUT_EXIT_DURATION_MS = LOGOUT_EXIT_MS

function prefiereMovimientoReducido(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true
  }
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

function esIframeMismoOrigen(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return (
      window.self !== window.top &&
      window.top?.location.origin === window.location.origin
    )
  } catch {
    return false
  }
}

function consultarAdminEnPadre(userId: string): Promise<boolean> {
  if (
    typeof window === 'undefined' ||
    typeof MessageChannel === 'undefined' ||
    !window.parent ||
    window.parent === window
  ) {
    return Promise.resolve(false)
  }
  return new Promise((resolve) => {
    const channel = new MessageChannel()
    const timer = window.setTimeout(() => {
      channel.port1.close()
      resolve(false)
    }, 500)
    channel.port1.onmessage = (event: MessageEvent) => {
      window.clearTimeout(timer)
      channel.port1.close()
      const data = event.data as { isAdmin?: boolean; userId?: string | null } | null
      resolve(Boolean(data?.isAdmin && data?.userId === userId))
    }
    try {
      window.parent.postMessage(
        { tipo: MSG_CONSULTAR_ADMIN },
        window.location.origin,
        [channel.port2]
      )
    } catch {
      window.clearTimeout(timer)
      channel.port1.close()
      resolve(false)
    }
  })
}

function checkHasSessionMarker(): boolean {
  return (
    esIframeMismoOrigen() ||
    (typeof document !== 'undefined' && document.cookie.includes('argentum_has_session=true')) ||
    (typeof localStorage !== 'undefined' && localStorage.getItem('argentum_has_session') === 'true') ||
    (typeof window !== 'undefined' && (
      window.location.pathname.startsWith('/app') ||
      window.location.pathname.startsWith('/onboarding')
    ))
  )
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  // Si hay señal de sesión previa o ruta autenticada, iniciamos en loading=true; de lo contrario false
  const [isLoading, setIsLoading] = useState(checkHasSessionMarker)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const loggingOutRef = useRef(false)
  const navigate = useNavigate()

  useEffect(() => {
    setNavigate(navigate)
  }, [navigate])

  const logout = useCallback(async (options?: { state?: unknown; immediate?: boolean }) => {
    if (loggingOutRef.current) return
    loggingOutRef.current = true

    const animarSalida = !options?.immediate && !prefiereMovimientoReducido()
    if (animarSalida) {
      setIsLoggingOut(true)
    }

    // Espera breve sincronizada con --motion-base (220ms) en paralelo con el cierre de sesión
    const esperaVisual = animarSalida
      ? new Promise<void>((resolve) => {
          window.setTimeout(resolve, LOGOUT_EXIT_DURATION_MS)
        })
      : Promise.resolve()

    try {
      await Promise.allSettled([api.post('/auth/logout'), esperaVisual])
    } catch {
      // Silencioso: igual limpiamos localmente
    } finally {
      try {
        localStorage.removeItem('argentum_has_session')
      } catch {
        // ignore
      }
      limpiarSesionCompleta()
      clearTokens()
      setUsuario(null)
      setIsLoggingOut(false)
      loggingOutRef.current = false
      navigate('/login', { replace: true, state: options?.state })
    }
  }, [navigate])

  useEffect(() => {
    setLogoutFn(() => {
      void logout({ immediate: true })
    })
  }, [logout])

  const login = useCallback((respuesta: AuthResponse) => {
    limpiarSesionCompleta()
    if (respuesta.access_token) {
      setToken(respuesta.access_token)
      try {
        localStorage.setItem('argentum_has_session', 'true')
      } catch {
        // ignore
      }
    }
    if (respuesta.usuario) setUsuario(respuesta.usuario)
  }, [])

  const updateUsuario = useCallback((nuevo: Usuario) => {
    setUsuario(nuevo)
  }, [])

  const refreshUser = useCallback(async () => {
    const token = getToken()
    if (!token) return
    const { data } = await api.get<Usuario>('/usuarios/me')
    setUsuario(data)
  }, [])

  useEffect(() => {
    // Si no hay señal de sesión activa, no hacemos refresh
    if (!checkHasSessionMarker()) {
      return
    }

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 10000)
    let mounted = true

    // En un iframe del mismo origen (ej. laboratorio de avisos) nunca rotamos el
    // refresh_token ni borramos localStorage del padre; validamos la cookie HttpOnly.
    if (esIframeMismoOrigen()) {
      const cfg: AxiosRequestConfig & { _skipAuthRefresh?: boolean } = {
        signal: controller.signal,
        _skipAuthRefresh: true,
      }
      api
        .get<Usuario>('/usuarios/me', cfg)
        .then(async (userRes) => {
          if (!mounted) return
          let esAdmin = Boolean(userRes.data.is_admin || userRes.data.rol === 'admin')
          if (!esAdmin) {
            esAdmin = await consultarAdminEnPadre(userRes.data.id)
          }
          if (mounted) {
            setUsuario({ ...userRes.data, is_admin: esAdmin })
          }
        })
        .catch(() => {
          // Silencioso en iframe: no alteramos el almacenamiento de la ventana padre
        })
        .finally(() => {
          clearTimeout(timeoutId)
          if (mounted) setIsLoading(false)
        })
      return () => {
        mounted = false
        controller.abort()
        clearTimeout(timeoutId)
      }
    }

    api
      .post('/auth/refresh', null, { signal: controller.signal })
      .then(async (refreshRes) => {
        if (!mounted) return
        limpiarSesionCompleta()
        setToken(refreshRes.data.access_token)
        try {
          localStorage.setItem('argentum_has_session', 'true')
        } catch {
          // ignore
        }
        
        try {
          const userRes = await api.get<Usuario>('/usuarios/me', { signal: controller.signal })
          if (mounted) {
            setUsuario(userRes.data)
          }
        } catch (userErr: unknown) {
          const status = (userErr as { response?: { status?: number } })?.response?.status
          if (mounted && status === 401) {
            limpiarSesionCompleta()
            clearTokens()
            try {
              localStorage.removeItem('argentum_has_session')
            } catch {
              // ignore
            }
            setUsuario(null)
          }
        }
      })
      .catch((err) => {
        if (err && (err.name === 'AbortError' || err.name === 'CanceledError')) {
          // timeout / aborted
          return
        }
        const status = (err as { response?: { status?: number } })?.response?.status
        if (mounted && status === 401) {
          limpiarSesionCompleta()
          clearTokens()
          try {
            localStorage.removeItem('argentum_has_session')
          } catch {
            // ignore
          }
          setUsuario(null)
        }
      })
      .finally(() => {
        clearTimeout(timeoutId)
        if (mounted) setIsLoading(false)
      })
    return () => {
      mounted = false
      controller.abort()
      clearTimeout(timeoutId)
    }
  }, [])

  const is_admin = useMemo(() => {
    if (usuario?.is_admin || usuario?.rol === 'admin') return true
    const token = getToken()
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]))
        return !!payload.is_admin
      } catch {
        return false
      }
    }
    return false
  }, [usuario])

  const estadoAdminRef = useRef<{ isAdmin: boolean; userId: string | null }>({
    isAdmin: false,
    userId: null,
  })
  useEffect(() => {
    estadoAdminRef.current = {
      isAdmin: is_admin,
      userId: usuario?.id ?? null,
    }
  }, [is_admin, usuario?.id])

  // Responde a iframes del mismo origen si el usuario ya verificado tiene rol admin
  useEffect(() => {
    if (typeof window === 'undefined' || esIframeMismoOrigen()) return
    const origen = window.location.origin
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== origen) return
      const data = event.data as { tipo?: string } | null
      if (!data || data.tipo !== MSG_CONSULTAR_ADMIN) return
      const port = event.ports?.[0]
      if (!port) return
      port.postMessage(estadoAdminRef.current)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  const contextValue = useMemo(
    () => ({
      usuario,
      isAuthenticated: !!usuario,
      isLoading,
      isLoggingOut,
      is_admin,
      login,
      logout,
      refreshUser,
      updateUsuario,
    }),
    [usuario, isLoading, isLoggingOut, is_admin, login, logout, refreshUser, updateUsuario]
  )

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  )
}
