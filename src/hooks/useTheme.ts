import { useContext } from 'react'
import { ThemeContext, type ThemeContextValue } from '../context/ThemeContext'

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) {
    const isDarkDoc =
      typeof document !== 'undefined' &&
      (document.documentElement.getAttribute('data-theme') === 'dark' ||
        document.documentElement.classList.contains('dark'))
    return {
      theme: isDarkDoc ? 'dark' : 'light',
      toggleTheme: () => {},
      setTheme: () => {},
    }
  }
  return ctx
}
