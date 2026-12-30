import React, { useEffect, useState } from 'react'
import cobrosService from '@/services/cobros.service'
import type { VistaPreviaCobrosRequest } from '@/types/cobros'
import { isRequestCanceled } from '@/utils/errorMessages'
import styles from './VistaPreviaMes.module.css'

export interface VistaPreviaMesProps {
  pedido: VistaPreviaCobrosRequest | null
  className?: string
}

export const VistaPreviaMes: React.FC<VistaPreviaMesProps> = ({ pedido, className }) => {
  const [resultado, setResultado] = useState<{ clave: string; texto: string | null } | null>(null)
  const clave = pedido ? JSON.stringify(pedido) : ''

  useEffect(() => {
    if (!clave) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      cobrosService
        .vistaPrevia(JSON.parse(clave) as VistaPreviaCobrosRequest, controller.signal)
        .then((res) => setResultado({ clave, texto: res.texto || null }))
        .catch((err: unknown) => {
          if (isRequestCanceled(err, controller.signal)) return
          setResultado({ clave, texto: null })
        })
    }, 200)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [clave])

  const cargando = resultado?.clave !== clave
  const texto = resultado?.texto ?? null
  // Si falló no se muestra nada; mientras busca queda la frase anterior o el espacio vacío
  if (!clave || (!cargando && !texto)) return null

  return (
    <div
      className={[styles.linea, className].filter(Boolean).join(' ')}
      aria-live="polite"
    >
      {!texto ? (
        <span className={styles.espacio} aria-hidden="true">
          &nbsp;
        </span>
      ) : (
        <p className={styles.texto}>{texto}</p>
      )}
    </div>
  )
}

export default VistaPreviaMes
