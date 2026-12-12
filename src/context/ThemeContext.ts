import { createContext, type MouseEvent } from 'react'

export type Theme = 'light' | 'dark'

export interface ThemeTransitionOrigin {
  x: number
  y: number
}

export type ThemeToggleTrigger = ThemeTransitionOrigin | MouseEvent<HTMLElement>

export interface ThemeContextValue {
  theme: Theme
  toggleTheme: (trigger?: ThemeToggleTrigger) => void
  setTheme: (theme: Theme, trigger?: ThemeToggleTrigger) => void
}

export const ThemeContext = createContext<ThemeContextValue | null>(null)
