// "¿Tu banco te deja quedar en negativo?" en Inicio (7.1 T7b): un solo aviso por vez, con la
// estética de los demás avisos de Inicio (AvisosConfianza). Contestar cualquier opción lo saca.
import { useEffect, useState } from 'react'
import { ChevronRight, Landmark } from '@/components/ui/icons'
import deudasService from '@/services/deudas.service'
import type { CuentaDescubierto } from '@/types/deudas'
import DescubiertoModal from './DescubiertoModal'
import { preguntaDeInicio, PREGUNTA_DESCUBIERTO, primerRenglon } from './descubierto'
import styles from '@/components/dashboard/AvisosConfianza/AvisosConfianza.module.css'

interface PreguntaDescubiertoProps {
  onActualizado: () => void
  variant?: 'default' | 'hero'
  /** Cambia cuando se actualizan los datos de Inicio, para volver a preguntar al servidor. */
  version?: unknown
}

export default function PreguntaDescubierto({
  onActualizado, variant = 'default', version,
}: PreguntaDescubiertoProps) {
  const isHero = variant === 'hero'
  const [cuenta, setCuenta] = useState<CuentaDescubierto | null>(null)
  const [abierta, setAbierta] = useState(false)
  const [vuelta, setVuelta] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    deudasService
      .getSaldosNegativos(controller.signal)
      .then((lista) => {
        if (!controller.signal.aborted) setCuenta(preguntaDeInicio(lista))
      })
      .catch(() => {
        // Se ignora: sin la pregunta, Inicio sigue igual
      })
    return () => controller.abort()
  }, [version, vuelta])

  if (!cuenta) return null

  return (
    <>
      <div className={`${styles.container} ${isHero ? styles.containerHero : ''}`}>
        <button type="button" className={styles.mainAction} onClick={() => setAbierta(true)}>
          <div className={`${styles.iconBox} ${isHero ? styles.iconBoxHero : ''}`}>
            <Landmark size={isHero ? 14 : 16} />
          </div>
          <div className={styles.textGroup}>
            <h4 className={`${styles.title} ${isHero ? styles.titleHero : ''}`}>
              {primerRenglon(cuenta.texto)}
            </h4>
            <p className={`${styles.subtitle} ${isHero ? styles.subtitleHero : ''}`}>
              {PREGUNTA_DESCUBIERTO}
            </p>
          </div>
          <ChevronRight size={14} className={styles.heroChevron} aria-hidden="true" />
        </button>
      </div>
      {abierta && (
        <DescubiertoModal
          cuenta={cuenta}
          onClose={() => setAbierta(false)}
          onListo={() => {
            setVuelta((v) => v + 1)
            onActualizado()
          }}
        />
      )}
    </>
  )
}
