import { useEffect, useRef, useState } from 'react'
import { sileo } from 'sileo'
import { Button, ModalFooter, MontoInput } from '@/components/ui'
import Modal from '@/components/ui/Modal/Modal'
import SegmentedControl from '@/components/ui/SegmentedControl'
import DiferenciaPago from '@/components/tarjetas/DiferenciaPago'
import { nuevaClaveOperacion } from '@/services/api'
import categoriaService from '@/services/categoria.service'
import transaccionService from '@/services/transaccion.service'
import type { Categoria, DiferenciaPagoTipo, PagoQueSobra } from '@/types'
import { enfocarPrimerError, llevarErrorALaVista } from '@/utils/erroresCampo'
import { getErrorMessage } from '@/utils/errorMessages'
import { esPunteroFino } from '@/utils/foco'
import {
  armarPedido,
  campoMontoPago,
  deMas,
  diferenciaInicial,
  etiquetaOpcionTodo,
  etiquetaPago,
  hayDeMas,
  leyendaDeMas,
  montoPasado,
  montosIniciales,
  montosTodo,
  textoPagado,
  type EleccionCompraPagada,
} from './compraPagada'
import styles from './CompraPagadaModal.module.css'

const FORM_ID = 'compra-pagada-form'
const ERROR_DIFERENCIA_ID = 'compra-pagada-diferencia-error'

interface CompraPagadaModalProps {
  compraId: string
  pagos: PagoQueSobra[]
  onClose: () => void
  onSuccess: () => Promise<void> | void
}

/** Modal que pregunta cuánto pagó en realidad al borrar una compra con tarjeta ya pagada. */
export default function CompraPagadaModal({
  compraId,
  pagos,
  onClose,
  onSuccess,
}: CompraPagadaModalProps) {
  const inicial = diferenciaInicial(pagos)
  const [eleccion, setEleccion] = useState<EleccionCompraPagada>('todo')
  const [montos, setMontos] = useState<Record<string, number | null>>(() => montosIniciales(pagos))
  const [tipo, setTipo] = useState<DiferenciaPagoTipo>(inicial.tipo)
  const [categoriaId, setCategoriaId] = useState<string | null>(inicial.categoriaId)
  const [subcategoriaId, setSubcategoriaId] = useState<string | null>(inicial.subcategoriaId)
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [guardando, setGuardando] = useState(false)
  const claveRef = useRef(nuevaClaveOperacion())
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    let activo = true
    categoriaService
      .getCategorias()
      .then((cats) => {
        if (activo) setCategorias(cats)
      })
      .catch(() => {})
    return () => {
      activo = false
    }
  }, [])

  const montosActivos = eleccion === 'todo' ? montosTodo(pagos) : montos
  const sobra = deMas(pagos, montosActivos)
  const hayErrorMonto = pagos.some((p) => Boolean(errores[campoMontoPago(p.pago_id)]))
  const mostrarDiferencia =
    hayDeMas(sobra) && !montoPasado(pagos, montos, eleccion) && !hayErrorMonto

  const cerrar = () => {
    if (!guardando) onClose()
  }

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (guardando) return

    const res = armarPedido({
      pagos,
      eleccion,
      montos,
      tipo,
      categoriaId,
      subcategoriaId,
    })

    if (!res.ok) {
      setErrores(res.errores)
      const campos = Object.keys(res.errores)
      const enfocado = enfocarPrimerError(formRef.current, campos)
      if (!enfocado && res.errores.diferencia) {
        llevarErrorALaVista(ERROR_DIFERENCIA_ID)
      }
      return
    }

    setGuardando(true)
    try {
      await transaccionService.eliminarCompra(compraId, res.payload, claveRef.current)
      claveRef.current = nuevaClaveOperacion()
      sileo.success({ title: 'Compra eliminada.' })
      await onSuccess()
      onClose()
    } catch (err: unknown) {
      sileo.error({
        title: getErrorMessage(err, 'No se pudo eliminar la compra. Probá de nuevo.'),
      })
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
      title="Esta compra ya estaba pagada"
      ariaLabel="Esta compra ya estaba pagada"
      footer={
        <ModalFooter
          secondary={
            <Button type="button" variant="secondary" fullWidth onClick={cerrar} disabled={guardando}>
              Cancelar
            </Button>
          }
          primary={
            <Button type="submit" form={FORM_ID} variant="danger" fullWidth loading={guardando}>
              Eliminar compra
            </Button>
          }
        />
      }
    >
      <form id={FORM_ID} ref={formRef} onSubmit={guardar} noValidate data-modal-stack>
        <p className={styles.parrafo}>{textoPagado(pagos)}</p>

        <div data-modal-block>
          <div data-modal-field role="group" aria-label="¿Cuánto pagaste en realidad?">
            <span className={styles.etiqueta}>¿Cuánto pagaste en realidad?</span>
            <SegmentedControl<EleccionCompraPagada>
              options={[
                { value: 'todo', label: etiquetaOpcionTodo(pagos) },
                { value: 'menos', label: 'Pagué menos' },
              ]}
              value={eleccion}
              onChange={(v) => {
                setEleccion(v)
                setErrores({})
              }}
              fullWidth
              size="lg"
              ariaLabel="¿Cuánto pagaste en realidad?"
            />
          </div>
        </div>

        {eleccion === 'menos' && (
          <div data-modal-block>
            {pagos.map((p, i) => {
              const clave = campoMontoPago(p.pago_id)
              return (
                <div key={p.pago_id} data-modal-field>
                  <MontoInput
                    name={clave}
                    variant="outlined"
                    label={etiquetaPago(pagos, p)}
                    value={montos[p.pago_id] ?? null}
                    onChange={(valor) => {
                      setMontos((prev) => ({ ...prev, [p.pago_id]: valor }))
                      setErrores((prev) => {
                        if (!prev[clave]) return prev
                        const next = { ...prev }
                        delete next[clave]
                        return next
                      })
                    }}
                    moneda={p.moneda}
                    allowDecimals
                    max={9999999999999}
                    disabled={guardando}
                    autoFocus={i === 0 && esPunteroFino()}
                    error={errores[clave] ?? null}
                  />
                </div>
              )
            })}
            <p className={styles.ayuda}>Lo que no pagaste vuelve a la cuenta.</p>
          </div>
        )}

        {mostrarDiferencia && (
          <div data-modal-block>
            <DiferenciaPago
              leyenda={leyendaDeMas(sobra)}
              tipo={tipo}
              categoriaId={categoriaId}
              subcategoriaId={subcategoriaId}
              categorias={categorias}
              onTipo={(nuevo) => {
                setTipo(nuevo)
                setErrores((prev) => {
                  if (!prev.diferencia) return prev
                  const next = { ...prev }
                  delete next.diferencia
                  return next
                })
              }}
              onCategoria={(id) => {
                setCategoriaId(id || null)
                setSubcategoriaId(null)
                setErrores((prev) => {
                  if (!prev.diferencia) return prev
                  const next = { ...prev }
                  delete next.diferencia
                  return next
                })
              }}
              onSubcategoria={(id) => setSubcategoriaId(id || null)}
              disabled={guardando}
            />
            {errores.diferencia && (
              <p id={ERROR_DIFERENCIA_ID} className={styles.error} role="alert">
                {errores.diferencia}
              </p>
            )}
          </div>
        )}
      </form>
    </Modal>
  )
}
