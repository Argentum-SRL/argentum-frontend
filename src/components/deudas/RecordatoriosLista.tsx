import { Calendar, ChevronRight, CreditCard, FileText, Landmark, Receipt, User } from '@/components/ui/icons'
import { EmptyState, MontoFit } from '@/components/ui'
import type { Recordatorio, TipoRecordatorio } from '@/types/deudas'
import { formatMonto, formatMontoCorto } from '@/utils/format'
import { agruparRecordatorios, lineaRecordatorio, tituloRecordatorio } from './deudaVista'
import styles from './deudas.module.css'

const ICONOS: Record<TipoRecordatorio, typeof Receipt> = {
  resumen_tarjeta: CreditCard,
  cuota: Receipt,
  factura: FileText,
  deuda: Landmark,
  cobro: User,
}

interface RecordatoriosListaProps {
  items: Recordatorio[]
  hoy: string
  onAbrir: (item: Recordatorio) => void
}

/** Todo lo que vence en los próximos 30 días, con lo que ya venció primero. */
export default function RecordatoriosLista({ items, hoy, onAbrir }: RecordatoriosListaProps) {
  if (items.length === 0) {
    return (
      <EmptyState
        icon={Calendar}
        title="No vence nada en los próximos 30 días."
        description="Acá aparecen tus resúmenes de tarjeta, cuotas, facturas, préstamos y lo que quedaron en devolverte."
      />
    )
  }
  return (
    <div className={styles.grupos}>
      {agruparRecordatorios(items).map((grupo) => (
        <section key={grupo.titulo} className={styles.grupo} aria-label={grupo.titulo}>
          <h2 className={styles.grupoTitulo}>{grupo.titulo}</h2>
          <ul className={styles.lista}>
            {grupo.items.map((r) => {
              const Icono = r.tipo === 'deuda' && r.numero_cuota === null ? User : ICONOS[r.tipo]
              const signo = r.sentido === 'cobrar' ? '+' : ''
              return (
                <li key={r.id}>
                  <button type="button" className={styles.fila} onClick={() => onAbrir(r)}>
                    <span className={styles.icono} aria-hidden="true"><Icono size={18} /></span>
                    <span className={styles.filaTextos}>
                      <span className={styles.filaTitulo}>{tituloRecordatorio(r)}</span>
                      <span className={r.atrasado ? styles.cardLineaAtrasada : styles.cardLinea}>
                        {lineaRecordatorio(r, hoy)}
                      </span>
                    </span>
                    <span className={styles.filaMonto}>
                      <span className={r.sentido === 'cobrar' ? styles.montoCobro : undefined}>
                        <MontoFit
                          completo={`${signo}${formatMonto(r.monto, r.moneda)}`}
                          corto={`${signo}${formatMontoCorto(r.monto, r.moneda)}`}
                        />
                      </span>
                      {r.es_estimado && <span className={styles.filaNota}>estimado</span>}
                    </span>
                    <ChevronRight size={16} className={styles.opcionFlecha} aria-hidden="true" />
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
