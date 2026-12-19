import { createContext } from 'react'
import type { Usuario, AuthResponse } from '../types/index'

export interface AuthContextValue {
  usuario: Usuario | null
  isAuthenticated: boolean
  isLoading: boolean
  isLoggingOut: boolean
  is_admin: boolean
  login: (respuesta: AuthResponse) => void
  logout: (options?: { state?: unknown; immediate?: boolean }) => Promise<void>
  refreshUser: () => Promise<void>
  updateUsuario: (nuevo: Usuario) => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
