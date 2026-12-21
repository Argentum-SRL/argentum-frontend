import React, { useState, useMemo, useEffect, useRef, useId } from 'react'
import { esPunteroFino } from '@/utils/foco'
import { CreditCard, CheckCircle2, Edit3, AlertTriangle, Info, Check, DollarSign, ArrowRightLeft, ChevronLeft, ArrowRight } from '@/components/ui/icons'
import type { TarjetaCredito, Billetera, PagarTarjetaPayload, Categoria, ResultadoPagoTarjeta } from '@/types'
import Modal from '@/components/ui/Modal/Modal'
import MontoInput from '@/components/ui/MontoInput/MontoInput'
import CategoriaSelector from '@/components/ui/CategoriaSelector/CategoriaSelector'
import categoriaService from '@/services/categoria.service'
import { formatMonto, formatMontoCorto } from '@/utils/format'
import { MontoFit } from '@/components/ui/MontoFit/MontoFit'
import { sortBilleteras } from '@/lib/utils/billeteras.utils'
import { mitadRedondeada, excedente } from '@/utils/ayudasEscritura'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import { useSimularPesificacion } from '@/hooks/useSimularPesificacion'
import SegmentedControl from '@/components/ui/SegmentedControl'
import BilleteraCard from '@/components/billeteras/BilleteraCard'
import SelectableSurface from '@/components/ui/SelectableSurface'
import { TextoConAyuda, Button, IconButton, ModalFooter } from '@/components/ui'
import { AYUDAS } from '@/data/ayudas'
import styles from './PagarResumenModal.module.css'
import { cuentasPara, nombreCuenta } from '@/lib/utils/cuentas.utils'

export interface PagarResumenModalProps {
  isOpen: boolean
  onClose: () => void
  tarjeta: TarjetaCredito
  monedaAPagar?: 'ARS' | 'USD'
  billeteras?: Billetera[]
  totalAPagar: number
  cuotasPeriodo: number
  deudaVencidaAnterior: number
  saldoArrastrado: number
  pagoMinimoEstimado: number
  pagoMinimoAclaracion?: string
  cotizacionOficialPropuesta?: number | null
  porcentajePercepcion?: number | null
  onConfirm: (payload: PagarTarjetaPayload) => Promise<ResultadoPagoTarjeta | void>
  isPaying: boolean
  fechaResumen?: string
  initialTipoPago?: 'total' | 'otro'
  initialMonto?: number | null
}

export const PagarResumenModal: React.FC<PagarResumenModalProps> = ({
  isOpen,
  onClose,
  tarjeta,
  monedaAPagar = 'ARS',
  billeteras = [],
  totalAPagar,
  cuotasPeriodo,
  deudaVencidaAnterior,
  saldoArrastrado,
  pagoMinimoEstimado,
  pagoMinimoAclaracion,
  cotizacionOficialPropuesta,
  porcentajePercepcion = 30,
  onConfirm,
  isPaying,
  fechaResumen,
  initialTipoPago,
  initialMonto,
}) => {
  const [tipoPago, setTipoPago] = useState<'total' | 'otro'>('total')
  const [montoCustom, setMontoCustom] = useState<number | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const modalBodyRef = useRef<HTMLDivElement>(null)
  const uid = useId()
  const walletGroupLabelId = `${uid}-wallet-group`
  const radioCargosId = `${uid}-diff-cargos`
  const radioInteresesId = `${uid}-diff-intereses`
  const radioComprasId = `${uid}-diff-compras`
  const cotizacionInputId = `${uid}-cotizacion`
  const montoPesosInputId = `${uid}-monto-pesos`
  const montoPercepcionInputId = `${uid}-monto-percepcion`

  // Diferencia / Excedente opciones
  const [diferenciaTipo, setDiferenciaTipo] = useState<'cargos_banco' | 'intereses' | 'compras_no_cargadas'>('cargos_banco')
  const [diferenciaCategoriaId, setDiferenciaCategoriaId] = useState<string | null>(null)
  const [diferenciaSubcategoriaId, setDiferenciaSubcategoriaId] = useState<string | null>(null)
  const [categorias, setCategorias] = useState<Categoria[]>([])

  // Multimoneda USD options
  const [step, setStep] = useState<1 | 2>(1)
  const carouselRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const [modoUSD, setModoUSD] = useState<'dolares' | 'pesificar'>('dolares')
  const [billeteraUSDId, setBilleteraUSDId] = useState<string>('')
  const [billeteraARSId, setBilleteraARSId] = useState<string>('')

  // Pesificación custom inputs
  const [cotizacionCustom, setCotizacionCustom] = useState<string | null>(null)
  const [montoPesosCustom, setMontoPesosCustom] = useState<string>('')
  const [montoPercepcionCustom, setMontoPercepcionCustom] = useState<string>('')

  useEffect(() => {
    if (isOpen) {
      categoriaService.getCategorias().then(setCategorias).catch(() => { })
    }
  }, [isOpen])

  const billeterasUSD: Billetera[] = useMemo(() => {
    return sortBilleteras(
      cuentasPara(billeteras || [], 'pago_tarjeta').filter(
        (b: Billetera) => b.moneda === 'USD' && b.estado === 'activa'
      ),
      'USD'
    )
  }, [billeteras])

  const billeterasARS: Billetera[] = useMemo(() => {
    return sortBilleteras(
      cuentasPara(billeteras || [], 'pago_tarjeta').filter(
        (b: Billetera) => b.moneda === 'ARS' && b.estado === 'activa'
      ),
      'ARS'
    )
  }, [billeteras])

  const [prevIsOpen, setPrevIsOpen] = useState(isOpen)
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen)
    if (isOpen) {
      setStep(1)
      setTipoPago(initialTipoPago ?? 'total')
      setMontoCustom(initialMonto !== undefined ? initialMonto : null)
      setDiferenciaTipo('cargos_banco')
      setDiferenciaCategoriaId(null)
      setDiferenciaSubcategoriaId(null)
      const defaultUSD = billeterasUSD[0]?.id || ''
      setBilleteraUSDId(defaultUSD)
      const defaultARS = billeterasARS.find(b => b.id === tarjeta.billetera_id)?.id || billeterasARS[0]?.id || ''
      setBilleteraARSId(defaultARS)
      if (billeterasUSD.length === 0 && monedaAPagar === 'USD') {
        setModoUSD('pesificar')
      } else {
        setModoUSD('dolares')
      }
      setCotizacionCustom(null)
      setMontoPesosCustom('')
      setMontoPercepcionCustom('')
      setFieldErrors({})
    }
  }

  // Scroll automático centrado en la billetera seleccionada en el carrusel
  useEffect(() => {
    if (!isOpen || (monedaAPagar === 'USD' && step !== 1)) return
    const activeId = modoUSD === 'dolares' ? billeteraUSDId : billeteraARSId
    if (!activeId) return

    const card = cardRefs.current.get(activeId)
    if (card) {
      const scroller = card.closest('[data-modal-carousel]') as HTMLElement | null
      if (scroller) {
        const cardLeft = card.offsetLeft
        const cardWidth = card.offsetWidth
        const scrollerWidth = scroller.offsetWidth
        const targetScroll = cardLeft - (scrollerWidth / 2) + (cardWidth / 2)
        scroller.scrollTo({ left: Math.max(0, targetScroll), behavior: 'smooth' })
      }
    }
  }, [isOpen, billeteraUSDId, billeteraARSId, modoUSD, step, monedaAPagar])

  const handleModoUSDChange = (val: 'dolares' | 'pesificar') => {
    setModoUSD(val)
    if (val === 'dolares' && !billeteraUSDId && billeterasUSD.length > 0) {
      setBilleteraUSDId(billeterasUSD[0].id)
    } else if (val === 'pesificar' && !billeteraARSId && billeterasARS.length > 0) {
      setBilleteraARSId(billeterasARS.find(b => b.id === tarjeta.billetera_id)?.id || billeterasARS[0].id)
    }
  }

  const cotizacionEfectiva = cotizacionCustom ?? (cotizacionOficialPropuesta ? String(cotizacionOficialPropuesta) : '')

  const numMonto = tipoPago === 'total'
    ? totalAPagar
    : (montoCustom ?? 0)

  const isPesificacion = monedaAPagar === 'USD' && modoUSD === 'pesificar'
  const isExcedente = tipoPago === 'otro' && (montoCustom ?? 0) > totalAPagar
  const diferencia = isExcedente ? excedente(montoCustom ?? 0, totalAPagar) : 0

  const isMenorQueTotal = !isExcedente && tipoPago === 'otro' && numMonto < totalAPagar && numMonto > 0
  const isMenorQueMinimo = !isExcedente && tipoPago === 'otro' && pagoMinimoEstimado > 0 && numMonto < pagoMinimoEstimado && numMonto > 0

  const isValidMonto = isPesificacion
    ? (numMonto > 0 && numMonto <= totalAPagar)
    : (numMonto > 0)

  const isExcedenteValid = !isExcedente || diferenciaTipo === 'cargos_banco' || diferenciaTipo === 'intereses' || (diferenciaTipo === 'compras_no_cargadas' && Boolean(diferenciaCategoriaId))

  // Simulación de Pesificación con el backend
  const cotizacionNum = parseFloat(cotizacionEfectiva) || 0
  const percPercent = porcentajePercepcion ?? 30
  const montoPesosCustomNum = montoPesosCustom !== '' ? parseFloat(montoPesosCustom) : undefined
  const montoPercepcionCustomNum = montoPercepcionCustom !== '' ? parseFloat(montoPercepcionCustom) : undefined

  const {
    simulacion: pesificacionSim,
    cargando: cargandoPesificacion,
    error: errorPesificacion,
  } = useSimularPesificacion({
    tarjetaId: tarjeta?.id,
    fechaResumen,
    montoUsd: isPesificacion ? numMonto : null,
    cotizacion: cotizacionNum > 0 ? cotizacionNum : undefined,
    montoPesos: montoPesosCustomNum,
    montoPercepcion: montoPercepcionCustomNum,
    enabled: isPesificacion && numMonto > 0,
  })

  const isPesificacionValid = monedaAPagar === 'USD' && modoUSD === 'pesificar'
    ? (cotizacionNum > 0 && billeteraARSId !== '' && Boolean(pesificacionSim) && !errorPesificacion)
    : true

  const isDolaresDirectoValid = monedaAPagar === 'USD' && modoUSD === 'dolares'
    ? (billeteraUSDId !== '')
    : true

  const isFormValid = isValidMonto && isPesificacionValid && isDolaresDirectoValid && isExcedenteValid

  const handleSelectTipo = (tipo: 'total' | 'otro') => {
    setTipoPago(tipo)
    if (tipo === 'otro' && (montoCustom === null || montoCustom === 0)) {
      setMontoCustom(totalAPagar)
    }
  }

  const handleQuickChip = (valor: number) => {
    setMontoCustom(valor)
  }

  const handleConfirm = async () => {
    if (isPaying) return
    if (!isFormValid) return
    setFieldErrors({})
    const montoFinal = tipoPago === 'total' ? undefined : numMonto

    const diferenciaPayload = isExcedente ? {
      diferencia_tipo: diferenciaTipo,
      ...(diferenciaTipo === 'compras_no_cargadas' ? {
        diferencia_categoria_id: diferenciaCategoriaId || undefined,
        diferencia_subcategoria_id: diferenciaSubcategoriaId || undefined,
      } : {})
    } : {}

    try {
      if (monedaAPagar === 'ARS') {
        await onConfirm({
          moneda: 'ARS',
          monto: montoFinal,
          fecha_resumen: fechaResumen,
          ...diferenciaPayload,
        })
      } else {
        if (modoUSD === 'dolares') {
          await onConfirm({
            moneda: 'USD',
            pesificar: false,
            billetera_id: billeteraUSDId,
            monto: montoFinal,
            fecha_resumen: fechaResumen,
            ...diferenciaPayload,
          })
        } else {
          await onConfirm({
            moneda: 'USD',
            pesificar: true,
            billetera_id: billeteraARSId,
            monto: montoFinal,
            fecha_resumen: fechaResumen,
            cotizacion_personalizada: cotizacionNum > 0 ? cotizacionNum : undefined,
            monto_pesos_personalizado: montoPesosCustom !== '' ? parseFloat(montoPesosCustom) : undefined,
            monto_percepcion_personalizado: montoPercepcionCustom !== '' ? parseFloat(montoPercepcionCustom) : undefined
          })
        }
      }
    } catch (err) {
      const porCampo = erroresPorCampo(err)
      if (Object.keys(porCampo).length > 0) {
        setFieldErrors(porCampo)
        enfocarPrimerError(modalBodyRef.current, Object.keys(porCampo))
        return
      }
      throw err
    }
  }

  const hasPriorDebt = deudaVencidaAnterior > 0
  const hasRefinanced = saldoArrastrado > 0
  const hasBreakdown = hasPriorDebt || hasRefinanced

  const footerContent =
    monedaAPagar === 'USD' && step === 1 ? (
      <ModalFooter
        secondary={
          <Button
            type="button"
            variant="secondary"
            fullWidth
            onClick={onClose}
            disabled={isPaying}
          >
            Cancelar
          </Button>
        }
        primary={
          <Button
            type="button"
            variant="primary"
            fullWidth
            rightIcon={<ArrowRight size={16} strokeWidth={2.5} />}
            onClick={() => setStep(2)}
            disabled={modoUSD === 'dolares' ? !billeteraUSDId : !billeteraARSId}
          >
            Continuar
          </Button>
        }
      />
    ) : (
      <ModalFooter
        secondary={
          <Button
            type="button"
            variant="secondary"
            fullWidth
            onClick={monedaAPagar === 'USD' ? () => setStep(1) : onClose}
            disabled={isPaying}
          >
            {monedaAPagar === 'USD' ? 'Volver' : 'Cancelar'}
          </Button>
        }
        primary={
          <Button
            type="button"
            variant="primary"
            fullWidth
            leftIcon={<Check size={16} strokeWidth={2.5} />}
            onClick={handleConfirm}
            loading={isPaying}
            disabled={!isFormValid}
          >
            {monedaAPagar === 'USD' && modoUSD === 'pesificar'
              ? 'Confirmar'
              : 'Confirmar pago'}
          </Button>
        }
      />
    )

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      closeOnOverlayClick={!isPaying}
      closeOnEscape={!isPaying}
      className={styles.modalPagarResumen}
      noPadding
      showHeader={false}
      autoHeight
      stepDots={monedaAPagar === 'USD' ? { total: 2, current: step - 1 } : undefined}
      footer={footerContent}
    >
      <div
        className={styles.modalContainer}
        data-modal-frame
        style={{
          flex: '1 1 auto',
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div className={styles.modalHeader}>
          <div className={styles.headerLeftRow}>
            {monedaAPagar === 'USD' && step === 2 && (
              <IconButton
                variant="subtle"
                size="md"
                onClick={() => setStep(1)}
                title="Volver"
                aria-label="Volver al paso anterior"
                disabled={isPaying}
              >
                <ChevronLeft size={18} strokeWidth={2.2} aria-hidden="true" />
              </IconButton>
            )}
            <div className={styles.headerLeft}>
              <h2 className={styles.headerTitle}>
                <TextoConAyuda
                  texto="Pagar Resumen"
                  ayuda={AYUDAS.pagarResumen}
                />
              </h2>
              <div className={styles.headerSubtitleRow}>
                <span className={styles.tarjetaBadge}>
                  <CreditCard size={12} />
                  <span>{tarjeta.nombre}</span>
                </span>
                <span className={styles.monedaBadge}>
                  {monedaAPagar === 'USD' ? 'Dólares' : 'Pesos'}
                </span>
              </div>
            </div>
          </div>
          <IconButton
            variant="close"
            size="md"
            onClick={onClose}
            disabled={isPaying}
            title="Cerrar"
            aria-label="Cerrar modal"
          />
        </div>

        {/* Body */}
        <div
          ref={modalBodyRef}
          className={styles.modalBody}
          style={{
            flex: '1 1 auto',
            minHeight: 0,
            overflowY: 'auto',
            overflowX: 'hidden',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          {/* ═══════════ ETAPA 1 (USD): Modo de pago y Billetera a debitar ═══════════ */}
          {monedaAPagar === 'USD' && step === 1 && (
            <div className={styles.stepContainer} data-modal-stack>
              {/* Selector de Modo: Dólares vs Pesificar */}
              <div data-modal-block>
                <SegmentedControl<'dolares' | 'pesificar'>
                  options={[
                    {
                      value: 'dolares',
                      label: 'Pagar en dólares',
                      icon: <DollarSign size={15} strokeWidth={2.2} />,
                    },
                    {
                      value: 'pesificar',
                      label: 'Pesificar',
                      icon: <ArrowRightLeft size={15} strokeWidth={2} />,
                    },
                  ]}
                  value={modoUSD}
                  onChange={handleModoUSDChange}
                  fullWidth
                  size="lg"
                  ariaLabel="Modo de pago en dólares"
                />

                {/* Alerta si elige pagar en USD pero no tiene billetera USD */}
                {modoUSD === 'dolares' && billeterasUSD.length === 0 && (
                  <div className={styles.walletMissingAlert}>
                    <div className={styles.alertHeaderRow}>
                      <AlertTriangle size={16} />
                      <span>No tenés una cuenta en dólares activa</span>
                    </div>
                    <p className={styles.alertDesc}>
                      Podés pesificar tus consumos en dólares para pagarlos en pesos desde tu cuenta bancaria habitual con cotización oficial y percepciones.
                    </p>
                    <Button
                      variant="primary"
                      size="sm"
                      className={styles.pesificarSwitchAlign}
                      onClick={() => handleModoUSDChange('pesificar')}
                    >
                      Cambiar a pesificar
                    </Button>
                  </div>
                )}
              </div>

              {/* Carrusel de Billeteras */}
              <div data-modal-block>
                <div className={styles.formField} data-modal-field role="group" aria-labelledby={walletGroupLabelId}>
                  <span id={walletGroupLabelId} className={styles.fieldLabel}>
                    ¿De qué cuenta sale el dinero?
                  </span>

                  {modoUSD === 'dolares' ? (
                    billeterasUSD.length === 0 ? (
                      <p className={styles.noWalletsText}>No tenés cuentas en dólares disponibles.</p>
                    ) : (
                      <div data-modal-carousel>
                        <div data-modal-carousel-track ref={carouselRef}>
                          {billeterasUSD.map(b => (
                            <SelectableSurface
                              key={b.id}
                              selected={billeteraUSDId === b.id}
                              context="modal"
                              onClick={() => setBilleteraUSDId(b.id)}
                              ref={(el) => {
                                if (el) cardRefs.current.set(b.id, el as HTMLDivElement)
                                else cardRefs.current.delete(b.id)
                              }}
                              title={`Seleccionar ${nombreCuenta(b)}`}
                              aria-label={`Seleccionar ${nombreCuenta(b)}`}
                            >
                              <BilleteraCard
                                billetera={b}
                                variant="select"
                              />
                            </SelectableSurface>
                          ))}
                        </div>
                      </div>
                    )
                  ) : (
                    billeterasARS.length === 0 ? (
                      <p className={styles.noWalletsText}>No tenés cuentas en pesos disponibles.</p>
                    ) : (
                      <div data-modal-carousel>
                        <div data-modal-carousel-track ref={carouselRef}>
                          {billeterasARS.map(b => (
                            <SelectableSurface
                              key={b.id}
                              selected={billeteraARSId === b.id}
                              context="modal"
                              onClick={() => setBilleteraARSId(b.id)}
                              ref={(el) => {
                                if (el) cardRefs.current.set(b.id, el as HTMLDivElement)
                                else cardRefs.current.delete(b.id)
                              }}
                              title={`Seleccionar ${nombreCuenta(b)}`}
                              aria-label={`Seleccionar ${nombreCuenta(b)}`}
                            >
                              <BilleteraCard
                                billetera={b}
                                variant="select"
                              />
                            </SelectableSurface>
                          ))}
                        </div>
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ═══════════ ETAPA 2 (o ARS): Monto, Desglose, Pesificación y Confirmación ═══════════ */}
          {(monedaAPagar !== 'USD' || step === 2) && (
            <div className={styles.stepContainer} data-modal-stack>
              <div data-modal-block>
                {/* Segmented Control: Pagar Total vs Otro Monto */}
                <SegmentedControl<'total' | 'otro'>
                  options={[
                    {
                      value: 'total',
                      label: 'Pagar el total',
                      icon: <CheckCircle2 size={15} strokeWidth={2.2} />,
                    },
                    {
                      value: 'otro',
                      label: 'Otro monto',
                      icon: <Edit3 size={15} strokeWidth={2} />,
                    },
                  ]}
                  value={tipoPago}
                  onChange={handleSelectTipo}
                  fullWidth
                  size="lg"
                  ariaLabel="Tipo de pago"
                />

                {/* Hero Monto Card / MontoInput */}
                {tipoPago === 'total' ? (
                  <div className={styles.montoHeroCard}>
                    <span className={styles.montoHeroLabel}>Total a liquidar</span>
                    <div className={styles.montoHeroAmountDisplay}>
                      <MontoFit
                        completo={formatMonto(totalAPagar, monedaAPagar)}
                        corto={formatMontoCorto(totalAPagar, monedaAPagar)}
                      />
                    </div>
                  </div>
                ) : (
                  <div className={styles.montoCustomSection}>
                    <MontoInput
                      name="monto"
                      label="Monto a abonar"
                      value={montoCustom}
                      onChange={(val) => {
                        setMontoCustom(val)
                        if (fieldErrors.monto) setFieldErrors((prev) => ({ ...prev, monto: '' }))
                      }}
                      moneda={monedaAPagar}
                      hideCurrency
                      allowDecimals
                      placeholder={isPesificacion ? `Hasta ${formatMonto(totalAPagar, monedaAPagar)}` : undefined}
                      max={isPesificacion ? totalAPagar : undefined}
                      autoFocus={esPunteroFino()}
                      disabled={isPaying}
                      error={fieldErrors.monto}
                    />

                    {/* Quick chips si elige otro monto y no supera el total */}
                    {totalAPagar > 0 && !isExcedente && (
                      <div className={styles.quickChipsRow}>
                        {pagoMinimoEstimado > 0 && pagoMinimoEstimado < totalAPagar && (
                          <button
                            type="button"
                            className={`${styles.quickChip} ${numMonto === pagoMinimoEstimado ? styles.quickChipActive : ''}`}
                            onClick={() => handleQuickChip(pagoMinimoEstimado)}
                          >
                            Mínimo ({formatMonto(pagoMinimoEstimado, monedaAPagar)})
                          </button>
                        )}
                        <button
                          type="button"
                          className={`${styles.quickChip} ${numMonto === mitadRedondeada(totalAPagar) ? styles.quickChipActive : ''}`}
                          onClick={() => handleQuickChip(mitadRedondeada(totalAPagar))}
                        >
                          50% ({formatMonto(mitadRedondeada(totalAPagar), monedaAPagar)})
                        </button>
                      </div>
                    )}

                    {/* Bloque de excedente cuando montoCustom > totalAPagar */}
                    {isExcedente && (
                      <div className={styles.excedenteCard}>
                        <fieldset className={styles.excedenteFieldset}>
                          <legend className={styles.excedenteLegend}>
                            Pagás {formatMonto(diferencia, monedaAPagar)} más que el total que calcula Argentum.
                          </legend>

                          <div className={styles.excedenteOpciones}>
                            <label
                              htmlFor={radioCargosId}
                              className={`${styles.excedenteOpcion} ${diferenciaTipo === 'cargos_banco' ? styles.excedenteOpcionActiva : ''}`}
                            >
                              <div className={styles.excedenteRadioRow}>
                                <input
                                  id={radioCargosId}
                                  type="radio"
                                  name="diferencia_tipo"
                                  checked={diferenciaTipo === 'cargos_banco'}
                                  onChange={() => setDiferenciaTipo('cargos_banco')}
                                  className={styles.excedenteRadio}
                                />
                                <div className={styles.excedenteTextos}>
                                  <span className={styles.excedenteOpcionLabel}>
                                    Cargos del banco (comisiones e impuestos)
                                  </span>
                                  <span className={styles.excedenteOpcionSublabel}>
                                    Se anota como gasto en Banco &gt; Impuestos.
                                  </span>
                                </div>
                              </div>
                            </label>

                            <label
                              htmlFor={radioInteresesId}
                              className={`${styles.excedenteOpcion} ${diferenciaTipo === 'intereses' ? styles.excedenteOpcionActiva : ''}`}
                            >
                              <div className={styles.excedenteRadioRow}>
                                <input
                                  id={radioInteresesId}
                                  type="radio"
                                  name="diferencia_tipo"
                                  checked={diferenciaTipo === 'intereses'}
                                  onChange={() => setDiferenciaTipo('intereses')}
                                  className={styles.excedenteRadio}
                                />
                                <div className={styles.excedenteTextos}>
                                  <span className={styles.excedenteOpcionLabel}>
                                    Intereses por no pagar el total
                                  </span>
                                  <span className={styles.excedenteOpcionSublabel}>
                                    Se anota como gasto en Banco &gt; Intereses.
                                  </span>
                                </div>
                              </div>
                            </label>

                            <div
                              className={`${styles.excedenteOpcion} ${diferenciaTipo === 'compras_no_cargadas' ? styles.excedenteOpcionActiva : ''}`}
                            >
                              <label htmlFor={radioComprasId} className={styles.excedenteRadioRow}>
                                <input
                                  id={radioComprasId}
                                  type="radio"
                                  name="diferencia_tipo"
                                  checked={diferenciaTipo === 'compras_no_cargadas'}
                                  onChange={() => setDiferenciaTipo('compras_no_cargadas')}
                                  className={styles.excedenteRadio}
                                />
                                <div className={styles.excedenteTextos}>
                                  <span className={styles.excedenteOpcionLabel}>
                                    Compras que no cargué
                                  </span>
                                </div>
                              </label>

                              {diferenciaTipo === 'compras_no_cargadas' && (
                                <div className={styles.excedenteCategoriaSelectorWrap}>
                                  <CategoriaSelector
                                    categorias={categorias}
                                    categoriaId={diferenciaCategoriaId || ''}
                                    subcategoriaId={diferenciaSubcategoriaId || ''}
                                    tipo="egreso"
                                    onSelectCategoria={(id) => {
                                      setDiferenciaCategoriaId(id)
                                      setDiferenciaSubcategoriaId(null)
                                    }}
                                    onSelectSubcategoria={(id) => {
                                      setDiferenciaSubcategoriaId(id)
                                    }}
                                  />
                                </div>
                              )}
                            </div>
                          </div>
                        </fieldset>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Desglose: solo si hay conceptos adicionales (deuda anterior o saldo financiado) */}
              {hasBreakdown && (
                <div className={styles.breakdownCard} data-modal-block>
                  <span className={styles.breakdownTitle}>
                    Desglose del resumen
                  </span>

                  <div className={styles.breakdownRow}>
                    <span>Cuotas del período</span>
                    <span className={styles.breakdownVal}>{formatMonto(cuotasPeriodo, monedaAPagar)}</span>
                  </div>

                  {hasPriorDebt && (
                    <div className={styles.breakdownRow}>
                      <span>Deuda vencida anterior</span>
                      <span className={styles.debtValue}>+{formatMonto(deudaVencidaAnterior, monedaAPagar)}</span>
                    </div>
                  )}

                  {hasRefinanced && (
                    <div className={styles.breakdownRow}>
                      <span>Saldo financiado anterior</span>
                      <span className={styles.debtValue}>+{formatMonto(saldoArrastrado, monedaAPagar)}</span>
                    </div>
                  )}

                  <div className={styles.breakdownDivider} />

                  <div className={styles.breakdownTotalRow}>
                    <span>Total del resumen</span>
                    <MontoFit
                      className={styles.breakdownTotalVal}
                      completo={formatMonto(totalAPagar, monedaAPagar)}
                      corto={formatMontoCorto(totalAPagar, monedaAPagar)}
                    />
                  </div>
                </div>
              )}

              {/* Tarjeta especial de Pesificación con campos editables */}
              {monedaAPagar === 'USD' && modoUSD === 'pesificar' && (
                <div className={styles.pesificacionCard} data-modal-block>
                  <div className={styles.pesificacionHeader}>
                    <span className={styles.pesificacionTitle}>
                      Conversión oficial y percepción
                    </span>
                  </div>

                  {(!cotizacionOficialPropuesta && !cotizacionCustom) && (
                    <div className={styles.cotizacionAlert}>
                      <AlertTriangle size={15} />
                      <span>Ingresá el dólar oficial vendedor del día del pago.</span>
                    </div>
                  )}

                  <div className={styles.pesificacionRow}>
                    <span>Monto en dólares</span>
                    <span className={styles.pesificacionVal}>{formatMonto(numMonto, 'USD')}</span>
                  </div>

                  <div className={styles.pesificacionRow}>
                    <label htmlFor={cotizacionInputId} className={styles.pesificacionLabelWithHelp}>
                      Cotización oficial aplicada
                      <span title="Dólar oficial vendedor del día del pago (o del vencimiento, si pagás después)" className={styles.helpIcon}>
                        <Info size={13} aria-hidden="true" />
                      </span>
                    </label>
                    <div className={styles.inlineMontoWrapper}>
                      <MontoInput
                        id={cotizacionInputId}
                        name="cotizacion_personalizada"
                        moneda="ARS"
                        compact
                        variant="outlined"
                        hideCurrency
                        allowDecimals
                        enterKeyHint="next"
                        placeholder="1.050,00"
                        value={cotizacionNum > 0 ? cotizacionNum : null}
                        onChange={(val) => {
                          setCotizacionCustom(val !== null ? String(val) : '')
                          if (fieldErrors.cotizacion_personalizada) {
                            setFieldErrors((prev) => ({ ...prev, cotizacion_personalizada: '' }))
                          }
                        }}
                        error={fieldErrors.cotizacion_personalizada}
                      />
                    </div>
                  </div>

                  <div className={styles.pesificacionRow}>
                    <label htmlFor={montoPesosInputId}>Monto convertido</label>
                    <div className={styles.inlineMontoWrapper}>
                      <MontoInput
                        id={montoPesosInputId}
                        name="monto_pesos_personalizado"
                        moneda="ARS"
                        compact
                        variant="outlined"
                        allowDecimals
                        value={montoPesosCustom !== '' ? Number(montoPesosCustom) : (pesificacionSim?.monto_convertido_ars ?? null)}
                        onChange={(val) => {
                          setMontoPesosCustom(val !== null ? String(val) : '')
                          if (fieldErrors.monto_pesos_personalizado) {
                            setFieldErrors((prev) => ({ ...prev, monto_pesos_personalizado: '' }))
                          }
                        }}
                        placeholder={pesificacionSim?.monto_convertido_ars != null ? String(pesificacionSim.monto_convertido_ars) : '0'}
                        error={fieldErrors.monto_pesos_personalizado}
                      />
                    </div>
                  </div>

                  <div className={styles.pesificacionRow}>
                    <label htmlFor={montoPercepcionInputId}>Percepción impositiva ({percPercent}%)</label>
                    <div className={styles.inlineMontoWrapper}>
                      <MontoInput
                        id={montoPercepcionInputId}
                        name="monto_percepcion_personalizado"
                        moneda="ARS"
                        compact
                        variant="outlined"
                        allowDecimals
                        value={montoPercepcionCustom !== '' ? Number(montoPercepcionCustom) : (pesificacionSim?.monto_percepcion_ars ?? null)}
                        onChange={(val) => {
                          setMontoPercepcionCustom(val !== null ? String(val) : '')
                          if (fieldErrors.monto_percepcion_personalizado) {
                            setFieldErrors((prev) => ({ ...prev, monto_percepcion_personalizado: '' }))
                          }
                        }}
                        placeholder={pesificacionSim?.monto_percepcion_ars != null ? String(pesificacionSim.monto_percepcion_ars) : '0'}
                        error={fieldErrors.monto_percepcion_personalizado}
                      />
                    </div>
                  </div>

                  <div className={styles.breakdownDivider} />

                  <div className={styles.pesificacionTotalRow}>
                    <span className={styles.pesificacionTotalLabel}>Total final a debitar</span>
                    {cargandoPesificacion ? (
                      <span className={styles.pesificacionTotalVal}>Calculando…</span>
                    ) : errorPesificacion ? (
                      <span className={styles.pesificacionTotalVal}>No se pudo calcular</span>
                    ) : pesificacionSim?.total_estimado_ars != null ? (
                      <MontoFit
                        className={styles.pesificacionTotalVal}
                        completo={formatMonto(pesificacionSim.total_estimado_ars, 'ARS')}
                        corto={formatMontoCorto(pesificacionSim.total_estimado_ars, 'ARS')}
                      />
                    ) : (
                      <span className={styles.pesificacionTotalVal}>Calculando…</span>
                    )}
                  </div>
                </div>
              )}

              {/* Bloque de pago mínimo y advertencias */}
              {(pagoMinimoEstimado > 0 || isMenorQueTotal || isMenorQueMinimo) && (
                <div data-modal-block>
                  {/* Box de Pago Mínimo Estimado */}
                  {pagoMinimoEstimado > 0 && !isExcedente && (
                    <div className={styles.minimoBox} title={pagoMinimoAclaracion || 'Monto de referencia orientativo bancario'}>
                      <div className={styles.minimoTop}>
                        <div className={styles.minimoLabelGroup}>
                          <span>Pago mínimo</span>
                          <span className={styles.minimoBadge}>Estimado</span>
                        </div>
                        <span className={styles.minimoVal}>{formatMonto(pagoMinimoEstimado, monedaAPagar)}</span>
                      </div>
                    </div>
                  )}

                  {/* Advertencia si monto < total */}
                  {isMenorQueTotal && (
                    <div className={styles.alertWarning}>
                      <Info size={16} className={styles.alertIcon} />
                      <span>
                        El saldo restante quedará como saldo financiado y pasará al próximo resumen generando intereses bancarios.
                      </span>
                    </div>
                  )}

                  {/* Advertencia si monto < mínimo estimado */}
                  {isMenorQueMinimo && (
                    <div className={styles.alertDanger}>
                      <AlertTriangle size={16} className={styles.alertIcon} />
                      <span>
                        El monto es menor al pago mínimo estimado. Esto podría generar intereses punitorios en tu cuenta.
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}

export default PagarResumenModal
