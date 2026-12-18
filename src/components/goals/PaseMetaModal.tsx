import { useId, useMemo, useRef, useState } from 'react'
import { sileo } from 'sileo'
import Modal from '@/components/ui/Modal/Modal'
import modalStyles from '@/components/ui/Modal/Modal.module.css'
import { AlertCircle, Minus, Plus } from '@/components/ui/icons'
import BilleteraCard from '@/components/billeteras/BilleteraCard'
import SelectableSurface from '@/components/ui/SelectableSurface'
import SegmentedControl from '@/components/ui/SegmentedControl'
import MontoInput from '@/components/ui/MontoInput/MontoInput'
import { Button, DateInput, IconButton, ModalFooter, TextoConAyuda } from '@/components/ui'
import { AYUDAS } from '@/data/ayudas'
import goalsService from '@/services/goals.service'
import { nuevaClaveOperacion } from '@/services/api'
import { useBorrador } from '@/hooks/useBorrador'
import type { Billetera } from '@/types'
import type { Goal } from '@/types/goals'
import { TipoMovimientoMeta } from '@/types/goals'
import { formatMonto } from '@/utils/format'
import { getErrorMessage } from '@/utils/errorMessages'
import { sortBilleteras } from '@/lib/utils/billeteras.utils'
import { nombreCuenta } from '@/lib/utils/cuentas.utils'
import { aportadoFuera, cuentasDelOtroLado, cuentasDeMetaParaPase } from '@/lib/utils/metas.utils'
import styles from './GoalContributionModal.module.css'
import opcionStyles from './MetaCuentasBloque.module.css'

interface PaseMetaModalProps {
  open: boolean
  onClose: () => void
  goal: Goal
  billeteras: Billetera[]
  onSuccess: () => void
  /** Lo aportado por fuera se retira con el flujo de retiro de siempre */
  onRetirarPorFuera: () => void
}

const hoy = () => new Date().toLocaleDateString('en-CA')

export default function PaseMetaModal({
  open, onClose, goal, billeteras, onSuccess, onRetirarPorFuera,
}: PaseMetaModalProps) {
  const deLaMeta = useMemo(() => cuentasDeMetaParaPase(goal), [goal])
  const [tipo, setTipo] = useState<TipoMovimientoMeta>(
    goal.estado === 'completada' ? TipoMovimientoMeta.RETIRO : TipoMovimientoMeta.APORTE
  )
  const [cuentaMetaId, setCuentaMetaId] = useState(deLaMeta[0]?.billetera_id ?? '')
  const [otraId, setOtraId] = useState('')
  const [monto, setMonto] = useState<number | null>(null)
  const [montoDestino, setMontoDestino] = useState<number | null>(null)
  const [fecha, setFecha] = useState(hoy)
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const fechaId = useId()
  const claveRef = useRef(nuevaClaveOperacion())

  const esAporte = tipo === TipoMovimientoMeta.APORTE
  const fuera = aportadoFuera(goal)
  const otras = useMemo(
    () => sortBilleteras(cuentasDelOtroLado(billeteras, goal, tipo)),
    [billeteras, goal, tipo]
  )
  const cuentaMeta = deLaMeta.find(c => c.billetera_id === cuentaMetaId)
  const monedaMeta = cuentaMeta?.moneda
  // Si no se eligió, arranca en la primera de la misma moneda
  const otra = otras.find(b => b.id === otraId)
    ?? otras.find(b => b.moneda === monedaMeta)
    ?? otras[0]
  const monedaOrigen = (esAporte ? otra?.moneda : monedaMeta) ?? 'ARS'
  const monedaDestino = (esAporte ? monedaMeta : otra?.moneda) ?? 'ARS'
  const cambiaMoneda = monedaOrigen !== monedaDestino

  const { recuperado, descartar, limpiar } = useBorrador(
    `meta-pase:${goal.id}`,
    { tipo, cuentaMetaId, otraId, monto, montoDestino, fecha },
    b => {
      if (b.tipo === 'aporte' || b.tipo === 'retiro') setTipo(b.tipo)
      if (typeof b.cuentaMetaId === 'string') setCuentaMetaId(b.cuentaMetaId)
      if (typeof b.otraId === 'string') setOtraId(b.otraId)
      if (typeof b.monto === 'number') setMonto(b.monto)
      if (typeof b.montoDestino === 'number') setMontoDestino(b.montoDestino)
      if (typeof b.fecha === 'string') setFecha(b.fecha)
    },
    {
      activo: open,
      alDescartar: () => {
        setMonto(null)
        setMontoDestino(null)
        setOtraId('')
        setFecha(hoy())
      },
    }
  )

  const cerrar = () => {
    if (enviando) return
    limpiar()
    onClose()
  }

  const validar = (): string | null => {
    if (!cuentaMeta) return 'Elegí una cuenta de la meta.'
    if (!otra) return 'Elegí la otra cuenta.'
    if (!monto || monto <= 0) return 'Ingresá un monto mayor a 0.'
    if (cambiaMoneda && (!montoDestino || montoDestino <= 0)) return 'Ingresá cuánto entró.'
    if (fecha > hoy()) return 'La fecha no puede ser futura.'
    const origen = esAporte ? otra.saldo_actual : cuentaMeta.saldo_actual
    if (monto > origen) {
      const nombre = esAporte ? nombreCuenta(otra) : cuentaMeta.nombre_visible
      return `No te alcanza el saldo de ${nombre}.`
    }
    return null
  }

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (enviando) return
    const problema = validar()
    if (problema || !cuentaMeta || !otra || !monto) {
      setError(problema)
      return
    }
    setEnviando(true)
    setError(null)
    try {
      await goalsService.pase(
        goal.id,
        {
          tipo,
          billetera_id: otra.id,
          cuenta_meta_id: cuentaMeta.billetera_id,
          monto,
          monto_destino: cambiaMoneda ? montoDestino : null,
          cotizacion: null,
          fecha,
        },
        claveRef.current
      )
      claveRef.current = nuevaClaveOperacion()
      sileo.success({ title: esAporte ? 'Aporte guardado.' : 'Retiro guardado.' })
      limpiar()
      onSuccess()
      onClose()
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'No se pudo pasar la plata.'))
    } finally {
      setEnviando(false)
    }
  }

  const titulo = `${esAporte ? 'Aportar a' : 'Retirar de'} ${goal.nombre}`

  return (
    <Modal
      isOpen={open}
      onClose={cerrar}
      closeOnOverlayClick={!enviando}
      closeOnEscape={!enviando}
      showHeader={false}
      noPadding
      autoHeight
      className={styles.modalContribution}
      ariaLabel={`${esAporte ? 'Aportar a' : 'Retirar de'} meta`}
    >
      <form className={styles.formContainer} onSubmit={guardar} noValidate data-modal-frame>
        <div className={styles.formHeader}>
          <div className={styles.headerLeft}>
            <h2 className={styles.headerTitle} title={titulo}>
              <TextoConAyuda texto={titulo} ayuda={AYUDAS.aporteMeta} />
            </h2>
          </div>
          <div className={styles.headerRightActions}>
            <IconButton variant="close" size="md" onClick={cerrar} disabled={enviando} title="Cerrar" aria-label="Cerrar" />
          </div>
        </div>

        <div className={styles.formBody} data-modal-stack>
          {recuperado && (
            <div className={modalStyles.borradorBanner} role="status">
              <span className={modalStyles.borradorText}>
                Se recuperó lo que estabas cargando.
              </span>
              <button type="button" className={modalStyles.borradorBtn} onClick={descartar}>
                Descartar
              </button>
            </div>
          )}
          {error && (
            <div className={styles.localErrorAlert} role="alert">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          <div data-modal-block>
            <SegmentedControl<TipoMovimientoMeta>
              options={[
                {
                  value: TipoMovimientoMeta.APORTE,
                  label: 'Aportar',
                  icon: <Plus size={15} strokeWidth={2.2} />,
                },
                {
                  value: TipoMovimientoMeta.RETIRO,
                  label: 'Retirar',
                  icon: <Minus size={15} strokeWidth={2.2} />,
                },
              ]}
              value={tipo}
              onChange={valor => {
                setTipo(valor)
                setError(null)
              }}
              fullWidth
              size="lg"
              ariaLabel="Tipo de movimiento"
            />
          </div>

          <div data-modal-block>
            {!esAporte && fuera > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className={opcionStyles.enlace}
                onClick={onRetirarPorFuera}
              >
                Sacar de lo aportado por fuera (
                {formatMonto(fuera, goal.moneda as 'ARS' | 'USD')})
              </Button>
            )}

            {deLaMeta.length === 0 ? (
              <p className={opcionStyles.texto}>
                La plata de esta meta está en un plazo fijo: no recibe ni manda plata hasta que
                vence.
              </p>
            ) : (
              <>
                {deLaMeta.length > 1 && (
                  <div className={styles.formField} data-modal-field>
                    <span className={styles.fieldLabel}>
                      {esAporte ? '¿A qué cuenta de la meta va?' : '¿De qué cuenta sale?'}
                    </span>
                    <div className={opcionStyles.opciones}>
                      {deLaMeta.map(c => (
                        <SelectableSurface
                          key={c.billetera_id}
                          selected={c.billetera_id === cuentaMetaId}
                          context="modal"
                          className={opcionStyles.superficie}
                          onClick={() => setCuentaMetaId(c.billetera_id)}
                          aria-label={`Elegir ${c.nombre_visible}`}
                        >
                          <span className={opcionStyles.opcion}>
                            <span className={opcionStyles.nombre}>{c.nombre_visible}</span>
                            <span className={opcionStyles.monto}>
                              {formatMonto(c.saldo_actual, c.moneda)}
                            </span>
                          </span>
                        </SelectableSurface>
                      ))}
                    </div>
                  </div>
                )}

                <div className={styles.formField} data-modal-field>
                  <MontoInput
                    value={monto}
                    onChange={setMonto}
                    moneda={monedaOrigen}
                    allowDecimals={true}
                    max={9999999999999.99}
                    label="¿Cuánto?"
                  />
                </div>

                <div className={styles.formField} data-modal-field>
                  <div className={styles.labelWithBalance}>
                    <span className={styles.fieldLabel}>
                      {esAporte ? '¿De dónde sale la plata?' : '¿A dónde va la plata?'}
                    </span>
                    {otra && (
                      <span className={styles.balanceInfo}>
                        Disponible: {formatMonto(otra.saldo_actual, otra.moneda)}
                      </span>
                    )}
                  </div>
                  <div data-modal-carousel>
                    <div data-modal-carousel-track>
                      {otras.map(b => (
                        <SelectableSurface
                          key={b.id}
                          selected={otra?.id === b.id}
                          context="modal"
                          onClick={() => setOtraId(b.id)}
                          title={`Seleccionar billetera ${nombreCuenta(b)}`}
                          aria-label={`Seleccionar billetera ${nombreCuenta(b)}`}
                        >
                          <BilleteraCard billetera={b} variant="select" />
                        </SelectableSurface>
                      ))}
                    </div>
                  </div>
                </div>

                {cambiaMoneda && (
                  <div className={styles.formField} data-modal-field>
                    <MontoInput
                      value={montoDestino}
                      onChange={setMontoDestino}
                      moneda={monedaDestino}
                      allowDecimals={true}
                      max={9999999999999.99}
                      label="¿Cuánto entró?"
                    />
                  </div>
                )}

                <div className={styles.formField} data-modal-field>
                  <label htmlFor={fechaId} className={styles.fieldLabel}>Fecha</label>
                  <DateInput id={fechaId} value={fecha} onChange={setFecha} />
                </div>
              </>
            )}
          </div>
        </div>

        <div className={modalStyles.footer}>
          <ModalFooter
            secondary={
              <Button type="button" variant="secondary" fullWidth onClick={cerrar} disabled={enviando}>
                Cancelar
              </Button>
            }
            primary={
              <Button
                type="submit"
                variant="primary"
                fullWidth
                loading={enviando}
                disabled={deLaMeta.length === 0}
              >
                {esAporte ? 'Confirmar aporte' : 'Confirmar retiro'}
              </Button>
            }
          />
        </div>
      </form>
    </Modal>
  )
}
