/**
 * Modal de edición en dos pasos para compras en cuotas.
 */
import { esPunteroFino } from '@/utils/foco'
import { useId, useRef, useState, type RefObject } from 'react'
import { sileo } from 'sileo'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import fieldStyles from '@/components/ui/Field/Field.module.css'
import grupoCuotasService from '@/services/grupoCuotas.service'
import CampoPresupuestoTransaccion from './CampoPresupuestoTransaccion'
import PrecioContadoCampo from './PrecioContadoCampo'
import {
  CreditCard,
  ChevronLeft,
  Lightbulb,
} from '@/components/ui/icons'
import styles from './GruposCuotasTab.module.css'
import type { GrupoCuotasResumen, Billetera, Categoria, TarjetaCredito } from '@/types'
import { DateInput, Button, IconButton, ModalFooter } from '@/components/ui'
import { todayLocal } from './pasosTransaccion'
import { errorProximaCuota, fechaMaximaCuota } from './payloadTransaccion'
import modalStyles from '@/components/ui/Modal/Modal.module.css'
import MontoInput from '@/components/ui/MontoInput/MontoInput'
import CategoriaSelector from '@/components/ui/CategoriaSelector/CategoriaSelector'
import RealCardPreview from '@/components/tarjetas/RealCardPreview'
import SelectableSurface from '@/components/ui/SelectableSurface'
import { RED_LABEL } from '@/lib/utils/tarjeta.utils'
import Modal from '@/components/ui/Modal/Modal'
import { nombreCuenta } from '@/lib/utils/cuentas.utils'
import BilleteraCard from '@/components/billeteras/BilleteraCard'

export interface GrupoCuotasEditarModalProps {
  editingGrupo: GrupoCuotasResumen | null
  setEditingGrupo: (grupo: GrupoCuotasResumen | null) => void
  editStep: 1 | 2
  editSlideDirection: 'forward' | 'back'
  editMonto: number | null
  setEditMonto: (val: number | null) => void
  tarjetasCarousel: TarjetaCredito[]
  editTarjetaId: string
  setEditTarjetaId: (id: string) => void
  setEditTarjetaTouched: (touched: boolean) => void
  billeteras: Billetera[]
  editDesc: string
  setEditDesc: (desc: string) => void
  editFechaReferencia: string
  setEditFechaReferencia: (fecha: string) => void
  setEditFechaTouched: (touched: boolean) => void
  categorias: Categoria[]
  editCategoriaId: string
  setEditCategoriaId: (id: string) => void
  editSubcategoriaId: string
  setEditSubcategoriaId: (id: string) => void
  editPresupuestoId: string
  editExcluirPresupuestos: boolean
  setEditPresupuesto: (presupuestoId: string, excluir: boolean) => void
  saving: boolean
  goEditStep1: () => void
  goEditStep2: (e?: React.FormEvent) => void
  handleSave: (e: React.FormEvent) => Promise<void> | void
  tarjetasCarouselRef: RefObject<HTMLDivElement | null>
  serverFieldErrors?: Record<string, string>
  /** VG2: compra sin tarjeta; se elige la cuenta de la que salen las cuotas */
  cuentasSinTarjeta?: Billetera[]
  editCuentaId?: string
  setEditCuentaId?: (id: string) => void
  setEditCuentaTouched?: (touched: boolean) => void
}

export default function GrupoCuotasEditarModal({
  editingGrupo,
  setEditingGrupo,
  editStep,
  editSlideDirection,
  editMonto,
  setEditMonto,
  tarjetasCarousel,
  editTarjetaId,
  setEditTarjetaId,
  setEditTarjetaTouched,
  billeteras,
  editDesc,
  setEditDesc,
  editFechaReferencia,
  setEditFechaReferencia,
  setEditFechaTouched,
  categorias,
  editCategoriaId,
  setEditCategoriaId,
  editSubcategoriaId,
  setEditSubcategoriaId,
  editPresupuestoId,
  editExcluirPresupuestos,
  setEditPresupuesto,
  saving,
  goEditStep1,
  goEditStep2,
  handleSave,
  tarjetasCarouselRef,
  serverFieldErrors,
  cuentasSinTarjeta = [],
  editCuentaId = '',
  setEditCuentaId,
  setEditCuentaTouched,
}: GrupoCuotasEditarModalProps) {
  const sinTarjeta = Boolean(editingGrupo?.sin_tarjeta)
  const [precioContadoOverride, setPrecioContadoOverride] = useState<{
    grupoId: string
    valor: number | null
  } | null>(null)
  const [savingPrecioContado, setSavingPrecioContado] = useState(false)
  const [localFieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const fieldErrors = serverFieldErrors
    ? { ...serverFieldErrors, ...localFieldErrors }
    : localFieldErrors
  const step1FormRef = useRef<HTMLFormElement>(null)
  const step2FormRef = useRef<HTMLFormElement>(null)
  const tarjetaLabelId = useId()
  const cuentaLabelId = useId()

  const editPrecioContado =
    editingGrupo && precioContadoOverride?.grupoId === editingGrupo.id
      ? precioContadoOverride.valor
      : (editingGrupo?.precio_contado ?? null)

  const handleSubmitPaso1 = (e: React.FormEvent) => {
    e.preventDefault()
    if (saving || savingPrecioContado) return
    const nuevos: Record<string, string> = {}
    if (editMonto === null || editMonto <= 0) {
      nuevos.monto_total_nuevo = 'Ingresá un monto total mayor a 0.'
    }
    if (sinTarjeta && !editCuentaId) {
      nuevos.billetera_id = 'Elegí una cuenta.'
    } else if (!sinTarjeta && !editTarjetaId && tarjetasCarousel.length > 0) {
      nuevos.tarjeta_id = 'Elegí una tarjeta de crédito.'
    }
    if (Object.keys(nuevos).length > 0) {
      setFieldErrors(nuevos)
      const ids = [
        nuevos.monto_total_nuevo ? 'edit-cuota-monto' : '',
        ...Object.keys(nuevos),
      ].filter(Boolean)
      enfocarPrimerError(step1FormRef.current, ids)
      return
    }
    setFieldErrors({})
    goEditStep2(e)
  }

  const handleSubmitPaso2 = async (e: React.FormEvent) => {
    e.preventDefault()
    if (saving || savingPrecioContado) return
    if (!editingGrupo) return
    // VD: la próxima cuota sin tarjeta no es pasada, ni antes de la compra, ni a más de un año
    const errorFecha = sinTarjeta
      ? errorProximaCuota(editFechaReferencia, editingGrupo.fecha_compra.split('T')[0], todayLocal())
      : null
    if (errorFecha) {
      setFieldErrors({ proxima_cuota: errorFecha })
      enfocarPrimerError(step2FormRef.current, ['edit-cuota-proxima', 'proxima_cuota'])
      return
    }
    if (editPrecioContado !== null && editPrecioContado <= 0) {
      setFieldErrors({
        precio_contado: 'El precio de contado tiene que ser mayor a 0.',
      })
      enfocarPrimerError(step2FormRef.current, [
        'edit-cuota-precio-contado',
        'precio_contado',
      ])
      return
    }
    setFieldErrors({})
    const anterior = editingGrupo.precio_contado ?? null
    const nuevo = editPrecioContado ?? null
    if (nuevo !== anterior) {
      setSavingPrecioContado(true)
      try {
        await grupoCuotasService.updateGrupoCuotas(editingGrupo.id, {
          precio_contado: nuevo,
        })
      } catch (err) {
        const campos = erroresPorCampo(err)
        if (Object.keys(campos).length > 0) {
          setFieldErrors(campos)
          enfocarPrimerError(step2FormRef.current, [
            'edit-cuota-precio-contado',
            ...Object.keys(campos),
          ])
        } else {
          sileo.error({
            title: getErrorMessage(
              err,
              'No se pudo guardar el precio de contado. Probá de nuevo.'
            ),
          })
        }
        setSavingPrecioContado(false)
        return
      }
      setSavingPrecioContado(false)
    }
    await handleSave(e)
  }

  const enCurso = saving || savingPrecioContado

  return (
    <>
      {/* ── MODAL DE EDICIÓN (2 PASOS - ESTILO TRANSACCIONMODAL) ────────── */}
      <Modal 
        isOpen={!!editingGrupo} 
        onClose={() => { if (!enCurso) setEditingGrupo(null) }}
        closeOnOverlayClick={!enCurso}
        closeOnEscape={!enCurso}
        showHeader={false}
        noPadding
        autoHeight
        ariaLabel="Editar compra en cuotas"
      >
        {editingGrupo && (
          <div className={styles.modalRoot}>
            {/* Indicador de pasos superior centrado */}
            <div className={styles.stepIndicator} aria-hidden="true">
              <div className={`${styles.dot} ${editStep === 1 ? styles.dotActive : styles.dotInactive}`} />
              <div className={`${styles.dot} ${editStep === 2 ? styles.dotActive : styles.dotInactive}`} />
            </div>

            <div className={styles.slidesContainer}>
              
              {/* ──── PASO 1: Monto y Tarjeta ──── */}
              <div
                className={`${styles.slide} ${
                  editStep === 1
                    ? styles.slideVisible
                    : editSlideDirection === 'forward'
                    ? styles.slideExitLeft
                    : styles.slideExitRight
                }`}
                data-modal-frame
              >
                <form
                  ref={step1FormRef}
                  className={styles.formContainer}
                  noValidate
                  onSubmit={handleSubmitPaso1}
                >
                  <div
                    className={`${styles.formBody} ${styles.formBodyStep1}`}
                  >
                    <div className={styles.formHeader}>
                      <div className={styles.headerLeft}>
                        <h2 className={styles.headerTitle}>Editar compra en cuotas</h2>
                      </div>
                      <div className={styles.headerRightActions}>
                        <IconButton
                          variant="close"
                          size="md"
                          onClick={() => setEditingGrupo(null)}
                          title="Cerrar"
                          aria-label="Cerrar"
                        />
                      </div>
                    </div>

                    <div className={styles.formFields} data-modal-stack>
                      {/* Bloque 1: Monto total recalculado */}
                      <div data-modal-block>
                        <div className={styles.formField} data-modal-field>
                          <label htmlFor="edit-cuota-monto" className={styles.fieldLabel}>Monto total recalculado</label>
                          <MontoInput
                            id="edit-cuota-monto"
                            name="monto_total_nuevo"
                            value={editMonto}
                            onChange={(v) => {
                              setEditMonto(v)
                              if (fieldErrors.monto_total_nuevo) {
                                setFieldErrors((p) => ({ ...p, monto_total_nuevo: '' }))
                              }
                            }}
                            error={fieldErrors.monto_total_nuevo || null}
                            moneda={(editingGrupo.moneda as 'ARS' | 'USD') || 'ARS'}
                            allowDecimals
                            autoFocus={esPunteroFino()}
                          />
                        </div>
                      </div>

                      {/* Bloque 2: sin tarjeta, cuenta de la que salen las cuotas (VG2) */}
                      {sinTarjeta && (
                        <div data-modal-block>
                          <div
                            className={styles.formField}
                            data-modal-field
                            role="group"
                            aria-labelledby={cuentaLabelId}
                          >
                            <span id={cuentaLabelId} className={styles.fieldLabel}>Cuenta de la que salen las cuotas</span>
                            <div data-modal-carousel>
                              <div data-modal-carousel-track ref={tarjetasCarouselRef}>
                                {cuentasSinTarjeta.map(b => (
                                  <SelectableSurface
                                    key={b.id}
                                    data-id={b.id}
                                    selected={editCuentaId === b.id}
                                    onClick={() => {
                                      setEditCuentaId?.(b.id)
                                      setEditCuentaTouched?.(true)
                                    }}
                                    aria-label={`Seleccionar cuenta ${nombreCuenta(b)}`}
                                  >
                                    <BilleteraCard billetera={b} variant="select" />
                                  </SelectableSurface>
                                ))}
                              </div>
                            </div>
                            {fieldErrors.billetera_id && (
                              <p className={fieldStyles.error}>{fieldErrors.billetera_id}</p>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Bloque 2: Tarjeta de crédito */}
                      {!sinTarjeta && (
                      <div data-modal-block>
                        <div
                          className={styles.formField}
                          data-modal-field
                          role="group"
                          aria-labelledby={tarjetaLabelId}
                        >
                          <span id={tarjetaLabelId} className={styles.fieldLabel}>Tarjeta de crédito</span>
                          {tarjetasCarousel.length === 0 ? (
                            <div className={styles.emptyWalletBox}>
                              <div className={styles.emptyWalletIcon}>
                                <CreditCard size={22} strokeWidth={1.75} />
                              </div>
                              <p className={styles.emptyWalletTitle}>No tenés tarjetas activas</p>
                            </div>
                          ) : (
                            <div data-modal-carousel>
                              <div data-modal-carousel-track ref={tarjetasCarouselRef}>
                                {tarjetasCarousel.map(t => (
                                  <SelectableSurface
                                    key={t.id}
                                    data-id={t.id}
                                    selected={editTarjetaId === t.id}
                                    onClick={() => {
                                      setEditTarjetaId(t.id)
                                      setEditTarjetaTouched(true)
                                    }}
                                    aria-label={`Seleccionar tarjeta ${t.nombre}`}
                                  >
                                    <RealCardPreview
                                      flat
                                      ultimos4={t.nombre.replace('•••• ', '').slice(-4)}
                                      red={t.red}
                                      titular={t.nombre}
                                      diaCierre={t.dia_cierre}
                                      diaVencimiento={t.dia_vencimiento}
                                      proximoCierre={t.proximo_cierre}
                                      proximoVencimiento={t.proximo_vencimiento}
                                      color={t.color || '#0D2045'}
                                      billeteraNombre={
                                        billeteras.filter(b => b.id === t.billetera_id)
                                          .map(nombreCuenta)[0]
                                          || RED_LABEL[t.red]
                                      }
                                    />
                                  </SelectableSurface>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                      )}
                    </div>
                  </div>

                  <div className={modalStyles.footer}>
                    <ModalFooter
                      secondary={
                        <Button
                          type="button"
                          variant="secondary"
                          fullWidth
                          onClick={() => setEditingGrupo(null)}
                        >
                          Cancelar
                        </Button>
                      }
                      primary={
                        <Button type="submit" variant="primary" fullWidth>
                          Continuar
                        </Button>
                      }
                    />
                  </div>
                </form>
              </div>

              {/* ──── PASO 2: Detalles, Fecha y Categoría ──── */}
              <div
                className={`${styles.slide} ${
                  editStep === 2
                    ? styles.slideVisible
                    : editSlideDirection === 'forward'
                    ? styles.slideEnterRight
                    : styles.slideEnterLeft
                }`}
                data-modal-frame
              >
                <form
                  ref={step2FormRef}
                  className={styles.formContainer}
                  noValidate
                  onSubmit={handleSubmitPaso2}
                >
                  <div className={styles.formBody}>
                    <div className={styles.formHeader}>
                      <div className={styles.headerLeft}>
                        <IconButton
                          variant="subtle"
                          size="md"
                          onClick={goEditStep1}
                          disabled={enCurso}
                          title="Atrás"
                          aria-label="Atrás"
                        >
                          <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" />
                        </IconButton>
                        <div>
                          <h2 className={styles.headerTitle}>Detalles</h2>
                        </div>
                      </div>
                      <div className={styles.headerRightActions}>
                        <IconButton
                          variant="close"
                          size="md"
                          onClick={() => setEditingGrupo(null)}
                          disabled={enCurso}
                          title="Cerrar"
                          aria-label="Cerrar"
                        />
                      </div>
                    </div>

                    <div className={styles.formFields} data-modal-stack>
                      {/* Bloque 1: Descripción + Fecha */}
                      <div data-modal-block>
                        <div className={styles.descFechaRow}>
                          <div className={`${styles.formField} ${styles.descCol}`} data-modal-field>
                            <label className={styles.fieldLabel} htmlFor="edit-cuota-desc">Descripción</label>
                            <input
                              id="edit-cuota-desc"
                              type="text"
                              enterKeyHint="done"
                              autoCapitalize="sentences"
                              className={styles.fieldInput}
                              value={editDesc}
                              onChange={(e) => setEditDesc(e.target.value)}
                              placeholder="Ej: Smart TV 55"
                            />
                          </div>
                          {sinTarjeta && (
                          <div className={`${styles.formField} ${styles.fechaCol}`} data-modal-field>
                            <label className={styles.fieldLabel} htmlFor="edit-cuota-proxima">Próxima cuota</label>
                            <DateInput
                              id="edit-cuota-proxima"
                              name="proxima_cuota"
                              value={editFechaReferencia}
                              onChange={(val) => {
                                setEditFechaReferencia(val)
                                setEditFechaTouched(true)
                                if (fieldErrors.proxima_cuota) setFieldErrors({})
                              }}
                              min={todayLocal()}
                              max={fechaMaximaCuota(todayLocal())}
                              error={fieldErrors.proxima_cuota || null}
                              className={styles.fieldInput}
                            />
                          </div>
                          )}
                          {!sinTarjeta && (
                          <div className={`${styles.formField} ${styles.fechaCol}`} data-modal-field>
                            <label className={styles.fieldLabel} htmlFor="edit-cuota-fecha">Fecha compra</label>
                            <DateInput
                              id="edit-cuota-fecha"
                              value={editFechaReferencia}
                              onChange={(val) => {
                                setEditFechaReferencia(val)
                                setEditFechaTouched(true)
                              }}
                              className={styles.fieldInput}
                            />
                          </div>
                          )}
                        </div>
                      </div>

                      {/* Bloque 2: Categoría y Subcategoría */}
                      <div data-modal-block>
                        <CategoriaSelector
                          categorias={categorias}
                          categoriaId={editCategoriaId}
                          subcategoriaId={editSubcategoriaId}
                          tipo="egreso"
                          onSelectCategoria={(id) => {
                            setEditCategoriaId(id)
                            setEditSubcategoriaId('')
                          }}
                          onSelectSubcategoria={(id) => setEditSubcategoriaId(id)}
                        />
                      </div>

                      {/* Bloque 3: Presupuesto (mismo campo que al cargar la compra) */}
                      <CampoPresupuestoTransaccion
                        id="edit-cuota-presupuesto"
                        open={!!editingGrupo}
                        categoriaId={editCategoriaId}
                        subcategoriaId={editSubcategoriaId}
                        presupuestoId={editPresupuestoId}
                        excluirPresupuestos={editExcluirPresupuestos}
                        onChange={setEditPresupuesto}
                      />

                      {/* Bloque 4: Precio contado */}
                      <div data-modal-block>
                        <PrecioContadoCampo
                          id="edit-cuota-precio-contado"
                          value={editPrecioContado}
                          onChange={(v) => {
                            setPrecioContadoOverride({
                              grupoId: editingGrupo.id,
                              valor: v,
                            })
                            if (fieldErrors.precio_contado) {
                              setFieldErrors((p) => ({ ...p, precio_contado: '' }))
                            }
                          }}
                          moneda={(editingGrupo.moneda as 'ARS' | 'USD') || 'ARS'}
                          labelClassName={styles.fieldLabel}
                          wrapperClassName={styles.formField}
                        />
                        {fieldErrors.precio_contado && (
                          <p
                            id="edit-cuota-precio-contado-error"
                            className={fieldStyles.error}
                          >
                            {fieldErrors.precio_contado}
                          </p>
                        )}
                      </div>

                      {/* Bloque 4: Aviso de recálculo */}
                      <div data-modal-block>
                        <div className={styles.editRecalcNotice}>
                          <Lightbulb size={15} strokeWidth={2} className={styles.prepayNoticeIcon} aria-hidden="true" />
                          <span>
                            {editingGrupo.cantidad_pendientes === 1 ? (
                              <>
                                Al modificar el monto total{sinTarjeta ? '' : ' o la tarjeta'}, se recalculará automáticamente la{' '}
                                <strong>cuota pendiente</strong>.
                              </>
                            ) : (
                              <>
                                Al modificar el monto total{sinTarjeta ? '' : ' o la tarjeta'}, se recalcularán automáticamente las{' '}
                                <strong>{editingGrupo.cantidad_pendientes} cuotas pendientes</strong>.
                              </>
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className={modalStyles.footer}>
                    <ModalFooter
                      secondary={
                        <Button
                          type="button"
                          variant="secondary"
                          fullWidth
                          onClick={goEditStep1}
                          disabled={saving || savingPrecioContado}
                        >
                          Atrás
                        </Button>
                      }
                      primary={
                        <Button
                          type="submit"
                          variant="primary"
                          fullWidth
                          loading={saving || savingPrecioContado}
                        >
                          Guardar cambios
                        </Button>
                      }
                    />
                  </div>
                </form>
              </div>

            </div>
          </div>
        )}
      </Modal>
    </>
  )
}
