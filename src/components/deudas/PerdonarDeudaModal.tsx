import { useId, useRef, useState } from 'react'
import { sileo } from 'sileo'
import { Button, ModalFooter } from '@/components/ui'
import Modal from '@/components/ui/Modal/Modal'
import SegmentedControl from '@/components/ui/SegmentedControl'
import deudasService from '@/services/deudas.service'
import { nuevaClaveOperacion } from '@/services/api'
import type { DetalleDeuda } from '@/types/deudas'
import { getErrorMessage } from '@/utils/errorMessages'
import { formatMonto } from '@/utils/format'
import { numeroDe } from './deudaVista'
import styles from './deudas.module.css'

interface PerdonarDeudaModalProps {
  detalle: DetalleDeuda
  onClose: () => void
  onSuccess: () => void
}

/** Lo que falta pasa a gasto (o a ingreso si te la perdonan), sin mover plata de las cuentas. */
export default function PerdonarDeudaModal({ detalle, onClose, onSuccess }: PerdonarDeudaModalProps) {
  const { resumen } = detalle
  const teDeben = resumen.sentido === 'te_deben'
  const [familiar, setFamiliar] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const claveRef = useRef(nuevaClaveOperacion())
  const preguntaId = useId()
  const falta = formatMonto(numeroDe(resumen.saldo), resumen.moneda)
  const titulo = teDeben ? 'Perdonar lo que falta' : 'Me la perdonaron'
  const destino = familiar ? 'Ayuda familiar' : 'Regalos'

  const guardar = async () => {
    if (enviando) return
    setEnviando(true)
    try {
      await deudasService.perdonar(resumen.id, familiar, claveRef.current)
      claveRef.current = nuevaClaveOperacion()
      sileo.success({ title: 'Deuda perdonada.' })
      onSuccess()
      onClose()
    } catch (err: unknown) {
      sileo.error({ title: getErrorMessage(err, 'No se pudo perdonar la deuda. Probá de nuevo.') })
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
      title={titulo}
      ariaLabel={titulo}
      size="sm"
      footer={
        <ModalFooter
          secondary={
            <Button type="button" variant="secondary" fullWidth onClick={onClose} disabled={enviando}>
              Cancelar
            </Button>
          }
          primary={
            <Button type="button" variant="primary" fullWidth onClick={guardar} loading={enviando}>
              Confirmar
            </Button>
          }
        />
      }
    >
      <div data-modal-stack>
        <p className={styles.parrafo}>
          {teDeben
            ? `${resumen.nombre} todavía te debe ${falta}. Al perdonarla, esa plata pasa a ser un gasto en ${destino}.`
            : `Todavía le debés ${falta} a ${resumen.nombre}. Si te la perdonó, esa plata pasa a ser un ingreso en ${destino}.`}
          {' '}Tus cuentas no cambian.
        </p>
        <div data-modal-block>
        <div data-modal-field role="group" aria-labelledby={preguntaId}>
          <span id={preguntaId} className={styles.campoEtiqueta}>¿Es de tu familia?</span>
          <SegmentedControl<'si' | 'no'>
            options={[{ value: 'no', label: 'No' }, { value: 'si', label: 'Sí' }]}
            value={familiar ? 'si' : 'no'}
            onChange={(v) => setFamiliar(v === 'si')}
            fullWidth
            size="lg"
            ariaLabel="¿Es de tu familia?"
          />
        </div>
        </div>
      </div>
    </Modal>
  )
}
