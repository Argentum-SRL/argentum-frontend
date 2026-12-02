import { useCallback, useEffect, useRef, useState } from 'react'

export const EVENTO_SESION_VENCIDA = 'argentum:sesion-vencida'
export const PREFIJO_BORRADOR = 'borrador:'
export const TTL_BORRADOR_MS = 24 * 60 * 60 * 1000

export const CAMPOS_PROHIBIDOS = [
  'password',
  'contrasena',
  'codigo',
  'token',
  'archivo',
  'file',
] as const

export interface StorageLike {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
  removeItem: (key: string) => void
}

export interface EventTargetLike {
  addEventListener: (type: string, listener: () => void) => void
  removeEventListener: (type: string, listener: () => void) => void
}

interface BorradorGuardado<T> {
  valores: Partial<T>
  guardadoEn: number
}

function obtenerSessionStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage
    }
  } catch {
    return null
  }
  return null
}

function esCampoProhibido(nombreCampo: string): boolean {
  const normalizado = nombreCampo.toLowerCase()
  return CAMPOS_PROHIBIDOS.some((prohibido) => normalizado.includes(prohibido))
}

export function filtrarValoresBorrador<T extends Record<string, unknown>>(
  valores: T
): Partial<T> {
  const limpio: Partial<T> = {}
  for (const [clave, valor] of Object.entries(valores)) {
    if (esCampoProhibido(clave)) continue
    if (typeof File !== 'undefined' && valor instanceof File) continue
    if (typeof Blob !== 'undefined' && valor instanceof Blob) continue
    limpio[clave as keyof T] = valor as T[keyof T]
  }
  return limpio
}

export function claveBorrador(clave: string): string {
  return `${PREFIJO_BORRADOR}${clave}`
}

export function guardarBorrador<T extends Record<string, unknown>>(
  clave: string,
  valores: T,
  storage: StorageLike | null = obtenerSessionStorage(),
  ahora: number = Date.now()
): boolean {
  if (!storage) return false
  const limpios = filtrarValoresBorrador(valores)
  if (Object.keys(limpios).length === 0) return false
  try {
    const payload: BorradorGuardado<T> = {
      valores: limpios,
      guardadoEn: ahora,
    }
    storage.setItem(claveBorrador(clave), JSON.stringify(payload))
    return true
  } catch {
    return false
  }
}

export function leerBorrador<T extends Record<string, unknown>>(
  clave: string,
  storage: StorageLike | null = obtenerSessionStorage(),
  ahora: number = Date.now()
): Partial<T> | null {
  if (!storage) return null
  const key = claveBorrador(clave)
  try {
    const raw = storage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<BorradorGuardado<T>>
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      typeof parsed.guardadoEn !== 'number' ||
      !parsed.valores ||
      typeof parsed.valores !== 'object'
    ) {
      storage.removeItem(key)
      return null
    }
    if (ahora - parsed.guardadoEn > TTL_BORRADOR_MS) {
      storage.removeItem(key)
      return null
    }
    return filtrarValoresBorrador(parsed.valores as Record<string, unknown>) as Partial<T>
  } catch {
    storage.removeItem(key)
    return null
  }
}

export function borrarBorrador(
  clave: string,
  storage: StorageLike | null = obtenerSessionStorage()
): void {
  if (!storage) return
  try {
    storage.removeItem(claveBorrador(clave))
  } catch {
    // sin efecto si el almacenamiento no está disponible
  }
}

export function registrarGuardadoEnSesionVencida<T extends Record<string, unknown>>(
  target: EventTargetLike | null,
  clave: string,
  obtenerValores: () => T,
  storage: StorageLike | null = obtenerSessionStorage()
): () => void {
  if (!target) return () => {}
  const onSesionVencida = () => {
    guardarBorrador(clave, obtenerValores(), storage)
  }
  target.addEventListener(EVENTO_SESION_VENCIDA, onSesionVencida)
  return () => {
    target.removeEventListener(EVENTO_SESION_VENCIDA, onSesionVencida)
  }
}

export interface OpcionesBorrador {
  activo?: boolean
  alDescartar?: () => void
}

export interface ResultadoBorrador {
  recuperado: boolean
  descartar: () => void
  limpiar: () => void
}

export function useBorrador<T extends Record<string, unknown>>(
  clave: string,
  valores: T,
  setValores: (borrador: Partial<T>) => void,
  opciones: OpcionesBorrador = {}
): ResultadoBorrador {
  const { activo = true, alDescartar } = opciones
  const [recuperado, setRecuperado] = useState(false)
  const valoresRef = useRef<T>(valores)
  const setValoresRef = useRef(setValores)

  useEffect(() => {
    valoresRef.current = valores
  }, [valores])

  useEffect(() => {
    setValoresRef.current = setValores
  }, [setValores])

  useEffect(() => {
    if (!activo) {
      const resetTimer = setTimeout(() => setRecuperado(false), 0)
      return () => clearTimeout(resetTimer)
    }
    const guardado = leerBorrador<T>(clave)
    let timer: ReturnType<typeof setTimeout> | null = null
    if (guardado && Object.keys(guardado).length > 0) {
      timer = setTimeout(() => {
        setValoresRef.current(guardado)
        setRecuperado(true)
      }, 20)
    }
    const target: EventTargetLike | null =
      typeof window !== 'undefined' ? window : null
    const desregistrar = registrarGuardadoEnSesionVencida(
      target,
      clave,
      () => valoresRef.current
    )
    return () => {
      if (timer) clearTimeout(timer)
      desregistrar()
    }
  }, [clave, activo])

  const limpiar = useCallback(() => {
    borrarBorrador(clave)
    setRecuperado(false)
  }, [clave])

  const descartar = useCallback(() => {
    borrarBorrador(clave)
    setRecuperado(false)
    alDescartar?.()
  }, [clave, alDescartar])

  return { recuperado, descartar, limpiar }
}
