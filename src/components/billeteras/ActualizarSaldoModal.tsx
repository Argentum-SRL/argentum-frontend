import { useState, useRef, useEffect, type FormEvent } from 'react'
import { esPunteroFino } from '@/utils/foco'
import { X, Wallet, Check, AlertTriangle, CheckCircle2, ArrowLeft, ChevronLeft } from '@/components/ui/icons'
import { TextoConAyuda, LunarLoader } from '@/components/ui'
import { AYUDAS } from '@/data/ayudas'
import type { Billetera, ControlSaldoPreview } from '@/types'
import Modal from '@/components/ui/Modal/Modal'
import MontoInput from '@/components/ui/MontoInput/MontoInput'
import billeteraService from '@/services/billetera.service'
import { nuevaClaveOperacion } from '@/services/api'
import { formatFechaCorta, formatMonto } from '@/utils/format'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import { sileo } from 'sileo'
import styles from './ActualizarSaldoModal.module.css'

interface ActualizarSaldoModalProps {
  billetera: Billetera | null
  isOpen: boolean
  onClose: () => void
  onActualizado: () => void
  onCargarMovimiento: (tipo: 'egreso' | 'ingreso') => void
  previewInicial?: ControlSaldoPreview | null
}

function formatDiaMes(fechaStr: string): string {
  return formatFechaCorta(fechaStr)
}

export default function ActualizarSaldoModal({
  billetera,
  isOpen,
  onClose,
  onActualizado,
  onCargarMovimiento,
  previewInicial,
}: ActualizarSaldoModalProps) {
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen)
  const [step, setStep] = useState<1 | 2>(1)
  const [monto, setMonto] = useState<number | null>(null)
  const [preview, setPreview] = useState<ControlSaldoPreview | null>(null)
  const [incluirRendimiento, setIncluirRendimiento] = useState<boolean>(true)
  const [isLoadingPreview, setIsLoadingPreview] = useState<boolean>(false)
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const formRef = useRef<HTMLFormElement>(null)
  const claveOperacionRef = useRef<string>('')

  useEffect(() => {
    if (isOpen) {
      claveOperacionRef.current = nuevaClaveOperacion()
    }
  }, [isOpen])

  // Reset state when modal opens
  if (prevIsOpen !== isOpen) {
    setPrevIsOpen(isOpen)
    if (isOpen) {
      if (previewInicial) {
        setStep(2)
        setMonto(previewInicial.saldo_declarado)
        setPreview(previewInicial)
      } else {
        setStep(1)
        setMonto(null)
        setPreview(null)
      }
      setIncluirRendimiento(true)
      setIsLoadingPreview(false)
      setIsSubmitting(false)
      setFieldErrors({})
    }
  }

  if (!isOpen || !billetera) return null

  const nombreBilletera = billetera.nombre

  const isMontoValid = monto !== null && !isNaN(monto) && monto >= 0

  const handleRevisar = async (e?: FormEvent) => {
    if (e) e.preventDefault()
    if (isLoadingPreview) return
    if (!isMontoValid || monto === null) {
      setFieldErrors({ saldo_declarado: 'Ingresá un monto válido.' })
      enfocarPrimerError(formRef.current, ['saldo_declarado', 'actualizar-saldo-monto'])
      return
    }

    setFieldErrors({})
    setIsLoadingPreview(true)
    try {
      const data = await billeteraService.getControlSaldo(billetera.id, monto)
      setPreview(data)
      setIncluirRendimiento(true)
      setStep(2)
    } catch (err: unknown) {
      const campos = erroresPorCampo(err)
      if (Object.keys(campos).length > 0) {
        setFieldErrors(campos)
        enfocarPrimerError(formRef.current, [
          ...Object.keys(campos),
          'actualizar-saldo-monto',
        ])
      } else {
        sileo.error({
          title: getErrorMessage(err, 'No se pudo revisar el saldo. Probá de nuevo.'),
        })
      }
    } finally {
      setIsLoadingPreview(false)
    }
  }

  const handleAjustarSaldo = async () => {
    if (!preview || isSubmitting) return

    setIsSubmitting(true)
    try {
      const rendimientoToSend =
        preview.diferencia !== 0 &&
        incluirRendimiento &&
        preview.rendimiento_propuesto != null &&
        preview.rendimiento_propuesto > 0
          ? preview.rendimiento_propuesto
          : null

      await billeteraService.actualizarSaldo(billetera.id, {
        saldo_declarado: preview.saldo_declarado,
        rendimiento: rendimientoToSend,
      }, claveOperacionRef.current)

      claveOperacionRef.current = nuevaClaveOperacion()

      sileo.success({
        title: preview.diferencia === 0 ? 'Control guardado.' : 'Saldo actualizado.',
      })
      onActualizado()
      onClose()
    } catch (err: unknown) {
      sileo.error({
        title: getErrorMessage(err, 'No se pudo actualizar el saldo. Probá de nuevo.'),
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCargarMovimientoClick = () => {
    if (!preview) return
    const tipo = preview.diferencia < 0 ? 'egreso' : 'ingreso'
    onCargarMovimiento(tipo)
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      className={styles.modalActualizarSaldo}
      noPadding
      showHeader={false}
      autoHeight
      ariaLabel="Actualizar saldo"
    >
      <div className={styles.modalContainer} data-modal-frame>
        {/* Header */}
        <div className={styles.modalHeader}>
          <div className={styles.headerLeftRow}>
            {step === 2 && preview && preview.diferencia !== 0 && (
              <button
                type="button"
                className={styles.backBtn}
                onClick={() => setStep(1)}
                disabled={isSubmitting}
                title="Volver"
                aria-label="Volver"
              >
                <ChevronLeft size={18} strokeWidth={2} />
              </button>
            )}
            <div className={styles.headerLeft}>
              <h2 className={styles.headerTitle}>
                <TextoConAyuda
                  texto="Actualizar saldo"
                  ayuda={AYUDAS.actualizarSaldo}
                />
              </h2>
              <div className={styles.headerSubtitleRow}>
                <span className={styles.billeteraBadge}>
                  <Wallet size={12} />
                  <span>{nombreBilletera}</span>
                </span>
                <span className={styles.monedaBadge}>
                  {billetera.moneda === 'USD' ? 'Dólares' : 'Pesos'}
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            title="Cerrar"
            aria-label="Cerrar modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className={styles.modalBody}>
          {/* Paso 1: Ingreso de monto */}
          {step === 1 && (
            <form
              ref={formRef}
              id="actualizar-saldo-form"
              onSubmit={handleRevisar}
              className={styles.formFields}
              data-modal-stack
            >
              <div className={styles.montoHeroSection} data-modal-block>
                <div data-modal-field>
                  <MontoInput
                    id="actualizar-saldo-monto"
                    name="saldo_declarado"
                    label={`¿Cuánto tenés hoy en ${nombreBilletera}?`}
                    value={monto}
                    onChange={(v) => {
                      setMonto(v)
                      if (fieldErrors.saldo_declarado || fieldErrors.monto) {
                        setFieldErrors({})
                      }
                    }}
                    moneda={billetera.moneda}
                    error={fieldErrors.saldo_declarado || fieldErrors.monto || null}
                    allowDecimals
                    placeholder="0"
                    autoFocus={esPunteroFino()}
                    disabled={isLoadingPreview}
                  />
                </div>
              </div>
            </form>
          )}

          {/* Paso 2: Revisión y ayuda */}
          {step === 2 && preview && (
            <div className={styles.formFields} data-modal-stack>
              {preview.diferencia === 0 ? (
                <div className={styles.matchCard} data-modal-block>
                  <div className={styles.matchIconWrap}>
                    <CheckCircle2 size={24} className={styles.matchIcon} />
                  </div>
                  <div className={styles.matchTextContent}>
                    <h3 className={styles.matchTitle}>Coincide con lo que tenés cargado.</h3>
                    <p className={styles.matchSubtitle}>
                      Guardamos este control: nos ayuda a saber qué tan completos están tus datos.
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  {/* Resumen de diferencia / Breakdown Card */}
                  <div className={styles.diffBreakdownCard} data-modal-block>
                    <div className={styles.diffRow}>
                      <span className={styles.diffLabel}>En Argentum figuran</span>
                      <span className={styles.diffVal}>
                        {formatMonto(preview.saldo_registrado, billetera.moneda)}
                      </span>
                    </div>
                    <div className={styles.diffRow}>
                      <span className={styles.diffLabel}>Vos tenés</span>
                      <span className={styles.diffValBold}>
                        {formatMonto(preview.saldo_declarado, billetera.moneda)}
                      </span>
                    </div>

                    <div className={styles.diffDivider} />

                    <div className={styles.diffStatusRow}>
                      <span className={styles.diffStatusLabel}>Diferencia</span>
                      <span
                        className={
                          preview.diferencia < 0
                            ? styles.diffMissingBadge
                            : styles.diffSurplusBadge
                        }
                      >
                        {preview.diferencia < 0
                          ? `Faltan ${formatMonto(Math.abs(preview.diferencia), billetera.moneda)}`
                          : `Sobran ${formatMonto(Math.abs(preview.diferencia), billetera.moneda)}`}
                      </span>
                    </div>
                  </div>

                  {/* Rendimiento propuesto si existe */}
                  {preview.rendimiento_propuesto != null && preview.rendimiento_propuesto > 0 && (
                    <div className={styles.rendimientoCard} data-modal-block>
                      <label className={styles.checkboxLabel} data-modal-field>
                        <input
                          type="checkbox"
                          className={styles.checkboxInput}
                          checked={incluirRendimiento}
                          onChange={(e) => setIncluirRendimiento(e.target.checked)}
                        />
                        <span className={styles.checkboxText}>
                          Una parte puede ser lo que te rindió: estimamos{' '}
                          <strong>{formatMonto(preview.rendimiento_propuesto, billetera.moneda)}</strong>.
                          Anotarlo como rendimiento.
                        </span>
                      </label>
                      {incluirRendimiento && preview.resto_con_rendimiento != null && (
                        <p className={styles.restoNote}>
                          El resto, <strong>{formatMonto(Math.abs(preview.resto_con_rendimiento), billetera.moneda)}</strong>, queda como ajuste.
                        </p>
                      )}
                    </div>
                  )}

                  {/* Bloque de ayuda si la diferencia es grande */}
                  {preview.es_grande && (
                    <div className={styles.ayudaCard} data-modal-block>
                      <div className={styles.ayudaHeader}>
                        <AlertTriangle size={16} className={styles.ayudaIcon} />
                        <span className={styles.ayudaTitle}>Antes de ajustar, fijate:</span>
                      </div>
                      {preview.diferencia < 0 ? (
                        <div className={styles.ayudaContent}>
                          <p className={styles.ayudaSubtitle}>Puede ser algo que no cargaste.</p>
                          {(preview.huecos.length > 0 || preview.ultimo_movimiento) && (
                            <ul className={styles.ayudaList}>
                              {preview.huecos.map((h, i) => (
                                <li key={i} className={styles.ayudaItem}>
                                  {h.desde === h.hasta
                                    ? `No cargaste nada en ${nombreBilletera} el ${formatDiaMes(h.desde)}.`
                                    : `No cargaste nada en ${nombreBilletera} entre el ${formatDiaMes(h.desde)} y el ${formatDiaMes(h.hasta)}.`}
                                </li>
                              ))}
                              {preview.ultimo_movimiento && (
                                <li className={styles.ayudaItem}>
                                  Lo último que cargaste en {nombreBilletera} es del {formatDiaMes(preview.ultimo_movimiento)}.
                                </li>
                              )}
                            </ul>
                          )}
                        </div>
                      ) : (
                        <div className={styles.ayudaContent}>
                          <p className={styles.ayudaSubtitle}>Puede ser un ingreso que no cargaste o un gasto cargado dos veces.</p>
                          {preview.posibles_duplicados.length > 0 && (
                            <ul className={styles.ayudaList}>
                              {preview.posibles_duplicados.map((dup, i) => (
                                <li key={i} className={styles.ayudaItem}>
                                  {dup.cantidad} gastos de {formatMonto(dup.monto, billetera.moneda)} el {formatDiaMes(dup.fecha)}:{' '}
                                  {dup.descripciones.join(' y ')}.
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                  <p className={styles.footerHelpText}>
                    El ajuste corrige el saldo, pero no cuenta como gasto ni como ingreso.
                  </p>
                </>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className={styles.modalFooter}>
          {step === 1 && (
            <>
              <button
                type="button"
                className={styles.cancelBtn}
                onClick={onClose}
                disabled={isLoadingPreview}
              >
                Cancelar
              </button>
              <button
                type="submit"
                form="actualizar-saldo-form"
                className={styles.submitBtn}
                disabled={!isMontoValid || isLoadingPreview}
              >
                {isLoadingPreview ? (
                  <>
                    <LunarLoader size={16} />
                    <span>Revisando...</span>
                  </>
                ) : (
                  <>
                    <Check size={16} strokeWidth={2.5} />
                    <span>Revisar</span>
                  </>
                )}
              </button>
            </>
          )}

          {step === 2 && preview && (
            <div className={styles.footerStep2Container}>
              {preview.diferencia === 0 ? (
                <div className={styles.footerRow}>
                  <button
                    type="button"
                    className={styles.cancelBtn}
                    onClick={() => setStep(1)}
                    disabled={isSubmitting}
                  >
                    <ArrowLeft size={16} />
                    <span>Volver</span>
                  </button>
                  <button
                    type="button"
                    className={styles.submitBtn}
                    onClick={handleAjustarSaldo}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <LunarLoader size={16} />
                        <span>Guardando...</span>
                      </>
                    ) : (
                      <>
                        <Check size={16} strokeWidth={2.5} />
                        <span>Listo</span>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <>
                  <div className={styles.footerRow}>
                    {preview.es_grande ? (
                      <>
                        <button
                          type="button"
                          className={styles.cancelBtn}
                          onClick={handleAjustarSaldo}
                          disabled={isSubmitting}
                        >
                          {isSubmitting ? <LunarLoader size={16} /> : 'Ajustar el saldo'}
                        </button>
                        <button
                          type="button"
                          className={styles.submitBtn}
                          onClick={handleCargarMovimientoClick}
                        >
                          <span>{preview.diferencia < 0 ? 'Cargar lo que falta' : 'Cargar un ingreso'}</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className={styles.cancelBtn}
                          onClick={handleCargarMovimientoClick}
                        >
                          <span>{preview.diferencia < 0 ? 'Cargar lo que falta' : 'Cargar un ingreso'}</span>
                        </button>
                        <button
                          type="button"
                          className={styles.submitBtn}
                          onClick={handleAjustarSaldo}
                          disabled={isSubmitting}
                        >
                          {isSubmitting ? (
                            <>
                              <LunarLoader size={16} />
                              <span>Ajustando...</span>
                            </>
                          ) : (
                            <>
                              <Check size={16} strokeWidth={2.5} />
                              <span>Ajustar el saldo</span>
                            </>
                          )}
                        </button>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}
