import { useState, useMemo, useEffect, useReducer, useRef, useId } from 'react'
import { esPunteroFino } from '@/utils/foco'
import { X, ChevronLeft, Search, Check, Pencil, TrendingUp, Star, Landmark, AlertTriangle } from '@/components/ui/icons'
import { BANKS, BANK_SECTIONS, CUSTOM_COLORS } from '@/lib/constants/banks'
import type { BankDefinition } from '@/lib/constants/banks'
import type { Billetera, EntidadTasa, EstimacionRendimiento } from '@/types'
import { getBankLogoUrl, getInitials } from '@/lib/utils/billeteras.utils'
import styles from './BankPickerModal.module.css'
import MontoInput from '@/components/ui/MontoInput/MontoInput'
import Modal from '@/components/ui/Modal/Modal'
import modalStyles from '@/components/ui/Modal/Modal.module.css'
import { TextoConAyuda, DateInput, Button, IconButton, ModalFooter, Input, Switch } from '@/components/ui'
import { AYUDAS } from '@/data/ayudas'
import billeteraService from '@/services/billetera.service'
import { formatFechaCorta, formatMonto } from '@/utils/format'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { usePeriodoActual } from '@/hooks/usePeriodoActual'

export interface CreatePayload {
  nombre: string
  moneda: 'ARS' | 'USD'
  saldo_inicial: number
  es_principal: boolean
  es_inversion?: boolean
  bank_id: string | null
  tna?: number | null
  fecha_saldo?: string | null
}

function todayLocal(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function formatFechaDDMMAAAA(fechaIso: string): string {
  return formatFechaCorta(fechaIso)
}

function formatDiaMes(fechaStr?: string | null): string {
  return formatFechaCorta(fechaStr)
}

// ── Tipos internos ────────────────────────────────────────────────────────────

type ModalStep = 'picker' | 'form'

interface BankPickerModalProps {
  isOpen: boolean
  onClose: () => void
  onCrear: (payload: CreatePayload) => Promise<void>
  billeterasActuales: Billetera[]
  monedaPrincipalUsuario: 'ARS' | 'USD'
}

// ── Categorías para filtro rápido (Chips) ────────────────────────────────────

const CATEGORIAS_BANCOS: { id: BankDefinition['tipo']; label: string }[] = [
  { id: 'banco_tradicional', label: 'Bancos tradicionales' },
  { id: 'billetera_virtual', label: 'Billeteras virtuales' },
  { id: 'banco_digital', label: 'Bancos digitales' },
  { id: 'plataforma_inversion', label: 'Inversiones' },
]

// ── Logo en el picker ─────────────────────────────────────────────────────────

function PickerLogo({
  bank,
  size = 36,
}: {
  bank: BankDefinition
  size?: 40 | 36
}) {
  const [hasError, setHasError] = useState(false)
  const url = getBankLogoUrl(bank.logoPath)
  const isCompact = size === 36
  const slotClass = isCompact ? styles.logoSlot36 : styles.logoSlot40

  if (url && !hasError) {
    return (
      <div className={`${styles.bankIconSlot} ${slotClass}`}>
        <img
          src={url}
          alt={bank.nombre}
          className={styles.bankLogoImg}
          onError={() => setHasError(true)}
        />
      </div>
    )
  }

  return (
    <div 
      className={`${styles.bankIconSlot} ${slotClass}`} 
      data-bank={bank.id}
    >
      <div className={styles.bankGenericBox}>
        <span className={styles.bankInitialText}>
          {getInitials(bank.nombre)}
        </span>
      </div>
    </div>
  )
}

// ── Bank Picker Item ──────────────────────────────────────────────────────────

function BankPickerItem({
  bank,
  onSelect,
}: {
  bank: BankDefinition
  onSelect: (bank: BankDefinition) => void
}) {
  return (
    <button
      type="button"
      className={styles.pickerCard}
      onClick={() => onSelect(bank)}
      aria-label={`Seleccionar ${bank.nombre}`}
    >
      <PickerLogo bank={bank} size={36} />
      <span className={styles.pickerCardTitle} title={bank.nombre}>{bank.nombre}</span>
    </button>
  )
}

// ── Banco personalizado (placeholder) ────────────────────────────────────────

const BANK_CUSTOM: BankDefinition = {
  id: 'custom',
  nombre: 'Otra',
  tipo: 'billetera_virtual',
  colorPrimario: '#8A95A8',
  colorTexto: 'white',
  logoPath: '',
}

// ── State Reducer ─────────────────────────────────────────────────────────────

interface ModalState {
  step: ModalStep
  bankSeleccionado: BankDefinition | null
  slideDirection: 'forward' | 'back'
  searchQuery: string
  nombre: string
  moneda: 'ARS' | 'USD'
  saldo: number | null
  esPrincipal: boolean
  esInversion: boolean
  colorCustom: string
  isSubmitting: boolean
  isEditingName: boolean
}

type ModalAction = 
  | { type: 'RESET'; monedaPrincipal: 'ARS' | 'USD' }
  | { type: 'SET_STEP'; step: ModalStep; direction?: 'forward' | 'back' }
  | { type: 'SELECT_BANK'; bank: BankDefinition }
  | { type: 'SET_SEARCH'; query: string }
  | { [K in keyof ModalState]: { type: 'SET_FIELD'; field: K; value: ModalState[K] } }[keyof ModalState]

function modalReducer(state: ModalState, action: ModalAction): ModalState {
  switch (action.type) {
    case 'RESET':
      return {
        step: 'picker',
        bankSeleccionado: null,
        slideDirection: 'forward',
        searchQuery: '',
        nombre: '',
        moneda: action.monedaPrincipal,
        saldo: null,
        esPrincipal: false,
        esInversion: false,
        colorCustom: CUSTOM_COLORS[0],
        isSubmitting: false,
        isEditingName: false,
      }
    case 'SET_STEP':
      return { 
        ...state, 
        step: action.step, 
        slideDirection: action.direction || state.slideDirection 
      }
    case 'SELECT_BANK':
      return {
        ...state,
        bankSeleccionado: action.bank,
        nombre: action.bank.id === 'custom' ? '' : action.bank.nombre,
        slideDirection: 'forward',
        step: 'form',
        isEditingName: action.bank.id === 'custom',
      }
    case 'SET_SEARCH':
      return { ...state, searchQuery: action.query }
    case 'SET_FIELD':
      return { ...state, [action.field]: action.value }
    default:
      return state
  }
}

// ── Modal principal ───────────────────────────────────────────────────────────

export default function BankPickerModal({
  isOpen,
  onClose,
  onCrear,
  billeterasActuales,
  monedaPrincipalUsuario,
}: BankPickerModalProps) {
  const [state, dispatch] = useReducer(modalReducer, {
    step: 'picker',
    bankSeleccionado: null,
    slideDirection: 'forward',
    searchQuery: '',
    nombre: '',
    moneda: monedaPrincipalUsuario,
    saldo: null,
    esPrincipal: false,
    esInversion: false,
    colorCustom: CUSTOM_COLORS[0],
    isSubmitting: false,
    isEditingName: false,
  })

  const [entidades, setEntidades] = useState<EntidadTasa[]>([])
  const [estimacion, setEstimacion] = useState<EstimacionRendimiento | null>(null)
  const { periodo, loading: loadingPeriodo } = usePeriodoActual()
  const [tipoPuntoPartida, setTipoPuntoPartida] = useState<'hoy' | 'ciclo'>('hoy')
  const [fechaSaldoManual, setFechaSaldoManual] = useState<string | null>(null)

  const mostrarOpcionCiclo = !loadingPeriodo && Boolean(periodo?.fecha_inicio)
  const fechaSaldoCiclo = fechaSaldoManual ?? (periodo?.fecha_inicio || todayLocal())

  const {
    step,
    bankSeleccionado,
    slideDirection,
    searchQuery,
    nombre,
    moneda,
    saldo,
    esPrincipal,
    esInversion,
    colorCustom,
    isSubmitting,
    isEditingName,
  } = state

  const [categoriaFiltro, setCategoriaFiltro] = useState<BankDefinition['tipo'] | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const nameInputRef = useRef<HTMLInputElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const colorLabelId = useId()
  const principalSwitchId = `${colorLabelId}-principal`
  const inversionSwitchId = `${colorLabelId}-inversion`
  const isCustom = bankSeleccionado?.id === 'custom'

  const [prevIsOpen, setPrevIsOpen] = useState(isOpen)
  if (prevIsOpen !== isOpen) {
    setPrevIsOpen(isOpen)
    if (isOpen) {
      dispatch({ type: 'RESET', monedaPrincipal: monedaPrincipalUsuario })
      setEstimacion(null)
      setTipoPuntoPartida('hoy')
      setFechaSaldoManual(null)
      setCategoriaFiltro(null)
      setFieldErrors({})
    }
  }

  // Cargar entidades una sola vez al abrir
  useEffect(() => {
    if (isOpen) {
      billeteraService.getEntidades().then(setEntidades).catch(console.error)
    }
  }, [isOpen])

  useEffect(() => {
    if (isEditingName && nameInputRef.current) {
      nameInputRef.current.focus()
      const len = nameInputRef.current.value.length
      nameInputRef.current.setSelectionRange(len, len)
    }
  }, [isEditingName])

  // Entidad info según catálogo
  const entidadInfo = useMemo(() => {
    if (!bankSeleccionado || bankSeleccionado.id === 'custom') return null
    return entidades.find((e) => e.id === bankSeleccionado.id) || null
  }, [entidades, bankSeleccionado])

  const estimacionValida = useMemo(() => {
    if (step !== 'form' || !bankSeleccionado || bankSeleccionado.id === 'custom' || !entidadInfo || entidadInfo.opciones.length === 0) {
      return null
    }
    return estimacion
  }, [step, bankSeleccionado, entidadInfo, estimacion])

  // Estimación de rendimiento con debounce de 400ms al cambiar saldo o cambio de entidad
  useEffect(() => {
    if (step !== 'form' || !bankSeleccionado || bankSeleccionado.id === 'custom' || !entidadInfo || entidadInfo.opciones.length === 0) {
      return
    }

    let active = true
    const timer = setTimeout(async () => {
      try {
        const res = await billeteraService.estimarRendimiento({
          saldo: saldo || 0,
          entidad_id: bankSeleccionado.id,
        })
        if (active) {
          setEstimacion(res)
        }
      } catch (err) {
        console.error('Error al estimar rendimiento', err)
      }
    }, 400)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [step, bankSeleccionado, entidadInfo, saldo])

  // Filtrado de bancos y secciones según búsqueda y categoría activa
  const bancosFiltrados = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return BANKS.filter((b) => {
      const matchesSearch = !q || b.nombre.toLowerCase().includes(q)
      const matchesCat = !categoriaFiltro || b.tipo === categoriaFiltro
      return matchesSearch && matchesCat
    })
  }, [searchQuery, categoriaFiltro])

  const sinResultados = bancosFiltrados.length === 0

  const seccionesAMostrar = useMemo(() => {
    if (searchQuery.trim()) return BANK_SECTIONS
    if (!categoriaFiltro) return BANK_SECTIONS
    return BANK_SECTIONS.filter((s) => s.tipo === categoriaFiltro)
  }, [searchQuery, categoriaFiltro])

  // Billetera principal actual
  const billeteraPrincipalActual = billeterasActuales.find((b) => b.es_principal)

  // Seleccionar banco y pasar al form
  const handleSelectBank = (bank: BankDefinition) => {
    dispatch({ type: 'SELECT_BANK', bank })
  }

  const handleBack = () => {
    dispatch({ type: 'SET_FIELD', field: 'isEditingName', value: false })
    dispatch({ type: 'SET_STEP', step: 'picker', direction: 'back' })
  }

  // Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return
    setFieldErrors({})
    const finalNombre = nombre.trim() || (!isCustom ? (bankSeleccionado?.nombre || '') : '')
    if (!bankSeleccionado || !finalNombre) {
      if (!finalNombre) {
        dispatch({ type: 'SET_FIELD', field: 'isEditingName', value: true })
      }
      return
    }
    dispatch({ type: 'SET_FIELD', field: 'isSubmitting', value: true })
    const hoy = todayLocal()
    let fechaFinal: string | null = null
    if (saldo && saldo > 0 && tipoPuntoPartida === 'ciclo' && mostrarOpcionCiclo) {
      const fCiclo = fechaSaldoCiclo || periodo?.fecha_inicio || ''
      if (fCiclo && fCiclo !== hoy) {
        fechaFinal = fCiclo
      }
    }
    try {
      await onCrear({
        nombre: nombre.trim(),
        moneda,
        saldo_inicial: saldo || 0,
        es_principal: esPrincipal,
        es_inversion: esInversion,
        bank_id: bankSeleccionado.id === 'custom' ? null : bankSeleccionado.id,
        fecha_saldo: fechaFinal,
      })
      onClose()
    } catch (err) {
      const porCampo = erroresPorCampo(err)
      if (Object.keys(porCampo).length > 0) {
        setFieldErrors(porCampo)
        if (porCampo.nombre) {
          dispatch({ type: 'SET_FIELD', field: 'isEditingName', value: true })
        }
        requestAnimationFrame(() => {
          enfocarPrimerError(formRef.current, Object.keys(porCampo))
        })
        return
      }
      throw err
    } finally {
      dispatch({ type: 'SET_FIELD', field: 'isSubmitting', value: false })
    }
  }

  const mostrarTarjetaRendimiento = Boolean(
    bankSeleccionado && bankSeleccionado.id !== 'custom' && bankSeleccionado.tipo !== 'efectivo' && entidadInfo && entidadInfo.opciones.length > 0
  )


  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      showHeader={false}
      noPadding
      autoHeight
      className={styles.modal}
      ariaLabel="Agregar billetera"
    >
      <div className={styles.modalRoot}>
        {/* Indicador de pasos */}
        <div className={styles.stepIndicator} aria-hidden="true">
          <div className={`${styles.dot} ${step === 'picker' ? styles.dotActive : styles.dotInactive}`} />
          <div className={`${styles.dot} ${step === 'form' ? styles.dotActive : styles.dotInactive}`} />
        </div>

        {/* Contenedor con transición de slides y altura adaptativa */}
        <div className={styles.slidesContainer} data-modal-frame>
        {/* ── PASO 1: PICKER ── */}
        <div
          className={`${styles.slide} ${
            step === 'picker'
              ? styles.slideVisible
              : slideDirection === 'forward'
              ? styles.slideExitLeft
              : styles.slideExitRight
          }`}
          data-modal-frame
        >
          {/* Cuerpo scrolleable que incluye el header */}
          <div className={styles.pickerBody}>
            {/* Header del picker */}
            <div className={styles.pickerHeader}>
              <div className={styles.headerTopRow}>
                <h2 className={styles.pickerTitle}>¿Dónde tenés tu plata?</h2>
                <IconButton
                  variant="close"
                  size="md"
                  onClick={onClose}
                  aria-label="Cerrar"
                />
              </div>

              {/* Búsqueda */}
              <Input
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                icon={<Search size={15} strokeWidth={1.75} aria-hidden="true" />}
                aria-label="Buscar banco o billetera"
                placeholder="Buscar banco o billetera..."
                value={searchQuery}
                onChange={(e) => dispatch({ type: 'SET_SEARCH', query: e.target.value })}
                autoFocus={esPunteroFino()}
                rightSlot={
                  searchQuery ? (
                    <IconButton
                      variant="ghost"
                      size="sm"
                      onClick={() => dispatch({ type: 'SET_SEARCH', query: '' })}
                      aria-label="Limpiar búsqueda"
                    >
                      <X size={13} aria-hidden="true" />
                    </IconButton>
                  ) : undefined
                }
              />

              {/* Filtro rápido por categoría (Chips) */}
              <div
                className={styles.categoryChipsWrap}
                role="tablist"
                aria-label="Filtrar por categoría"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={categoriaFiltro === null}
                  className={`${styles.categoryChip} ${categoriaFiltro === null ? styles.categoryChipActive : ''}`}
                  onClick={() => setCategoriaFiltro(null)}
                >
                  Todos
                </button>
                {CATEGORIAS_BANCOS.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={categoriaFiltro === cat.id}
                    className={`${styles.categoryChip} ${categoriaFiltro === cat.id ? styles.categoryChipActive : ''}`}
                    onClick={() =>
                      setCategoriaFiltro((prev) => (prev === cat.id ? null : cat.id))
                    }
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {sinResultados ? (
              <div className={styles.noResults}>
                <p className={styles.noResultsText}>
                  No encontramos ese banco.
                </p>
                <p className={styles.noResultsSub}>
                  Podés agregarlo como billetera personalizada.
                </p>
                <button
                  type="button"
                  className={styles.customBtn}
                  onClick={() => handleSelectBank(BANK_CUSTOM)}
                >
                  Agregar billetera personalizada
                </button>
              </div>
            ) : (
              <>
                {seccionesAMostrar.map((section) => {
                  const bancosDeSeccion = bancosFiltrados.filter(
                    (b) => b.tipo === section.tipo,
                  )
                  if (bancosDeSeccion.length === 0) return null
                  return (
                    <div key={section.tipo} className={styles.section}>
                      <p className={styles.sectionLabel}>{section.titulo}</p>
                      <div className={styles.pickerGrid}>
                        {bancosDeSeccion.map((bank) => (
                          <BankPickerItem
                            key={bank.id}
                            bank={bank}
                            onSelect={handleSelectBank}
                          />
                        ))}
                      </div>
                    </div>
                  )
                })}

                {/* Opción "Otra" */}
                <div className={styles.section}>
                  <button
                    type="button"
                    className={styles.otraBtn}
                    onClick={() => handleSelectBank(BANK_CUSTOM)}
                  >
                    + Otra billetera
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* ── PASO 2: FORMULARIO ── */}
        <div
          className={`${styles.slide} ${
            step === 'form'
              ? styles.slideVisible
              : slideDirection === 'forward'
              ? styles.slideEnterRight
              : styles.slideEnterLeft
          }`}
          data-modal-frame
        >
          {bankSeleccionado && (
            <form ref={formRef} onSubmit={handleSubmit} noValidate className={styles.formContainer} data-modal-frame>
              {/* Cuerpo scrolleable que incluye el header */}
              <div className={styles.formBody}>
                {/* Header del form */}
                <div className={styles.formHeader}>
                  <IconButton
                    variant="subtle"
                    size="md"
                    onClick={handleBack}
                    aria-label="Volver al picker"
                  >
                    <ChevronLeft size={20} strokeWidth={1.75} aria-hidden="true" />
                  </IconButton>

                  {/* Preview del banco */}
                  <div className={styles.bankPreview}>
                    {isCustom ? (
                      <div
                        className={styles.bankPreviewIcon}
                        data-color-hex={colorCustom}
                      >
                        <span className={styles.bankPreviewIconInitials}>
                          {getInitials(nombre || 'Mi')}
                        </span>
                      </div>
                    ) : (
                      <PickerLogo bank={bankSeleccionado} size={36} />
                    )}
                    <div className={styles.bankPreviewInfo}>
                      <div className={styles.bankPreviewNombreRow}>
                        {isEditingName ? (
                          <div className={styles.inlineNameWrap}>
                            <input
                              ref={nameInputRef}
                              name="nombre"
                              type="text"
                              aria-label="Nombre de la billetera"
                              className={styles.inlineNameInput}
                              value={nombre}
                              onChange={(e) => dispatch({ type: 'SET_FIELD', field: 'nombre', value: e.target.value })}
                              onBlur={() => {
                                if (!nombre.trim() && !isCustom && bankSeleccionado) {
                                  dispatch({ type: 'SET_FIELD', field: 'nombre', value: bankSeleccionado.nombre })
                                }
                                dispatch({ type: 'SET_FIELD', field: 'isEditingName', value: false })
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault()
                                  if (!nombre.trim() && !isCustom && bankSeleccionado) {
                                    dispatch({ type: 'SET_FIELD', field: 'nombre', value: bankSeleccionado.nombre })
                                  }
                                  dispatch({ type: 'SET_FIELD', field: 'isEditingName', value: false })
                                } else if (e.key === 'Escape') {
                                  if (!isCustom && bankSeleccionado) {
                                    dispatch({ type: 'SET_FIELD', field: 'nombre', value: bankSeleccionado.nombre })
                                  }
                                  dispatch({ type: 'SET_FIELD', field: 'isEditingName', value: false })
                                }
                              }}
                              placeholder={isCustom ? 'Nombre de tu billetera' : bankSeleccionado.nombre}
                              maxLength={40}
                              autoFocus
                            />
                          </div>
                        ) : (
                          <button
                            type="button"
                            className={styles.bankPreviewNombreBtn}
                            onClick={() => dispatch({ type: 'SET_FIELD', field: 'isEditingName', value: true })}
                            title="Editar nombre"
                          >
                            <span className={styles.bankPreviewNombreText}>
                              {nombre.trim() || (isCustom ? 'Billetera personalizada' : bankSeleccionado.nombre)}
                            </span>
                            <span className={styles.pencilIconWrapper} aria-hidden="true">
                              <Pencil size={13} strokeWidth={2} />
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <IconButton
                    variant="close"
                    size="md"
                    onClick={onClose}
                    aria-label="Cerrar"
                  />
                </div>

                {/* Campos del form */}
                <div className={styles.formFields} data-modal-stack>
                {/* Saldo inicial (Hero MontoInput full size) */}
                <div className={styles.montoHeroField} data-modal-block>
                  <div data-modal-field>
                    <MontoInput
                      name="saldo_inicial"
                      value={saldo}
                      onChange={(v) => {
                        dispatch({ type: 'SET_FIELD', field: 'saldo', value: v })
                        if (fieldErrors.saldo_inicial) setFieldErrors((prev) => ({ ...prev, saldo_inicial: '' }))
                      }}
                      moneda={moneda}
                      onMonedaChange={(m) => dispatch({ type: 'SET_FIELD', field: 'moneda', value: m })}
                      placeholder="0"
                      allowDecimals
                      autoFocus={esPunteroFino()}
                      error={fieldErrors.saldo_inicial}
                    />

                    {(!saldo || saldo <= 0) ? (
                      <p className={styles.montoHint}>
                        Sin saldo: todo lo que cargues suma o resta.
                      </p>
                    ) : (
                      <div className={styles.cicloOptionsBlock}>
                        {mostrarOpcionCiclo && (
                          <SegmentedControl<'hoy' | 'ciclo'>
                            ariaLabel="Punto de partida del saldo"
                            fullWidth
                            size="lg"
                            value={tipoPuntoPartida}
                            onChange={(val) => setTipoPuntoPartida(val)}
                            options={[
                              { value: 'hoy', label: 'Lo que tengo hoy' },
                              { value: 'ciclo', label: 'Con lo que arranqué el ciclo' },
                            ]}
                          />
                        )}
                        <p className={styles.montoHint}>
                          <TextoConAyuda
                            texto={
                              tipoPuntoPartida === 'ciclo' && mostrarOpcionCiclo
                                ? `Saldo al ${formatFechaDDMMAAAA(fechaSaldoCiclo)}. ` +
                                  'Cambia desde esa fecha.'
                                : 'Los gastos anteriores no lo cambian.'
                            }
                            ayuda={AYUDAS.fechaSaldo}
                          />
                        </p>
                        {tipoPuntoPartida === 'ciclo' && mostrarOpcionCiclo && (
                          <div className={styles.dateInputWrapper}>
                            <DateInput
                              id="billetera-fecha-saldo"
                              name="fecha_saldo"
                              value={fechaSaldoCiclo}
                              max={todayLocal()}
                              onChange={(val) => {
                                setFechaSaldoManual(val)
                                if (fieldErrors.fecha_saldo) setFieldErrors((prev) => ({ ...prev, fecha_saldo: '' }))
                              }}
                              error={fieldErrors.fecha_saldo}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Card 1: Rendimiento (TNA) automático */}
                {mostrarTarjetaRendimiento && (
                  <div data-modal-block>
                    <div className={styles.settingCard}>
                      <div className={`${styles.settingIconBox} ${styles.iconBoxPrimary}`}>
                        <TrendingUp size={18} strokeWidth={2} />
                      </div>
                      <div className={styles.settingInfo}>
                        <div className={styles.settingLabelRow}>
                          <span className={styles.settingLabel}>
                            <TextoConAyuda
                              texto="Cuánto rinde por año"
                              ayuda={AYUDAS.rendimientoPorAno}
                            />
                          </span>
                          {estimacionValida?.tna != null && !estimacionValida.vieja && (
                            <span className={styles.badgePillGold}>
                              {estimacionValida.tna}% por año
                            </span>
                          )}
                        </div>
                        {estimacionValida?.vieja ? (
                          <span className={styles.settingSub}>
                            No está disponible la tasa actualizada de{' '}
                            {entidadInfo?.nombre || bankSeleccionado.nombre}.
                          </span>
                        ) : entidadInfo?.clave_base === null && (!estimacionValida || estimacionValida.tna == null) ? (
                          <span className={styles.tasaDatoSmall}>
                            Podés elegir tu tasa después en Editar &gt; Opciones avanzadas.
                          </span>
                        ) : (
                          <>
                            {(saldo || 0) > 0 && estimacionValida?.por_dia != null && (
                              <span className={`${styles.settingSub} ${styles.settingSubHighlight}`}>
                                +{formatMonto(estimacionValida.por_dia, moneda)} por día
                              </span>
                            )}
                            {estimacionValida?.fecha_dato && (
                              <span className={styles.tasaDatoSmall}>
                                Tasa de hoy de {entidadInfo?.nombre || bankSeleccionado.nombre}, dato del {formatDiaMes(estimacionValida.fecha_dato)}.{estimacionValida.tope ? ` Rinde hasta ${formatMonto(estimacionValida.tope, moneda)}.` : ''}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Panel de configuración inteligente & interactivo */}
                <div className={styles.settingsCardsList} data-modal-options>


                  {/* Card 2: Marcar como principal */}
                  <div
                    className={`${styles.settingCard} ${
                      esPrincipal ? styles.settingCardActiveGold : ''
                    }`}
                  >
                    <div
                      className={`${styles.settingIconBox} ${
                        esPrincipal ? styles.iconBoxGold : styles.iconBoxDefault
                      }`}
                    >
                      <Star size={18} strokeWidth={2} className={esPrincipal ? styles.starFilled : ''} />
                    </div>
                    <div className={styles.settingInfo}>
                      <div className={styles.settingLabelRow}>
                        <label htmlFor={principalSwitchId} className={styles.settingLabel}>Marcar como principal</label>
                        {esPrincipal && <span className={styles.badgePillGold}>Principal</span>}
                      </div>
                      <span className={styles.settingSub}>
                        Usar por defecto en transacciones
                      </span>
                    </div>
                    <Switch
                      id={principalSwitchId}
                      size="sm"
                      checked={esPrincipal}
                      onChange={(checked) => dispatch({ type: 'SET_FIELD', field: 'esPrincipal', value: checked })}
                      aria-label="Marcar como billetera principal"
                    />
                  </div>

                  {/* Card 3: Cuenta de inversión */}
                  <div
                    className={`${styles.settingCard} ${
                      esInversion ? styles.settingCardActiveGreen : ''
                    }`}
                  >
                    <div
                      className={`${styles.settingIconBox} ${
                        esInversion ? styles.iconBoxGreen : styles.iconBoxDefault
                      }`}
                    >
                      <Landmark size={18} strokeWidth={2} />
                    </div>
                    <div className={styles.settingInfo}>
                      <div className={styles.settingLabelRow}>
                        <label htmlFor={inversionSwitchId} className={styles.settingLabel}>Cuenta de inversión</label>
                        {esInversion && <span className={styles.badgePillGreen}>Inversión</span>}
                      </div>
                      <span className={styles.settingSub}>
                        <TextoConAyuda
                          texto="Para rendimientos o ahorro a largo plazo"
                          ayuda={AYUDAS.cuentaInversion}
                        />
                      </span>
                    </div>
                    <Switch
                      id={inversionSwitchId}
                      size="sm"
                      checked={esInversion}
                      onChange={(checked) => dispatch({ type: 'SET_FIELD', field: 'esInversion', value: checked })}
                      aria-label="Marcar como cuenta de inversión"
                    />
                  </div>
                </div>

                {/* Color — solo para billetera personalizada */}
                {isCustom && (
                  <div className={styles.formField} role="group" aria-labelledby={colorLabelId}>
                    <span id={colorLabelId} className={styles.fieldLabel}>Color</span>
                    <div className={styles.colorPicker}>
                      {CUSTOM_COLORS.map((color) => (
                        <button
                          key={color}
                          type="button"
                          className={styles.colorSwatch}
                          data-color-hex={color}
                          onClick={() => dispatch({ type: 'SET_FIELD', field: 'colorCustom', value: color })}
                          aria-label={`Color ${color}`}
                        >
                          {colorCustom === color && (
                            <Check size={12} strokeWidth={2.5} color="var(--primary-contrast)" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Advertencia si ya hay una principal */}
                {esPrincipal && billeteraPrincipalActual && (
                  <div className={styles.warningBox}>
                    <span className={styles.warningIcon} aria-hidden="true">
                      <AlertTriangle size={15} strokeWidth={2} />
                    </span>
                    <p className={styles.warningText}>
                      Esto va a quitar el estado principal de{' '}
                      <strong>{billeteraPrincipalActual.nombre}</strong>.
                    </p>
                  </div>
                )}
              </div>
            </div>

              {/* Footer fijo */}
              <div className={modalStyles.footer}>
                <ModalFooter
                  secondary={
                    <Button
                      type="button"
                      variant="secondary"
                      fullWidth
                      onClick={onClose}
                      disabled={isSubmitting}
                    >
                      Cancelar
                    </Button>
                  }
                  primary={
                    <Button
                      type="submit"
                      variant="primary"
                      fullWidth
                      loading={isSubmitting}
                      disabled={!nombre.trim() && isCustom}
                    >
                      Crear billetera
                    </Button>
                  }
                />
              </div>
            </form>
          )}
        </div>
      </div>
      </div>
    </Modal>
  )
}
