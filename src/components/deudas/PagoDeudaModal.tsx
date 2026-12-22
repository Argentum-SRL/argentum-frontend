import { useId, useMemo, useRef, useState } from 'react'
import { sileo } from 'sileo'
import { Button, DateInput, ModalFooter, MontoInput } from '@/components/ui'
import Modal from '@/components/ui/Modal/Modal'
import deudasService from '@/services/deudas.service'
import { nuevaClaveOperacion } from '@/services/api'
import type { Billetera } from '@/types'
import type { DetalleDeuda } from '@/types/deudas'
import { enfocarPrimerError } from '@/utils/erroresCampo'
import { getErrorMessage } from '@/utils/errorMessages'
import { esPunteroFino } from '@/utils/foco'
import { toISODateString } from '@/utils/format'
import CuentaCampo from './CuentaCampo'
import { cuentaElegida, cuentasDeDeuda } from './formDeuda'
import { datosDelPago, type ModoPago } from './pagoDeuda'
import styles from './deudas.module.css'

const FORM_ID = 'pago-deuda-form'

interface PagoDeudaModalProps {
  detalle: DetalleDeuda
  modo: ModoPago
  /** Cuota elegida en el detalle; sin elegir, la primera atrasada. */
  numeroCuota?: number | null
  billeteras: Billetera[]
  onClose: () => void
  onSuccess: () => void
}

/** Anotar una devolución, pagar una cuota atrasada o terminar un préstamo antes. */
export default function PagoDeudaModal({
  detalle, modo, numeroCuota, billeteras, onClose, onSuccess,
}: PagoDeudaModalProps) {
  const hoy = toISODateString(new Date())
  const datos = useMemo(
    () => datosDelPago(detalle, modo, numeroCuota ?? null),
    [detalle, modo, numeroCuota]
  )
  const { resumen } = detalle
  const [monto, setMonto] = useState<number | null>(datos.sugerido)
  const [fecha, setFecha] = useState(hoy)
  const [conCuenta, setConCuenta] = useState(true)
  const [billeteraId, setBilleteraId] = useState(detalle.billetera_id ?? '')
  const [errores, setErrores] = useState<{ monto?: string; fecha?: string }>({})
  const [enviando, setEnviando] = useState(false)
  const claveRef = useRef(nuevaClaveOperacion())
  const formRef = useRef<HTMLFormElement>(null)
  const fechaId = useId()

  const cuentas = useMemo(
    () => cuentasDeDeuda(billeteras, resumen.moneda),
    [billeteras, resumen.moneda]
  )
  const cuentaId = cuentaElegida(cuentas, billeteraId)
  // Con una cuenta ya atada, el pago siempre pasa por una cuenta
  const puedeSinCuenta = !detalle.billetera_id
  const usaCuenta = cuentas.length > 0 && (conCuenta || !puedeSinCuenta)

  const cerrar = () => {
    if (!enviando) onClose()
  }

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (enviando) return
    const faltan: { monto?: string; fecha?: string } = {}
    if (!monto || monto <= 0) faltan.monto = 'Ingresá un monto mayor a 0.'
    if (!fecha || fecha > hoy) faltan.fecha = 'Elegí la fecha del pago: hoy o antes.'
    if (!monto || Object.keys(faltan).length > 0) {
      setErrores(faltan)
      enfocarPrimerError(formRef.current, Object.keys(faltan))
      return
    }
    const base = { monto, fecha, billetera_id: usaCuenta ? cuentaId : null }
    setEnviando(true)
    try {
      if (modo === 'cancelar') {
        await deudasService.cancelar(resumen.id, base, claveRef.current)
      } else {
        await deudasService.pagar(
          resumen.id,
          { ...base, numero_cuota: datos.numeroCuota },
          claveRef.current
        )
      }
      claveRef.current = nuevaClaveOperacion()
      sileo.success({ title: modo === 'cancelar' ? 'Deuda cancelada.' : 'Pago guardado.' })
      onSuccess()
      onClose()
    } catch (err: unknown) {
      sileo.error({ title: getErrorMessage(err, 'No se pudo guardar el pago. Probá de nuevo.') })
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal
      isOpen
      onClose={cerrar}
      closeOnOverlayClick={!enviando}
      closeOnEscape={!enviando}
      title={datos.titulo}
      ariaLabel={datos.titulo}
      footer={
        <ModalFooter
          secondary={
            <Button type="button" variant="secondary" fullWidth onClick={cerrar} disabled={enviando}>
              Cancelar
            </Button>
          }
          primary={
            <Button type="submit" form={FORM_ID} variant="primary" fullWidth loading={enviando}>
              Guardar
            </Button>
          }
        />
      }
    >
      <form id={FORM_ID} ref={formRef} onSubmit={guardar} noValidate data-modal-stack>
        <div data-modal-block>
          <div data-modal-field>
            <MontoInput
              name="monto"
              label={datos.etiquetaMonto}
              value={monto}
              onChange={(v) => {
                setMonto(v)
                setErrores((x) => ({ ...x, monto: undefined }))
              }}
              moneda={resumen.moneda}
              allowDecimals
              max={9999999999999}
              error={errores.monto ?? null}
              autoFocus={esPunteroFino()}
            />
            <p className={styles.ayudaTexto}>{datos.ayuda}</p>
          </div>
        </div>

        <CuentaCampo
          pregunta={puedeSinCuenta ? datos.preguntaCuenta : undefined}
          textoSinCuenta={puedeSinCuenta ? 'Se anota sin cambiar ningún saldo.' : undefined}
          etiqueta={datos.etiquetaCuenta}
          cuentas={cuentas}
          conCuenta={usaCuenta}
          onConCuenta={setConCuenta}
          elegida={cuentaId}
          onElegir={setBilleteraId}
        />

        <div data-modal-block>
          <div data-modal-field>
            <label htmlFor={fechaId} className={styles.campoEtiqueta}>¿Cuándo?</label>
            <DateInput
              id={fechaId}
              name="fecha"
              value={fecha}
              max={hoy}
              onChange={(v) => {
                setFecha(v)
                setErrores((x) => ({ ...x, fecha: undefined }))
              }}
              error={errores.fecha ?? null}
            />
          </div>
        </div>
      </form>
    </Modal>
  )
}
