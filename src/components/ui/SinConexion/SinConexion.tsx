import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { textoConexion } from './textoConexion'
import styles from './SinConexion.module.css'

const VAR_ALTO = '--alto-sin-conexion'

function fijarAltoBarra(px: number) {
  if (typeof document === 'undefined') return
  const valor = px > 0 ? `${Math.ceil(px)}px` : '0px'
  document.documentElement.style.setProperty(VAR_ALTO, valor)
}

export function SinConexion() {
  const [online, setOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  )
  const [recienVolvio, setRecienVolvio] = useState(false)
  const barraRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    let timer: ReturnType<typeof setTimeout> | null = null

    const onOffline = () => {
      if (timer) {
        clearTimeout(timer)
        timer = null
      }
      setOnline(false)
      setRecienVolvio(false)
    }

    const onOnline = () => {
      setOnline(true)
      setRecienVolvio(true)
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => {
        setRecienVolvio(false)
        timer = null
      }, 3000)
    }

    window.addEventListener('offline', onOffline)
    window.addEventListener('online', onOnline)

    return () => {
      window.removeEventListener('offline', onOffline)
      window.removeEventListener('online', onOnline)
      if (timer) clearTimeout(timer)
    }
  }, [])

  const texto = textoConexion(online, recienVolvio)

  // Escribe el alto real de la barra en :root para que headers y modales bajen sin taparse
  useLayoutEffect(() => {
    if (!texto || !barraRef.current) {
      fijarAltoBarra(0)
      return
    }
    const el = barraRef.current
    const actualizar = () => {
      fijarAltoBarra(el.getBoundingClientRect().height)
    }
    actualizar()

    if (typeof ResizeObserver === 'undefined') {
      return () => fijarAltoBarra(0)
    }
    const obs = new ResizeObserver(actualizar)
    obs.observe(el)
    return () => {
      obs.disconnect()
      fijarAltoBarra(0)
    }
  }, [texto])

  if (!texto) return null

  return (
    <div
      ref={barraRef}
      className={[
        styles.banner,
        online ? styles.bannerOnline : styles.bannerOffline,
      ].join(' ')}
      role="status"
      aria-live="polite"
    >
      <span className={styles.dot} aria-hidden="true" />
      <span className={styles.text}>{texto}</span>
    </div>
  )
}

export default SinConexion
