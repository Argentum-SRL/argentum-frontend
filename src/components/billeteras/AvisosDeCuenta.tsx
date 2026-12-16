// Avisos de una cuenta (paso V6, decisiones 16A, 1A y 2A): plata que no rinde nada, por
// encima del tope, que rinde menos que la inflación o con comisiones del banco. Una línea por
// aviso en el detalle de la cuenta, mientras el problema siga. Los textos vienen del servidor.
import { useEffect, useState } from 'react'
import { TextoConAyuda } from '@/components/ui'
import { AlertCircle } from '@/components/ui/icons'
import { AYUDAS } from '@/data/ayudas'
import plazoFijoService from '@/services/plazoFijo.service'
import type { AvisoCuenta } from '@/types/plazosFijos'
import { avisosDe } from '@/lib/utils/plazoFijoVencido.utils'
import styles from './AvisosDeCuenta.module.css'

interface AvisosDeCuentaProps {
  billeteraId: string
  /** Cambia cuando la cuenta se actualiza, para volver a pedir los avisos. */
  version?: unknown
}

export default function AvisosDeCuenta({ billeteraId, version }: AvisosDeCuentaProps) {
  const [avisos, setAvisos] = useState<AvisoCuenta[]>([])

  useEffect(() => {
    const controller = new AbortController()
    plazoFijoService
      .getAvisosCuentas(controller.signal)
      .then((lista) => {
        if (!controller.signal.aborted) setAvisos(avisosDe(lista, billeteraId))
      })
      .catch(() => {
        // Se ignora: sin avisos la cuenta se ve igual
      })
    return () => controller.abort()
  }, [billeteraId, version])

  if (avisos.length === 0) return null

  return (
    <ul className={styles.lista} aria-label="Avisos de la cuenta">
      {avisos.map((a, i) => (
        <li key={`${a.tipo}-${i}`} className={styles.aviso}>
          <AlertCircle size={16} className={styles.icono} aria-hidden="true" />
          <p className={styles.texto}>
            {i === avisos.length - 1 ? (
              <TextoConAyuda texto={a.texto} ayuda={AYUDAS.avisosCuenta} />
            ) : (
              a.texto
            )}
          </p>
        </li>
      ))}
    </ul>
  )
}
