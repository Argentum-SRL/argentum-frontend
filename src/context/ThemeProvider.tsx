import React, { useState, useEffect, useLayoutEffect, useCallback, useMemo, useRef } from 'react'
import { flushSync } from 'react-dom'
import {
  type Theme,
  type ThemeToggleTrigger,
  type ThemeTransitionOrigin,
  ThemeContext,
} from './ThemeContext'
import { syncSystemBarsForTheme } from '@/utils/systemTheme'

interface ThemeProviderProps {
  children: React.ReactNode
}

function getSystemTheme(): Theme {
  if (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark'
  }
  return 'light'
}

/**
 * Sincroniza de forma atómica `.dark`, `data-theme="dark"`, `meta[name="theme-color"]`
 * y las barras del sistema tanto en `document.documentElement` como en `document.body`.
 */
function applyThemeToDom(nextTheme: Theme): void {
  if (typeof document === 'undefined') return
  const isDark = nextTheme === 'dark'
  const targets = [document.documentElement, document.body].filter(Boolean)

  for (const target of targets) {
    if (isDark) {
      target.setAttribute('data-theme', 'dark')
      target.classList.add('dark')
    } else {
      target.removeAttribute('data-theme')
      target.classList.remove('dark')
    }
  }

  syncSystemBarsForTheme(isDark)
}

/**
 * Obtiene el centro (x, y) del botón disparador o usa el centro del viewport como respaldo.
 */
function resolveTransitionOrigin(trigger?: ThemeToggleTrigger): ThemeTransitionOrigin {
  if (typeof window === 'undefined') return { x: 0, y: 0 }

  if (trigger && 'x' in trigger && 'y' in trigger) {
    return { x: trigger.x, y: trigger.y }
  }

  if (trigger && 'currentTarget' in trigger && trigger.currentTarget) {
    const rect = trigger.currentTarget.getBoundingClientRect()
    if (rect.width > 0 || rect.height > 0) {
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      }
    }
  }

  if (trigger && 'clientX' in trigger && (trigger.clientX > 0 || trigger.clientY > 0)) {
    return { x: trigger.clientX, y: trigger.clientY }
  }

  return { x: window.innerWidth / 2, y: window.innerHeight / 2 }
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const [theme, setThemeState] = useState<Theme>(() => {
    try {
      const saved = localStorage.getItem('argentum_theme')
      if (saved === 'dark' || saved === 'light') return saved
    } catch {
      // Fallback si localStorage no está disponible
    }
    return getSystemTheme()
  })

  const themeRef = useRef<Theme>(theme)

  useLayoutEffect(() => {
    themeRef.current = theme
    applyThemeToDom(theme)
  }, [theme])

  // Escuchar activamente el modo de color del sistema si el usuario no ha guardado una preferencia manual
  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = (e: MediaQueryListEvent) => {
      try {
        const saved = localStorage.getItem('argentum_theme')
        if (!saved) {
          setThemeState(e.matches ? 'dark' : 'light')
        }
      } catch {
        setThemeState(e.matches ? 'dark' : 'light')
      }
    }
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  const applyThemeTransition = useCallback((nextTheme: Theme, trigger?: ThemeToggleTrigger) => {
    try {
      localStorage.setItem('argentum_theme', nextTheme)
    } catch {
      // Fallback silencioso
    }

    if (themeRef.current === nextTheme) return
    themeRef.current = nextTheme

    const doc = typeof document !== 'undefined' ? document : null
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (!doc || typeof doc.startViewTransition !== 'function' || prefersReducedMotion) {
      setThemeState(nextTheme)
      return
    }

    const { x, y } = resolveTransitionOrigin(trigger)
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    )

    try {
      const transition = doc.startViewTransition(() => {
        flushSync(() => {
          setThemeState(nextTheme)
        })
      })

      void transition.ready
        .then(() => {
          if (typeof doc.documentElement.animate !== 'function') return
          doc.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 420,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)',
            },
          )
        })
        .catch(() => {
          // Ignorar abortos si el usuario dispara otra transición antes de finalizar
        })
    } catch {
      setThemeState(nextTheme)
    }
  }, [])

  const setTheme = useCallback(
    (newTheme: Theme, trigger?: ThemeToggleTrigger) => {
      applyThemeTransition(newTheme, trigger)
    },
    [applyThemeTransition],
  )

  const toggleTheme = useCallback(
    (trigger?: ThemeToggleTrigger) => {
      const nextTheme: Theme = themeRef.current === 'light' ? 'dark' : 'light'
      applyThemeTransition(nextTheme, trigger)
    },
    [applyThemeTransition],
  )

  const contextValue = useMemo(
    () => ({ theme, toggleTheme, setTheme }),
    [theme, toggleTheme, setTheme],
  )

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  )
}
