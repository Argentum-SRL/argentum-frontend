// Aviso de una sola vez cuando la app juntó cuentas de la misma entidad.

import { useState } from 'react'
import { sileo } from 'sileo'
import { Wallet } from '@/components/ui/icons'
import { Button } from '@/components/ui'
import contenedoresService from '@/services/contenedores.service'
import type { Contenedor } from '@/types'
import { getErrorMessage } from '@/utils/errorMessages'
import styles from './AvisoUnion.module.css'

interface AvisoUnionProps {
  contenedor: Contenedor
  onResuelto: () => void
}

export default function AvisoUnion({ contenedor, onResuelto }: AvisoUnionProps) {
  const [enviando, setEnviando] = useState(false)

  const resolver = async (accion: () => Promise<unknown>) => {
    if (enviando) return
    setEnviando(true)
    try {
      await accion()
      onResuelto()
    } catch (err: unknown) {
      sileo.error({ title: getErrorMessage(err, 'No se pudo hacer. Probá de nuevo.') })
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className={styles.aviso} role="status">
      <div className={styles.icono} aria-hidden="true">
        <Wallet size={16} />
      </div>
      <div className={styles.textos}>
        <p className={styles.titulo}>
          Juntamos tus cuentas de {contenedor.nombre} en una sola billetera.
        </p>
        <p className={styles.sub}>Tus saldos y tu historial no cambiaron.</p>
      </div>
      <div className={styles.acciones}>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={enviando}
          onClick={() =>
            void resolver(async () => {
              await contenedoresService.separar(contenedor.id)
              sileo.success({ title: 'Billeteras separadas.' })
            })
          }
        >
          Separar
        </Button>
        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={enviando}
          onClick={() => void resolver(() => contenedoresService.avisoVisto(contenedor.id))}
        >
          Está bien
        </Button>
      </div>
    </div>
  )
}
