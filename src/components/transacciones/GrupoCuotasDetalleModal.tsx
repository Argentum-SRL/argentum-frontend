/**
 * Modal de detalle y acciones (prepago y cancelación) para un grupo de compras en cuotas.
 */
import { useId, useMemo, useState, type RefObject } from 'react'
import {
  Trash2,
  XCircle,
  Edit2,
  Sparkles,
  ChevronLeft,
  Wallet,
  Lightbulb,
  Calendar,
  CreditCard,
  CheckCircle2,
  TrendingUp,
} from '@/components/ui/icons'
import styles from './GruposCuotasTab.module.css'
import type { GrupoCuotasResumen, Billetera, Categoria, Subcategoria, Suscripcion } from '@/types'
import { formatMoneda, formatMonto, formatMontoCorto } from '@/utils/format'
import { MontoFit, Button, IconButton, ModalFooter } from '@/components/ui'
import modalStyles from '@/components/ui/Modal/Modal.module.css'
import BilleteraCard from '@/components/billeteras/BilleteraCard'
import SelectableSurface from '@/components/ui/SelectableSurface'
import Modal from '@/components/ui/Modal/Modal'
import GrupoCuotasAvatar from './GrupoCuotasAvatar'
import ReintegroBloque, { ReintegroSwitchCard } from './ReintegroBloque'
import { useReintegro } from './useReintegro'
import { errorReintegro } from '@/utils/reintegroPayload'
import { sileo } from 'sileo'
import { textoPagadoEnPesos } from '@/utils/cuentaTarjeta'
import { getErrorMessage } from '@/utils/errorMessages'
import { nombreCuenta } from '@/lib/utils/cuentas.utils'

export interface GrupoCuotasDetalleModalProps {
  selectedGrupo: GrupoCuotasResumen | null
  detailSlide: 'detail' | 'prepay' | 'reintegro'
  detailSlideDirection: 'forward' | 'back'
  detailSelectedCat?: Categoria
  categorias?: Categoria[]
  subcategorias?: Subcategoria[]
  suscripciones?: Suscripcion[]
  detailProgressPercent: number
  detailMatchingWallets: Billetera[]
  billeteras: Billetera[]
  billeteraSeleccionada: string
  saving: boolean
  handleCloseDetail: () => void
  handleDeleteClick: (id: string) => void
  formatFecha: (fechaStr: string) => string
  handleCancelar: (grupo: GrupoCuotasResumen) => void
  handleAdelantar?: (grupo: GrupoCuotasResumen) => void
  handleEditClick: (grupo: GrupoCuotasResumen) => void
  handleGoPrepay: () => void
  handleGoReintegro: () => void
  handleBackToDetail: () => void
  handleReintegroGuardado: () => void
  ejecutarPrepago: (grupoId: string) => Promise<void> | void
  setBilleteraSeleccionada: (id: string) => void
  detailWalletsCarouselRef: RefObject<HTMLDivElement | null>
}

export default function GrupoCuotasDetalleModal({
  selectedGrupo,
  detailSlide,
  detailSlideDirection,
  detailSelectedCat,
  categorias = [],
  subcategorias = [],
  suscripciones = [],
  detailProgressPercent,
  detailMatchingWallets,
  billeteras,
  billeteraSeleccionada,
  saving,
  handleCloseDetail,
  handleDeleteClick,
  formatFecha,
  handleCancelar,
  handleAdelantar,
  handleEditClick,
  handleGoPrepay,
  handleGoReintegro,
  handleBackToDetail,
  handleReintegroGuardado,
  ejecutarPrepago,
  setBilleteraSeleccionada,
  detailWalletsCarouselRef,
}: GrupoCuotasDetalleModalProps) {
  const billeteraLabelId = useId()
  // VG2: sin tarjeta no hay resumen al que adelantar; se ofrece prepagar
  const sinTarjeta = Boolean(selectedGrupo?.sin_tarjeta)
  const tieneTarjeta = !sinTarjeta && Boolean(selectedGrupo?.tarjeta_nombre || selectedGrupo?.vencimiento_adelanto)
  const pagadoEnPesos = selectedGrupo ? textoPagadoEnPesos(selectedGrupo) : null
  const esPagoUnico = selectedGrupo ? selectedGrupo.cantidad_cuotas === 1 : false
  const esCancelada = selectedGrupo?.estado === 'cancelado'
  const tienePendientes = Boolean(selectedGrupo && selectedGrupo.cantidad_pendientes > 0 && !esCancelada)
  const modalTitle = esPagoUnico ? 'Detalle de compra' : 'Detalle de cuotas'
  const tasasResumen = selectedGrupo?.tiene_interes
    ? [
        selectedGrupo.cft_estimado != null ? `CFT ${Number(selectedGrupo.cft_estimado).toFixed(1)}%` : null,
        selectedGrupo.tna != null ? `TNA ${Number(selectedGrupo.tna).toFixed(1)}%` : null,
        selectedGrupo.tea != null ? `TEA ${Number(selectedGrupo.tea).toFixed(1)}%` : null,
        selectedGrupo.tasa_interes != null ? `${Number(selectedGrupo.tasa_interes).toFixed(2)}%/mes` : null,
      ]
        .filter(Boolean)
        .join(' · ')
    : ''
  const [savingReintegro, setSavingReintegro] = useState(false)
  // Objeto estable: useReintegro reinicia su estado cuando cambia la transacción (un objeto nuevo en cada render lo reiniciaría sin fin)
  const padreId = selectedGrupo?.transaccion_padre_id ?? null
  const padreReintegro = selectedGrupo?.reintegro ?? null
  const transaccionPadre = useMemo(
    () => (padreId ? { id: padreId, reintegro: padreReintegro } : null),
    [padreId, padreReintegro]
  )
  const reintegroHook = useReintegro({
    transaccion: transaccionPadre,
    montoCompra: selectedGrupo?.monto_total ?? null,
    fechaCompra: selectedGrupo?.fecha_compra ? selectedGrupo.fecha_compra.split('T')[0] : '',
    moneda: (selectedGrupo?.moneda as 'ARS' | 'USD') || 'ARS',
    isEdit: true,
    tarjetaId: selectedGrupo?.tarjeta_id ?? null,
    billeteras,
  })
  const enCurso = saving || savingReintegro
  return (
    <>
      {/* ── MODAL DE DETALLE & ACCIONES DE CUOTA ────────────────────────── */}
      <Modal
        isOpen={!!selectedGrupo}
        onClose={() => { if (!enCurso) handleCloseDetail() }}
        closeOnOverlayClick={!enCurso}
        closeOnEscape={!enCurso}
        showHeader={false}
        noPadding
        autoHeight
        ariaLabel="Detalle de compra en cuotas"
      >
        {selectedGrupo && (
          <div className={styles.modalRoot}>
            <div className={styles.slidesContainer}>
              
              {/* ──── SLIDE 1: Vista Detalle ──── */}
              <div
                className={`${styles.slide} ${
                  detailSlide === 'detail'
                    ? styles.slideVisible
                    : detailSlideDirection === 'forward'
                    ? styles.slideExitLeft
                    : styles.slideExitRight
                }`}
                data-modal-frame
              >
                  <div className={styles.formContainer} data-modal-frame>
                    {/* Header */}
                    <div className={styles.formHeader}>
                      <div className={styles.headerLeft}>
                        <h2 className={styles.headerTitle}>{modalTitle}</h2>
                      </div>
                      <div className={styles.headerRightActions}>
                        <IconButton
                          variant="subtle"
                          size="md"
                          onClick={() => handleEditClick(selectedGrupo)}
                          title="Editar compra"
                          aria-label="Editar compra"
                        >
                          <Edit2 size={15} aria-hidden="true" />
                        </IconButton>
                        <IconButton
                          variant="danger-ghost"
                          size="md"
                          onClick={() => handleDeleteClick(selectedGrupo.id)}
                          title="Eliminar compra"
                          aria-label="Eliminar compra"
                          data-modal-delete
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </IconButton>
                        <IconButton
                          variant="close"
                          size="md"
                          onClick={handleCloseDetail}
                          title="Cerrar"
                          aria-label="Cerrar"
                        />
                      </div>
                    </div>

                    <div
                      className={`${styles.detailScrollBody} ${
                        tienePendientes ? '' : styles.detailScrollBodyNoFooter
                      }`}
                      data-modal-stack
                    >
                      {/* Bloque 1: Tarjeta de Identidad (mismo patrón que Metas y Presupuestos) */}
                      <div className={styles.identityCard}>
                        <div className={styles.detailHeroAvatar}>
                          <GrupoCuotasAvatar
                            grupo={selectedGrupo}
                            categorias={categorias.length > 0 ? categorias : (detailSelectedCat ? [detailSelectedCat] : [])}
                            subcategorias={subcategorias}
                            suscripciones={suscripciones}
                            size={20}
                            fallbackIconSize={18}
                            fallbackStyle={{ color: 'var(--primary)' }}
                          />
                        </div>
                        <div className={styles.identityInfo}>
                          <h3
                            className={styles.detailHeroTitle}
                            title={selectedGrupo.descripcion?.trim() || 'Compra en cuotas'}
                          >
                            {selectedGrupo.descripcion?.trim() || 'Compra en cuotas'}
                          </h3>
                          <div className={styles.metaPillsRow}>
                            {selectedGrupo.tarjeta_nombre && (
                              <span className={styles.metaPill}>
                                <CreditCard size={11} strokeWidth={2} aria-hidden="true" />
                                <span>{selectedGrupo.tarjeta_nombre}</span>
                              </span>
                            )}
                            {sinTarjeta && selectedGrupo.billetera_nombre && (
                              <span className={styles.metaPill}>
                                <Wallet size={11} strokeWidth={2} aria-hidden="true" />
                                <span>{selectedGrupo.billetera_nombre}</span>
                              </span>
                            )}
                            <span className={styles.metaPill}>
                              {esPagoUnico
                                ? 'Pago único'
                                : `${selectedGrupo.cantidad_cuotas} cuotas ${selectedGrupo.tiene_interes ? 'con interés' : 'sin interés'}`}
                            </span>
                            {esCancelada ? (
                              <span className={styles.statusPillMuted}>Cancelada</span>
                            ) : tienePendientes ? (
                              <span className={styles.statusPillPending}>Pendiente</span>
                            ) : (
                              <span className={styles.statusPillPaid}>
                                <CheckCircle2 size={11} strokeWidth={2.4} aria-hidden="true" />
                                <span>Pagado</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Bloque 2: Hero Financiero (mismo patrón que Metas y Presupuestos) */}
                      <div className={styles.heroCard}>
                        {esPagoUnico ? (
                          <div className={styles.heroAmounts}>
                            <div className={styles.amountBlock}>
                              <span className={styles.amountLabel}>Importe</span>
                              <div className={styles.mainAmount}>
                                <MontoFit
                                  completo={formatMonto(selectedGrupo.monto_total, selectedGrupo.moneda)}
                                  corto={formatMontoCorto(selectedGrupo.monto_total, selectedGrupo.moneda)}
                                />
                              </div>
                            </div>

                            {tienePendientes && selectedGrupo.proximo_vencimiento ? (
                              <div className={`${styles.amountBlock} ${styles.amountBlockEnd}`}>
                                <span className={styles.amountLabel}>Vencimiento</span>
                                <div className={styles.secondaryAmount}>
                                  <Calendar size={13} className={styles.inlineMetaIcon} aria-hidden="true" />
                                  <span>{formatFecha(selectedGrupo.proximo_vencimiento)}</span>
                                </div>
                              </div>
                            ) : (
                              <div className={`${styles.amountBlock} ${styles.amountBlockEnd}`}>
                                <span className={styles.amountLabel}>Estado</span>
                                <div
                                  className={`${styles.secondaryAmount} ${
                                    esCancelada ? styles.detailMetaMuted : styles.statPaidGreen
                                  }`}
                                >
                                  {esCancelada ? 'Cancelada' : 'Al día'}
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <>
                            <div className={styles.heroAmounts}>
                              <div className={styles.amountBlock}>
                                <span className={styles.amountLabel}>Por cuota</span>
                                <div className={styles.mainAmount}>
                                  <MontoFit
                                    completo={formatMonto(selectedGrupo.monto_cuota, selectedGrupo.moneda)}
                                    corto={formatMontoCorto(selectedGrupo.monto_cuota, selectedGrupo.moneda)}
                                  />
                                </div>
                              </div>

                              <div className={`${styles.amountBlock} ${styles.amountBlockEnd}`}>
                                <span className={styles.amountLabel}>Total</span>
                                <div className={styles.secondaryAmount}>
                                  <MontoFit
                                    completo={formatMonto(selectedGrupo.monto_total, selectedGrupo.moneda)}
                                    corto={formatMontoCorto(selectedGrupo.monto_total, selectedGrupo.moneda)}
                                  />
                                </div>
                              </div>
                            </div>

                            <div
                              className={styles.progressBarTrack}
                              role="progressbar"
                              aria-valuenow={detailProgressPercent}
                              aria-valuemin={0}
                              aria-valuemax={100}
                            >
                              <div
                                className={styles.progressBarFill}
                                style={{ transform: `translateX(calc(-100% + ${Math.max(0, Math.min(detailProgressPercent, 100))}%))` }}
                              />
                            </div>

                            <div className={styles.heroFooter}>
                              <div className={styles.percentDisplay}>
                                <span className={styles.percentNumber}>{detailProgressPercent}%</span>
                                <span className={styles.percentText}>
                                  · {selectedGrupo.cantidad_pagadas} de {selectedGrupo.cantidad_cuotas} cuotas
                                </span>
                              </div>

                              <div className={styles.deltaDisplay}>
                                {esCancelada ? (
                                  <span className={styles.detailMetaMuted}>Cancelada</span>
                                ) : tienePendientes ? (
                                  <span>
                                    Restan{' '}
                                    <strong className={styles.statPendingRed}>
                                      {formatMonto(selectedGrupo.total_pendiente, selectedGrupo.moneda)}
                                    </strong>
                                  </span>
                                ) : (
                                  <span className={styles.statPaidGreen}>Al día</span>
                                )}
                              </div>
                            </div>

                            {tienePendientes && selectedGrupo.proximo_vencimiento && (
                              <div className={styles.noticeBox}>
                                <Calendar size={13} className={styles.noticeIcon} aria-hidden="true" />
                                <span>
                                  {sinTarjeta ? 'La próxima sale sola el' : 'Próximo vencimiento:'}{' '}
                                  <strong>{formatFecha(selectedGrupo.proximo_vencimiento)}</strong>
                                  {selectedGrupo.total_pagado > 0 && (
                                    <> · Pagado {formatMonto(selectedGrupo.total_pagado, selectedGrupo.moneda)}</>
                                  )}
                                </span>
                              </div>
                            )}
                          </>
                        )}

                        {pagadoEnPesos && (
                          <div className={styles.noticeBox}>
                            <span>{pagadoEnPesos}</span>
                          </div>
                        )}

                        {tasasResumen && (
                          <div className={styles.noticeBox}>
                            <TrendingUp size={13} className={styles.noticeIcon} aria-hidden="true" />
                            <span>{tasasResumen}</span>
                          </div>
                        )}

                        {selectedGrupo.detalle_precio_contado && (
                          <div className={styles.noticeBox}>
                            <span>{selectedGrupo.detalle_precio_contado}</span>
                          </div>
                        )}
                      </div>

                      {/* Bloque 3: Reintegro o devolución */}
                      {selectedGrupo.transaccion_padre_id && (
                        <div data-modal-block>
                          <ReintegroSwitchCard
                            tieneReintegro={Boolean(selectedGrupo.reintegro)}
                            onToggle={() => {
                              reintegroHook.setTieneReintegro(true)
                              handleGoReintegro()
                            }}
                          />
                        </div>
                      )}
                    </div>

                    {/* Footer Actions */}
                    {tienePendientes && (
                      <div className={modalStyles.footer}>
                        <ModalFooter
                          secondary={
                            <Button
                              type="button"
                              variant="secondary"
                              fullWidth
                              leftIcon={<XCircle size={15} />}
                              onClick={() => handleCancelar(selectedGrupo)}
                              title={selectedGrupo.cantidad_pendientes === 1 ? 'Cancelar cuota restante' : 'Cancelar cuotas restantes'}
                            >
                              {selectedGrupo.cantidad_pendientes === 1 ? 'Cancelar cuota' : 'Cancelar cuotas'}
                            </Button>
                          }
                          primary={
                            tieneTarjeta ? (
                              <Button
                                type="button"
                                variant="primary"
                                fullWidth
                                leftIcon={<Sparkles size={14} />}
                                onClick={() => handleAdelantar?.(selectedGrupo)}
                                title={selectedGrupo.cantidad_pendientes === 1 ? 'Adelantar cuota al próximo resumen' : 'Adelantar cuotas al próximo resumen'}
                              >
                                {selectedGrupo.cantidad_pendientes === 1 ? 'Adelantar cuota' : 'Adelantar cuotas'}
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                variant="primary"
                                fullWidth
                                leftIcon={<Sparkles size={14} />}
                                onClick={handleGoPrepay}
                                title={selectedGrupo.cantidad_pendientes === 1 ? 'Prepagar cuota pendiente' : 'Prepagar cuotas pendientes'}
                              >
                                Prepagar
                              </Button>
                            )
                          }
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* ──── SLIDE 2: Prepagar Cuotas (Solapa Separada) ──── */}
                <div
                  className={`${styles.slide} ${
                    detailSlide === 'prepay'
                      ? styles.slideVisible
                      : detailSlideDirection === 'forward'
                      ? styles.slideEnterRight
                      : styles.slideEnterLeft
                  }`}
                  data-modal-frame
                >
                  <form
                    className={styles.formContainer}
                    noValidate
                    onSubmit={(e) => {
                      e.preventDefault()
                      if (saving) return
                      ejecutarPrepago(selectedGrupo.id)
                    }}
                    data-modal-frame
                  >
                    <div className={styles.formHeader}>
                      <div className={styles.headerLeft}>
                        <IconButton
                          variant="subtle"
                          size="md"
                          onClick={handleBackToDetail}
                          title="Volver al detalle"
                          aria-label="Volver al detalle"
                        >
                          <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" />
                        </IconButton>
                        <div>
                          <h2 className={styles.headerTitle}>Prepagar cuotas</h2>
                        </div>
                      </div>
                      <div className={styles.headerRightActions}>
                        <IconButton
                          variant="close"
                          size="md"
                          onClick={handleCloseDetail}
                          title="Cerrar"
                          aria-label="Cerrar"
                        />
                      </div>
                    </div>

                    <div className={styles.formBody}>
                      <div className={styles.formFields} data-modal-stack>
                        {/* 1. Hero Prepay Banner */}
                        <div className={styles.prepayHeroBanner} data-modal-block>
                          <div className={styles.prepayHeroIconWrap}>
                            <Sparkles size={20} strokeWidth={2} />
                          </div>
                          <div className={styles.prepayHeroContent}>
                            <span className={styles.prepayHeroLabel}>Total a adelantar</span>
                            <div className={styles.prepayHeroAmount}>
                              {formatMonto(selectedGrupo.total_pendiente, selectedGrupo.moneda)}
                            </div>
                            <p className={styles.prepayHeroNarrative}>
                              Saldarás {selectedGrupo.cantidad_pendientes === 1 ? (
                                <>la <strong>cuota pendiente restante</strong></>
                              ) : (
                                <>las <strong>{selectedGrupo.cantidad_pendientes} cuotas pendientes restantes</strong></>
                              )} de <strong>"{selectedGrupo.descripcion?.trim()}"</strong>.
                            </p>
                          </div>
                        </div>

                        {/* 2. Wallet Carousel */}
                        <div data-modal-block>
                          <div
                            className={styles.formField}
                            data-modal-field
                            role="group"
                            aria-labelledby={billeteraLabelId}
                          >
                            <span id={billeteraLabelId} className={styles.fieldLabel}>¿Con qué billetera o cuenta pagás?</span>
                            {detailMatchingWallets.length === 0 ? (
                              <div className={styles.emptyWalletBox}>
                                <div className={styles.emptyWalletIcon}>
                                  <Wallet size={22} strokeWidth={1.75} />
                                </div>
                                <p className={styles.emptyWalletTitle}>
                                  No tenés cuentas en {formatMoneda(selectedGrupo.moneda)}
                                </p>
                                <p className={styles.emptyWalletSub}>
                                  Creá o activá una billetera en {formatMoneda(selectedGrupo.moneda)} para poder saldar estas cuotas.
                                </p>
                              </div>
                            ) : (
                              <div data-modal-carousel>
                                <div data-modal-carousel-track ref={detailWalletsCarouselRef}>
                                  {detailMatchingWallets.map((b) => (
                                    <SelectableSurface
                                      key={b.id}
                                      data-id={b.id}
                                      selected={billeteraSeleccionada === b.id}
                                      onClick={() => setBilleteraSeleccionada(b.id)}
                                      aria-label={`Seleccionar cuenta ${nombreCuenta(b)}`}
                                    >
                                      <BilleteraCard
                                        billetera={b}
                                        variant="select"
                                      />
                                    </SelectableSurface>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* 3. Notice */}
                        <div className={styles.prepayNoticeTip}>
                          <Lightbulb size={15} strokeWidth={2} className={styles.prepayNoticeIcon} aria-hidden="true" />
                          <span>
                            {selectedGrupo.cantidad_pendientes === 1 ? (
                              <>
                                Al confirmar el pago, la <strong>cuota pendiente</strong> se registrará como pagada inmediatamente y se debitará de tu cuenta.
                              </>
                            ) : (
                              <>
                                Al confirmar el pago, las <strong>{selectedGrupo.cantidad_pendientes} cuotas pendientes</strong> se registrarán como pagadas inmediatamente y se debitarán de tu cuenta.
                              </>
                            )}
                          </span>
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
                            onClick={handleBackToDetail}
                            disabled={saving}
                          >
                            Atrás
                          </Button>
                        }
                        primary={
                          <Button
                            type="submit"
                            variant="primary"
                            fullWidth
                            loading={saving}
                            disabled={!billeteraSeleccionada || detailMatchingWallets.length === 0}
                          >
                            Confirmar pago
                          </Button>
                        }
                      />
                    </div>
                  </form>
                </div>

                {/* ──── SLIDE 3: Devolución o reintegro ──── */}
                <div
                  className={`${styles.slide} ${
                    detailSlide === 'reintegro'
                      ? styles.slideVisible
                      : detailSlideDirection === 'forward'
                      ? styles.slideEnterRight
                      : styles.slideEnterLeft
                  }`}
                  data-modal-frame
                >
                  <form
                    className={styles.formContainer}
                    noValidate
                    onSubmit={async (e) => {
                      e.preventDefault()
                      if (savingReintegro || !selectedGrupo.transaccion_padre_id) return
                      if (reintegroHook.tieneReintegro && errorReintegro(reintegroHook)) {
                        sileo.error({
                          title: reintegroHook.enPesos
                            ? 'Ingresá cuántos pesos te devolvieron.'
                            : 'Revisá el monto del reintegro.',
                        })
                        return
                      }
                      setSavingReintegro(true)
                      try {
                        await reintegroHook.guardarReintegro(selectedGrupo.transaccion_padre_id)
                        handleReintegroGuardado()
                      } catch (err) {
                        console.error(err)
                        sileo.error({
                          title: getErrorMessage(
                            err,
                            'No se pudo guardar el reintegro. Probá de nuevo.'
                          ),
                        })
                      } finally {
                        setSavingReintegro(false)
                      }
                    }}
                    data-modal-frame
                  >
                    <div className={styles.formHeader}>
                      <div className={styles.headerLeft}>
                        <IconButton
                          variant="subtle"
                          size="md"
                          onClick={handleBackToDetail}
                          disabled={enCurso}
                          title="Volver al detalle"
                          aria-label="Volver al detalle"
                        >
                          <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" />
                        </IconButton>
                        <div>
                          <h2 className={styles.headerTitle}>Devolución o reintegro</h2>
                        </div>
                      </div>
                      <div className={styles.headerRightActions}>
                        <IconButton
                          variant="close"
                          size="md"
                          onClick={handleCloseDetail}
                          disabled={enCurso}
                          title="Cerrar"
                          aria-label="Cerrar"
                        />
                      </div>
                    </div>

                    <div className={styles.formBody}>
                      <div className={styles.formFields} data-modal-stack>
                        <ReintegroBloque
                          reintegro={reintegroHook}
                          isEdit={true}
                        />
                      </div>
                    </div>

                    <div className={modalStyles.footer}>
                      <ModalFooter
                        secondary={
                          <Button
                            type="button"
                            variant="secondary"
                            fullWidth
                            onClick={handleBackToDetail}
                            disabled={savingReintegro}
                          >
                            Atrás
                          </Button>
                        }
                        primary={
                          <Button
                            type="submit"
                            variant="primary"
                            fullWidth
                            loading={savingReintegro}
                          >
                            Guardar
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
