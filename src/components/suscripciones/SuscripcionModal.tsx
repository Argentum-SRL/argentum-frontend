import React, { useState, useMemo, useEffect, useReducer, useRef, useCallback, useId } from 'react'
import { esPunteroFino } from '@/utils/foco'
import { X, ChevronLeft, Search, Pencil, CreditCard, Wallet, Plus } from '@/components/ui/icons'
import { nombreInicial, preseleccionCategoria } from '@/lib/utils/sugerirCategoriaSuscripcion'
import { ICONOS_GENERICOS, CATALOGO_SUSCRIPCIONES, CATEGORIAS_CATALOGO } from '@/lib/constants/suscripciones'
import type { ServicioCatalogo } from '@/lib/constants/suscripciones'
import Modal from '@/components/ui/Modal/Modal'
import { sileo } from 'sileo'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import { useBorrador } from '@/hooks/useBorrador'
import modalStyles from '@/components/ui/Modal/Modal.module.css'
import { DateInput, EmptyState, MontoFit, Button, IconButton, ModalFooter, Input, StepTransition, type StepTransitionDirection } from '@/components/ui'
import { useSimularSuscripcion } from './useSimularSuscripcion'
import MontoInput from '@/components/ui/MontoInput/MontoInput'
import SegmentedControl from '@/components/ui/SegmentedControl'
import SelectableSurface from '@/components/ui/SelectableSurface'
import BilleteraCard from '@/components/billeteras/BilleteraCard'
import RealCardPreview from '@/components/tarjetas/RealCardPreview'
import { RED_LABEL } from '@/lib/utils/tarjeta.utils'
import { sortBilleteras } from '@/lib/utils/billeteras.utils'
import { setCachedSuscripciones } from '@/lib/utils/movimientoVisual.utils'
import suscripcionService from '@/services/suscripcion.service'
import billeteraService from '@/services/billetera.service'
import tarjetaService from '@/services/tarjeta.service'
import categoriaService from '@/services/categoria.service'
import type {
  Billetera,
  TarjetaCredito,
  Categoria,
  Suscripcion,
  SuscripcionCreate,
  SuscripcionUpdate,
} from '@/types'
import styles from './SuscripcionModal.module.css'
import { cuentasPara, nombreCuenta } from '@/lib/utils/cuentas.utils'

export interface SuscripcionModalProps {
  open: boolean
  onClose: () => void
  suscripcion?: Suscripcion | null
  onSuccess: () => void
}

type ModalStep = 1 | 2 | 3
type FrecuenciaType = 'mensual' | 'bimestral' | 'trimestral' | 'semestral' | 'anual'

interface ModalState {
  step: ModalStep
  slideDirection: 'forward' | 'back'
  searchQuery: string
  servicioId: string | null
  nombre: string
  monto: number | null
  moneda: 'ARS' | 'USD'
  frecuencia: FrecuenciaType
  proximo_cobro: string
  metodoCobro: 'debito' | 'tarjeta'
  billeteraId: string
  tarjetaId: string
  categoriaId: string
  subcategoriaId: string
  isEdit: boolean
  isSubmitting: boolean
  isEditingName: boolean
}

type ModalAction =
  | { type: 'RESET'; data?: Suscripcion | null; defaultBilleteraId?: string; defaultTarjetaId?: string }
  | { type: 'SET_STEP'; step: ModalStep; direction?: 'forward' | 'back' }
  | { type: 'SELECT_SERVICIO'; servicio: ServicioCatalogo | null; nombre: string }
  | { type: 'SET_SEARCH'; query: string }
  | { type: 'SET_DEFAULT_PAYMENT_METHODS'; defaultBilleteraId?: string; defaultTarjetaId?: string }
  | { [K in keyof ModalState]: { type: 'SET_FIELD'; field: K; value: ModalState[K] } }[keyof ModalState]

function getHoyLocal(): string {
  const d = new Date()
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getInitialFormState(suscripcion?: Suscripcion | null): ModalState {
  if (suscripcion) {
    const matchingService = CATALOGO_SUSCRIPCIONES.find(
      (s) =>
        s.nombre.toLowerCase() === suscripcion.nombre.toLowerCase() ||
        s.id.toLowerCase() === suscripcion.nombre.toLowerCase()
    )
    return {
      step: 2,
      slideDirection: 'forward',
      searchQuery: '',
      servicioId: matchingService?.id || 'other',
      nombre: suscripcion.nombre,
      monto: suscripcion.precio_actual?.monto || null,
      moneda: (suscripcion.precio_actual?.moneda as 'ARS' | 'USD') || 'ARS',
      frecuencia: (suscripcion.frecuencia as FrecuenciaType) || 'mensual',
      proximo_cobro: suscripcion.proximo_cobro || getHoyLocal(),
      metodoCobro: suscripcion.tarjeta_id ? 'tarjeta' : 'debito',
      tarjetaId: suscripcion.tarjeta_id || '',
      billeteraId: suscripcion.billetera_id || '',
      categoriaId: suscripcion.categoria_id || '',
      subcategoriaId: suscripcion.subcategoria_id || '',
      isEdit: true,
      isSubmitting: false,
      isEditingName: false,
    }
  }

  return {
    step: 1,
    slideDirection: 'forward',
    searchQuery: '',
    servicioId: null,
    nombre: '',
    monto: null,
    moneda: 'ARS',
    frecuencia: 'mensual',
    proximo_cobro: getHoyLocal(),
    metodoCobro: 'debito',
    billeteraId: '',
    tarjetaId: '',
    categoriaId: '',
    subcategoriaId: '',
    isEdit: false,
    isSubmitting: false,
    isEditingName: false,
  }
}

function modalReducer(state: ModalState, action: ModalAction): ModalState {
  switch (action.type) {
    case 'RESET': {
      const base = getInitialFormState(action.data)
      return {
        ...base,
        billeteraId: base.billeteraId || action.defaultBilleteraId || '',
        tarjetaId: base.tarjetaId || action.defaultTarjetaId || '',
      }
    }
    case 'SET_STEP':
      return {
        ...state,
        step: action.step,
        slideDirection: action.direction || state.slideDirection,
      }
    case 'SELECT_SERVICIO':
      return {
        ...state,
        servicioId: action.servicio ? action.servicio.id : 'other',
        nombre: action.nombre,
        frecuencia: (action.servicio?.frecuenciaDefault as FrecuenciaType) || state.frecuencia,
        slideDirection: 'forward',
        step: 2,
        isEditingName: !action.servicio,
      }
    case 'SET_SEARCH':
      return { ...state, searchQuery: action.query }
    case 'SET_DEFAULT_PAYMENT_METHODS':
      return {
        ...state,
        billeteraId: state.billeteraId || action.defaultBilleteraId || '',
        tarjetaId: state.tarjetaId || action.defaultTarjetaId || '',
      }
    case 'SET_FIELD':
      return { ...state, [action.field]: action.value }
    default:
      return state
  }
}

// ── Clasificación óptica de identidades visuales ─────────────────────────────

type LogoVisualType = 'app-squircle' | 'round-emblem' | 'youtube-pill' | 'tidal' | 'glyph'

function getLogoVisualType(serviceId?: string | null): LogoVisualType {
  if (!serviceId) return 'glyph'
  const id = serviceId.toLowerCase()
  if (id === 'youtubepremium') return 'youtube-pill'
  if (id === 'tidal') return 'tidal'
  if (['spotify', 'youtubemusic', 'netflix', 'appletv', 'paramount', 'hbomax', 'plutotv', 'peacock', 'discord'].includes(id)) {
    return 'round-emblem'
  }
  if ([
    'applemusic', 'amazonmusic', 'deezer', 'primevideo', 'crunchyroll', 'twitch', 'kick',
    'rakutenviki', 'canva', 'chatgpt', 'duolingo', 'xbox', 'linkedin', 'meli', 'rappi',
    'pedidosya', 'playstation', 'dropbox', 'adobe', 'copilot', 'microsoft365', 'ubisoft'
  ].includes(id)) {
    return 'app-squircle'
  }
  return 'glyph'
}

// ── Logo del servicio ─────────────────────────────────────────────────────────

interface ServiceLogoProps {
  servicio?: ServicioCatalogo | null
  nombre: string
  size?: 40 | 36
  failedLogos?: Record<string, boolean>
  onLogoError?: (id: string) => void
}

function ServiceLogo({
  servicio,
  nombre,
  size = 40,
  failedLogos = {},
  onLogoError,
}: ServiceLogoProps) {
  const isCompact = size === 36
  const slotClass = isCompact ? styles.logoSlot36 : styles.logoSlot40
  const hasLogo = servicio?.logoPath && !failedLogos[servicio.id]

  if (hasLogo && servicio?.logoPath) {
    const visualType = getLogoVisualType(servicio.id)

    let imgClass = styles.logoImgGlyph
    if (visualType === 'app-squircle') {
      imgClass = styles.logoImgAppSquircle
    } else if (visualType === 'round-emblem') {
      imgClass = styles.logoImgRoundEmblem
    } else if (visualType === 'youtube-pill') {
      imgClass = styles.logoImgYoutubePill
    } else if (visualType === 'tidal') {
      imgClass = styles.logoImgTidal
    }

    return (
      <div className={`${styles.serviceIconSlot} ${slotClass}`}>
        <img
          src={servicio.logoPath}
          alt={servicio.nombre}
          className={imgClass}
          onError={() => onLogoError?.(servicio.id)}
        />
      </div>
    )
  }

  if (servicio?.icono && ICONOS_GENERICOS[servicio.icono]) {
    const IconComp = ICONOS_GENERICOS[servicio.icono]
    return (
      <div className={`${styles.serviceIconSlot} ${slotClass}`}>
        <div className={styles.serviceIconGenericBox}>
          <IconComp size={isCompact ? 16 : 18} />
        </div>
      </div>
    )
  }

  const initial = (nombre.trim() || servicio?.nombre || 'S')[0].toUpperCase()

  return (
    <div className={`${styles.serviceIconSlot} ${slotClass}`}>
      <div className={styles.serviceIconGenericBox}>
        <span className={styles.serviceInitialText}>{initial}</span>
      </div>
    </div>
  )
}

// ── Item del catálogo ─────────────────────────────────────────────────────────

function SuscripcionPickerItem({
  servicio,
  onSelect,
  failedLogos,
  onLogoError,
}: {
  servicio: ServicioCatalogo
  onSelect: (servicio: ServicioCatalogo) => void
  failedLogos: Record<string, boolean>
  onLogoError: (id: string) => void
}) {
  return (
    <button
      type="button"
      className={styles.pickerCard}
      onClick={() => onSelect(servicio)}
      aria-label={`Seleccionar ${servicio.nombre}`}
    >
      <ServiceLogo
        servicio={servicio}
        nombre={servicio.nombre}
        size={36}
        failedLogos={failedLogos}
        onLogoError={onLogoError}
      />
      <span className={styles.pickerCardTitle} title={servicio.nombre}>{servicio.nombre}</span>
    </button>
  )
}

// ── Modal Principal ───────────────────────────────────────────────────────────

export default function SuscripcionModal({
  open,
  onClose,
  suscripcion,
  onSuccess,
}: SuscripcionModalProps) {
  const [state, dispatch] = useReducer(modalReducer, suscripcion, getInitialFormState)
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const nameInputRef = useRef<HTMLInputElement>(null)
  const slidesRef = useRef<HTMLDivElement>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const uid = useId()
  const metodoCobroLabelId = `${uid}-metodo-cobro`
  const cuentaCobroLabelId = `${uid}-cuenta-cobro`
  const frecuenciaLabelId = `${uid}-frecuencia`

  const [billeteras, setBilleteras] = useState<Billetera[]>([])
  const [tarjetas, setTarjetas] = useState<TarjetaCredito[]>([])
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [failedLogos, setFailedLogos] = useState<Record<string, boolean>>({})

  const {
    step,
    slideDirection,
    searchQuery,
    servicioId,
    nombre,
    monto,
    moneda,
    frecuencia,
    proximo_cobro,
    metodoCobro,
    billeteraId,
    tarjetaId,
    categoriaId,
    subcategoriaId,
    isEdit,
    isSubmitting,
    isEditingName,
  } = state
  const stepDirection: StepTransitionDirection = slideDirection === 'back' ? 'backward' : 'forward'

  const [prevOpen, setPrevOpen] = useState(open)
  const [prevSuscripcion, setPrevSuscripcion] = useState(suscripcion)

  if (open !== prevOpen || suscripcion !== prevSuscripcion) {
    setPrevOpen(open)
    setPrevSuscripcion(suscripcion)
    if (open) {
      setFieldErrors({})
      dispatch({ type: 'RESET', data: suscripcion })
    }
  }

  // Cargar billeteras, tarjetas, categorías y cotización al abrir
  useEffect(() => {
    let isMounted = true
    const loadInitialData = async () => {
      try {
        const [b, t, c] = (await Promise.all([
          billeteraService.list(),
          tarjetaService.getTarjetas(),
          categoriaService.getCategorias(),
        ])) as [Billetera[], TarjetaCredito[], Categoria[]]
        if (!isMounted) return

        const bancarias = b.filter((x) => !x.es_efectivo && x.estado === 'activa')
        const guardada = suscripcion?.billetera_id
        const validBilleteras = sortBilleteras(cuentasPara(bancarias, 'gasto', guardada))
        const validTarjetas = t.filter((x) => x.estado === 'activa')
        setBilleteras(validBilleteras)
        setTarjetas(validTarjetas)
        setCategorias(c)

        const defB = validBilleteras.find((x) => x.es_principal)?.id || validBilleteras[0]?.id || ''
        const defT = validTarjetas[0]?.id || ''

        dispatch({
          type: 'SET_DEFAULT_PAYMENT_METHODS',
          defaultBilleteraId: defB,
          defaultTarjetaId: defT,
        })
      } catch (error) {
        console.error('Error al cargar datos en SuscripcionModal', error)
      }
    }

    if (open) {
      void loadInitialData()
    }
    return () => {
      isMounted = false
    }
  }, [open, suscripcion])

  // Foco al editar nombre en el encabezado
  useEffect(() => {
    if (isEditingName && nameInputRef.current) {
      nameInputRef.current.focus()
      const len = nameInputRef.current.value.length
      nameInputRef.current.setSelectionRange(len, len)
    }
  }, [isEditingName])

  // Servicio seleccionado del catálogo
  const serv = useMemo(() => {
    if (!servicioId || servicioId === 'other') {
      return CATALOGO_SUSCRIPCIONES.find(
        (s) => s.nombre.toLowerCase() === nombre.trim().toLowerCase()
      ) || null
    }
    return CATALOGO_SUSCRIPCIONES.find((s) => s.id === servicioId) || null
  }, [servicioId, nombre])

  // Medio de pago seleccionado y cálculo de equivalente en moneda alternativa
  const selectedMedio = useMemo(() => {
    if (metodoCobro === 'tarjeta') {
      return tarjetas.find((t) => t.id === tarjetaId)
    }
    return billeteras.find((b) => b.id === billeteraId)
  }, [metodoCobro, tarjetaId, billeteraId, tarjetas, billeteras])

  const medioMoneda = selectedMedio?.moneda as 'ARS' | 'USD' | undefined
  const { equivalenteEstimado, costoMensual } = useSimularSuscripcion(
    open,
    monto,
    moneda,
    frecuencia,
    medioMoneda
  )

  // Filtro de categoría rápida en picker
  const [categoriaFiltro, setCategoriaFiltro] = useState<string | null>(null)

  // Catálogo filtrado por búsqueda
  const catalogoFiltrado = useMemo(() => {
    if (!searchQuery.trim()) return CATALOGO_SUSCRIPCIONES
    const q = searchQuery.toLowerCase().trim()
    return CATALOGO_SUSCRIPCIONES.filter((s) => s.nombre.toLowerCase().includes(q))
  }, [searchQuery])

  const sinResultados = catalogoFiltrado.length === 0

  const categoriasAMostrar = useMemo(() => {
    if (searchQuery.trim()) return CATEGORIAS_CATALOGO
    if (!categoriaFiltro) return CATEGORIAS_CATALOGO
    return CATEGORIAS_CATALOGO.filter((c) => c.label === categoriaFiltro)
  }, [searchQuery, categoriaFiltro])

  // Scroll automático a la tarjeta / billetera activa en el carrusel
  useEffect(() => {
    if (!open || step !== 2) return
    const idToScroll = metodoCobro === 'tarjeta' ? tarjetaId : billeteraId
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
    }, 150)

    return () => clearTimeout(timer)
  }, [billeteraId, tarjetaId, metodoCobro, step, open])

  // Resolución de IDs de categoría y subcategoría para sincronización
  const resolverIdsCategoria = useCallback(
    async (catNombre: string, subcatNombre?: string | null) => {
      let cats = categorias
      if (cats.length === 0) {
        try {
          cats = await categoriaService.getCategorias()
          setCategorias(cats)
        } catch {
          return { catId: '', subId: '' }
        }
      }
      const norm = (s: string) =>
        s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()
      const egresoCats = cats.filter((c) => c.tipo === 'egreso')
      const cat =
        egresoCats.find((c) => norm(c.nombre) === norm(catNombre)) ||
        egresoCats.find((c) => norm(c.nombre) === 'otros')
      if (!cat) return { catId: '', subId: '' }

      let subId = ''
      if (subcatNombre) {
        try {
          const subcats = await categoriaService.getSubcategorias(cat.id)
          const sub = subcats.find((s) => norm(s.nombre) === norm(subcatNombre))
          if (sub) subId = sub.id
        } catch {
          /* ignore */
        }
      }
      return { catId: cat.id, subId }
    },
    [categorias]
  )

  // Acciones de navegación y selección
  const handleSelectServicio = async (s: ServicioCatalogo) => {
    const nInicial = nombreInicial(s)
    dispatch({ type: 'SELECT_SERVICIO', servicio: s, nombre: nInicial })

    const pre = preseleccionCategoria(s, nInicial)
    const res = await resolverIdsCategoria(pre.categoria, pre.subcategoria)
    dispatch({ type: 'SET_FIELD', field: 'categoriaId', value: res.catId })
    dispatch({ type: 'SET_FIELD', field: 'subcategoriaId', value: res.subId })
  }

  const handleSelectCustom = () => {
    dispatch({ type: 'SELECT_SERVICIO', servicio: null, nombre: '' })
  }

  const handleBackToStep1 = () => {
    dispatch({ type: 'SET_FIELD', field: 'isEditingName', value: false })
    dispatch({ type: 'SET_STEP', step: 1, direction: 'back' })
  }

  const handleBackToStep2 = () => {
    dispatch({ type: 'SET_FIELD', field: 'isEditingName', value: false })
    dispatch({ type: 'SET_STEP', step: 2, direction: 'back' })
  }

  const handleGoToStep3 = (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!monto || !nombre.trim()) return
    dispatch({ type: 'SET_FIELD', field: 'isEditingName', value: false })
    dispatch({ type: 'SET_STEP', step: 3, direction: 'forward' })
  }

  const handleCommitName = async (newName: string) => {
    const trimmed = newName.trim()
    if (!trimmed) {
      const fallback = serv?.nombre || suscripcion?.nombre || 'Suscripción'
      dispatch({ type: 'SET_FIELD', field: 'nombre', value: fallback })
    } else {
      dispatch({ type: 'SET_FIELD', field: 'nombre', value: trimmed })
      if (!isEdit) {
        const target = serv || 'other'
        const pre = preseleccionCategoria(target, trimmed)
        if (pre.categoria) {
          const res = await resolverIdsCategoria(pre.categoria, pre.subcategoria)
          dispatch({ type: 'SET_FIELD', field: 'categoriaId', value: res.catId })
          dispatch({ type: 'SET_FIELD', field: 'subcategoriaId', value: res.subId })
        }
      }
    }
    dispatch({ type: 'SET_FIELD', field: 'isEditingName', value: false })
  }

  // Guardar suscripción (Crear / Actualizar)
  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (isSubmitting) return
    setFieldErrors({})
    if (!monto || !nombre.trim()) {
      if (!nombre.trim()) {
        dispatch({ type: 'SET_FIELD', field: 'isEditingName', value: true })
      } else if (!monto) {
        sileo.error({ title: 'Completá los datos que faltan.' })
      }
      return
    }

    const hoyLocal = getHoyLocal()
    if (proximo_cobro < hoyLocal) {
      sileo.error({ title: 'La fecha tiene que ser hoy o más adelante.' })
      return
    }

    dispatch({ type: 'SET_FIELD', field: 'isSubmitting', value: true })
    try {
      const payload: SuscripcionCreate | SuscripcionUpdate = {
        nombre: nombre.trim(),
        categoria_id: categoriaId || null,
        subcategoria_id: subcategoriaId || null,
        frecuencia,
        proximo_cobro,
        monto,
        moneda,
        billetera_id: metodoCobro === 'debito' && billeteraId ? billeteraId : null,
        tarjeta_id: metodoCobro === 'tarjeta' && tarjetaId ? tarjetaId : null,
      }

      if (isEdit && suscripcion) {
        await suscripcionService.updateSuscripcion(suscripcion.id, payload)
        sileo.success({ title: 'Suscripción actualizada.' })
      } else {
        await suscripcionService.createSuscripcion(payload as SuscripcionCreate)
        sileo.success({ title: 'Suscripción creada.' })
      }

      void suscripcionService.getSuscripciones().then(setCachedSuscripciones)
      limpiar()
      onSuccess()
      onClose()
    } catch (error: unknown) {
      const porCampo = erroresPorCampo(error)
      if (Object.keys(porCampo).length > 0) {
        setFieldErrors(porCampo)
        if (porCampo.monto || porCampo.nombre) {
          dispatch({ type: 'SET_STEP', step: 2, direction: 'back' })
        }
        requestAnimationFrame(() => {
          enfocarPrimerError(slidesRef.current, [
            porCampo.proximo_cobro ? 'suscripcion-proximo-cobro' : '',
            ...Object.keys(porCampo),
          ].filter(Boolean))
        })
        return
      }
      sileo.error({
        title: getErrorMessage(error, 'No se pudo guardar la suscripción. Probá de nuevo.'),
      })
    } finally {
      dispatch({ type: 'SET_FIELD', field: 'isSubmitting', value: false })
    }
  }

  const { recuperado, descartar, limpiar } = useBorrador(
    suscripcion ? `suscripcion:${suscripcion.id}` : 'suscripcion:nueva',
    { nombre, monto, moneda, frecuencia, proximo_cobro, metodoCobro, categoriaId },
    (b) => {
      for (const [k, v] of Object.entries(b)) {
        if (v !== undefined) dispatch({ type: 'SET_FIELD', field: k as never, value: v as never })
      }
      if (b.nombre) dispatch({ type: 'SET_STEP', step: 2, direction: 'forward' })
    },
    { activo: open, alDescartar: () => dispatch({ type: 'RESET', data: suscripcion || null }) }
  )

  const handleClose = () => { if (isSubmitting) return; limpiar(); onClose() }

  return (
    <Modal isOpen={open} onClose={handleClose} closeOnOverlayClick={!isSubmitting} closeOnEscape={!isSubmitting} showHeader={false} noPadding autoHeight className={styles.modal} ariaLabel={isEdit ? 'Editar suscripción' : 'Nueva suscripción'}>
      <div className={styles.modalRoot}>
        <div className={styles.stepIndicator} aria-hidden="true">
          {(isEdit ? [2, 3] : [1, 2, 3]).map((n) => (
            <div
              key={n}
              className={`${styles.dot} ${
                step === n ? styles.dotActive : styles.dotInactive
              }`}
            />
          ))}
        </div>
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

        {/* Contenedor con transición de slides y altura adaptativa */}
        <div ref={slidesRef} className={styles.slidesContainer} data-modal-frame>
          {/* ── PASO 1: PICKER (Catálogo de Servicios) ── */}
          {step === 1 && (
          <StepTransition stepKey={1} direction={stepDirection} className={styles.slide} data-modal-frame>
            <div className={styles.pickerBody}>
              {/* Header del picker */}
              <div className={styles.pickerHeader}>
                <div className={styles.headerTopRow}>
                  <h2 className={styles.pickerTitle}>¿Qué suscripción querés agregar?</h2>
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
                  aria-label="Buscar suscripción por nombre"
                  placeholder="Buscar por nombre"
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
                  {CATEGORIAS_CATALOGO.map((cat) => (
                    <button
                      key={cat.label}
                      type="button"
                      role="tab"
                      aria-selected={categoriaFiltro === cat.label}
                      className={`${styles.categoryChip} ${categoriaFiltro === cat.label ? styles.categoryChipActive : ''}`}
                      onClick={() =>
                        setCategoriaFiltro((prev) => (prev === cat.label ? null : cat.label))
                      }
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Contenido del picker */}
              {sinResultados ? (
                <EmptyState
                  variant="compact"
                  icon={Search}
                  title="No encontramos ese servicio"
                  description="Podés agregarlo como suscripción personalizada o limpiar la búsqueda."
                  actionLabel="Agregar suscripción personalizada"
                  onActionClick={handleSelectCustom}
                  secondaryActionLabel="Limpiar búsqueda"
                  onSecondaryActionClick={() => { dispatch({ type: 'SET_SEARCH', query: '' }); setCategoriaFiltro(null) }}
                />
              ) : (
                <>
                  {categoriasAMostrar.map((cat) => {
                    const items = catalogoFiltrado.filter((s) => cat.ids.includes(s.id))
                    if (items.length === 0) return null
                    const isFijos = cat.label.toLowerCase().includes('fijos')
                    return (
                      <div key={cat.label} className={styles.section}>
                        <p className={styles.sectionLabel}>{cat.label}</p>
                        <div className={isFijos ? styles.pickerGridFijos : styles.pickerGrid}>
                          {items.map((s) => (
                            <SuscripcionPickerItem
                              key={s.id}
                              servicio={s}
                              onSelect={handleSelectServicio}
                              failedLogos={failedLogos}
                              onLogoError={(id) =>
                                setFailedLogos((prev) => ({ ...prev, [id]: true }))
                              }
                            />
                          ))}
                        </div>
                      </div>
                    )
                  })}

                  {/* Opción "+ Otra suscripción" */}
                  <div className={styles.section}>
                    <button
                      type="button"
                      className={styles.otraBtn}
                      onClick={handleSelectCustom}
                    >
                      <Plus size={15} strokeWidth={2} />
                      <span>Agregar suscripción personalizada</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </StepTransition>
          )}

          {/* ── PASO 2: MONTO Y MÉTODO DE COBRO ── */}
          {step === 2 && (
          <StepTransition stepKey={2} direction={stepDirection} className={styles.slide} data-modal-frame>
            <form onSubmit={handleGoToStep3} noValidate className={styles.formContainer} data-modal-frame>
              {/* Cuerpo scrolleable del paso 2 que incluye el header */}
              <div className={styles.formBody}>
                {/* Header del formulario */}
                <div className={styles.formHeader}>
                  {!isEdit && (
                    <IconButton
                      variant="subtle"
                      size="md"
                      onClick={handleBackToStep1}
                      aria-label="Volver al catálogo"
                    >
                      <ChevronLeft size={20} strokeWidth={1.75} aria-hidden="true" />
                    </IconButton>
                  )}

                  {/* Preview del servicio con edición en línea del nombre */}
                  <div className={styles.bankPreview}>
                    <ServiceLogo
                      servicio={serv}
                      nombre={nombre}
                      size={36}
                      failedLogos={failedLogos}
                      onLogoError={(id) => setFailedLogos((prev) => ({ ...prev, [id]: true }))}
                    />
                    <div className={styles.bankPreviewInfo}>
                      <div className={styles.bankPreviewNombreRow}>
                        {isEditingName ? (
                          <div className={styles.inlineNameWrap}>
                            <input
                              ref={nameInputRef}
                              name="nombre"
                              autoFocus
                              type="text"
                              aria-label="Nombre de la suscripción"
                              className={styles.inlineNameInput}
                              value={nombre}
                              onChange={(e) =>
                                dispatch({
                                  type: 'SET_FIELD',
                                  field: 'nombre',
                                  value: e.target.value,
                                })
                              }
                              onBlur={() => handleCommitName(nombre)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault()
                                  void handleCommitName(nombre)
                                } else if (e.key === 'Escape') {
                                  const fallback =
                                    serv?.nombre || suscripcion?.nombre || 'Suscripción'
                                  dispatch({ type: 'SET_FIELD', field: 'nombre', value: fallback })
                                  dispatch({
                                    type: 'SET_FIELD',
                                    field: 'isEditingName',
                                    value: false,
                                  })
                                }
                              }}
                              placeholder={serv?.nombre || 'Nombre de la suscripción'}
                              maxLength={100}
                            />
                          </div>
                        ) : (
                          <button
                            type="button"
                            className={styles.bankPreviewNombreBtn}
                            onClick={() =>
                              dispatch({ type: 'SET_FIELD', field: 'isEditingName', value: true })
                            }
                            title="Editar nombre"
                          >
                            <span
                              className={styles.bankPreviewNombreText}
                              title={
                                nombre.trim() ||
                                serv?.nombre ||
                                suscripcion?.nombre ||
                                'Suscripción'
                              }
                            >
                              {nombre.trim() ||
                                serv?.nombre ||
                                suscripcion?.nombre ||
                                'Suscripción'}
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

                <div className={styles.formFields} data-modal-stack>
                  {/* Bloque 1: Monto Hero */}
                  <div className={styles.montoHeroField} data-modal-block>
                    <div data-modal-field>
                      <MontoInput
                        name="monto"
                        value={monto}
                        onChange={(v) => {
                          dispatch({ type: 'SET_FIELD', field: 'monto', value: v })
                          if (fieldErrors.monto) setFieldErrors((prev) => ({ ...prev, monto: '' }))
                        }}
                        moneda={moneda}
                        onMonedaChange={(m) =>
                          dispatch({ type: 'SET_FIELD', field: 'moneda', value: m })
                        }
                        placeholder="0"
                        allowDecimals
                        autoFocus={esPunteroFino()}
                        error={fieldErrors.monto}
                      />

                      {equivalenteEstimado && (
                        <div className={styles.equivalenteEstimado}>
                          <span className={styles.equivalenteLabel}>Equivalente estimado:</span>
                          <span className={styles.equivalenteMonto}>
                            <MontoFit
                              completo={equivalenteEstimado.completo}
                              corto={equivalenteEstimado.corto}
                            />
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Bloque 2: Método de cobro */}
                  <div data-modal-block>
                    <div className={styles.formField} data-modal-field role="group" aria-labelledby={metodoCobroLabelId}>
                      <span id={metodoCobroLabelId} className={styles.fieldLabel}>¿Cómo se cobra?</span>
                      <SegmentedControl<'debito' | 'tarjeta'>
                        options={[
                          {
                            value: 'debito',
                            label: 'Billetera',
                            icon: <Wallet size={15} />,
                          },
                          {
                            value: 'tarjeta',
                            label: 'Tarjeta de crédito',
                            icon: <CreditCard size={15} />,
                          },
                        ]}
                        value={metodoCobro}
                        onChange={(value) =>
                          dispatch({ type: 'SET_FIELD', field: 'metodoCobro', value })
                        }
                        fullWidth
                        size="lg"
                        ariaLabel="Método de cobro"
                      />
                    </div>
                  </div>

                  {/* Bloque 3: Billetera o tarjeta seleccionada */}
                  <div data-modal-block>
                    <div className={styles.formField} data-modal-field role="group" aria-labelledby={cuentaCobroLabelId}>
                      <span id={cuentaCobroLabelId} className={styles.fieldLabel}>
                        {metodoCobro === 'tarjeta'
                          ? 'Seleccioná tu tarjeta'
                          : '¿De qué billetera?'}
                      </span>

                      <div data-modal-carousel>
                        <div data-modal-carousel-track>
                          {metodoCobro === 'tarjeta' ? (
                            tarjetas.length === 0 ? (
                              <p className={styles.emptyCardsHint}>
                                No tenés tarjetas activas registradas.
                              </p>
                            ) : (
                              tarjetas.map((t) => (
                                <SelectableSurface
                                  key={t.id}
                                  selected={tarjetaId === t.id}
                                  context="modal"
                                  onClick={() =>
                                    dispatch({
                                      type: 'SET_FIELD',
                                      field: 'tarjetaId',
                                      value: t.id,
                                    })
                                  }
                                  ref={(el) => {
                                    if (el) cardRefs.current.set(t.id, el as HTMLDivElement)
                                    else cardRefs.current.delete(t.id)
                                  }}
                                  title={`Seleccionar tarjeta ${t.nombre}`}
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
                                      billeteras.filter((b) => b.id === t.billetera_id)
                                        .map(nombreCuenta)[0] ||
                                      RED_LABEL[t.red]
                                    }
                                  />
                                </SelectableSurface>
                              ))
                            )
                          ) : billeteras.length === 0 ? (
                            <p className={styles.emptyCardsHint}>
                              No tenés billeteras activas registradas.
                            </p>
                          ) : (
                            billeteras.map((b) => (
                              <SelectableSurface
                                key={b.id}
                                selected={billeteraId === b.id}
                                context="modal"
                                onClick={() =>
                                  dispatch({
                                    type: 'SET_FIELD',
                                    field: 'billeteraId',
                                    value: b.id,
                                  })
                                }
                                ref={(el) => {
                                  if (el) cardRefs.current.set(b.id, el as HTMLDivElement)
                                  else cardRefs.current.delete(b.id)
                                }}
                                title={`Seleccionar billetera ${nombreCuenta(b)}`}
                                aria-label={`Seleccionar billetera ${nombreCuenta(b)}`}
                              >
                                <BilleteraCard billetera={b} variant="select" />
                              </SelectableSurface>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer fijo del paso 2 */}
              <div className={modalStyles.footer}>
                <ModalFooter
                  secondary={
                    <Button
                      type="button"
                      variant="secondary"
                      fullWidth
                      onClick={isEdit ? onClose : handleBackToStep1}
                    >
                      {isEdit ? 'Cancelar' : 'Atrás'}
                    </Button>
                  }
                  primary={
                    <Button
                      type="submit"
                      variant="primary"
                      fullWidth
                      disabled={!monto || !nombre.trim()}
                    >
                      Continuar
                    </Button>
                  }
                />
              </div>
            </form>
          </StepTransition>
          )}

          {/* ── PASO 3: FRECUENCIA Y FECHA DE PRÓXIMO COBRO ── */}
          {step === 3 && (
          <StepTransition stepKey={3} direction={stepDirection} className={styles.slide} data-modal-frame>
            <form onSubmit={handleSubmit} noValidate className={styles.formContainer} data-modal-frame>
              {/* Cuerpo scrolleable del paso 3 que incluye el header */}
              <div className={styles.formBody}>
                {/* Header del paso 3 */}
                <div className={styles.formHeader}>
                  <IconButton
                    variant="subtle"
                    size="md"
                    onClick={handleBackToStep2}
                    aria-label="Volver al paso anterior"
                  >
                    <ChevronLeft size={20} strokeWidth={1.75} aria-hidden="true" />
                  </IconButton>

                  <div className={styles.bankPreview}>
                    <ServiceLogo
                      servicio={serv}
                      nombre={nombre}
                      size={36}
                      failedLogos={failedLogos}
                      onLogoError={(id) => setFailedLogos((prev) => ({ ...prev, [id]: true }))}
                    />
                    <div className={styles.bankPreviewInfo}>
                      <div className={styles.bankPreviewNombreRow}>
                        {isEditingName ? (
                          <div className={styles.inlineNameWrap}>
                            <input
                              ref={nameInputRef}
                              name="nombre"
                              autoFocus
                              type="text"
                              aria-label="Nombre de la suscripción"
                              className={styles.inlineNameInput}
                              value={nombre}
                              onChange={(e) =>
                                dispatch({
                                  type: 'SET_FIELD',
                                  field: 'nombre',
                                  value: e.target.value,
                                })
                              }
                              onBlur={() => handleCommitName(nombre)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault()
                                  void handleCommitName(nombre)
                                } else if (e.key === 'Escape') {
                                  const fallback =
                                    serv?.nombre || suscripcion?.nombre || 'Suscripción'
                                  dispatch({ type: 'SET_FIELD', field: 'nombre', value: fallback })
                                  dispatch({
                                    type: 'SET_FIELD',
                                    field: 'isEditingName',
                                    value: false,
                                  })
                                }
                              }}
                              placeholder={serv?.nombre || 'Nombre de la suscripción'}
                              maxLength={100}
                            />
                          </div>
                        ) : (
                          <button
                            type="button"
                            className={styles.bankPreviewNombreBtn}
                            onClick={() =>
                              dispatch({ type: 'SET_FIELD', field: 'isEditingName', value: true })
                            }
                            title="Editar nombre"
                          >
                            <span
                              className={styles.bankPreviewNombreText}
                              title={
                                nombre.trim() ||
                                serv?.nombre ||
                                suscripcion?.nombre ||
                                'Suscripción'
                              }
                            >
                              {nombre.trim() ||
                                serv?.nombre ||
                                suscripcion?.nombre ||
                                'Suscripción'}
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

                <div className={styles.formFields} data-modal-stack>
                  {/* Bloque 1: Frecuencia de cobro */}
                  <div data-modal-block>
                    <div className={styles.formField} data-modal-field role="group" aria-labelledby={frecuenciaLabelId}>
                      <span id={frecuenciaLabelId} className={styles.fieldLabel}>Frecuencia de cobro</span>
                      <SegmentedControl<FrecuenciaType>
                        options={[
                          { value: 'mensual', label: 'Mensual' },
                          { value: 'bimestral', label: 'Bimestral' },
                          { value: 'trimestral', label: 'Trimestral' },
                          { value: 'semestral', label: 'Semestral' },
                          { value: 'anual', label: 'Anual' },
                        ]}
                        value={frecuencia}
                        onChange={(value) =>
                          dispatch({ type: 'SET_FIELD', field: 'frecuencia', value })
                        }
                        fullWidth
                        layout="wrap"
                        size="lg"
                        ariaLabel="Frecuencia de cobro"
                      />
                      {costoMensual && frecuencia !== 'mensual' && (
                        <p className={styles.previewCosto}>
                          Equivale a {moneda === 'ARS' ? '$' : 'US$'} {costoMensual} por mes
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Bloque 2: Fecha de próximo cobro */}
                  <div data-modal-block>
                    <div className={styles.formField} data-modal-field>
                      <DateInput
                        id="suscripcion-proximo-cobro"
                        name="proximo_cobro"
                        variant="compact"
                        label="Próximo cobro"
                        min={getHoyLocal()}
                        value={proximo_cobro}
                        onChange={(val) => {
                          dispatch({ type: 'SET_FIELD', field: 'proximo_cobro', value: val })
                          if (fieldErrors.proximo_cobro) setFieldErrors((prev) => ({ ...prev, proximo_cobro: '' }))
                        }}
                        error={
                          fieldErrors.proximo_cobro ||
                          (proximo_cobro && proximo_cobro < getHoyLocal()
                            ? 'Tiene que ser hoy o una fecha futura.'
                            : undefined)
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer fijo del paso 3 */}
              <div className={modalStyles.footer}>
                <ModalFooter
                  secondary={
                    <Button
                      type="button"
                      variant="secondary"
                      fullWidth
                      onClick={handleBackToStep2}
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
                      disabled={
                        !monto ||
                        !nombre.trim() ||
                        (!!proximo_cobro && proximo_cobro < getHoyLocal())
                      }
                    >
                      {isEdit ? 'Actualizar' : 'Guardar suscripción'}
                    </Button>
                  }
                />
              </div>
            </form>
          </StepTransition>
          )}
        </div>
      </div>
    </Modal>
  )
}
