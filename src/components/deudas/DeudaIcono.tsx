import { Calendar, Landmark, User, Wallet } from '@/components/ui/icons'
import type { TipoDeuda } from '@/types/deudas'
import styles from './deudas.module.css'

const ICONOS = {
  prestamo: Landmark,
  adelanto_sueldo: Calendar,
  descubierto: Wallet,
  persona: User,
} as const

/** Ícono de una deuda según de quién es. */
export default function DeudaIcono({ tipo }: { tipo: TipoDeuda }) {
  const Icono = ICONOS[tipo]
  return (
    <span className={styles.icono} aria-hidden="true">
      <Icono size={18} strokeWidth={2} />
    </span>
  )
}
