import { useId, useState } from 'react'
import { Field, SelectableSurface } from '@/components/ui'
import { useResumenDeudas } from '@/hooks/useResumenDeudas'
import { numeroDe } from '@/utils/deudasTexto'
import { formatMonto } from '@/utils/format'
import type { EleccionQuien } from '@/utils/queEsEstaPlata'
import styles from './QueEsEstaPlataBloque.module.css'

interface QuienDevolvioCampoProps {
  moneda: string
  eleccion: EleccionQuien
  onElegir: (eleccion: EleccionQuien) => void
}

/**
 * Quién devolvió la plata (7.1 T7b): las personas de Te deben en esa moneda o alguien que no
 * estaba anotado (P1: se anota en el momento y queda saldado).
 */
export default function QuienDevolvioCampo({ moneda, eleccion, onElegir }: QuienDevolvioCampoProps) {
  const etiquetaId = useId()
  const { resumen, cargando } = useResumenDeudas()
  const [otra, setOtra] = useState(false)
  const personas = (resumen?.te_deben ?? []).filter((d) => d.moneda === moneda)
  const escribe = otra || personas.length === 0

  if (cargando) return <p className={styles.estadoTexto}>Buscando quién te debe…</p>

  return (
    <div className={styles.gastosSeccion} data-modal-field role="group" aria-labelledby={etiquetaId}>
      <span id={etiquetaId} className={styles.gastosLabel}>¿Quién te la devolvió?</span>
      {personas.length > 0 && (
        <div className={styles.gastosLista}>
          {personas.map((d) => (
            <SelectableSurface
              key={d.id}
              selected={!escribe && eleccion.deudaId === d.id}
              onClick={() => {
                setOtra(false)
                onElegir({ deudaId: d.id, nombre: '' })
              }}
              context="modal"
              className={styles.gastoItem}
              aria-label={`${d.nombre}, te debe ${formatMonto(numeroDe(d.saldo), moneda)}`}
            >
              <div className={styles.gastoItemContent}>
                <span className={styles.gastoTitulo} title={d.nombre}>{d.nombre}</span>
                <span className={styles.gastoDetalle}>
                  Te debe {formatMonto(numeroDe(d.saldo), moneda)}
                </span>
              </div>
            </SelectableSurface>
          ))}
          <SelectableSurface
            selected={escribe}
            onClick={() => {
              setOtra(true)
              onElegir({ deudaId: null, nombre: eleccion.nombre })
            }}
            context="modal"
            className={styles.gastoItem}
          >
            <span className={styles.gastoTitulo}>Otra persona</span>
          </SelectableSurface>
        </div>
      )}
      {escribe && (
        <Field
          name="que_es"
          label="Nombre"
          value={eleccion.nombre}
          onChange={(nombre) => onElegir({ deudaId: null, nombre })}
          placeholder="Juan, mi hermana"
          maxLength={120}
          autoComplete="off"
          hint="Si no lo tenías anotado, queda saldado."
        />
      )}
    </div>
  )
}
