// Una cuenta en negativo, en su detalle (7.1 T7b): qué está pasando y qué se puede hacer, sin
// frenar nada (P1). El texto y el estado vienen del servidor (GET /deudas/descubierto/{id}).
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui'
import { AlertCircle, Landmark } from '@/components/ui/icons'
import deudasService from '@/services/deudas.service'
import type { CuentaDescubierto } from '@/types/deudas'
import { enlaceDeuda } from '@/utils/deudasTexto'
import DescubiertoModal from './DescubiertoModal'
import { accionesNegativo, TEXTO_ACCION, type AccionNegativo } from './descubierto'
import styles from './SaldoNegativo.module.css'

interface SaldoNegativoProps {
  billeteraId: string
  /** Cambia cuando la cuenta se actualiza, para volver a pedir el estado. */
  version?: unknown
  onActualizarSaldo: () => void
  onActualizado: () => void
}

export default function SaldoNegativo({
  billeteraId, version, onActualizarSaldo, onActualizado,
}: SaldoNegativoProps) {
  const navigate = useNavigate()
  const [cuenta, setCuenta] = useState<CuentaDescubierto | null>(null)
  const [preguntando, setPreguntando] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    deudasService
      .getDescubierto(billeteraId, controller.signal)
      .then((c) => {
        if (!controller.signal.aborted) setCuenta(c)
      })
      .catch(() => {
        // Se ignora: sin el aviso, la cuenta se ve igual
      })
    return () => controller.abort()
  }, [billeteraId, version])

  if (!cuenta || cuenta.billetera_id !== billeteraId || cuenta.estado === 'al_dia') return null

  const hacer: Record<AccionNegativo, () => void> = {
    contestar: () => setPreguntando(true),
    cambiar: () => setPreguntando(true),
    actualizar: onActualizarSaldo,
    ver_deuda: () => navigate(enlaceDeuda(cuenta.deuda_id)),
  }
  const Icono = cuenta.estado === 'falta_anotar' ? AlertCircle : Landmark

  return (
    <section className={styles.aviso} aria-label="Saldo negativo">
      <div className={styles.cuerpo}>
        <Icono size={18} className={styles.icono} aria-hidden="true" />
        <p className={styles.texto}>{cuenta.texto}</p>
      </div>
      <div className={styles.acciones}>
        {accionesNegativo(cuenta).map((accion, i) => (
          <Button
            key={accion}
            type="button"
            variant={i === 0 ? 'secondary' : 'ghost'}
            size="sm"
            shape="pill"
            onClick={hacer[accion]}
          >
            {TEXTO_ACCION[accion]}
          </Button>
        ))}
      </div>
      {preguntando && (
        <DescubiertoModal
          cuenta={cuenta}
          onClose={() => setPreguntando(false)}
          onListo={(nueva) => {
            setCuenta(nueva)
            onActualizado()
          }}
        />
      )}
    </section>
  )
}
