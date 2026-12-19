import React, { useState, useMemo, useEffect, useRef, useCallback, useId } from 'react'
import { esPunteroFino } from '@/utils/foco'
import { triggerHapticConfirm } from '@/utils/haptics'
import {
  ArrowRightLeft,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronLeft,
  AlertCircle,
} from '@/components/ui/icons'
import Modal from '@/components/ui/Modal/Modal'
import MontoInput from '@/components/ui/MontoInput/MontoInput'
import { DateInput, Button, IconButton, ModalFooter, StepTransition, type StepTransitionDirection } from '@/components/ui'
import SelectableSurface from '@/components/ui/SelectableSurface'
import BilleteraCard from '@/components/billeteras/BilleteraCard'
import type { Billetera, CotizacionDolar, CotizacionesDolarResponse } from '@/types'
import transferenciaService from '@/services/transferencia.service'
import { nuevaClaveOperacion } from '@/services/api'
import { getCotizaciones } from '@/services/onboarding.service'
import { formatMonto } from '@/utils/format'
import { sortBilleteras } from '@/lib/utils/billeteras.utils'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import { useBorrador } from '@/hooks/useBorrador'
import modalStyles from '@/components/ui/Modal/Modal.module.css'
import fieldStyles from '@/components/ui/Field/Field.module.css'
import { sileo } from 'sileo'
import SegmentedControl from '@/components/ui/SegmentedControl'
import useSimularTransferencia from '@/hooks/useSimularTransferencia'
import AvisoSaldoTransferencia from './AvisoSaldoTransferencia'
import styles from './TransferenciaModal.module.css'
import { cuentasPara, nombreCuenta } from '@/lib/utils/cuentas.utils'

interface TransferenciaModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  billeteras: Billetera[]
  cotizacionOficial?: CotizacionDolar | null
}

function todayLocal(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const TransferenciaModal: React.FC<TransferenciaModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  billeteras,
  cotizacionOficial,
}) => {
  const origenLabelId = useId()
  const destinoLabelId = useId()
  const tipoCambioLabelId = useId()

  // Cuentas activas ordenadas (principal primero, agrupadas por moneda, mayor a menor saldo)
  const activeWallets = useMemo(() => {
    return sortBilleteras(billeteras.filter(b => b.estado === 'activa'))
  }, [billeteras])

  // Tipos de Operación: Solo 2 solapas principales (Detección automática)
  const [tipoOperacion, setTipoOperacion] = useState<'entre_cuentas' | 'fx'>('entre_cuentas')
  const [fxDirection, setFxDirection] = useState<'compra' | 'venta'>('compra') // compra: ARS -> USD, venta: USD -> ARS

  const handleSelectOperacion = (val: 'entre_cuentas' | 'compra' | 'venta') => {
    if (val === 'entre_cuentas') {
      setTipoOperacion('entre_cuentas')
    } else if (val === 'compra') {
      setTipoOperacion('fx')
      setFxDirection('compra')
      setMoneda('ARS')
    } else if (val === 'venta') {
      setTipoOperacion('fx')
      setFxDirection('venta')
      setMoneda('USD')
    }
  }

  // Moneda base del monto en Paso 1
  const [moneda, setMoneda] = useState<'ARS' | 'USD'>('ARS')
  const [monto, setMonto] = useState<number | null>(null)

  // Cuentas seleccionadas explícitamente por el usuario
  const [selectedOrigenId, setSelectedOrigenId] = useState<string>('')
  const [selectedDestinoId, setSelectedDestinoId] = useState<string>('')

  // Cotizaciones Dólar (Oficial, MEP, Blue, Personalizado)
  const [cotizacionesData, setCotizacionesData] = useState<CotizacionesDolarResponse['cotizaciones'] | null>(null)
  const [tipoCotizacion, setTipoCotizacion] = useState<'oficial' | 'mep' | 'blue' | 'manual'>('mep')
  const [cotizacionManual, setCotizacionManual] = useState<number | null>(null)

  // Fecha y Nota
  const [fecha, setFecha] = useState(todayLocal)
  const [notas, setNotas] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Pasos y Animación
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)
  const [stepDirection, setStepDirection] = useState<StepTransitionDirection>('forward')

  // Referencias para scroll centrado del carrusel de billeteras
  const carouselOrigenRef = useRef<HTMLDivElement>(null)
  const carouselDestinoRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const claveOperacionRef = useRef<string>('')

  // Cargar cotizaciones completas al montar/abrir y renovar clave
  useEffect(() => {
    if (!isOpen) return
    claveOperacionRef.current = nuevaClaveOperacion()
    let active = true
    getCotizaciones()
      .then(res => {
        if (active && res?.cotizaciones) {
          setCotizacionesData(res.cotizaciones)
        }
      })
      .catch(() => {
        // Silenciar error en carga secundaria de cotizaciones
      })
    return () => {
      active = false
    }
  }, [isOpen])

  // Moneda efectiva según la operación
  const effectiveMoneda = tipoOperacion === 'fx' ? (fxDirection === 'compra' ? 'ARS' : 'USD') : moneda

  // Lista de billeteras de origen según operación y moneda (Principal primera, luego mayor a menor saldo)
  const billeterasOrigenDisponibles = useMemo(() => {
    const list = tipoOperacion === 'fx'
      ? activeWallets.filter(b => b.moneda === (fxDirection === 'compra' ? 'ARS' : 'USD'))
      : activeWallets.filter(b => b.moneda === effectiveMoneda)

    return sortBilleteras(cuentasPara(list, 'pase_origen'))
  }, [activeWallets, tipoOperacion, fxDirection, effectiveMoneda])

  // Resolver ID de origen efectivo
  const billeteraOrigenId = useMemo(() => {
    if (selectedOrigenId && billeterasOrigenDisponibles.some(b => b.id === selectedOrigenId)) {
      return selectedOrigenId
    }
    const bestOrigen =
      billeterasOrigenDisponibles.find(b => b.es_principal) ||
      billeterasOrigenDisponibles[0]
    return bestOrigen?.id || ''
  }, [selectedOrigenId, billeterasOrigenDisponibles])

  // Lista de billeteras de destino según operación y origen (Principal primera, luego mayor a menor saldo)
  const billeterasDestinoDisponibles = useMemo(() => {
    const list = tipoOperacion === 'fx'
      ? activeWallets.filter(b => b.moneda === (fxDirection === 'compra' ? 'USD' : 'ARS') && b.id !== billeteraOrigenId)
      : activeWallets.filter(b => b.moneda === effectiveMoneda && b.id !== billeteraOrigenId)

    return sortBilleteras(cuentasPara(list, 'pase_destino'))
  }, [activeWallets, tipoOperacion, fxDirection, effectiveMoneda, billeteraOrigenId])

  // Resolver ID de destino efectivo
  const billeteraDestinoId = useMemo(() => {
    if (selectedDestinoId && billeterasDestinoDisponibles.some(b => b.id === selectedDestinoId)) {
      return selectedDestinoId
    }
    const bestDestino =
      billeterasDestinoDisponibles.find(b => b.es_principal) ||
      billeterasDestinoDisponibles[0]
    return bestDestino?.id || ''
  }, [selectedDestinoId, billeterasDestinoDisponibles])

  // Scroll automático centrado en la billetera seleccionada (igual a TransaccionModal)
  useEffect(() => {
    if (!isOpen) return
    const idToScroll = step === 1 ? billeteraOrigenId : (step === 2 ? billeteraDestinoId : null)
    if (!idToScroll) return

    const timer = setTimeout(() => {
      const card = cardRefs.current.get(idToScroll)
      if (card) {
        const scroller = card.closest('[data-modal-carousel]') as HTMLElement | null
        if (scroller) {
          const cardRect = card.getBoundingClientRect()
          const scrollerRect = scroller.getBoundingClientRect()
          const currentScroll = scroller.scrollLeft
          const offset = cardRect.left - scrollerRect.left + currentScroll
          const targetScrollLeft = offset - (scroller.clientWidth - cardRect.width) / 2

          scroller.scrollTo({
            left: Math.max(0, targetScrollLeft),
            behavior: 'smooth',
          })
        }
      }
    }, 100)

    return () => clearTimeout(timer)
  }, [step, billeteraOrigenId, billeteraDestinoId, isOpen])

  // Entidades activas seleccionadas
  const billeteraOrigen = useMemo(() => {
    return activeWallets.find(b => b.id === billeteraOrigenId)
  }, [activeWallets, billeteraOrigenId])

  const billeteraDestino = useMemo(() => {
    return activeWallets.find(b => b.id === billeteraDestinoId)
  }, [activeWallets, billeteraDestinoId])

  // Obtener cotización numérica para un tipo de cambio dado
  const getRateValue = useCallback((tipoRate: 'oficial' | 'mep' | 'blue' | 'manual'): number | null => {
    if (tipoRate === 'manual') return cotizacionManual
    if (cotizacionesData && cotizacionesData[tipoRate]) {
      const item = cotizacionesData[tipoRate]
      if (fxDirection === 'compra') {
        return item.venta ?? item.promedio ?? item.compra ?? null
      }
      return item.compra ?? item.promedio ?? item.venta ?? null
    }
    if (tipoRate === 'oficial' && cotizacionOficial) {
      if (fxDirection === 'compra') {
        return cotizacionOficial.venta ?? cotizacionOficial.promedio ?? cotizacionOficial.compra ?? null
      }
      return cotizacionOficial.compra ?? cotizacionOficial.promedio ?? cotizacionOficial.venta ?? null
    }
    return null
  }, [cotizacionesData, fxDirection, cotizacionOficial, cotizacionManual])

  // Cotización activa calculada
  const cotizacionActivaValor = useMemo(() => {
    if (tipoOperacion !== 'fx') return null
    if (tipoCotizacion === 'manual') {
      return cotizacionManual
    }
    return getRateValue(tipoCotizacion)
  }, [tipoOperacion, tipoCotizacion, cotizacionManual, getRateValue])

  // Simulación del monto en destino mediante el backend
  const {
    simulacion: simularTransferenciaData,
    cargando: cargandoSimulacion,
    error: errorSimulacion,
  } = useSimularTransferencia({
    monto,
    cotizacion: cotizacionActivaValor,
    monedaOrigen: billeteraOrigen?.moneda,
    monedaDestino: billeteraDestino?.moneda,
    enabled: tipoOperacion === 'fx',
  })

  // Detección automática del tipo de movimiento (Opción 1)
  const tipoMovimientoDetectado = useMemo<'extraccion' | 'deposito' | 'transferencia' | 'fx'>(() => {
    if (tipoOperacion === 'fx') return 'fx'
    if (billeteraOrigen?.es_efectivo && !billeteraDestino?.es_efectivo) return 'deposito'
    if (!billeteraOrigen?.es_efectivo && billeteraDestino?.es_efectivo) return 'extraccion'
    return 'transferencia'
  }, [tipoOperacion, billeteraOrigen, billeteraDestino])

  // Saldos e impacto
  const saldoOrigenActual = billeteraOrigen?.saldo_actual ?? 0
  const isOverdraft = Boolean(monto && monto > saldoOrigenActual)

  // Título del botón de confirmación
  const submitTitle = useMemo(() => {
    if (tipoOperacion === 'fx') {
      return fxDirection === 'compra' ? 'Confirmar compra Dólares' : 'Confirmar venta Dólares'
    }
    if (tipoMovimientoDetectado === 'extraccion') {
      return 'Confirmar extracción'
    }
    if (tipoMovimientoDetectado === 'deposito') {
      return 'Confirmar depósito'
    }
    return 'Confirmar transferencia'
  }, [tipoOperacion, fxDirection, tipoMovimientoDetectado])

  // Mensaje de éxito del toast
  const successToastTitle = useMemo(() => {
    if (tipoOperacion === 'fx') {
      return fxDirection === 'compra'
        ? 'Compra de dólares guardada.'
        : 'Venta de dólares guardada.'
    }
    if (tipoMovimientoDetectado === 'extraccion') {
      return 'Extracción guardada.'
    }
    if (tipoMovimientoDetectado === 'deposito') {
      return 'Depósito guardado.'
    }
    return 'Transferencia guardada.'
  }, [tipoOperacion, fxDirection, tipoMovimientoDetectado])

  // Placeholder de nota según movimiento detectado
  const placeholderNota = useMemo(() => {
    if (tipoOperacion === 'fx') {
      return fxDirection === 'compra' ? 'Compra dólares MEP / Ahorro' : 'Venta de dólares'
    }
    if (tipoMovimientoDetectado === 'extraccion') {
      return 'Extracción por cajero automático'
    }
    if (tipoMovimientoDetectado === 'deposito') {
      return 'Depósito por terminal / ventanilla'
    }
    return 'Ej: Ahorro, traspaso, etc.'
  }, [tipoOperacion, fxDirection, tipoMovimientoDetectado])

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const slidesRef = useRef<HTMLDivElement>(null)

  const { recuperado, descartar, limpiar } = useBorrador(
    'transferencia:nueva',
    { monto, moneda, tipoOperacion, fxDirection, notas, fecha },
    (b) => {
      if (typeof b.monto === 'number') setMonto(b.monto)
      if (b.moneda === 'ARS' || b.moneda === 'USD') setMoneda(b.moneda)
      if (b.tipoOperacion === 'entre_cuentas' || b.tipoOperacion === 'fx') {
        setTipoOperacion(b.tipoOperacion)
      }
      if (b.fxDirection === 'compra' || b.fxDirection === 'venta') {
        setFxDirection(b.fxDirection)
      }
      if (typeof b.notas === 'string') setNotas(b.notas)
      if (typeof b.fecha === 'string') setFecha(b.fecha)
    },
    {
      activo: isOpen,
      alDescartar: () => {
        setMonto(null)
        setNotas('')
      },
    }
  )

  const handleClose = () => {
    if (isSubmitting) return
    limpiar()
    onClose()
  }

  // Navegación de Pasos
  const goNext = () => {
    setFieldErrors({})
    if (step === 1) {
      if (!monto || monto <= 0) {
        setFieldErrors({ monto: 'Ingresá un monto mayor a 0.' })
        enfocarPrimerError(slidesRef.current, ['transferencia-monto', 'monto'])
        return
      }
      if (!billeteraOrigenId) {
        setFieldErrors({ billetera_origen_id: 'Elegí la cuenta de origen.' })
        enfocarPrimerError(slidesRef.current, ['billetera_origen_id'])
        return
      }

      setStepDirection('forward')
      setStep(2)
    } else if (step === 2) {
      if (!billeteraDestinoId) {
        setFieldErrors({ billetera_destino_id: 'Elegí la cuenta de destino.' })
        enfocarPrimerError(slidesRef.current, ['billetera_destino_id'])
        return
      }
      setStepDirection('forward')
      if (tipoOperacion === 'fx') {
        setStep(3)
      } else {
        setStep(4)
      }
    } else if (step === 3) {
      if (!cotizacionActivaValor || cotizacionActivaValor <= 0) {
        setFieldErrors({ cotizacion: 'Ingresá una cotización mayor a 0.' })
        enfocarPrimerError(slidesRef.current, [
          'transferencia-cotizacion',
          'cotizacion',
        ])
        return
      }
      setStepDirection('forward')
      setStep(4)
    }
  }

  const goBack = () => {
    setStepDirection('backward')
    if (step === 4) {
      if (tipoOperacion === 'fx') {
        setStep(3)
      } else {
        setStep(2)
      }
    } else if (step === 3) {
      setStep(2)
    } else if (step === 2) {
      setStep(1)
    }
  }

  // Envío final
  const handleSubmit = async () => {
    if (isSubmitting || !billeteraOrigenId || !billeteraDestinoId || !monto) return
    if (tipoOperacion === 'fx' && (!simularTransferenciaData || Boolean(errorSimulacion))) return

    setIsSubmitting(true)
    try {
      const monedaOrigen = billeteraOrigen?.moneda || effectiveMoneda
      const monedaDestino = billeteraDestino?.moneda || (tipoOperacion === 'fx' ? (fxDirection === 'compra' ? 'USD' : 'ARS') : effectiveMoneda)
      const esMismaMoneda = monedaOrigen === monedaDestino

      await transferenciaService.createTransferencia({
        billetera_origen_id: billeteraOrigenId,
        billetera_destino_id: billeteraDestinoId,
        monto: Number(monto),
        moneda: monedaOrigen,
        monto_origen: Number(monto),
        ...(esMismaMoneda ? { monto_destino: Number(monto) } : {}),
        moneda_origen: monedaOrigen,
        moneda_destino: monedaDestino,
        cotizacion: esMismaMoneda ? null : (cotizacionActivaValor ? Number(cotizacionActivaValor) : null),
        monto_comision: null,
        moneda_comision: null,
        fecha,
        notas: notas.trim() || null,
      }, claveOperacionRef.current)

      claveOperacionRef.current = nuevaClaveOperacion()

      triggerHapticConfirm()
      sileo.success({
        title: successToastTitle,
      })
      limpiar()
      onSuccess()
      onClose()
    } catch (err: unknown) {
      console.error(err)
      const campos = erroresPorCampo(err)
      if (Object.keys(campos).length > 0) {
        setFieldErrors(campos)
        if (campos.monto || campos.billetera_origen_id) setStep(1)
        else if (campos.billetera_destino_id) setStep(2)
        else if (campos.cotizacion) setStep(3)
        enfocarPrimerError(slidesRef.current, [
          campos.monto ? 'transferencia-monto' : '',
          campos.cotizacion ? 'transferencia-cotizacion' : '',
          campos.notas ? 'tx-nota' : '',
          campos.fecha ? 'tx-fecha' : '',
          ...Object.keys(campos),
        ].filter(Boolean))
      } else {
        sileo.error({
          title: getErrorMessage(
            err,
            'No se pudo guardar la transferencia. Probá de nuevo.'
          ),
        })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!isOpen) return null

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      closeOnOverlayClick={!isSubmitting}
      closeOnEscape={!isSubmitting}
      showHeader={false}
      noPadding
      autoHeight
      stepDots={{
        total: tipoOperacion === 'fx' ? 4 : 3,
        current: (tipoOperacion !== 'fx' && step === 4) ? 2 : step - 1
      }}
      className={styles.modalTransferencia}
      ariaLabel="Transferir y Cambiar"
    >
      <div
        ref={slidesRef}
        className={styles.slidesContainer}
      >
        {/* ════════════════════ PASO 1: Monto, Operación y Origen ════════════════════ */}
        {step === 1 && (
          <StepTransition stepKey={1} direction={stepDirection} className={styles.slide} data-modal-frame>
            <form
              className={styles.formContainer}
              noValidate
              onSubmit={(e) => {
                e.preventDefault()
                goNext()
              }}
            >
              <div className={styles.formHeader}>
                <h2 className={styles.headerTitle}>Transferir y Cambiar</h2>
                <IconButton variant="close" size="md" onClick={onClose} title="Cerrar" aria-label="Cerrar" />
              </div>

              <div className={styles.formBody} data-modal-stack>
                {/* Bloque 1: Operación y monto */}
                <div data-modal-block>
                  {/* Selector de Operación (SegmentedControl cápsula oficial) */}
                  <SegmentedControl<'entre_cuentas' | 'compra' | 'venta'>
                    ariaLabel="Tipo de transferencia"
                    fullWidth
                    size="lg"
                    className={styles.operacionSelector}
                    value={tipoOperacion === 'entre_cuentas' ? 'entre_cuentas' : fxDirection}
                    onChange={handleSelectOperacion}
                    options={[
                      {
                        value: 'entre_cuentas',
                        label: 'Entre cuentas',
                        icon: <ArrowRightLeft size={14} strokeWidth={2} />,
                      },
                      {
                        value: 'compra',
                        label: 'Comprar',
                        icon: <ArrowDownLeft size={14} strokeWidth={2.2} />,
                      },
                      {
                        value: 'venta',
                        label: 'Vender',
                        icon: <ArrowUpRight size={14} strokeWidth={2.2} />,
                      },
                    ]}
                  />

                  {/* Hero Monto */}
                  {recuperado && (
                    <div className={modalStyles.borradorBanner} role="status">
                      <span className={modalStyles.borradorText}>
                        Se recuperó lo que estabas cargando.
                      </span>
                      <button
                        type="button"
                        className={modalStyles.borradorBtn}
                        onClick={descartar}
                      >
                        Descartar
                      </button>
                    </div>
                  )}
                  <MontoInput
                    id="transferencia-monto"
                    name="monto"
                    value={monto}
                    onChange={(v) => {
                      setMonto(v)
                      if (fieldErrors.monto) setFieldErrors({})
                    }}
                    error={fieldErrors.monto || null}
                    moneda={effectiveMoneda}
                    onMonedaChange={setMoneda}
                    autoFocus={esPunteroFino()}
                    allowDecimals
                  />
                </div>

                {/* Bloque 2: Cuenta de origen con carrusel */}
                <div data-modal-block>
                  <div
                    className={styles.formField}
                    data-modal-field
                    role="group"
                    aria-labelledby={origenLabelId}
                  >
                    <span id={origenLabelId} className={styles.fieldLabel}>
                      {tipoOperacion === 'fx'
                        ? fxDirection === 'compra'
                          ? '¿De qué cuenta salen los pesos?'
                          : '¿De qué cuenta salen los dólares?'
                        : '¿De qué cuenta sale el dinero?'}
                    </span>

                    {billeterasOrigenDisponibles.length === 0 ? (
                      <p className={styles.noWalletsText}>
                        No tenés cuentas disponibles para este tipo de transferencia.
                      </p>
                    ) : (
                      <div data-modal-carousel>
                        <div data-modal-carousel-track ref={carouselOrigenRef}>
                          {billeterasOrigenDisponibles.map(b => (
                            <SelectableSurface
                              key={b.id}
                              selected={billeteraOrigenId === b.id}
                              context="modal"
                              onClick={() => setSelectedOrigenId(b.id)}
                              ref={(el) => {
                                if (el) cardRefs.current.set(b.id, el)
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
                    )}
                    {fieldErrors.billetera_origen_id && (
                      <p
                        id="transferencia-origen-error"
                        data-field="billetera_origen_id"
                        className={fieldStyles.error}
                      >
                        {fieldErrors.billetera_origen_id}
                      </p>
                    )}
                  </div>
                </div>

                {/* Bloque 3: Alerta de saldo insuficiente */}
                {isOverdraft && (
                  <div data-modal-block>
                    <div className={styles.overdraftWarning}>
                      <AlertCircle size={15} />
                      El monto supera el saldo disponible ({formatMonto(saldoOrigenActual, effectiveMoneda)})
                    </div>
                  </div>
                )}
              </div>

              <div className={modalStyles.footer}>
                <ModalFooter
                  secondary={
                    <Button type="button" variant="secondary" fullWidth onClick={onClose}>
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
          </StepTransition>
        )}

        {/* ════════════════════ PASO 2: Cuenta Destino ════════════════════ */}
        {step === 2 && (
          <StepTransition stepKey={2} direction={stepDirection} className={styles.slide} data-modal-frame>
            <form
              className={styles.formContainer}
              noValidate
              onSubmit={(e) => {
                e.preventDefault()
                goNext()
              }}
            >
              <div className={styles.formHeader}>
                <IconButton variant="subtle" size="md" onClick={goBack} title="Atrás" aria-label="Atrás">
                  <ChevronLeft size={20} aria-hidden="true" />
                </IconButton>
                <h2 className={styles.headerTitle}>Cuenta de destino</h2>
                <IconButton variant="close" size="md" onClick={onClose} title="Cerrar" aria-label="Cerrar" />
              </div>

              <div className={styles.formBody} data-modal-stack>
                {/* Selector de Billetera de Destino (Carrusel) */}
                <div data-modal-block>
                  <div
                    className={styles.formField}
                    data-modal-field
                    role="group"
                    aria-labelledby={destinoLabelId}
                  >
                    <span id={destinoLabelId} className={styles.fieldLabel}>
                      {tipoOperacion === 'fx'
                        ? fxDirection === 'compra'
                          ? '¿A qué cuenta ingresan los dólares?'
                          : '¿A qué cuenta ingresan los pesos?'
                        : '¿A qué cuenta ingresa el dinero?'}
                    </span>

                    {billeterasDestinoDisponibles.length === 0 ? (
                      <p className={styles.noWalletsText}>No tenés otras cuentas disponibles para este destino.</p>
                    ) : (
                      <div data-modal-carousel>
                        <div data-modal-carousel-track ref={carouselDestinoRef}>
                          {billeterasDestinoDisponibles.map(b => (
                            <SelectableSurface
                              key={b.id}
                              selected={billeteraDestinoId === b.id}
                              context="modal"
                              onClick={() => setSelectedDestinoId(b.id)}
                              ref={(el) => {
                                if (el) cardRefs.current.set(b.id, el)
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
                    )}
                    {fieldErrors.billetera_destino_id && (
                      <p
                        id="transferencia-destino-error"
                        data-field="billetera_destino_id"
                        className={fieldStyles.error}
                      >
                        {fieldErrors.billetera_destino_id}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className={modalStyles.footer}>
                <ModalFooter
                  secondary={
                    <Button type="button" variant="secondary" fullWidth onClick={goBack} disabled={isSubmitting}>
                      Atrás
                    </Button>
                  }
                  primary={
                    <Button type="submit" variant="primary" fullWidth disabled={isSubmitting}>
                      Continuar
                    </Button>
                  }
                />
              </div>
            </form>
          </StepTransition>
        )}

        {/* ════════════════════ PASO 3: Tipo de Cambio y Cotización (Solo FX) ════════════════════ */}
        {step === 3 && (
          <StepTransition stepKey={3} direction={stepDirection} className={styles.slide} data-modal-frame>
            <form
              className={styles.formContainer}
              noValidate
              onSubmit={(e) => {
                e.preventDefault()
                goNext()
              }}
            >
              <div className={styles.formHeader}>
                <IconButton variant="subtle" size="md" onClick={goBack} title="Atrás" aria-label="Atrás">
                  <ChevronLeft size={20} aria-hidden="true" />
                </IconButton>
                <h2 className={styles.headerTitle}>Tipo de cambio y Cotización</h2>
                <IconButton variant="close" size="md" onClick={onClose} title="Cerrar" aria-label="Cerrar" />
              </div>

              <div className={styles.formBody} data-modal-stack>
                <div data-modal-block>
                  {/* Selector de Tipos de Cambio para Dólares (FX) */}
                  <div
                    className={styles.formField}
                    data-modal-field
                    role="group"
                    aria-labelledby={tipoCambioLabelId}
                  >
                    <span id={tipoCambioLabelId} className={styles.fieldLabel}>Tipo de cambio de referencia</span>
                    <SegmentedControl<'oficial' | 'mep' | 'blue' | 'manual'>
                      ariaLabel="Tipo de cambio de referencia"
                      fullWidth
                      layout="stacked"
                      size="lg"
                      value={tipoCotizacion}
                      onChange={(val) => {
                        setTipoCotizacion(val)
                        if (val !== 'manual') {
                          const v = getRateValue(val)
                          if (v) setCotizacionManual(v)
                        }
                      }}
                      options={(['oficial', 'mep', 'blue', 'manual'] as const).map(tipoRate => {
                        const getRateDisplay = () => {
                          if (tipoRate === 'manual') {
                            return cotizacionManual ? `$ ${Number(cotizacionManual).toLocaleString('es-AR')}` : 'Manual'
                          }
                          const v = getRateValue(tipoRate)
                          return v ? `$ ${Number(v).toLocaleString('es-AR')}` : '-'
                        }
                        const rateDisplay = getRateDisplay()

                        return {
                          value: tipoRate,
                          label: tipoRate.toUpperCase(),
                          description: rateDisplay,
                        }
                      })}
                    />
                  </div>

                  {/* Input de Cotización con diseño Hero MontoInput */}
                  <div className={styles.formField} data-modal-field>
                    <label htmlFor="transferencia-cotizacion" className={styles.fieldLabel}>Cotización aplicada (1 Dólar = $)</label>
                    <MontoInput
                      id="transferencia-cotizacion"
                      name="cotizacion"
                      value={cotizacionActivaValor}
                      onChange={(val) => {
                        setTipoCotizacion('manual')
                        setCotizacionManual(val)
                        if (fieldErrors.cotizacion) setFieldErrors({})
                      }}
                      error={fieldErrors.cotizacion || null}
                      moneda="ARS"
                      placeholder="0"
                      allowDecimals
                    />
                  </div>

                  {/* Monto proyectado a recibir */}
                  <div className={styles.summaryBox}>
                    <div className={styles.summaryRow}>
                      <span className={styles.summaryLbl}>Recibís en destino:</span>
                      <span className={styles.summaryVal} style={{ color: 'var(--success)', fontSize: 16 }}>
                        {simularTransferenciaData?.monto_destino != null
                          ? formatMonto(simularTransferenciaData.monto_destino, fxDirection === 'compra' ? 'USD' : 'ARS')
                          : 'Calculando…'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className={modalStyles.footer}>
                <ModalFooter
                  secondary={
                    <Button type="button" variant="secondary" fullWidth onClick={goBack} disabled={isSubmitting}>
                      Atrás
                    </Button>
                  }
                  primary={
                    <Button type="submit" variant="primary" fullWidth disabled={isSubmitting}>
                      Continuar
                    </Button>
                  }
                />
              </div>
            </form>
          </StepTransition>
        )}

        {/* ════════════════════ PASO 4: Fecha, Nota y Confirmación (Para Entre Cuentas y FX) ════════════════════ */}
        {step === 4 && (
          <StepTransition stepKey={4} direction={stepDirection} className={styles.slide} data-modal-frame>
            <form
              className={styles.formContainer}
              noValidate
              onSubmit={(e) => {
                e.preventDefault()
                handleSubmit()
              }}
            >
              <div className={styles.formHeader}>
                <IconButton variant="subtle" size="md" onClick={goBack} title="Atrás" aria-label="Atrás">
                  <ChevronLeft size={20} aria-hidden="true" />
                </IconButton>
                <h2 className={styles.headerTitle}>Detalles y Confirmación</h2>
                <IconButton variant="close" size="md" onClick={onClose} title="Cerrar" aria-label="Cerrar" />
              </div>

              <div className={styles.formBody} data-modal-stack>
                <div data-modal-block>
                  {/* Descripción/Nota + Fecha (Idéntico a Paso 3 de TransaccionModal) */}
                  <div className={styles.descFechaRow}>
                    <div className={`${styles.formField} ${styles.flex2}`}>
                      <label className={styles.fieldLabel} htmlFor="tx-nota">Concepto / Nota</label>
                      <input
                        id="tx-nota"
                        name="notas"
                        type="text"
                        enterKeyHint="done"
                        autoCapitalize="sentences"
                        className={styles.fieldInput}
                        value={notas}
                        onChange={(e) => {
                          setNotas(e.target.value)
                          if (fieldErrors.notas) setFieldErrors({})
                        }}
                        aria-invalid={fieldErrors.notas ? true : undefined}
                        aria-describedby={
                          fieldErrors.notas ? 'tx-nota-error' : undefined
                        }
                        placeholder={placeholderNota}
                      />
                      {fieldErrors.notas && (
                        <p id="tx-nota-error" className={fieldStyles.error}>
                          {fieldErrors.notas}
                        </p>
                      )}
                    </div>
                    <div className={`${styles.formField} ${styles.flex1}`}>
                      <label className={styles.fieldLabel} htmlFor="tx-fecha">Fecha</label>
                      <DateInput
                        id="tx-fecha"
                        name="fecha"
                        value={fecha}
                        onChange={(v) => {
                          setFecha(v)
                          if (fieldErrors.fecha) setFieldErrors({})
                        }}
                        error={fieldErrors.fecha || null}
                        className={styles.fieldInput}
                      />
                    </div>
                  </div>

                  <AvisoSaldoTransferencia
                    origen={billeteraOrigen}
                    destino={billeteraDestino}
                    fecha={fecha}
                  />

                  {/* Resumen Financiero Completo con Detección Automática */}
                  <div className={styles.summaryBox}>
                    <div className={styles.summaryHeader}>
                      <span>
                        {tipoMovimientoDetectado === 'extraccion'
                          ? 'Extracción de efectivo'
                          : tipoMovimientoDetectado === 'deposito'
                            ? 'Depósito en cuenta'
                            : tipoMovimientoDetectado === 'fx'
                              ? fxDirection === 'compra'
                                ? 'Compra de dólares (FX)'
                                : 'Venta de dólares (FX)'
                              : 'Transferencia entre cuentas'}
                      </span>
                      {tipoOperacion === 'fx' && cotizacionActivaValor && (
                        <span className={styles.ratePill}>
                          1 Dólar = $ {cotizacionActivaValor} ({tipoCotizacion.toUpperCase()})
                        </span>
                      )}
                    </div>

                    <div className={styles.summaryRow}>
                      <div className={styles.summaryCol}>
                        <span className={styles.summaryLbl}>
                          {tipoMovimientoDetectado === 'deposito' ? 'Efectivo a entregar' : 'Cuenta de origen'}
                        </span>
                        <span className={styles.summaryVal}>
                          {billeteraOrigen && nombreCuenta(billeteraOrigen)}
                        </span>
                      </div>
                      <div className={`${styles.summaryCol} ${styles.summaryColRight}`}>
                        <span className={styles.summaryLbl}>Importe a debitar</span>
                        <span className={styles.summaryVal} style={{ color: 'var(--error)' }}>
                          - {formatMonto(monto || 0, billeteraOrigen?.moneda || effectiveMoneda)}
                        </span>
                      </div>
                    </div>

                    <div className={styles.summaryRow}>
                      <div className={styles.summaryCol}>
                        <span className={styles.summaryLbl}>
                          {tipoMovimientoDetectado === 'extraccion' ? 'Efectivo a recibir' : 'Cuenta de destino'}
                        </span>
                        <span className={styles.summaryVal}>
                          {billeteraDestino && nombreCuenta(billeteraDestino)}
                        </span>
                      </div>
                      <div className={`${styles.summaryCol} ${styles.summaryColRight}`}>
                        <span className={styles.summaryLbl}>Importe a acreditar</span>
                        <span className={styles.summaryVal} style={{ color: 'var(--success)' }}>
                          {tipoOperacion === 'fx' ? (
                            cargandoSimulacion ? (
                              'Calculando…'
                            ) : errorSimulacion ? (
                              'No se pudo calcular'
                            ) : simularTransferenciaData?.monto_destino != null ? (
                              `+ ${formatMonto(
                                simularTransferenciaData.monto_destino,
                                billeteraDestino?.moneda || effectiveMoneda
                              )}`
                            ) : (
                              'Calculando…'
                            )
                          ) : (
                            `+ ${formatMonto(
                              monto || 0,
                              billeteraDestino?.moneda || effectiveMoneda
                            )}`
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className={modalStyles.footer}>
                <ModalFooter
                  secondary={
                    <Button type="button" variant="secondary" fullWidth onClick={goBack} disabled={isSubmitting}>
                      Atrás
                    </Button>
                  }
                  primary={
                    <Button
                      type="submit"
                      variant="primary"
                      fullWidth
                      loading={isSubmitting}
                      disabled={tipoOperacion === 'fx' && !simularTransferenciaData}
                    >
                      {submitTitle}
                    </Button>
                  }
                />
              </div>
            </form>
          </StepTransition>
        )}
      </div>
    </Modal>
  )
}

export default TransferenciaModal
