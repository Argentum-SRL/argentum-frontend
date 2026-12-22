import { useId, useMemo, useRef, useState } from 'react'
import { sileo } from 'sileo'
import { Button, DateInput, Field, ModalFooter, MontoInput } from '@/components/ui'
import Modal from '@/components/ui/Modal/Modal'
import deudasService from '@/services/deudas.service'
import type { Billetera } from '@/types'
import type { DetalleDeuda } from '@/types/deudas'
import { enfocarPrimerError } from '@/utils/erroresCampo'
import { getErrorMessage } from '@/utils/errorMessages'
import { toISODateString } from '@/utils/format'
import CuentaCampo from './CuentaCampo'
import { cambiosDeEdicion, valoresDeEdicion, type ValoresEdicion } from './edicionDeuda'
import { cuentasDeDeuda } from './formDeuda'
import styles from './deudas.module.css'

const FORM_ID = 'editar-deuda-form'

interface EditarDeudaModalProps {
  detalle: DetalleDeuda
  billeteras: Billetera[]
  onClose: () => void
  onSuccess: () => void
}

export default function EditarDeudaModal({
  detalle, billeteras, onClose, onSuccess,
}: EditarDeudaModalProps) {
  const { resumen } = detalle
  const [valores, setValores] = useState<ValoresEdicion>(() => valoresDeEdicion(detalle))
  const [errorNombre, setErrorNombre] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const fechaId = useId()
  const hoy = toISODateString(new Date())
  const activa = detalle.estado === 'activa'
  const persona = resumen.tipo === 'persona'
  const adelanto = resumen.tipo === 'adelanto_sueldo'
  const prestamo = resumen.tipo === 'prestamo'
  const cuentas = useMemo(
    () => cuentasDeDeuda(billeteras, resumen.moneda),
    [billeteras, resumen.moneda]
  )
  const conCuotas = activa && (prestamo || adelanto) && Boolean(resumen.proximo)

  const cambiar = <K extends keyof ValoresEdicion>(campo: K, valor: ValoresEdicion[K]) =>
    setValores((v) => ({ ...v, [campo]: valor }))

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (enviando) return
    if (!valores.nombre.trim()) {
      setErrorNombre('Escribí con quién es la deuda.')
      enfocarPrimerError(formRef.current, ['nombre'])
      return
    }
    const { cambios, cuotaReal } = cambiosDeEdicion(detalle, valores)
    if (!cambios && cuotaReal === null) {
      onClose()
      return
    }
    setEnviando(true)
    try {
      if (cambios) await deudasService.editar(resumen.id, cambios)
      if (cuotaReal !== null) await deudasService.informarCuotaReal(resumen.id, cuotaReal)
      sileo.success({ title: 'Deuda actualizada.' })
      onSuccess()
      onClose()
    } catch (err: unknown) {
      sileo.error({ title: getErrorMessage(err, 'No se pudo actualizar la deuda. Probá de nuevo.') })
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal
      isOpen
      onClose={() => { if (!enviando) onClose() }}
      closeOnOverlayClick={!enviando}
      closeOnEscape={!enviando}
      title="Editar deuda"
      ariaLabel="Editar deuda"
      footer={
        <ModalFooter
          secondary={
            <Button type="button" variant="secondary" fullWidth onClick={onClose} disabled={enviando}>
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
          <Field
            name="nombre"
            label="Nombre"
            value={valores.nombre}
            onChange={(v) => { cambiar('nombre', v); setErrorNombre(null) }}
            maxLength={120}
            autoComplete="off"
            error={errorNombre}
          />
          {activa && prestamo && (
            <div data-modal-field>
              <MontoInput
                name="cuotaReal"
                variant="outlined"
                label="Cuota"
                value={valores.cuota}
                onChange={(v) => cambiar('cuota', v)}
                moneda={resumen.moneda}
                allowDecimals
                max={9999999999999}
              />
              <p className={styles.ayudaTexto}>
                {resumen.es_estimado
                  ? 'Es una estimación. Cuando sepas cuánto te cobran, ponelo acá y se acomodan todas.'
                  : 'Si cambió, poné la nueva y se acomodan todas las cuotas.'}
              </p>
            </div>
          )}
          {activa && (persona || adelanto) && (
            <div data-modal-field>
              <label htmlFor={fechaId} className={styles.campoEtiqueta}>
                {adelanto ? '¿Qué día te lo descuentan?' : 'Fecha para devolver'}
              </label>
              <DateInput
                id={fechaId}
                name="fecha"
                value={valores.fecha}
                min={adelanto ? hoy : detalle.fecha_inicio}
                onChange={(v) => cambiar('fecha', v)}
              />
              {persona && <p className={styles.ayudaTexto}>Podés dejarla vacía.</p>}
            </div>
          )}
          <Field
            name="nota"
            label="Nota"
            value={valores.nota}
            onChange={(v) => cambiar('nota', v)}
            maxLength={300}
            autoComplete="off"
          />
        </div>

        {conCuotas && cuentas.length > 0 && (
          <CuentaCampo
            etiqueta={adelanto ? '¿De qué cuenta se descuenta?' : '¿De qué cuenta salen las cuotas?'}
            cuentas={cuentas}
            conCuenta
            elegida={valores.billeteraId}
            onElegir={(id) => cambiar('billeteraId', id)}
          />
        )}
      </form>
    </Modal>
  )
}
