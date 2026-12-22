// Lo que debés y lo que te deben, en Inicio (7.1 T7b). Sale del resumen único (P5) y solo aparece
// si hay alguna deuda en la moneda elegida. Lo que te deben no suma a ningún saldo (P4).
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from '@/components/ui/icons'
import { MontoFit } from '@/components/ui'
import { useResumenDeudas } from '@/hooks/useResumenDeudas'
import type { MonedaDeuda } from '@/types/deudas'
import { ladoDeDeudas, type LadoDeudas } from '@/utils/deudasTexto'
import { formatMonto, formatMontoCorto } from '@/utils/format'
import styles from './DeudasInicio.module.css'

interface DeudasInicioProps {
  moneda: MonedaDeuda
  /** Cambia cuando se actualizan los datos de Inicio, para volver a pedir el resumen. */
  version?: unknown
}

export default function DeudasInicio({ moneda, version }: DeudasInicioProps) {
  const { resumen, recargar } = useResumenDeudas()
  const versionRef = useRef(version)

  useEffect(() => {
    if (versionRef.current === version) return
    versionRef.current = version
    void recargar()
  }, [version, recargar])

  if (!resumen) return null
  const debes = ladoDeDeudas(resumen, 'debes', moneda)
  const teDeben = ladoDeDeudas(resumen, 'te_deben', moneda)
  if (!debes && !teDeben) return null

  return (
    <section className={styles.card} aria-label="Deudas">
      {debes && <Lado titulo="Debés" to="/app/deudas" lado={debes} moneda={moneda} />}
      {teDeben && (
        <Lado titulo="Te deben" to="/app/deudas?tab=te_deben" lado={teDeben} moneda={moneda} />
      )}
    </section>
  )
}

function Lado({ titulo, to, lado, moneda }: {
  titulo: string
  to: string
  lado: LadoDeudas
  moneda: MonedaDeuda
}) {
  return (
    <Link to={to} className={styles.lado}>
      <span className={styles.textos}>
        <span className={styles.titulo}>{titulo}</span>
        <span className={styles.monto}>
          <MontoFit
            completo={formatMonto(lado.monto, moneda)}
            corto={formatMontoCorto(lado.monto, moneda)}
          />
        </span>
        <span className={lado.atrasada ? styles.lineaAtrasada : styles.linea}>{lado.linea}</span>
      </span>
      <ChevronRight size={16} className={styles.flecha} aria-hidden="true" />
    </Link>
  )
}
