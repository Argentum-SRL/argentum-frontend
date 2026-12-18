import { Plus, Sparkles } from '@/components/ui/icons'
import { Button } from '@/components/ui'
import { PLANTILLAS_RAPIDAS, type PlantillaRapidaItem } from './plantillasInforme'
import { PlantillaTarjeta } from './InformeTarjeta'
import styles from './MisInformesTab.module.css'

export function InformeVacioCallout({ onCrear }: { onCrear: () => void }) {
  return (
    <div className={styles.heroCalloutCard}>
      <div className={styles.heroCalloutLeft}>
        <div className={styles.heroCalloutIconBox}>
          <Sparkles size={20} />
        </div>
        <div className={styles.heroCalloutTexts}>
          <h3 className={styles.heroCalloutTitle}>Creá tu primer informe</h3>
          <p className={styles.heroCalloutDesc}>
            Combiná bloques a medida o usá una plantilla de abajo.
          </p>
        </div>
      </div>
      <Button variant="primary" size="sm" shape="pill" leftIcon={<Plus size={15} />} onClick={onCrear}>
        Crear desde cero
      </Button>
    </div>
  )
}

interface PlantillasInformesSectionProps {
  onVerAhora: (tpl: PlantillaRapidaItem) => void
  onGuardarCopia: (tpl: PlantillaRapidaItem) => void
}

/**
 * Grilla de plantillas rápidas prearmadas para crear o abrir informes en 1 clic.
 */
export default function PlantillasInformesSection({
  onVerAhora,
  onGuardarCopia,
}: PlantillasInformesSectionProps) {
  return (
    <div className={styles.templatesSection}>
      <div className={styles.templatesHeader}>
        <Sparkles size={16} />
        <h3 className={styles.templatesTitle}>Plantillas listas en 1 clic</h3>
      </div>

      <div className={styles.reportsGrid}>
        {PLANTILLAS_RAPIDAS.map((tpl) => (
          <PlantillaTarjeta
            key={tpl.id}
            plantilla={tpl}
            onVerAhora={onVerAhora}
            onGuardarCopia={onGuardarCopia}
          />
        ))}
      </div>
    </div>
  )
}
