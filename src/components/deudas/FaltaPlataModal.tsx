import { useState } from 'react'
import { Button, ErrorState, ModalFooter, MontoInput, Skeleton } from '@/components/ui'
import Modal from '@/components/ui/Modal/Modal'
import SegmentedControl from '@/components/ui/SegmentedControl'
import deudasService from '@/services/deudas.service'
import { esPunteroFino } from '@/utils/foco'
import { costoDeSalida, PLAZOS, type PlazoPlata } from './salidaVista'
import { useConsulta } from './useConsulta'
import styles from './deudas.module.css'

interface FaltaPlataModalProps {
  onClose: () => void
  onAnotar: () => void
}

/** Cuánto cuesta cada forma de conseguir plata, de la más barata a la más cara. */
export default function FaltaPlataModal({ onClose, onAnotar }: FaltaPlataModalProps) {
  const [monto, setMonto] = useState<number | null>(null)
  const [plazo, setPlazo] = useState<PlazoPlata>('0')
  const hayMonto = monto !== null && monto > 0
  const { datos, cargando, error, reintentar } = useConsulta(
    hayMonto ? `${monto}|${plazo}` : '',
    (signal) => deudasService.getFaltaPlata(monto ?? 0, Number(plazo), signal),
    'No se pudo comparar. Probá de nuevo.'
  )

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="¿Te falta plata?"
      ariaLabel="¿Te falta plata?"
      footer={
        <ModalFooter
          secondary={
            <Button type="button" variant="secondary" fullWidth onClick={onClose}>Cerrar</Button>
          }
          primary={
            <Button type="button" variant="primary" fullWidth onClick={onAnotar}>Anotar una deuda</Button>
          }
        />
      }
    >
      <div data-modal-stack>
        <div data-modal-block>
          <div data-modal-field>
            <MontoInput
              name="monto"
              label="¿Cuánto te falta?"
              value={monto}
              onChange={setMonto}
              moneda="ARS"
              max={999999999999}
              autoFocus={esPunteroFino()}
            />
          </div>
        </div>
        <div data-modal-block>
          <div data-modal-field>
            <span className={styles.campoEtiqueta}>¿Cuándo la devolvés?</span>
            <SegmentedControl<PlazoPlata>
              options={[...PLAZOS]}
              value={plazo}
              onChange={setPlazo}
              ariaLabel="Cuándo la devolvés"
              size="md"
              fullWidth
            />
          </div>
        </div>

        {!hayMonto ? (
          <p className={styles.parrafo}>
            Escribí un monto y compará cuánto te cuesta cada opción.
          </p>
        ) : error ? (
          <ErrorState
            variant="compact"
            title="No se pudo comparar."
            description={error}
            onRetry={reintentar}
          />
        ) : !datos ? (
          <div role="status" aria-label="Comparando..." data-modal-stack>
            <Skeleton variant="rounded" width="100%" height={72} borderRadius={14} />
            <Skeleton variant="rounded" width="100%" height={72} borderRadius={14} />
          </div>
        ) : (
          <section className={styles.grupo} aria-label="Opciones" aria-busy={cargando}>
            <h3 className={styles.grupoTitulo}>De la que menos cuesta a la que más</h3>
            <ul className={styles.listaSimple}>
              {datos.salidas.map((s) => {
                const costo = costoDeSalida(s)
                return (
                  <li key={s.clave} className={`${styles.salida} ${s.alcanza ? '' : styles.salidaCorta}`}>
                    <span className={styles.salidaCabecera}>
                      <span className={styles.filaTitulo}>{s.titulo}</span>
                      {costo && (
                        <span className={styles.salidaCosto}>
                          {costo}
                          {costo !== 'Sin interés' && <span className={styles.filaNota}>de interés</span>}
                        </span>
                      )}
                    </span>
                    <span className={styles.cardLinea}>{s.texto}</span>
                    {s.aviso && <span className={styles.salidaAviso}>{s.aviso}</span>}
                  </li>
                )
              })}
            </ul>
            {datos.hay_dato && (
              <p className={styles.ayudaTexto}>
                Son números estimados con la tasa promedio de los préstamos según el Banco Central.
                Antes de aceptar, compará con lo que te ofrecen.
              </p>
            )}
          </section>
        )}
      </div>
    </Modal>
  )
}
