import { useId, useState } from 'react'
import { ChevronDown, ChevronRight, ChevronUp } from '@/components/ui/icons'
import { Button, Collapsible, MontoFit } from '@/components/ui'
import type { DeudaCerrada } from '@/types/deudas'
import { formatMonto, formatMontoCorto } from '@/utils/format'
import DeudaIcono from './DeudaIcono'
import { lineaCerrada } from './deudaVista'
import styles from './deudas.module.css'

interface DeudasCerradasProps {
  cerradas: DeudaCerrada[]
  hoy: string
  onAbrir: (id: string) => void
}

/** Las que ya terminaron, plegadas: sirven para ver qué pasó o deshacer algo mal anotado. */
export default function DeudasCerradas({ cerradas, hoy, onAbrir }: DeudasCerradasProps) {
  const [abierto, setAbierto] = useState(false)
  const listaId = useId()
  if (cerradas.length === 0) return null

  return (
    <section className={styles.grupo} aria-label="Ya cerradas">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className={styles.masDatos}
        rightIcon={abierto ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        aria-expanded={abierto}
        aria-controls={listaId}
        onClick={() => setAbierto((v) => !v)}
      >
        {`Ya cerradas (${cerradas.length})`}
      </Button>
      <Collapsible open={abierto} id={listaId}>
        <ul className={styles.lista}>
          {cerradas.map((c) => (
            <li key={c.id}>
              <button type="button" className={styles.fila} onClick={() => onAbrir(c.id)}>
                <DeudaIcono tipo={c.tipo} />
                <span className={styles.filaTextos}>
                  <span className={styles.filaTitulo}>{c.nombre}</span>
                  <span className={styles.cardLinea}>{lineaCerrada(c, hoy)}</span>
                </span>
                <span className={styles.filaMonto}>
                  <MontoFit
                    completo={formatMonto(c.monto, c.moneda)}
                    corto={formatMontoCorto(Number(c.monto), c.moneda)}
                  />
                </span>
                <ChevronRight size={16} className={styles.opcionFlecha} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </Collapsible>
    </section>
  )
}
