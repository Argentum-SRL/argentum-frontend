import { useNavigate } from 'react-router-dom'
import { ChevronRight, CreditCard, Receipt } from '@/components/ui/icons'
import type { TotalesGruposCuotas } from '@/types/resumenes'
import type { MonedaDeuda, Recordatorio } from '@/types/deudas'
import { formatMonto } from '@/utils/format'
import { lineaRecordatorio } from './deudaVista'
import styles from './deudas.module.css'

interface OtrasDeudasProps {
  cuotas: TotalesGruposCuotas
  resumenesDeTarjeta: Recordatorio[]
  hoy: string
}

const MONEDAS: MonedaDeuda[] = ['ARS', 'USD']

/** Tarjetas y compras en cuotas: viven en su pantalla y acá solo se muestran con su enlace. */
export default function OtrasDeudas({ cuotas, resumenesDeTarjeta, hoy }: OtrasDeudasProps) {
  const navigate = useNavigate()
  const conCuotas = MONEDAS.filter((m) => (cuotas[m]?.deuda_pendiente ?? 0) > 0)
  if (conCuotas.length === 0 && resumenesDeTarjeta.length === 0) return null

  return (
    <section className={styles.grupo} aria-label="Tarjetas y cuotas">
      <h2 className={styles.grupoTitulo}>Tarjetas y cuotas</h2>
      <p className={styles.ayudaTexto}>Van aparte: no suman en lo que debés de arriba.</p>
      <ul className={styles.lista}>
        {resumenesDeTarjeta.map((r) => (
          <li key={r.id}>
            <button type="button" className={styles.fila} onClick={() => navigate('/app/billeteras')}>
              <span className={styles.icono} aria-hidden="true"><CreditCard size={18} /></span>
              <span className={styles.filaTextos}>
                <span className={styles.filaTitulo}>{r.nombre}</span>
                <span className={r.atrasado ? styles.cardLineaAtrasada : styles.cardLinea}>
                  {lineaRecordatorio(r, hoy)}
                </span>
              </span>
              <span className={styles.filaMonto}>{formatMonto(r.monto, r.moneda)}</span>
              <ChevronRight size={16} className={styles.opcionFlecha} aria-hidden="true" />
            </button>
          </li>
        ))}
        {conCuotas.map((m) => (
          <li key={m}>
            <button type="button" className={styles.fila}
              onClick={() => navigate('/app/transacciones?tab=cuotas')}>
              <span className={styles.icono} aria-hidden="true"><Receipt size={18} /></span>
              <span className={styles.filaTextos}>
                <span className={styles.filaTitulo}>Compras en cuotas</span>
                <span className={styles.cardLinea}>
                  {m === 'USD' ? 'Lo que falta pagar en dólares' : 'Lo que falta pagar'}
                </span>
              </span>
              <span className={styles.filaMonto}>{formatMonto(cuotas[m].deuda_pendiente, m)}</span>
              <ChevronRight size={16} className={styles.opcionFlecha} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
