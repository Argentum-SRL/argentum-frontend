import { useMemo, useEffect, useReducer, useRef, useState, useCallback, useId } from 'react'
import {
  Plus,
  Minus,
  AlertCircle,
  TrendingUp,
  ArrowRight,
  ChevronLeft,
  Target
} from '@/components/ui/icons'
import Modal from '@/components/ui/Modal/Modal'
import type { Goal, SimularMovimientoMeta } from '@/types/goals'
import { TipoMovimientoMeta } from '@/types/goals'
import type { Billetera } from '@/types'
import goalsService from '@/services/goals.service'
import BilleteraCard from '@/components/billeteras/BilleteraCard'
import SelectableSurface from '@/components/ui/SelectableSurface'
import { formatMonto, formatMontoCorto } from '@/utils/format'
import { sortBilleteras } from '@/lib/utils/billeteras.utils'
import SegmentedControl from '@/components/ui/SegmentedControl'
import styles from './GoalContributionModal.module.css'
import MontoInput from '@/components/ui/MontoInput/MontoInput'
import { sileo } from 'sileo'
import { TextoConAyuda, DateInput, Button, IconButton, ModalFooter, MontoFit, StepTransition, type StepTransitionDirection } from '@/components/ui'
import { AYUDAS } from '@/data/ayudas'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import { nuevaClaveOperacion } from '@/services/api'
import { useBorrador } from '@/hooks/useBorrador'
import modalStyles from '@/components/ui/Modal/Modal.module.css'
import { cuentasPara, nombreCuenta } from '@/lib/utils/cuentas.utils'
import { ahorradoDeMeta, tieneCuentas, topeDeRetiro } from '@/lib/utils/metas.utils'
import PaseMetaModal from './PaseMetaModal'

interface GoalContributionModalProps {
  open: boolean
  onClose: () => void
  goal: Goal
  billeteras: Billetera[]
  onSuccess: () => void
}

interface FormState {
  step: 1 | 2
  slideDirection: 'forward' | 'back'
  tipo: 'aporte' | 'retiro'
  monto: number | null
  moneda: 'ARS' | 'USD'
  billetera_id: string
  fecha: string
  cotizacion_usada: number
  isSubmitting: boolean
  localError: string | null
}

type FormAction =
  | { type: 'RESET'; goal: Goal; billeteras: Billetera[] }
  | { type: 'SET_STEP'; step: 1 | 2; direction: 'forward' | 'back' }
  | { type: 'SET_FIELD'; field: keyof FormState; value: FormState[keyof FormState] }

const getTodayString = () => new Date().toLocaleDateString('en-CA')

const initialState: FormState = {
  step: 1,
  slideDirection: 'forward',
  tipo: 'aporte',
  monto: null,
  moneda: 'ARS',
  billetera_id: '',
  fecha: getTodayString(),
  cotizacion_usada: 1,
  isSubmitting: false,
  localError: null
}

function getSortedWalletsForCurrency(billeteras: Billetera[], moneda: string, currentId?: string): Billetera[] {
  return sortBilleteras(
    cuentasPara(billeteras, 'aporte', currentId).filter(
      b => b.moneda === moneda && (b.estado === 'activa' || b.id === currentId)
    ),
    moneda
  )
}

function formReducer(state: FormState, action: FormAction): FormState {
  switch (action.type) {
    case 'RESET': {
      const defaultMoneda = (action.goal.moneda as 'ARS' | 'USD') || 'ARS'
      const sortedForGoal = getSortedWalletsForCurrency(action.billeteras, defaultMoneda)
      const elegibles = cuentasPara(action.billeteras, 'aporte')
      const bestWallet = sortedForGoal[0] || elegibles.find(b => b.es_principal) || elegibles[0]
      // Con cuentas, por este flujo solo se saca lo aportado por fuera
      const soloRetiro = tieneCuentas(action.goal)
      const defaultTipo =
        soloRetiro || action.goal.estado === 'completada' ? 'retiro' : 'aporte'
      return {
        ...initialState,
        tipo: defaultTipo,
        moneda: (bestWallet?.moneda as 'ARS' | 'USD') || defaultMoneda,
        billetera_id: bestWallet?.id || '',
        fecha: getTodayString()
      }
    }
    case 'SET_STEP':
      return { ...state, step: action.step, slideDirection: action.direction }
    case 'SET_FIELD':
      return { ...state, [action.field]: action.value }
    default:
      return state
  }
}

/** Con cuentas, la plata se pasa entre cuentas; sin cuentas, aporte y retiro de siempre. */
export default function GoalContributionModal(props: GoalContributionModalProps) {
  const [porFuera, setPorFuera] = useState(false)
  if (tieneCuentas(props.goal) && !porFuera) {
    return <PaseMetaModal {...props} onRetirarPorFuera={() => setPorFuera(true)} />
  }
  return <AporteORetiroModal {...props} />
}

function AporteORetiroModal({
  open, onClose, goal, billeteras, onSuccess
}: GoalContributionModalProps) {
  const [state, dispatch] = useReducer(formReducer, initialState)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const formStep2Ref = useRef<HTMLFormElement>(null)
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const claveOperacionRef = useRef<string>('')
  const uid = useId()
  const walletLabelId = `${uid}-wallet-label`
  const fechaInputId = `${uid}-fecha`
  const cotizacionInputId = `${uid}-cotizacion`

  const {
    step, slideDirection, tipo, monto, moneda, billetera_id, fecha, cotizacion_usada, isSubmitting, localError
  } = state
  const stepDirection: StepTransitionDirection = slideDirection === 'back' ? 'backward' : 'forward'

  const setField = useCallback(<K extends keyof FormState>(field: K, value: FormState[K]) => {
    dispatch({ type: 'SET_FIELD', field, value } as FormAction)
    if (localError) dispatch({ type: 'SET_FIELD', field: 'localError', value: null } as FormAction)
  }, [localError])

  const selectedBilletera = useMemo(
    () => billeteras.find(b => b.id === billetera_id),
    [billeteras, billetera_id]
  )
  const needsExchangeRate = moneda !== goal.moneda
  const soloRetiro = tieneCuentas(goal)
  const tope = topeDeRetiro(goal)
  const [simulacion, setSimulacion] = useState<SimularMovimientoMeta | null>(null)
  const cotizacionManualRef = useRef(false)

  // Simular impacto en el servidor (misma conversión que al guardar) con debounce 400 ms
  const puedeSimular = Boolean(open && monto && monto > 0 && billetera_id)
  useEffect(() => {
    if (!puedeSimular || !monto || !billetera_id) {
      return
    }
    const controller = new AbortController()
    const timer = setTimeout(() => {
      const cotParam =
        needsExchangeRate && cotizacionManualRef.current && cotizacion_usada > 0
          ? cotizacion_usada
          : undefined
      void goalsService
        .simularMovimiento(
          goal.id,
          { monto, billetera_id, tipo, cotizacion_usada: cotParam },
          controller.signal
        )
        .then((res) => {
          if (controller.signal.aborted) return
          setSimulacion(res)
          if (
            needsExchangeRate &&
            !cotizacionManualRef.current &&
            res.cotizacion !== null &&
            res.cotizacion > 0
          ) {
            dispatch({
              type: 'SET_FIELD',
              field: 'cotizacion_usada',
              value: res.cotizacion,
            })
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setSimulacion(null)
          }
        })
    }, 400)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [
    puedeSimular,
    goal.id,
    monto,
    billetera_id,
    tipo,
    needsExchangeRate,
    cotizacion_usada,
  ])

  const simActiva = puedeSimular ? simulacion : null
  const resultInGoalCurrency = simActiva?.monto_en_moneda_meta ?? 0
  const nuevoMontoActual = simActiva?.monto_actual_despues ?? ahorradoDeMeta(goal)
  const porcentajeProyectado = simActiva?.porcentaje_despues ?? 0

  useEffect(() => {
    if (open) {
      cotizacionManualRef.current = false
      claveOperacionRef.current = nuevaClaveOperacion()
      const timer = setTimeout(() => {
        setSimulacion(null)
        setFieldErrors({})
        dispatch({ type: 'RESET', goal, billeteras })
      }, 0)
      return () => clearTimeout(timer)
    }
  }, [open, goal, billeteras])

  const { recuperado, descartar, limpiar } = useBorrador(
    `meta-aporte:${goal.id}`,
    { tipo, monto, moneda, billetera_id, fecha, cotizacion_usada },
    (b) => {
      if (!soloRetiro && (b.tipo === 'aporte' || b.tipo === 'retiro')) setField('tipo', b.tipo)
      if (typeof b.monto === 'number') setField('monto', b.monto)
      if (b.moneda === 'ARS' || b.moneda === 'USD') setField('moneda', b.moneda)
      if (typeof b.billetera_id === 'string') setField('billetera_id', b.billetera_id)
      if (typeof b.fecha === 'string') setField('fecha', b.fecha)
      if (typeof b.cotizacion_usada === 'number') {
        setField('cotizacion_usada', b.cotizacion_usada)
      }
    },
    {
      activo: open,
      alDescartar: () => dispatch({ type: 'RESET', goal, billeteras }),
    }
  )

  const handleClose = () => {
    limpiar()
    onClose()
  }

  // Lista de billeteras ordenada: Principal primera, luego de mayor a menor saldo
  const filteredBilleteras = useMemo(() => {
    return getSortedWalletsForCurrency(billeteras, moneda, billetera_id)
  }, [billeteras, moneda, billetera_id])

  // Auto-selección inicial y scroll suave a la tarjeta seleccionada
  useEffect(() => {
    if (!open || !billetera_id || step !== 1) return
    const timer = setTimeout(() => {
      const card = cardRefs.current.get(billetera_id)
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
  }, [billetera_id, open, step])

  const goNext = () => {
    if (!monto || monto <= 0) {
      dispatch({ type: 'SET_FIELD', field: 'localError', value: 'Ingresá un monto válido mayor a 0' })
      return
    }
    if (monto > 9999999999999.99) {
      dispatch({ type: 'SET_FIELD', field: 'localError', value: 'El monto es demasiado alto' })
      return
    }
    if (!billetera_id) {
      dispatch({ type: 'SET_FIELD', field: 'localError', value: 'Seleccioná una billetera' })
      return
    }
    if (tipo === 'aporte' && selectedBilletera && monto > selectedBilletera.saldo_actual) {
      dispatch({ 
        type: 'SET_FIELD', 
        field: 'localError', 
        value:
          `Saldo insuficiente en ${nombreCuenta(selectedBilletera)}. ` +
          `Tenés disponible ${formatMonto(
            selectedBilletera.saldo_actual,
            selectedBilletera.moneda as 'ARS' | 'USD'
          )}`
      })
      return
    }
    if (tipo === 'retiro' && resultInGoalCurrency > tope) {
      const pedido = formatMonto(resultInGoalCurrency, goal.moneda as 'ARS' | 'USD')
      const hay = formatMonto(tope, goal.moneda as 'ARS' | 'USD')
      const value = soloRetiro
        ? `Para sacar más de ${hay}, pasá la plata desde una cuenta de la meta.`
        : `El retiro (${pedido}) supera el saldo acumulado en la meta (${hay})`
      dispatch({ type: 'SET_FIELD', field: 'localError', value })
      return
    }

    dispatch({ type: 'SET_FIELD', field: 'localError', value: null })
    dispatch({ type: 'SET_STEP', step: 2, direction: 'forward' })
  }

  const goBack = () => {
    dispatch({ type: 'SET_STEP', step: 1, direction: 'back' })
  }

  const handleSubmit = async () => {
    if (isSubmitting) return
    setFieldErrors({})
    const hoyStr = getTodayString()
    if (fecha > hoyStr) {
      dispatch({ type: 'SET_FIELD', field: 'localError', value: 'La fecha no puede ser futura' })
      return
    }
    if (needsExchangeRate && (!cotizacion_usada || cotizacion_usada <= 0 || cotizacion_usada > 9999999.9999)) {
      dispatch({ type: 'SET_FIELD', field: 'localError', value: 'Ingresá una cotización válida mayor a 0' })
      return
    }

    dispatch({ type: 'SET_FIELD', field: 'isSubmitting', value: true })
    try {
      await goalsService.addMovement(goal.id, {
        tipo: tipo === 'aporte' ? TipoMovimientoMeta.APORTE : TipoMovimientoMeta.RETIRO,
        monto: Number(monto),
        billetera_id,
        fecha,
        moneda_movimiento: moneda,
        cotizacion_usada: needsExchangeRate ? cotizacion_usada : null
      }, claveOperacionRef.current)
      claveOperacionRef.current = nuevaClaveOperacion()
      sileo.success({
        title: tipo === 'aporte' ? 'Aporte guardado.' : 'Retiro guardado.',
      })
      limpiar()
      onSuccess()
      onClose()
    } catch (err: unknown) {
      const porCampo = erroresPorCampo(err)
      if (Object.keys(porCampo).length > 0) {
        setFieldErrors(porCampo)
        enfocarPrimerError(formStep2Ref.current, Object.keys(porCampo))
      }
      const msg = getErrorMessage(err, 'No se pudo guardar el movimiento.')
      dispatch({ type: 'SET_FIELD', field: 'localError', value: msg })
    } finally {
      dispatch({ type: 'SET_FIELD', field: 'isSubmitting', value: false })
    }
  }

  return (
    <Modal
      isOpen={open}
      onClose={handleClose}
      closeOnOverlayClick={!isSubmitting}
      closeOnEscape={!isSubmitting}
      showHeader={false}
      noPadding
      autoHeight
      className={styles.modalContribution}
      ariaLabel={`${tipo === 'aporte' ? 'Aportar a' : 'Retirar de'} meta`}
      stepDots={{ total: 2, current: step - 1 }}
    >
      <div
        className={styles.slidesContainer}
      >
        {/* ──── PASO 1: Monto, Tipo y Billetera ──── */}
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
                <div className={styles.headerLeft}>
                  <h2
                    className={styles.headerTitle}
                    title={`${tipo === 'aporte' ? 'Aportar a' : 'Retirar de'} ${goal.nombre}`}
                  >
                    <TextoConAyuda
                      texto={`${tipo === 'aporte' ? 'Aportar a' : 'Retirar de'} ${goal.nombre}`}
                      ayuda={AYUDAS.aporteMeta}
                    />
                  </h2>
                </div>
                <div className={styles.headerRightActions}>
                  <IconButton variant="close" size="md" onClick={onClose} title="Cerrar" aria-label="Cerrar" />
                </div>
              </div>

              <div className={`${styles.formBody} ${styles.formBodyStep1}`} data-modal-stack>
                {recuperado && (
                  <div className={modalStyles.borradorBanner} role="status">
                    <span className={modalStyles.borradorText}>
                      Se recuperó lo que estabas cargando.
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={descartar}
                    >
                      Descartar
                    </Button>
                  </div>
                )}
                {localError && (
                  <div className={styles.localErrorAlert}>
                    <AlertCircle size={16} />
                    <span>{localError}</span>
                  </div>
                )}

                {/* Bloque 1: Operación y monto */}
                <div data-modal-block>
                  {/* Operation Bar (SegmentedControl) */}
                  {!soloRetiro && (
                  <SegmentedControl<TipoMovimientoMeta>
                    options={[
                      {
                        value: TipoMovimientoMeta.APORTE,
                        label: 'Aportar',
                        icon: <Plus size={15} strokeWidth={2.2} />,
                      },
                      {
                        value: TipoMovimientoMeta.RETIRO,
                        label: 'Retirar',
                        icon: <Minus size={15} strokeWidth={2.2} />,
                      },
                    ]}
                    value={tipo}
                    onChange={value => dispatch({ type: 'SET_FIELD', field: 'tipo', value })}
                    fullWidth
                    size="lg"
                    ariaLabel="Tipo de movimiento"
                  />
                  )}

                  {/* Monto Hero */}
                  <div className={styles.formField} data-modal-field>
                    <MontoInput
                      value={monto}
                      onChange={v => setField('monto', v)}
                      moneda={moneda}
                      onMonedaChange={m => {
                        setField('moneda', m)
                        const sorted = getSortedWalletsForCurrency(billeteras, m)
                        if (sorted.length > 0) {
                          setField('billetera_id', sorted[0].id)
                        }
                      }}
                      allowDecimals={true}
                      max={9999999999999.99}
                      label="¿Cuánto querés operar?"
                    />
                  </div>
                </div>

                {/* Bloque 2: Selector de Billetera */}
                <div data-modal-block>
                  <div className={styles.formField} data-modal-field role="group" aria-labelledby={walletLabelId}>
                    <div className={styles.labelWithBalance}>
                      <span id={walletLabelId} className={styles.fieldLabel}>
                        {tipo === 'aporte' ? '¿De dónde sale la plata?' : '¿A dónde va la plata?'}
                      </span>
                      {selectedBilletera && (
                        <span className={styles.balanceInfo}>
                          Disponible: {formatMonto(selectedBilletera.saldo_actual, selectedBilletera.moneda as 'ARS' | 'USD')}
                        </span>
                      )}
                    </div>
                    <div data-modal-carousel>
                      <div data-modal-carousel-track>
                        {filteredBilleteras.length === 0 ? (
                          <div className={`${styles.localErrorAlert} ${styles.fullWidth}`}>
                            <AlertCircle size={16} />
                            <span>No tenés billeteras activas en {moneda === 'ARS' ? 'pesos' : 'dólares'}</span>
                          </div>
                        ) : filteredBilleteras.map(b => (
                          <SelectableSurface
                            key={b.id}
                            selected={billetera_id === b.id}
                            context="modal"
                            onClick={() => setField('billetera_id', b.id)}
                            ref={el => { if (el) cardRefs.current.set(b.id, el as HTMLDivElement) }}
                            title={`Seleccionar billetera ${nombreCuenta(b)}`}
                            aria-label={`Seleccionar billetera ${nombreCuenta(b)}`}
                          >
                            <BilleteraCard 
                              billetera={b} 
                              variant="select"
                            />
                          </SelectableSurface>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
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

        {/* ──── PASO 2: Confirmación, Fecha y Conversión ──── */}
        {step === 2 && (
          <StepTransition stepKey={2} direction={stepDirection} className={styles.slide} data-modal-frame>
            <form
              ref={formStep2Ref}
              className={styles.formContainer}
              noValidate
              onSubmit={(e) => {
                e.preventDefault()
                handleSubmit()
              }}
            >
              <div className={styles.formHeader}>
                <div className={styles.headerLeft}>
                  <IconButton variant="subtle" size="md" onClick={goBack} disabled={isSubmitting} title="Atrás" aria-label="Atrás">
                    <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" />
                  </IconButton>
                  <h2 className={styles.headerTitle}>
                    Confirmar {tipo === 'aporte' ? 'aporte' : 'retiro'}
                  </h2>
                </div>
                <div className={styles.headerRightActions}>
                  <IconButton variant="close" size="md" onClick={handleClose} disabled={isSubmitting} title="Cerrar" aria-label="Cerrar" />
                </div>
              </div>

              <div className={`${styles.formBody} ${styles.formBodyStep2}`} data-modal-stack>
                {localError && (
                  <div className={styles.localErrorAlert}>
                    <AlertCircle size={16} />
                    <span>{localError}</span>
                  </div>
                )}

                {/* Bloque 1: Tarjeta Resumen de Impacto en la Meta */}
                <div data-modal-block>
                  <div className={styles.summaryCard}>
                    <div className={styles.summaryHeader}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                        <Target size={16} color="var(--primary)" />
                        <span className={styles.summaryGoalTitle}>{goal.nombre}</span>
                      </div>
                      <span className={`${styles.summaryBadge} ${tipo === 'aporte' ? styles.badgeAporte : styles.badgeRetiro}`}>
                        {tipo === 'aporte' ? '+ Aporte' : '- Retiro'}
                      </span>
                    </div>

                    <div className={styles.summaryStatsGrid}>
                      <div className={styles.summaryStatBox}>
                        <span className={styles.summaryStatLabel}>Importe a operar</span>
                        <span className={`${styles.summaryStatValue} ${tipo === 'aporte' ? styles.statGreen : styles.statRed}`}>
                          <MontoFit
                            completo={`${tipo === 'aporte' ? '+' : '-'}${formatMonto(monto || 0, moneda)}`}
                            corto={`${tipo === 'aporte' ? '+' : '-'}${formatMontoCorto(monto || 0, moneda)}`}
                          />
                        </span>
                      </div>
                      <div className={styles.summaryStatBox}>
                        <span className={styles.summaryStatLabel}>Nuevo acumulado</span>
                        <span className={styles.summaryStatValue}>
                          <MontoFit
                            completo={formatMonto(nuevoMontoActual, goal.moneda as 'ARS' | 'USD')}
                            corto={formatMontoCorto(nuevoMontoActual, goal.moneda as 'ARS' | 'USD')}
                          />
                        </span>
                      </div>
                    </div>

                    {goal.monto_objetivo > 0 && (
                      <div className={styles.summaryProgressContainer}>
                        <div className={styles.summaryProgressHeader}>
                          <span>Progreso hacia el objetivo</span>
                          <span>{porcentajeProyectado}%</span>
                        </div>
                        <div className={styles.summaryProgressBar}>
                          <div 
                            className={styles.summaryProgressFill} 
                            style={{ transform: `translateX(calc(-100% + ${Math.max(0, Math.min(porcentajeProyectado, 100))}%))` }} 
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bloque 2: Conversión de Moneda (si la moneda difiere de la de la meta) */}
                {needsExchangeRate && (
                  <div data-modal-block>
                    <div className={styles.exchangeBox}>
                      <div className={styles.exchangeHeader}>
                        <TrendingUp size={15} aria-hidden="true" />
                        <span>Conversión de moneda (1 {moneda === 'ARS' ? 'peso' : 'dólar'} en {goal.moneda === 'ARS' ? 'pesos' : 'dólares'})</span>
                      </div>
                      <div className={styles.exchangeGrid}>
                        <div className={styles.rateInputWrap}>
                          <MontoInput
                            id={cotizacionInputId}
                            name="cotizacion_usada"
                            label="Cotización de conversión"
                            allowDecimals={true}
                            moneda={goal.moneda as 'ARS' | 'USD'}
                            variant="outlined"
                            compact
                            hideCurrency
                            enterKeyHint="done"
                            max={9999999}
                            value={cotizacion_usada > 0 ? cotizacion_usada : null}
                            onChange={(v) => {
                              cotizacionManualRef.current = true
                              setField('cotizacion_usada', v ?? 0)
                              if (fieldErrors.cotizacion_usada) {
                                setFieldErrors((prev) => ({ ...prev, cotizacion_usada: '' }))
                              }
                            }}
                            error={fieldErrors.cotizacion_usada}
                          />
                        </div>
                        <ArrowRight size={15} color="var(--primary)" aria-hidden="true" />
                        <div className={styles.resultInfo}>
                          Impacto en meta: <br />
                          <span className={styles.bold}>
                            <MontoFit
                              completo={formatMonto(resultInGoalCurrency, goal.moneda as 'ARS' | 'USD')}
                              corto={formatMontoCorto(resultInGoalCurrency, goal.moneda as 'ARS' | 'USD')}
                            />
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Bloque 3: Fecha */}
                <div data-modal-block>
                  <div className={styles.formField} data-modal-field>
                    <label htmlFor={fechaInputId} className={styles.fieldLabel}>Fecha</label>
                    <DateInput
                      id={fechaInputId}
                      name="fecha"
                      value={fecha}
                      onChange={val => {
                        setField('fecha', val)
                        if (fieldErrors.fecha) setFieldErrors((prev) => ({ ...prev, fecha: '' }))
                      }}
                      error={fieldErrors.fecha}
                    />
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
                      onClick={goBack}
                      disabled={isSubmitting}
                    >
                      Atrás
                    </Button>
                  }
                  primary={
                    <Button
                      type="submit"
                      variant="primary"
                      fullWidth
                      loading={isSubmitting}
                    >
                      {tipo === 'aporte' ? 'Confirmar Aporte' : 'Confirmar Retiro'}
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
