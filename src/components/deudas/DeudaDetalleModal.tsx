import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { sileo } from 'sileo'
import { CheckCircle2, ChevronDown, ChevronUp, Smile, Trash2 } from '@/components/ui/icons'
import { Button, ErrorState, IconButton, ModalFooter, MontoFit, Skeleton } from '@/components/ui'
import Modal from '@/components/ui/Modal/Modal'
import deudasService from '@/services/deudas.service'
import { useModal } from '@/hooks/useModal'
import type { CuotaDetalle, DetalleDeuda, MovimientoDeuda } from '@/types/deudas'
import { getErrorMessage, isRequestCanceled } from '@/utils/errorMessages'
import { formatMonto, formatMontoCorto } from '@/utils/format'
import DeudaIcono from './DeudaIcono'
import {
  avanceCuotas,
  cuotasCercanas,
  etiquetaSaldo,
  etiquetaTipo,
  fechaCercana,
  lineaCuota,
  lineaDeuda,
  movimientosVisibles,
  numeroDe,
  plural,
  textoMovimiento,
} from './deudaVista'
import type { ModoPago } from './pagoDeuda'
import styles from './deudas.module.css'

interface DeudaDetalleModalProps {
  deudaId: string
  hoy: string
  onClose: () => void
  /** Algo cambió: la pantalla vuelve a pedir los números. */
  onCambio: () => void
  onPagar: (detalle: DetalleDeuda, modo: ModoPago, numeroCuota?: number | null) => void
  onEditar: (detalle: DetalleDeuda) => void
  onPerdonar: (detalle: DetalleDeuda) => void
}

/** Una deuda por dentro: cuánto falta, sus cuotas y lo anotado. */
export default function DeudaDetalleModal({
  deudaId, hoy, onClose, onCambio, onPagar, onEditar, onPerdonar,
}: DeudaDetalleModalProps) {
  const navigate = useNavigate()
  const { confirm } = useModal()
  const [detalle, setDetalle] = useState<DetalleDeuda | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reintentando, setReintentando] = useState(false)
  const [verTodas, setVerTodas] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const ocupadoRef = useRef(false)

  const cargar = useCallback(async (signal?: AbortSignal) => {
    try {
      const data = await deudasService.getDetalle(deudaId, signal)
      if (signal?.aborted) return
      setDetalle(data)
      setError(null)
    } catch (err) {
      if (isRequestCanceled(err, signal)) return
      setError(getErrorMessage(err, 'No se pudo cargar la deuda. Probá de nuevo.'))
    }
  }, [deudaId])

  useEffect(() => {
    const controller = new AbortController()
    const inicio = window.setTimeout(() => void cargar(controller.signal), 0)
    return () => {
      window.clearTimeout(inicio)
      controller.abort()
    }
  }, [cargar])

  const reintentar = async () => {
    if (reintentando) return
    setReintentando(true)
    await cargar()
    setReintentando(false)
  }

  /** Una operación por vez; el detalle queda con lo que responde el servidor. */
  const operar = async (
    accion: () => Promise<DetalleDeuda | void>,
    alTerminar: () => void,
    alFallar: (err: unknown) => void
  ) => {
    if (ocupadoRef.current) return
    ocupadoRef.current = true
    setOcupado(true)
    try {
      const data = await accion()
      alTerminar()
      onCambio()
      if (data) setDetalle(data)
      else onClose()
    } catch (err: unknown) {
      alFallar(err)
    } finally {
      ocupadoRef.current = false
      setOcupado(false)
    }
  }

  const noSePago = (c: CuotaDetalle) => confirm({
    title: `¿No se pagó la cuota ${c.numero}?`,
    description: 'La plata vuelve a tu cuenta y la cuota queda sin pagar hasta que la anotes.',
    variant: 'warning',
    confirmLabel: 'No se pagó',
    cancelLabel: 'Cancelar',
    onConfirm: () => operar(
      () => deudasService.marcarNoPagada(deudaId, c.numero),
      () => sileo.success({ title: 'La cuota quedó sin pagar.' }),
      (err) => sileo.error({
        title: getErrorMessage(err, 'No se pudo cambiar la cuota. Probá de nuevo.'),
      })
    ),
  })

  const borrarMovimiento = (m: MovimientoDeuda) => confirm({
    title: '¿Borrar lo que anotaste?',
    description: 'Si movió plata de una cuenta, el saldo vuelve a como estaba.',
    variant: 'danger',
    confirmLabel: 'Borrar',
    cancelLabel: 'Cancelar',
    onConfirm: () => operar(
      () => deudasService.borrarMovimiento(deudaId, m.id),
      () => sileo.success({ title: 'Movimiento eliminado.' }),
      (err) => sileo.error({
        title: getErrorMessage(err, 'No se pudo eliminar el movimiento. Probá de nuevo.'),
      })
    ),
  })

  const eliminar = () => confirm({
    title: '¿Eliminar esta deuda?',
    description: 'Se borra con todo lo anotado y los saldos de tus cuentas vuelven a como estaban.',
    variant: 'danger',
    confirmLabel: 'Eliminar',
    cancelLabel: 'Cancelar',
    onConfirm: () => operar(
      () => deudasService.eliminar(deudaId),
      () => sileo.success({ title: 'Deuda eliminada.' }),
      (err) => sileo.error({
        title: getErrorMessage(err, 'No se pudo eliminar la deuda. Probá de nuevo.'),
      })
    ),
  })

  const cerrar = () => {
    if (!ocupado) onClose()
  }

  if (!detalle) {
    return (
      <Modal isOpen onClose={cerrar} title="Detalle" ariaLabel="Detalle de la deuda">
        {error ? (
          <ErrorState
            variant="compact"
            title="No se pudo cargar la deuda."
            description={error}
            onRetry={() => void reintentar()}
            retrying={reintentando}
          />
        ) : (
          <div role="status" aria-label="Cargando deuda..." data-modal-stack>
            <Skeleton variant="rounded" width="100%" height={64} borderRadius={14} />
            <Skeleton variant="rounded" width="100%" height={96} borderRadius={14} />
            <Skeleton variant="text" width="60%" height={14} />
          </div>
        )}
      </Modal>
    )
  }

  const { resumen } = detalle
  const activa = detalle.estado === 'activa' && !(resumen.cantidad_cuotas !== null
    && !resumen.proximo && numeroDe(resumen.saldo) <= 0)
  const persona = resumen.tipo === 'persona'
  const descubierto = resumen.tipo === 'descubierto'
  const linea = lineaDeuda(resumen, hoy)
  const avance = avanceCuotas(resumen)
  const saldo = numeroDe(resumen.saldo)
  const faltaPagar = numeroDe(resumen.falta_pagar)
  const cuotas = verTodas ? detalle.cuotas : cuotasCercanas(detalle.cuotas)
  const conListaDeCuotas = resumen.tipo === 'prestamo' && detalle.cuotas.length > 0
  const movimientos = movimientosVisibles(detalle)

  const primario = !activa
    ? { texto: 'Cerrar', accion: cerrar }
    : descubierto
      ? { texto: 'Ver la cuenta', accion: () => { navigate(`/app/billeteras/${detalle.billetera_id}`) } }
      : persona
        ? {
          texto: resumen.sentido === 'debes' ? 'Anotar devolución' : 'Me devolvió',
          accion: () => onPagar(detalle, 'pago'),
        }
        : resumen.cuotas_atrasadas > 0
          ? { texto: 'Pagar cuota', accion: () => onPagar(detalle, 'pago') }
          : { texto: 'Cerrar', accion: cerrar }

  return (
    <Modal
      isOpen
      onClose={cerrar}
      closeOnOverlayClick={!ocupado}
      closeOnEscape={!ocupado}
      title={etiquetaTipo(resumen)}
      ariaLabel={`Detalle de ${resumen.nombre}`}
      footer={
        <ModalFooter
          secondary={
            <Button
              type="button"
              variant="secondary"
              fullWidth
              onClick={() => onEditar(detalle)}
              disabled={ocupado}
            >
              Editar
            </Button>
          }
          primary={
            <Button type="button" variant="primary" fullWidth onClick={primario.accion} disabled={ocupado}>
              {primario.texto}
            </Button>
          }
        />
      }
    >
      <div data-modal-stack>
        <div className={styles.resumenCaja}>
          <div className={styles.cardCabecera}>
            <DeudaIcono tipo={resumen.tipo} />
            <div className={styles.cardTextos}>
              <h3 className={styles.cardNombre}>{resumen.nombre}</h3>
              <span className={linea.atrasada && activa ? styles.cardLineaAtrasada : styles.cardLinea}>
                {activa
                  ? linea.texto
                  : `${detalle.estado === 'perdonada' ? 'Perdonada' : 'Saldada'}${detalle.fecha_cierre ? ` el ${fechaCercana(detalle.fecha_cierre, hoy)}` : ''}`}
              </span>
            </div>
          </div>

          {activa && (
            <div className={styles.cardMontos}>
              <div className={styles.cardMontoGrupo}>
                <span className={styles.cardEtiqueta}>{etiquetaSaldo(resumen)}</span>
                <span className={styles.cardMonto}>
                  <MontoFit
                    completo={formatMonto(saldo, resumen.moneda)}
                    corto={formatMontoCorto(saldo, resumen.moneda)}
                  />
                </span>
              </div>
              {faltaPagar > 0 && (
                <div className={`${styles.cardMontoGrupo} ${styles.cardMontoDerecha}`}>
                  <span className={styles.cardEtiqueta}>
                    {resumen.es_estimado ? 'Con intereses (estimado)' : 'Con intereses'}
                  </span>
                  <span className={styles.cardMontoChico}>
                    <MontoFit
                      completo={formatMonto(faltaPagar, resumen.moneda)}
                      corto={formatMontoCorto(faltaPagar, resumen.moneda)}
                    />
                  </span>
                </div>
              )}
            </div>
          )}

          {avance !== null && activa && (
            <>
              <span className={styles.barra} aria-hidden="true">
                <span
                  className={styles.barraRelleno}
                  style={{ transform: `translateX(calc(-100% + ${avance}%))` }}
                />
              </span>
              <span className={styles.cardLinea}>
                {`${resumen.cuotas_pagas} de ${plural(resumen.cantidad_cuotas ?? 0, 'cuota pagada', 'cuotas pagadas')}`}
              </span>
            </>
          )}
          {numeroDe(detalle.valor_hoy) > 0 && (
            <p className={styles.parrafo}>
              {`Por la inflación, equivale a unos ${formatMonto(numeroDe(detalle.valor_hoy), resumen.moneda)} de hoy. Es para que lo sepas: no cambia lo anotado.`}
            </p>
          )}
          {detalle.nota && <p className={styles.parrafo}>{detalle.nota}</p>}
        </div>

        {detalle.atraso && (
          <section className={styles.grupo} aria-label="Qué significa el atraso">
            <h3 className={styles.grupoTitulo}>{detalle.atraso.titulo}</h3>
            <p className={styles.parrafo}>{detalle.atraso.texto}</p>
            <p className={styles.parrafo}>{detalle.atraso.que_hacer}</p>
          </section>
        )}

        {descubierto && (
          <p className={styles.parrafo}>
            Es lo que la cuenta tiene en negativo hoy. Baja solo cuando entra plata.
          </p>
        )}

        {conListaDeCuotas && (
          <section className={styles.grupo} aria-label="Cuotas">
            <h3 className={styles.grupoTitulo}>Cuotas</h3>
            {activa && (
              <p className={styles.ayudaTexto}>
                {detalle.billetera_id
                  ? 'Se anotan solas en tu cuenta el día que vencen.'
                  : 'Se marcan solas como pagadas el día que vencen.'}
              </p>
            )}
            <ul className={styles.listaSimple}>
              {cuotas.map((c) => (
                <li key={c.numero} className={styles.filaSimple}>
                  <span className={styles.filaTextos}>
                    <span className={styles.filaTitulo}>{`Cuota ${c.numero}`}</span>
                    <span className={c.estado === 'atrasada' ? styles.cardLineaAtrasada : styles.cardLinea}>
                      {lineaCuota(c, hoy)}
                    </span>
                  </span>
                  <span className={styles.filaMonto}>
                    {formatMonto(numeroDe(c.pagado ?? c.total), resumen.moneda)}
                  </span>
                  {activa && c.estado === 'atrasada' && (
                    <Button
                      type="button" variant="secondary" size="sm" disabled={ocupado}
                      onClick={() => onPagar(detalle, 'pago', c.numero)}
                    >
                      Pagar
                    </Button>
                  )}
                  {activa && c.estado === 'paga' && (
                    <Button
                      type="button" variant="ghost" size="sm" disabled={ocupado}
                      onClick={() => noSePago(c)}
                    >
                      No se pagó
                    </Button>
                  )}
                </li>
              ))}
            </ul>
            {detalle.cuotas.length > cuotasCercanas(detalle.cuotas).length && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                fullWidth
                rightIcon={verTodas ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                aria-expanded={verTodas}
                onClick={() => setVerTodas((v) => !v)}
              >
                {verTodas ? 'Ver menos' : `Ver las ${detalle.cuotas.length} cuotas`}
              </Button>
            )}
          </section>
        )}

        {movimientos.length > 0 && (
          <section className={styles.grupo} aria-label="Lo que anotaste">
            <h3 className={styles.grupoTitulo}>Lo que anotaste</h3>
            {!activa && movimientos.length > 1 && (
              <p className={styles.ayudaTexto}>
                Si algo quedó mal, borralo y la deuda vuelve a estar abierta.
              </p>
            )}
            <ul className={styles.listaSimple}>
              {movimientos.map(({ mov, sePuedeBorrar, monto, interes }) => (
                <li key={mov.id} className={styles.filaSimple}>
                  <span className={styles.filaTextos}>
                    <span className={styles.filaTitulo}>{textoMovimiento(mov, detalle)}</span>
                    <span className={styles.cardLinea}>
                      {fechaCercana(mov.fecha, hoy)}
                      {mov.nota && mov.tipo === 'alta' ? ` · ${mov.nota}` : ''}
                    </span>
                  </span>
                  <span className={styles.filaMonto}>
                    {formatMonto(monto, resumen.moneda)}
                    {interes && <span className={styles.filaNota}>{interes}</span>}
                  </span>
                  {sePuedeBorrar && (
                    <IconButton
                      variant="danger-ghost"
                      size="sm"
                      disabled={ocupado}
                      onClick={() => borrarMovimiento(mov)}
                      title="Borrar"
                      aria-label={`Borrar ${textoMovimiento(mov, detalle)}`}
                    >
                      <Trash2 size={13} aria-hidden="true" />
                    </IconButton>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {!descubierto && (
          <div data-modal-options>
            {activa && persona && saldo > 0 && (
              <button
                type="button" className={styles.accion} disabled={ocupado}
                onClick={() => onPerdonar(detalle)}
              >
                <Smile size={15} />
                <span>{resumen.sentido === 'debes' ? 'Me la perdonaron' : 'Perdonar lo que falta'}</span>
              </button>
            )}
            {activa && !persona && (
              <button
                type="button" className={styles.accion} disabled={ocupado}
                onClick={() => onPagar(detalle, 'cancelar')}
              >
                <CheckCircle2 size={15} />
                <span>Lo cancelé antes</span>
              </button>
            )}
            <button
              type="button" className={`${styles.accion} ${styles.accionPeligro}`} disabled={ocupado}
              onClick={eliminar} data-modal-delete
            >
              <Trash2 size={15} />
              <span>Eliminar deuda</span>
            </button>
          </div>
        )}
      </div>
    </Modal>
  )
}
