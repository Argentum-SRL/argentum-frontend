import { ChevronRight, Lightbulb, Target } from '@/components/ui/icons'
import styles from './deudas.module.css'

interface AyudasDeudasProps {
  /** Con algo por pagar se ofrece el plan; la otra ayuda sirve siempre. */
  conDeudas: boolean
  onPlan: () => void
  onFaltaPlata: () => void
}

/** Las dos ayudas de Debés: en qué orden pagar y qué cuesta menos si falta plata. */
export default function AyudasDeudas({ conDeudas, onPlan, onFaltaPlata }: AyudasDeudasProps) {
  const ayudas = [
    ...(conDeudas ? [{
      icono: <Target size={18} />,
      titulo: 'Plan para salir',
      detalle: 'Qué pagar primero y cuándo terminás',
      accion: onPlan,
    }] : []),
    {
      icono: <Lightbulb size={18} />,
      titulo: '¿Te falta plata?',
      detalle: 'Compará cuánto cuesta cada opción',
      accion: onFaltaPlata,
    },
  ]
  return (
    <section className={styles.ayudas} aria-label="Ayudas">
      {ayudas.map((a) => (
        <button key={a.titulo} type="button" className={styles.fila} onClick={a.accion}>
          <span className={styles.icono} aria-hidden="true">{a.icono}</span>
          <span className={styles.filaTextos}>
            <span className={styles.filaTitulo}>{a.titulo}</span>
            <span className={styles.cardLinea}>{a.detalle}</span>
          </span>
          <ChevronRight size={16} className={styles.opcionFlecha} aria-hidden="true" />
        </button>
      ))}
    </section>
  )
}
