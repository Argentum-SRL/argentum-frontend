import React, { useEffect, useId, useMemo, useState } from 'react'
import { sileo } from 'sileo'
import type {
  Billetera,
  DebitoAutomaticoConfig,
  RespuestaVencidos,
  TarjetaCredito,
  VencidoSinPagar,
} from '@/types'
import {
  Button,
  Collapsible,
  Modal,
  ModalFooter,
  SegmentedControl,
  SelectInput,
  Switch,
} from '@/components/ui'
import { nombreCuenta } from '@/lib/utils/cuentas.utils'
import { invalidateBilleteras } from '@/services/billetera.service'
import { invalidateResumen } from '@/services/dashboard.service'
import { invalidatePresupuestos } from '@/services/presupuesto.service'
import tarjetaService from '@/services/tarjeta.service'
import { getErrorMessage } from '@/utils/errorMessages'
import {
  configInicial,
  cuentasPagoTarjeta,
  errorConfig,
  hayQuePreguntarVencidos,
  payloadDebito,
  textoEstado,
  textoVencidoAMano,
} from './debitoAutomatico'
import VencidosSinPagar from './VencidosSinPagar'
import styles from './DebitoAutomaticoTarjeta.module.css'

export interface DebitoAutomaticoTarjetaProps {
  tarjeta: TarjetaCredito
  billeteras: Billetera[]
  vencidoAMano?: boolean
  onGuardado: () => void
}

const OPCIONES_DOLARES: Array<{
  value: DebitoAutomaticoConfig['debito_automatico_dolares']
  label: string
}> = [
  { value: 'pesos', label: 'Se paga con pesos, de la misma cuenta' },
  { value: 'dolares', label: 'Se paga con dólares' },
  { value: 'no', label: 'No la anotes' },
]

/** Botón y modal para configurar el débito automático de una tarjeta de crédito. */
const DebitoAutomaticoTarjeta: React.FC<DebitoAutomaticoTarjetaProps> = ({
  tarjeta,
  billeteras,
  vencidoAMano,
  onGuardado,
}) => {
  const uid = useId()
  const switchId = `${uid}-switch`
  const switchLabelId = `${uid}-switch-label`
  const switchHelpId = `${uid}-switch-help`
  const montoLabelId = `${uid}-monto-label`

  const [abierto, setAbierto] = useState(false)
  const [config, setConfig] = useState<DebitoAutomaticoConfig>(() =>
    configInicial(tarjeta, billeteras),
  )
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [guardando, setGuardando] = useState(false)
  const [vencidos, setVencidos] = useState<VencidoSinPagar[]>([])
  const [respuestaVencidos, setRespuestaVencidos] =
    useState<RespuestaVencidos | null>(null)

  // Reinicia el formulario al abrir el modal con los datos vigentes de la tarjeta.
  const [prevAbierto, setPrevAbierto] = useState(abierto)
  if (abierto !== prevAbierto) {
    setPrevAbierto(abierto)
    if (abierto) {
      setConfig(configInicial(tarjeta, billeteras))
      setErrores({})
      setGuardando(false)
      setVencidos([])
      setRespuestaVencidos(null)
    }
  }

  const preguntarVencidos = hayQuePreguntarVencidos(tarjeta, config)

  // Consulta resúmenes vencidos sin pagar al prender o ampliar el débito automático.
  useEffect(() => {
    if (!abierto || !preguntarVencidos) return
    const controller = new AbortController()
    tarjetaService
      .getVencidosSinPagar(
        tarjeta.id,
        config.debito_automatico_dolares,
        controller.signal,
      )
      .then((lista) => {
        if (!controller.signal.aborted) {
          setVencidos(lista)
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setVencidos([])
        }
      })
    return () => {
      controller.abort()
    }
  }, [abierto, preguntarVencidos, tarjeta.id, config.debito_automatico_dolares])

  const vencidosActivos = preguntarVencidos ? vencidos : []

  const cuentasPesos = useMemo(
    () =>
      cuentasPagoTarjeta(
        billeteras,
        'ARS',
        tarjeta.debito_automatico_billetera_id,
      ),
    [billeteras, tarjeta.debito_automatico_billetera_id],
  )

  const cuentasDolares = useMemo(
    () =>
      cuentasPagoTarjeta(
        billeteras,
        'USD',
        tarjeta.debito_automatico_billetera_usd_id,
      ),
    [billeteras, tarjeta.debito_automatico_billetera_usd_id],
  )

  const handleCerrar = () => {
    if (!guardando) {
      setAbierto(false)
    }
  }

  const handleGuardar = async () => {
    if (guardando) return
    const err = errorConfig(config)
    if (Object.keys(err).length > 0) {
      setErrores(err)
      return
    }

    setGuardando(true)
    setErrores({})
    try {
      const payload = payloadDebito(
        config,
        preguntarVencidos,
        vencidosActivos,
        respuestaVencidos,
      )
      await tarjetaService.updateTarjeta(tarjeta.id, payload)
      if (payload.debito_automatico_vencidos === 'cobrados') {
        invalidateBilleteras()
        invalidateResumen()
        invalidatePresupuestos()
      }
      const estabaPrendido = Boolean(tarjeta.debito_automatico)
      const tituloExito = !config.debito_automatico
        ? 'Débito automático apagado.'
        : estabaPrendido
          ? 'Débito automático actualizado.'
          : 'Débito automático prendido.'
      sileo.success({ title: tituloExito })
      setAbierto(false)
      onGuardado()
    } catch (err: unknown) {
      sileo.error({
        title: getErrorMessage(
          err,
          'No se pudo guardar el débito automático. Probá de nuevo.',
        ),
      })
    } finally {
      setGuardando(false)
    }
  }

  const avisoVencidoAMano = textoVencidoAMano(tarjeta, vencidoAMano)

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        shape="pill"
        className={styles.estadoBtn}
        onClick={() => setAbierto(true)}
      >
        {textoEstado(tarjeta, billeteras)}
      </Button>
      {avisoVencidoAMano && (
        <span className={styles.ayuda}>{avisoVencidoAMano}</span>
      )}

      <Modal
        isOpen={abierto}
        onClose={handleCerrar}
        size="sm"
        closeOnOverlayClick={!guardando}
        closeOnEscape={!guardando}
        title="Débito automático"
        footer={
          <ModalFooter
            secondary={
              <Button
                type="button"
                variant="secondary"
                fullWidth
                onClick={handleCerrar}
                disabled={guardando}
              >
                Cancelar
              </Button>
            }
            primary={
              <Button
                type="button"
                variant="primary"
                fullWidth
                onClick={() => void handleGuardar()}
                loading={guardando}
                disabled={guardando}
              >
                Guardar
              </Button>
            }
          />
        }
      >
        <div data-modal-stack>
          <div data-modal-block>
            <div className={styles.switchRow}>
              <label
                htmlFor={switchId}
                id={switchLabelId}
                className={styles.switchLabel}
              >
                La tarjeta se paga sola
              </label>
              <Switch
                id={switchId}
                checked={config.debito_automatico}
                onChange={(checked) => {
                  setConfig((prev) => ({
                    ...prev,
                    debito_automatico: checked,
                  }))
                  setErrores({})
                }}
                disabled={guardando}
                aria-labelledby={switchLabelId}
                aria-describedby={switchHelpId}
              />
            </div>
            <p id={switchHelpId} className={styles.ayuda}>
              El día del vencimiento Argentum anota el pago. Si no fue así, lo
              borrás.
            </p>
          </div>

          <Collapsible open={config.debito_automatico}>
            <div className={styles.opciones}>
              <div data-modal-block>
                <div
                  data-modal-field
                  role="group"
                  aria-labelledby={montoLabelId}
                >
                  <span id={montoLabelId} className={styles.etiqueta}>
                    ¿Cuánto te cobran?
                  </span>
                  <SegmentedControl<'total' | 'minimo'>
                    ariaLabel="¿Cuánto te cobran?"
                    fullWidth
                    size="lg"
                    value={config.debito_automatico_monto}
                    onChange={(valor) =>
                      setConfig((prev) => ({
                        ...prev,
                        debito_automatico_monto: valor,
                      }))
                    }
                    options={[
                      { value: 'total', label: 'El total', disabled: guardando },
                      {
                        value: 'minimo',
                        label: 'El mínimo',
                        disabled: guardando,
                      },
                    ]}
                  />
                  {config.debito_automatico_monto === 'minimo' && (
                    <p className={styles.ayuda}>
                      El mínimo es estimado: si te cobraron otro monto, corregís
                      el pago.
                    </p>
                  )}
                </div>
              </div>

              <div data-modal-block>
                <div data-modal-field>
                  <SelectInput
                    id={`${uid}-cuenta-ars`}
                    label="¿De qué cuenta sale?"
                    placeholder="Elegí una cuenta en pesos"
                    value={config.debito_automatico_billetera_id ?? ''}
                    onChange={(val) => {
                      setConfig((prev) => ({
                        ...prev,
                        debito_automatico_billetera_id: val || null,
                      }))
                      if (errores.debito_automatico_billetera_id) {
                        setErrores((prev) => ({
                          ...prev,
                          debito_automatico_billetera_id: '',
                        }))
                      }
                    }}
                    options={cuentasPesos.map((b) => ({
                      value: b.id,
                      label: nombreCuenta(b),
                    }))}
                    error={errores.debito_automatico_billetera_id || null}
                    disabled={guardando}
                  />
                </div>

                <div data-modal-field>
                  <SelectInput
                    id={`${uid}-dolares`}
                    label="¿Y la parte en dólares?"
                    value={config.debito_automatico_dolares}
                    onChange={(val) => {
                      const modo =
                        val as DebitoAutomaticoConfig['debito_automatico_dolares']
                      setConfig((prev) => ({
                        ...prev,
                        debito_automatico_dolares: modo,
                      }))
                      if (errores.debito_automatico_billetera_usd_id) {
                        setErrores((prev) => ({
                          ...prev,
                          debito_automatico_billetera_usd_id: '',
                        }))
                      }
                    }}
                    options={OPCIONES_DOLARES}
                    disabled={guardando}
                  />
                </div>

                {config.debito_automatico_dolares === 'dolares' && (
                  <div data-modal-field>
                    <SelectInput
                      id={`${uid}-cuenta-usd`}
                      label="¿De qué cuenta en dólares?"
                      placeholder="Elegí una cuenta en dólares"
                      value={config.debito_automatico_billetera_usd_id ?? ''}
                      onChange={(val) => {
                        setConfig((prev) => ({
                          ...prev,
                          debito_automatico_billetera_usd_id: val || null,
                        }))
                        if (errores.debito_automatico_billetera_usd_id) {
                          setErrores((prev) => ({
                            ...prev,
                            debito_automatico_billetera_usd_id: '',
                          }))
                        }
                      }}
                      options={cuentasDolares.map((b) => ({
                        value: b.id,
                        label: nombreCuenta(b),
                      }))}
                      error={errores.debito_automatico_billetera_usd_id || null}
                      disabled={guardando}
                    />
                  </div>
                )}
              </div>

              <VencidosSinPagar
                vencidos={vencidosActivos}
                respuesta={respuestaVencidos}
                onResponder={setRespuestaVencidos}
                disabled={guardando}
              />
            </div>
          </Collapsible>
        </div>
      </Modal>
    </>
  )
}

export default DebitoAutomaticoTarjeta
