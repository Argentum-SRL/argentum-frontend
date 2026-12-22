import { useState } from 'react'
import { Button, ErrorState, ModalFooter, MontoInput, Skeleton } from '@/components/ui'
import Modal from '@/components/ui/Modal/Modal'
import SegmentedControl from '@/components/ui/SegmentedControl'
import deudasService from '@/services/deudas.service'
import type { ModoPlan, MonedaDeuda } from '@/types/deudas'
import { formatMonto } from '@/utils/format'
import { numeroDe, plural } from './deudaVista'
import { ayudaExtra, caminoElegido, terminaEn } from './salidaVista'
import { useConsulta } from './useConsulta'
import styles from './deudas.module.css'

interface PlanSalidaModalProps {
  onClose: () => void
  onDetalle: (id: string) => void
}

/** Qué pagar primero y cuándo se termina con algo de más por mes. No cambia nada. */
export default function PlanSalidaModal({ onClose, onDetalle }: PlanSalidaModalProps) {
  const [moneda, setMoneda] = useState<MonedaDeuda | null>(null)
  // undefined: todavía no tocó el monto y vale el que propone el servidor
  const [extra, setExtra] = useState<number | null | undefined>(undefined)
  const [modo, setModo] = useState<ModoPlan>('cara')
  const pedido = extra === undefined ? null : (extra ?? 0)
  const { datos: plan, cargando, error, reintentar } = useConsulta(
    `${moneda ?? ''}|${pedido ?? ''}`,
    (signal) => deudasService.getPlanSalida(moneda, pedido, signal),
    'No se pudo armar el plan. Probá de nuevo.'
  )
  const camino = plan ? caminoElegido(plan, modo) : null
  const sugerido = plan && numeroDe(plan.extra) > 0 ? numeroDe(plan.extra) : null

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Plan para salir"
      ariaLabel="Plan para salir de las deudas"
      footer={
        <ModalFooter
          primary={<Button type="button" variant="primary" fullWidth onClick={onClose}>Cerrar</Button>}
        />
      }
    >
      {!plan ? (
        error ? (
          <ErrorState
            variant="compact"
            title="No se pudo armar el plan."
            description={error}
            onRetry={reintentar}
          />
        ) : (
          <div role="status" aria-label="Armando el plan..." data-modal-stack>
            <Skeleton variant="rounded" width="100%" height={64} borderRadius={14} />
            <Skeleton variant="rounded" width="100%" height={120} borderRadius={14} />
          </div>
        )
      ) : (
        <div data-modal-stack aria-busy={cargando}>
          {plan.monedas.length > 1 && (
            <SegmentedControl<MonedaDeuda>
              options={[{ value: 'ARS', label: 'Pesos' }, { value: 'USD', label: 'Dólares' }]}
              value={plan.moneda}
              onChange={(m) => {
                setMoneda(m)
                setExtra(undefined)
              }}
              ariaLabel="Moneda"
              size="md"
              fullWidth
            />
          )}

          {plan.al_dia.length > 0 && (
            <section className={styles.grupo} aria-label="Ponerte al día">
              <h3 className={styles.grupoTitulo}>Primero, ponete al día</h3>
              <ul className={styles.listaSimple}>
                {plan.al_dia.map((a) => (
                  <li key={a.deuda_id} className={styles.filaSimple}>
                    <span className={styles.filaTextos}>
                      <span className={styles.filaTitulo}>{a.nombre}</span>
                      <span className={styles.cardLineaAtrasada}>
                        {`Venció hace ${plural(a.dias_atraso, 'día', 'días')}`}
                      </span>
                    </span>
                    <span className={styles.filaMonto}>{formatMonto(numeroDe(a.monto), plan.moneda)}</span>
                    <Button type="button" variant="secondary" size="sm" onClick={() => onDetalle(a.deuda_id)}>
                      Ver
                    </Button>
                  </li>
                ))}
              </ul>
              {plan.al_dia.length > 1 && (
                <p className={styles.parrafo}>
                  {`En total, ${formatMonto(numeroDe(plan.total_al_dia), plan.moneda)}.`}
                </p>
              )}
            </section>
          )}

          {camino && (
            <section data-modal-block aria-label="Lo que pongas de más">
              <h3 className={styles.grupoTitulo}>
                {plan.al_dia.length > 0 ? 'Después, poné algo de más' : 'Poné algo de más'}
              </h3>
              <div data-modal-field>
                <MontoInput
                  name="extra"
                  label="¿Cuánto podés sumar por mes?"
                  value={extra === undefined ? sugerido : extra}
                  onChange={setExtra}
                  moneda={plan.moneda}
                  max={9999999999}
                />
                <p className={styles.ayudaTexto}>{ayudaExtra(plan)}</p>
              </div>
              {plan.caminos.length > 1 && (
                <SegmentedControl<ModoPlan>
                  options={[
                    { value: 'cara', label: 'La más cara primero' },
                    { value: 'chica', label: 'La más chica primero' },
                  ]}
                  value={camino.modo}
                  onChange={setModo}
                  ariaLabel="Qué deuda pagar primero"
                  layout="wrap"
                  size="md"
                  fullWidth
                />
              )}
              <div className={styles.resumenCaja} aria-live="polite">
                {error ? (
                  <p className={styles.campoError}>{error}</p>
                ) : (
                  <>
                    <p className={styles.resultado}>{camino.texto ?? plan.como_venis}</p>
                    <p className={styles.parrafo}>
                      {camino.texto
                        ? [plan.caminos.length > 1 ? camino.detalle : '', plan.como_venis].filter(Boolean).join(' ')
                        : 'Escribí un monto y mirá cuándo terminás.'}
                    </p>
                  </>
                )}
              </div>
            </section>
          )}

          {camino && (
            <section className={styles.grupo} aria-label="En este orden">
              <h3 className={styles.grupoTitulo}>
                {camino.pasos.length > 1 ? 'En este orden' : 'Qué pagar'}
              </h3>
              {camino.pasos.length > 1 && (
                <p className={styles.ayudaTexto}>
                  Todo lo de más va a la primera. Cuando la terminás, pasa a la siguiente.
                </p>
              )}
              <ol className={styles.listaSimple}>
                {camino.pasos.map((p, i) => (
                  <li key={p.deuda_id} className={styles.filaSimple}>
                    {camino.pasos.length > 1 && (
                      <span className={styles.orden} aria-hidden="true">{i + 1}</span>
                    )}
                    <span className={styles.filaTextos}>
                      <span className={styles.filaTitulo}>{p.nombre}</span>
                      <span className={styles.cardLinea}>{p.motivo}</span>
                    </span>
                    <span className={styles.filaMonto}>
                      {formatMonto(numeroDe(p.saldo), plan.moneda)}
                      {terminaEn(p) && <span className={styles.filaNota}>{terminaEn(p)}</span>}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {!camino && plan.al_dia.length === 0 && (
            <p className={styles.parrafo}>{plan.como_venis ?? 'No tenés nada por pagar.'}</p>
          )}
        </div>
      )}
    </Modal>
  )
}
