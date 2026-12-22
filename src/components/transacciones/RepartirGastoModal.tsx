import { useCallback, useRef, useState } from 'react'
import { sileo } from 'sileo'
import { Button, Field, IconButton, ModalFooter, MontoInput } from '@/components/ui'
import { Plus } from '@/components/ui/icons'
import Modal from '@/components/ui/Modal/Modal'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { useResumenDeudas } from '@/hooks/useResumenDeudas'
import { useSimulacionBackend } from '@/hooks/useSimulacionBackend'
import { nuevaClaveOperacion } from '@/services/api'
import deudasService from '@/services/deudas.service'
import type { Transaccion } from '@/types'
import type { VistaReparto } from '@/types/deudas'
import { enfocarPrimerError } from '@/utils/erroresCampo'
import { getErrorMessage } from '@/utils/errorMessages'
import { esPunteroFino } from '@/utils/foco'
import { formatMonto } from '@/utils/format'
import {
  erroresReparto,
  lineasDeVista,
  nombresConocidos,
  partesDelPedido,
  PERSONAS_MAXIMAS,
  sumarPersona,
  textoRepartido,
  type ErroresReparto,
  type ModoReparto,
  type PersonaReparto,
} from './repartirGasto'
import styles from './RepartirGastoModal.module.css'

const FORM_ID = 'repartir-gasto-form'
const SIN_ERRORES: ErroresReparto = { personas: {}, hay: false }

interface RepartirGastoModalProps {
  /** El gasto ya anotado. */
  transaccion: Transaccion
  onClose: () => void
  onSuccess: () => void
}

/** Con quién y cómo se reparte un gasto ya anotado. Cuánto queda para cada uno lo dice el servidor. */
export default function RepartirGastoModal({ transaccion, onClose, onSuccess }: RepartirGastoModalProps) {
  const { moneda } = transaccion
  const total = Number(transaccion.monto)
  const { resumen } = useResumenDeudas()
  const [personas, setPersonas] = useState<PersonaReparto[]>([{ id: 0, nombre: '', monto: null }])
  const [modo, setModo] = useState<ModoReparto>('iguales')
  const [errores, setErrores] = useState<ErroresReparto>(SIN_ERRORES)
  const [guardando, setGuardando] = useState(false)
  const claveRef = useRef(nuevaClaveOperacion())
  const formRef = useRef<HTMLFormElement>(null)

  const partes = partesDelPedido(personas, modo)
  const completo = !erroresReparto(personas, modo).hay
  const claveVista = completo ? JSON.stringify([total, partes]) : null
  const pedirVista = useCallback(
    (signal: AbortSignal) => deudasService.verReparto(total, partes, signal),
    [total, partes]
  )
  const { datos: vista, error: errorVista } = useSimulacionBackend<VistaReparto>(claveVista, pedirVista)
  const conocidos = nombresConocidos(resumen, personas)

  const cambiar = (id: number, cambio: Partial<PersonaReparto>) => {
    setPersonas((lista) => lista.map((p) => (p.id === id ? { ...p, ...cambio } : p)))
    setErrores(SIN_ERRORES)
  }

  const cerrar = () => {
    if (!guardando) onClose()
  }

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (guardando) return
    const faltan = erroresReparto(personas, modo)
    if (faltan.hay) {
      setErrores(faltan)
      enfocarPrimerError(formRef.current, Object.entries(faltan.personas).flatMap(([id, x]) => [
        x.nombre ? `persona-${id}` : '',
        x.monto ? `monto-${id}` : '',
      ]).filter(Boolean))
      return
    }
    setGuardando(true)
    try {
      const r = await deudasService.repartir(transaccion.id, partes, claveRef.current)
      claveRef.current = nuevaClaveOperacion()
      sileo.success({ title: textoRepartido(r, moneda) })
      onSuccess()
      onClose()
    } catch (err: unknown) {
      sileo.error({ title: getErrorMessage(err, 'No se pudo repartir el gasto. Probá de nuevo.') })
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal
      isOpen
      onClose={cerrar}
      closeOnOverlayClick={!guardando}
      closeOnEscape={!guardando}
      title="Repartir el gasto"
      ariaLabel="Repartir el gasto"
      footer={
        <ModalFooter
          secondary={
            <Button type="button" variant="secondary" fullWidth onClick={cerrar} disabled={guardando}>
              Cerrar
            </Button>
          }
          primary={
            <Button type="submit" form={FORM_ID} variant="primary" fullWidth loading={guardando}>
              Repartir
            </Button>
          }
        />
      }
    >
      <form id={FORM_ID} ref={formRef} onSubmit={guardar} noValidate data-modal-stack>
        <p className={styles.parrafo}>
          <strong>{transaccion.descripcion?.trim() || 'Gasto'}: {formatMonto(total, moneda)}.</strong>{' '}
          El gasto ya está guardado. Al repartirlo, solo tu parte queda como gasto y lo demás pasa a Te deben.
        </p>

        <div data-modal-block>
          <div data-modal-field role="group" aria-label="¿Cómo se reparte?">
            <span className={styles.etiqueta}>¿Cómo se reparte?</span>
            <SegmentedControl<ModoReparto>
              options={[
                { value: 'iguales', label: 'Partes iguales' },
                { value: 'montos', label: 'Montos distintos' },
              ]}
              value={modo}
              onChange={(v) => {
                setModo(v)
                setErrores(SIN_ERRORES)
              }}
              fullWidth
              size="lg"
              ariaLabel="¿Cómo se reparte?"
            />
          </div>
        </div>

        <div data-modal-block>
          {personas.map((p, i) => (
            <div key={p.id} className={styles.persona} data-modal-block>
              <div className={styles.filaNombre}>
                <Field
                  name={`persona-${p.id}`}
                  label={i === 0 ? '¿Con quién?' : `Persona ${i + 1}`}
                  value={p.nombre}
                  onChange={(nombre) => cambiar(p.id, { nombre })}
                  placeholder="Juan, mi hermana"
                  maxLength={120}
                  autoComplete="off"
                  autoFocus={i === personas.length - 1 && !p.nombre && esPunteroFino()}
                  error={errores.personas[p.id]?.nombre ?? null}
                  className={styles.nombre}
                />
                {personas.length > 1 && (
                  <IconButton
                    variant="close"
                    size="md"
                    className={styles.quitar}
                    onClick={() => setPersonas((lista) => lista.filter((x) => x.id !== p.id))}
                    disabled={guardando}
                    aria-label={`Sacar a ${p.nombre.trim() || `la persona ${i + 1}`}`}
                  />
                )}
              </div>
              {modo === 'montos' && (
                <MontoInput
                  name={`monto-${p.id}`}
                  variant="outlined"
                  label={`¿Cuánto le toca${p.nombre.trim() ? ` a ${p.nombre.trim()}` : ''}?`}
                  value={p.monto}
                  onChange={(monto) => cambiar(p.id, { monto })}
                  moneda={moneda}
                  allowDecimals
                  max={9999999999999}
                  error={errores.personas[p.id]?.monto ?? null}
                />
              )}
            </div>
          ))}

          <div className={styles.sumar}>
            {conocidos.map((nombre) => (
              <Button
                key={nombre}
                type="button"
                variant="secondary"
                size="sm"
                shape="pill"
                onClick={() => setPersonas((lista) => sumarPersona(lista, nombre))}
              >
                {nombre}
              </Button>
            ))}
            {personas.length < PERSONAS_MAXIMAS && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                shape="pill"
                leftIcon={<Plus size={14} />}
                onClick={() => setPersonas((lista) => sumarPersona(lista, ''))}
              >
                Otra persona
              </Button>
            )}
          </div>
        </div>

        {vista && (
          <dl className={styles.vista} aria-label="Cómo queda">
            {lineasDeVista(vista, partes, moneda).map((l, i) => (
              <div key={i} className={i === 0 ? `${styles.linea} ${styles.lineaMia}` : styles.linea}>
                <dt>{l.nombre}</dt>
                <dd>{l.monto}</dd>
              </div>
            ))}
          </dl>
        )}
        {errorVista && (
          <p className={styles.error} role="alert">
            {getErrorMessage(errorVista, 'No se pudo calcular el reparto. Probá de nuevo.')}
          </p>
        )}
      </form>
    </Modal>
  )
}
