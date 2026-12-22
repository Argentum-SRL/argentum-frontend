import { useState } from 'react'
import { useModal } from '@/hooks/useModal'
import type { Transaccion } from '@/types'
import { sePuedeRepartir, type SituacionGasto } from './repartirGasto'

interface UseRepartirGastoOptions extends SituacionGasto {
  onSuccess: (tx?: Transaccion | null) => void
}

/** "Repartir con otros" del modal de transacción: primero se guarda el gasto y después se reparte. */
export function useRepartirGasto({ onSuccess, ...situacion }: UseRepartirGastoOptions) {
  const { open } = useModal()
  const [prendido, setPrendido] = useState(false)
  const disponible = sePuedeRepartir(situacion)

  return {
    disponible,
    activo: disponible && prendido,
    alternar: () => setPrendido((v) => !v),
    abrir: (transaccion: Transaccion) => {
      open('repartirGasto', { data: { transaccion, onSuccess: () => onSuccess() } })
    },
  }
}
