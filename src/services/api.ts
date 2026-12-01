import axios from 'axios'
import { logoutGlobal } from '../utils/browserHistory'



// Estado en memoria
let _tokenMemory: string | null = null

export const getToken = (): string | null => {
  return _tokenMemory
}

export const setToken = (token: string | null): void => {
  _tokenMemory = token
  if (token) {
    try {
      localStorage.setItem('argentum_has_session', 'true')
    } catch {
      // ignore
    }
  }
}

export const clearTokens = (): void => {
  _tokenMemory = null
  try {
    localStorage.removeItem('argentum_has_session')
  } catch {
    // ignore
  }
}
/** @deprecated usá clearTokens() */
export const clearToken = clearTokens


const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: import.meta.env.VITE_API_TIMEOUT
    ? Number(import.meta.env.VITE_API_TIMEOUT)
    : (import.meta.env.DEV ? 60000 : 15000),
  withCredentials: true,
})


api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

let isRefreshing = false
let pendingQueue: Array<{ resolve: () => void; reject: (err: unknown) => void }> = []

function processQueue(error: unknown) {
  pendingQueue.forEach((p) => (error ? p.reject(error) : p.resolve()))
  pendingQueue = []
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (axios.isCancel(error) || error?.name === 'CanceledError' || error?.name === 'AbortError') {
      return Promise.reject(error)
    }

    const originalRequest = error.config as
      | (typeof error.config & { _retry?: boolean; _skipAuthRefresh?: boolean })
      | undefined
    const isExpected401 = error.response?.status === 401 && (
      originalRequest?.url?.includes('/auth/refresh') ||
      originalRequest?.url?.includes('/auth/me') ||
      Boolean(originalRequest?._skipAuthRefresh)
    )

    if (error.response) {
      if (!isExpected401) {
        console.error("[API Error]", error.response.status, error.response.data?.detail || error.response.statusText);
      }
    } else if (error.code === 'ECONNABORTED') {
      console.error("[API Error] Tiempo de espera agotado (Timeout)");
    } else {
      console.error("[API Error] Error de conexión o red:", error.message);
    }

    if (!originalRequest) {
      return Promise.reject(error)
    }

    const isAuthEndpoint = originalRequest.url?.includes('/auth/') && !originalRequest.url?.includes('/auth/me')
    if (
      error.response?.status !== 401 ||
      originalRequest._retry ||
      originalRequest._skipAuthRefresh ||
      isAuthEndpoint
    ) {
      return Promise.reject(error)
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        pendingQueue.push({
          resolve: () => {
            resolve(api(originalRequest))
          },
          reject,
        })
      })
    }

    originalRequest._retry = true
    isRefreshing = true

    try {
      const { data } = await api.post('/auth/refresh')

      setToken(data.access_token)

      processQueue(null)
      return api(originalRequest)
    } catch (refreshError) {
      processQueue(refreshError)
      const errorWithResponse = refreshError as { response?: { status?: number } }
      if (errorWithResponse?.response?.status === 401) {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('argentum:sesion-vencida'))
        }
        logoutGlobal()
      }
      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  },
)

export function nuevaClaveOperacion(): string {
  if (typeof crypto !== 'undefined') {
    if (typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID()
    }
    if (typeof crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(16)
      crypto.getRandomValues(bytes)
      return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
    }
  }
  return 'key_' + Math.random().toString(36).substring(2, 15) + Date.now().toString(36)
}

export function encabezadoClave(clave?: string): { headers?: { 'Idempotency-Key': string } } {
  return clave ? { headers: { 'Idempotency-Key': clave } } : {}
}

export default api
