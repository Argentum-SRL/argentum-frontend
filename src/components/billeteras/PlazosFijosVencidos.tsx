// Tarjeta "Venció tu plazo fijo de Galicia." (paso V6, decisión 3A): en Inicio muestra
// todos los vencidos; en el detalle de una cuenta, solo el de esa cuenta. Misma estética
// que los avisos de Inicio (AvisosConfianza). Al tocarla se abre PlazoFijoVencidoModal.
import { useCallback, useEffect, useState } from 'react'
import { ChevronRight, Landmark } from '@/components/ui/icons'
import plazoFijoService from '@/services/plazoFijo.service'
import { tituloVencido } from '@/lib/utils/plazoFijoVencido.utils'
import type { PlazoFijoVencido } from '@/types/plazosFijos'
import PlazoFijoVencidoModal from './PlazoFijoVencidoModal'
import styles from '@/components/dashboard/AvisosConfianza/AvisosConfianza.module.css'

interface PlazosFijosVencidosProps {
  /** Solo el plazo fijo de esta cuenta (detalle de la cuenta). */
  billeteraId?: string
  onActualizado: () => void
  variant?: 'default' | 'hero'
}

export default function PlazosFijosVencidos({
  billeteraId,
  onActualizado,
  variant = 'default',
}: PlazosFijosVencidosProps) {
  const isHero = variant === 'hero'
  const [vencidos, setVencidos] = useState<PlazoFijoVencido[]>([])
  const [elegido, setElegido] = useState<PlazoFijoVencido | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    plazoFijoService
      .getVencidos(controller.signal)
      .then((lista) => {
        if (controller.signal.aborted) return
        setVencidos(billeteraId ? lista.filter((p) => p.billetera_id === billeteraId) : lista)
      })
      .catch(() => {
        // Se ignora: si falla la consulta, la tarjeta no aparece y la app sigue igual
      })
    return () => controller.abort()
  }, [billeteraId, version])

  const listo = useCallback(() => {
    setVersion((v) => v + 1)
    onActualizado()
  }, [onActualizado])

  if (vencidos.length === 0) return null

  return (
    <>
      {vencidos.map((pf) => (
        <div
          key={pf.billetera_id}
          className={`${styles.container} ${isHero ? styles.containerHero : ''}`}
        >
          <button type="button" className={styles.mainAction} onClick={() => setElegido(pf)}>
            <div className={`${styles.iconBox} ${isHero ? styles.iconBoxHero : ''}`}>
              <Landmark size={isHero ? 14 : 16} />
            </div>
            <div className={styles.textGroup}>
              <h4 className={`${styles.title} ${isHero ? styles.titleHero : ''}`}>
                {tituloVencido(pf)}
              </h4>
              <p className={`${styles.subtitle} ${isHero ? styles.subtitleHero : ''}`}>
                ¿Lo renovaste o volvió a tu cuenta?
              </p>
            </div>
            <ChevronRight size={14} className={styles.heroChevron} aria-hidden="true" />
          </button>
        </div>
      ))}
      <PlazoFijoVencidoModal
        isOpen={elegido !== null}
        plazoFijo={elegido}
        onClose={() => setElegido(null)}
        onListo={listo}
      />
    </>
  )
}
