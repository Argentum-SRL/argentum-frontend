import React, { useState, useReducer, useRef, useEffect, useMemo, useId } from 'react'
import { esPunteroFino } from '@/utils/foco'
import {
  ChevronLeft,
  ChevronRight,
} from '@/components/ui/icons'
import Modal from '@/components/ui/Modal/Modal'
import { sileo } from 'sileo'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import { useBorrador } from '@/hooks/useBorrador'
import modalStyles from '@/components/ui/Modal/Modal.module.css'
import fieldStyles from '@/components/ui/Field/Field.module.css'
import { useModal } from '@/hooks/useModal'
import { useAuth } from '@/hooks/useAuth'
import tarjetaService from '@/services/tarjeta.service'
import { RED_LABEL } from '@/lib/utils/tarjeta.utils'
import { nombreTarjetaAGuardar, ultimos4DesdeNombre } from '@/utils/tarjetas'
import { sortBilleteras, bancoDeCuenta } from '@/lib/utils/billeteras.utils'
import type { Billetera, TarjetaCredito, TarjetaCreditoCreate } from '@/types'
import BilleteraCard from '@/components/billeteras/BilleteraCard'
import SelectableSurface from '@/components/ui/SelectableSurface'
import RealCardPreview from './RealCardPreview'
import { formatMonto, formatMontoCorto } from '@/utils/format'
import MontoInput from '@/components/ui/MontoInput/MontoInput'
import { MontoFit } from '@/components/ui/MontoFit/MontoFit'
import { TextoConAyuda, Button, IconButton, ModalFooter, StepTransition, type StepTransitionDirection } from '@/components/ui'
import { AYUDAS } from '@/data/ayudas'
import styles from './TarjetaModal.module.css'

// Logos de redes
import visaLogo from '@/assets/redes/visa.png'
import mastercardLogo from '@/assets/redes/mastercard.png'
import amexLogo from '@/assets/redes/amex.png'
import cabalLogo from '@/assets/redes/cabal.png'
import naranjaLogo from '@/assets/redes/naranjax.png'
import { cuentasPara, nombreCuenta } from '@/lib/utils/cuentas.utils'

const RED_LOGOS: Record<string, string> = {
  visa: visaLogo,
  mastercard: mastercardLogo,
  amex: amexLogo,
  cabal: cabalLogo,
  naranja: naranjaLogo,
}

const RED_CUSTOM_LABELS: Record<string, string> = {
  visa: 'Visa',
  mastercard: 'Mastercard',
  amex: 'Amex',
  naranja: 'Naranja X',
  cabal: 'Cabal',
}

// Mapeo de colores a hex para persistencia en base de datos
const PREMIUM_COLORS_HEX: Record<string, string> = {
  'linear-gradient(140deg, #DFB756 0%, #A67B1E 60%, #5E430A 100%)': '#D4AF37', // GOLD
  'linear-gradient(140deg, #E2E8F0 0%, #94A3B8 55%, #475569 100%)': '#E5E4E2', // PLATINUM
  'linear-gradient(140deg, #242830 0%, #111317 60%, #050608 100%)': '#1A1A1B', // BLACK
  'linear-gradient(140deg, #1E3A8A 0%, #0F172A 60%, #020617 100%)': '#1E3A8A', // SAPPHIRE
  'linear-gradient(140deg, #881337 0%, #4C0519 65%, #23010A 100%)': '#BE123C', // RUBY
  'linear-gradient(140deg, #064E3B 0%, #022C22 65%, #011611 100%)': '#047857', // EMERALD
  'linear-gradient(140deg, #6B21A8 0%, #3B0764 65%, #19032E 100%)': '#7C3AED', // VIOLET
  'linear-gradient(140deg, #FF6F00 0%, #D43800 55%, #8C1C00 100%)': '#FF8C00', // GALICIA
  'linear-gradient(135deg, #E6C875 0%, #B89230 100%)': '#D4AF37',
  'linear-gradient(135deg, #E2E8F0 0%, #94A3B8 100%)': '#E5E4E2',
  'linear-gradient(135deg, #2A2D34 0%, #121316 100%)': '#1A1A1B',
  'linear-gradient(135deg, #1E40AF 0%, #0F172A 100%)': '#1E3A8A',
  'linear-gradient(135deg, #E11D48 0%, #881337 100%)': '#BE123C',
  'linear-gradient(135deg, #059669 0%, #064E3B 100%)': '#047857',
  'linear-gradient(135deg, #7C3AED 0%, #4C1D95 100%)': '#7C3AED',
  'linear-gradient(135deg, #FF7A00 0%, #E65100 100%)': '#FF8C00',
  'linear-gradient(135deg, #D4AF37 0%, #C5A028 100%)': '#D4AF37',
  'linear-gradient(135deg, #E5E4E2 0%, #B4B4B4 100%)': '#E5E4E2',
  'linear-gradient(135deg, #1A1A1B 0%, #000000 100%)': '#1A1A1B',
  'linear-gradient(135deg, #0D2045 0%, #061228 100%)': '#1E3A8A',
  'linear-gradient(135deg, #EC0000 0%, #B30000 100%)': '#BE123C',
}

const EFECTIVO_BG: Record<'ARS' | 'USD', string> = {
  ARS: 'linear-gradient(135deg, #166534 0%, #14532D 100%)',
  USD: 'linear-gradient(135deg, #155E75 0%, #164E63 100%)',
}

function getBilleteraColor(billetera: Billetera | undefined): string {
  if (!billetera) return 'linear-gradient(140deg, #FF6F00 0%, #D43800 55%, #8C1C00 100%)'
  if (billetera.es_efectivo) return EFECTIVO_BG[billetera.moneda]

  const bank = bancoDeCuenta(billetera)
  if (bank?.id === 'galicia' || nombreCuenta(billetera).toLowerCase().includes('galicia')) {
    return 'linear-gradient(140deg, #FF6F00 0%, #D43800 55%, #8C1C00 100%)'
  }
  if (bank?.id === 'santander' || nombreCuenta(billetera).toLowerCase().includes('santander')) {
    return 'linear-gradient(140deg, #881337 0%, #4C0519 65%, #23010A 100%)'
  }
  if (bank?.id === 'bbva' || nombreCuenta(billetera).toLowerCase().includes('bbva')) {
    return 'linear-gradient(140deg, #1E3A8A 0%, #0F172A 60%, #020617 100%)'
  }
  if (bank?.gradiente) return bank.gradiente
  if (bank?.colorPrimario) {
    return `linear-gradient(140deg, ${bank.colorPrimario} 0%, color-mix(in srgb, ${bank.colorPrimario}, black 35%) 100%)`
  }

  return 'linear-gradient(140deg, #1E3A8A 0%, #0F172A 60%, #020617 100%)'
}

// Helper para convertir ISO (YYYY-MM-DD) a DD/MM
function isoToDDMM(isoStr?: string | null): string {
  if (!isoStr) return ''
  const clean = isoStr.split('T')[0]
  const parts = clean.split('-')
  if (parts.length === 3) {
    const [, mm, dd] = parts
    return `${dd.padStart(2, '0')}/${mm.padStart(2, '0')}`
  }
  return isoStr
}

// Formateador interactivo mientras el usuario tipea DD/MM
function formatDDMMInput(val: string, prevVal: string = ''): string {
  if (prevVal && val.length < prevVal.length && val.endsWith('/')) {
    return val.slice(0, -1)
  }
  const digits = val.replace(/\D/g, '').slice(0, 4)
  if (digits.length === 0) return ''
  if (digits.length <= 2) {
    if (val.includes('/') && digits.length >= 1) {
      return `${digits.padStart(2, '0')}/`
    }
    return digits
  }
  return `${digits.slice(0, 2)}/${digits.slice(2)}`
}

// Infiere la fecha completa ISO (YYYY-MM-DD) a partir de DD/MM
function inferFechaIso(
  ddmm: string,
  tipo: 'cierre' | 'vencimiento' | 'ultimo_cierre',
  cierreIsoRef?: string
): string | null {
  if (!ddmm) return null
  if (ddmm.includes('-') && ddmm.split('-').length === 3) {
    return ddmm.split('T')[0]
  }
  if (!ddmm.includes('/')) return null

  const [dStr, mStr] = ddmm.split('/')
  const day = parseInt(dStr, 10)
  const month = parseInt(mStr, 10)

  if (isNaN(day) || isNaN(month) || month < 1 || month > 12 || day < 1 || day > 31) {
    return null
  }

  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth() + 1

  let year = currentYear

  if (tipo === 'cierre') {
    if (currentMonth >= 11 && month <= 2) {
      year = currentYear + 1
    } else {
      year = currentYear
    }
  } else if (tipo === 'vencimiento') {
    let cierreYear = currentYear
    let cierreMonth = currentMonth
    if (cierreIsoRef) {
      const parts = cierreIsoRef.split('-')
      if (parts.length === 3) {
        cierreYear = parseInt(parts[0], 10)
        cierreMonth = parseInt(parts[1], 10)
      }
    }
    if (month < cierreMonth) {
      year = cierreYear + 1
    } else {
      year = cierreYear
    }
  } else if (tipo === 'ultimo_cierre') {
    let cierreYear = currentYear
    let cierreMonth = currentMonth
    if (cierreIsoRef) {
      const parts = cierreIsoRef.split('-')
      if (parts.length === 3) {
        cierreYear = parseInt(parts[0], 10)
        cierreMonth = parseInt(parts[1], 10)
      }
    }
    if (month > cierreMonth) {
      year = cierreYear - 1
    } else {
      year = cierreYear
    }
  }

  const maxDays = new Date(year, month, 0).getDate()
  if (day > maxDays) {
    return null
  }

  const mm = String(month).padStart(2, '0')
  const dd = String(day).padStart(2, '0')
  return `${year}-${mm}-${dd}`
}

interface TarjetaModalState {
  ultimos4: string
  apodo: string
  red: string
  billeteraId: string
  moneda: 'ARS' | 'USD'
  proximoCierre: string
  proximoVencimiento: string
  ultimoCierre: string
  limiteCredito: number | null
  percepcionMonedaExtranjera: number
  color: string | null
  loading: boolean
  error: string | null
}

type TarjetaModalAction =
  | { type: 'SET_FIELD'; field: keyof TarjetaModalState; value: TarjetaModalState[keyof TarjetaModalState] }
  | { type: 'RESET'; data: { tarjeta: TarjetaCredito | null; billeteras: Billetera[]; defaultBilleteraId?: string } }

const initialState: TarjetaModalState = {
  ultimos4: '',
  apodo: '',
  red: 'visa',
  billeteraId: '',
  moneda: 'ARS',
  proximoCierre: '',
  proximoVencimiento: '',
  ultimoCierre: '',
  limiteCredito: null,
  percepcionMonedaExtranjera: 30,
  color: null,
  loading: false,
  error: null,
}

function getInitialTarjetaState(data?: { tarjeta: TarjetaCredito | null; billeteras?: Billetera[]; billeteraId?: string; defaultBilleteraId?: string }): TarjetaModalState {
  if (!data) return initialState

  if (data.tarjeta) {
    const t = data.tarjeta
    return {
      ...initialState,
      ultimos4: ultimos4DesdeNombre(t.nombre),
      apodo: t.apodo || '',
      red: t.red,
      billeteraId: t.billetera_id,
      moneda: t.moneda,
      proximoCierre: t.proximo_cierre ? isoToDDMM(t.proximo_cierre) : '',
      proximoVencimiento: t.proximo_vencimiento ? isoToDDMM(t.proximo_vencimiento) : '',
      ultimoCierre: '',
      limiteCredito: t.limite_credito,
      percepcionMonedaExtranjera: t.percepcion_moneda_extranjera !== undefined ? Number(t.percepcion_moneda_extranjera) : 30,
      color: t.color || getBilleteraColor((data.billeteras || []).find(b => b.id === t.billetera_id)),
    }
  }

  const bancarias = sortBilleteras(
    cuentasPara((data.billeteras || []).filter(b => !b.es_efectivo), 'tarjeta')
  )
  const defaultId = data.billeteraId || data.defaultBilleteraId || bancarias[0]?.id || ''
  const defaultColor = getBilleteraColor((data.billeteras || []).find(b => b.id === defaultId))

  return {
    ...initialState,
    billeteraId: defaultId,
    moneda: ((data.billeteras || []).find(b => b.id === defaultId)?.moneda as 'ARS' | 'USD') || 'ARS',
    color: defaultColor,
  }
}

function tarjetaReducer(state: TarjetaModalState, action: TarjetaModalAction): TarjetaModalState {
  switch (action.type) {
    case 'SET_FIELD':
      return { ...state, [action.field]: action.value }
    case 'RESET': {
      return getInitialTarjetaState({
        tarjeta: action.data.tarjeta,
        billeteras: action.data.billeteras,
        billeteraId: action.data.defaultBilleteraId,
      })
    }
    default:
      return state
  }
}

export const TarjetaModal: React.FC = () => {
  const { getData, close } = useModal()
  const data = getData('tarjeta')
  const { usuario } = useAuth()
  const uid = useId()
  const redLabelId = `${uid}-red-label`
  const cuentaLabelId = `${uid}-cuenta-label`
  const fechasLabelId = `${uid}-fechas-label`

  const [state, dispatch] = useReducer(tarjetaReducer, data, getInitialTarjetaState)
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [stepDirection, setStepDirection] = useState<StepTransitionDirection>('forward')

  const carouselRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map())

  const [prevData, setPrevData] = useState(data)
  if (data !== prevData) {
    setPrevData(data)
    if (data) {
      setStep(1)
      setStepDirection('forward')
      dispatch({
        type: 'RESET',
        data: {
          tarjeta: data.tarjeta,
          billeteras: data.billeteras || [],
          defaultBilleteraId: data.billeteraId,
        },
      })
    }
  }

  const bancarias = useMemo(() => {
    const propias = (data?.billeteras || []).filter((b: Billetera) => !b.es_efectivo)
    return sortBilleteras(cuentasPara(propias, 'tarjeta', data?.tarjeta?.billetera_id))
  }, [data?.billeteras, data?.tarjeta])

  const selectedBilletera = useMemo(() => {
    return (data?.billeteras || []).find((b: Billetera) => b.id === state.billeteraId)
  }, [data?.billeteras, state.billeteraId])

  // Scroll automático centrado en la billetera seleccionada en el carrusel
  useEffect(() => {
    if (!data || step !== 1 || !state.billeteraId) return

    const timer = setTimeout(() => {
      const card = cardRefs.current.get(state.billeteraId)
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
  }, [step, state.billeteraId, data])

  const handleDateInputChange = (
    field: 'proximoCierre' | 'proximoVencimiento' | 'ultimoCierre',
    val: string
  ) => {
    const formatted = formatDDMMInput(val, state[field])
    dispatch({ type: 'SET_FIELD', field, value: formatted })
  }

  const handleDateBlur = (field: 'proximoCierre' | 'proximoVencimiento' | 'ultimoCierre') => {
    const val = state[field]
    if (!val || !val.includes('/')) return
    const [d, m] = val.split('/')
    const dNum = parseInt(d, 10)
    const mNum = parseInt(m, 10)
    if (!isNaN(dNum) && !isNaN(mNum) && dNum >= 1 && dNum <= 31 && mNum >= 1 && mNum <= 12) {
      dispatch({
        type: 'SET_FIELD',
        field,
        value: `${String(dNum).padStart(2, '0')}/${String(mNum).padStart(2, '0')}`,
      })
    }
  }

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const slidesRef = useRef<HTMLDivElement>(null)

  const { recuperado, descartar, limpiar } = useBorrador(
    data?.tarjeta ? `tarjeta:${data.tarjeta.id}` : 'tarjeta:nueva',
    {
      ultimos4: state.ultimos4,
      apodo: state.apodo,
      billeteraId: state.billeteraId,
      red: state.red,
      proximoCierre: state.proximoCierre,
      proximoVencimiento: state.proximoVencimiento,
      ultimoCierre: state.ultimoCierre,
      limiteCredito: state.limiteCredito,
      percepcionMonedaExtranjera: state.percepcionMonedaExtranjera,
      color: state.color,
    },
    (b) => {
      const campos = [
        'ultimos4',
        'apodo',
        'billeteraId',
        'red',
        'proximoCierre',
        'proximoVencimiento',
        'ultimoCierre',
        'limiteCredito',
        'percepcionMonedaExtranjera',
        'color',
      ] as const
      for (const k of campos) {
        if (b[k] !== undefined) {
          dispatch({ type: 'SET_FIELD', field: k, value: b[k] as never })
        }
      }
    },
    {
      activo: Boolean(data),
      alDescartar: () => {
        dispatch({ type: 'SET_FIELD', field: 'ultimos4', value: '' })
        dispatch({ type: 'SET_FIELD', field: 'apodo', value: '' })
        dispatch({ type: 'SET_FIELD', field: 'proximoCierre', value: '' })
        dispatch({ type: 'SET_FIELD', field: 'proximoVencimiento', value: '' })
        dispatch({ type: 'SET_FIELD', field: 'ultimoCierre', value: '' })
        dispatch({ type: 'SET_FIELD', field: 'limiteCredito', value: null })
      },
    }
  )

  if (!data) return null

  // Paleta de opciones de colores
  const colorOptions = [
    { id: 'banco', label: 'Banco', value: getBilleteraColor(selectedBilletera) },
    { id: 'gold', label: 'Gold', value: 'linear-gradient(140deg, #DFB756 0%, #A67B1E 60%, #5E430A 100%)' },
    { id: 'platinum', label: 'Platinum', value: 'linear-gradient(140deg, #E2E8F0 0%, #94A3B8 55%, #475569 100%)' },
    { id: 'black', label: 'Black', value: 'linear-gradient(140deg, #242830 0%, #111317 60%, #050608 100%)' },
    { id: 'sapphire', label: 'Zafiro', value: 'linear-gradient(140deg, #1E3A8A 0%, #0F172A 60%, #020617 100%)' },
  ]

  const cerrarTarjeta = () => {
    limpiar()
    close('tarjeta')
  }

  const marcarErrorCampo = (campo: string, msg: string, focoId?: string) => {
    setFieldErrors({ [campo]: msg })
    enfocarPrimerError(slidesRef.current, [focoId || campo, campo])
  }

  // Navegación de Pasos
  const goNext = () => {
    setFieldErrors({})
    if (step === 1) {
      const nombrePaso1 = nombreTarjetaAGuardar(
        state.ultimos4,
        data?.tarjeta?.nombre
      )
      if (!nombrePaso1) {
        marcarErrorCampo(
          'nombre',
          'Ingresá los 4 últimos números de la tarjeta.',
          'tarjeta-ultimos4'
        )
        return
      }
      if (!state.billeteraId) {
        marcarErrorCampo('billetera_id', 'Elegí la cuenta bancaria asociada.')
        return
      }
      if (!state.red) {
        marcarErrorCampo('red', 'Elegí la red de la tarjeta.')
        return
      }
      setStepDirection('forward')
      setStep(2)
    } else if (step === 2) {
      if (!state.proximoCierre) {
        marcarErrorCampo(
          'proximo_cierre',
          'Ingresá la fecha del próximo cierre (por ejemplo, 22/10).',
          'tarjeta-proximo-cierre'
        )
        return
      }
      if (!state.proximoVencimiento) {
        marcarErrorCampo(
          'proximo_vencimiento',
          'Ingresá la fecha del próximo vencimiento (por ejemplo, 4/11).',
          'tarjeta-proximo-vencimiento'
        )
        return
      }
      const isoCierre = inferFechaIso(state.proximoCierre, 'cierre')
      if (!isoCierre) {
        marcarErrorCampo(
          'proximo_cierre',
          'Revisá la fecha del próximo cierre (por ejemplo, 22/10).',
          'tarjeta-proximo-cierre'
        )
        return
      }
      const isoVencimiento = inferFechaIso(
        state.proximoVencimiento,
        'vencimiento',
        isoCierre
      )
      if (!isoVencimiento) {
        marcarErrorCampo(
          'proximo_vencimiento',
          'Revisá la fecha del próximo vencimiento (por ejemplo, 4/11).',
          'tarjeta-proximo-vencimiento'
        )
        return
      }
      let isoUltimoCierre: string | null = null
      if (state.ultimoCierre && state.ultimoCierre.trim()) {
        isoUltimoCierre = inferFechaIso(
          state.ultimoCierre,
          'ultimo_cierre',
          isoCierre
        )
        if (!isoUltimoCierre) {
          marcarErrorCampo(
            'ultimo_cierre',
            'Revisá la fecha del último cierre (por ejemplo, 24/9).',
            'tarjeta-ultimo-cierre'
          )
          return
        }
      }
      const diffMs =
        new Date(isoVencimiento).getTime() - new Date(isoCierre).getTime()
      const diffDias = Math.round(diffMs / (1000 * 60 * 60 * 24))
      if (isoVencimiento <= isoCierre || diffDias > 31) {
        marcarErrorCampo(
          'proximo_vencimiento',
          'El vencimiento tiene que ser después del cierre y dentro del mes siguiente.',
          'tarjeta-proximo-vencimiento'
        )
        return
      }
      if (isoUltimoCierre && isoUltimoCierre >= isoCierre) {
        marcarErrorCampo(
          'ultimo_cierre',
          'El último cierre tiene que ser antes del próximo.',
          'tarjeta-ultimo-cierre'
        )
        return
      }
      if (
        state.limiteCredito !== null &&
        state.limiteCredito !== undefined &&
        state.limiteCredito <= 0
      ) {
        marcarErrorCampo(
          'limite_credito',
          'El límite tiene que ser mayor a 0 o quedar vacío.',
          'tarjeta-limite-credito'
        )
        return
      }
      setStepDirection('forward')
      setStep(3)
    }
  }

  const goBack = () => {
    if (step === 2) {
      setStepDirection('backward')
      setStep(1)
    } else if (step === 3) {
      setStepDirection('backward')
      setStep(2)
    }
  }

  const handleSubmit = async () => {
    if (state.loading) return
    dispatch({ type: 'SET_FIELD', field: 'loading', value: true })
    dispatch({ type: 'SET_FIELD', field: 'error', value: null })

    try {
      let colorToSend: string | undefined = undefined
      if (state.color) {
        colorToSend = PREMIUM_COLORS_HEX[state.color]
        if (!colorToSend) {
          const hexMatch = state.color.match(/#[0-9A-Fa-f]{6}/g)
          colorToSend = hexMatch ? hexMatch[0] : state.color
        }
        if (colorToSend && colorToSend.length > 7) {
          colorToSend = colorToSend.substring(0, 7)
        }
      }

      const isoCierre = inferFechaIso(state.proximoCierre, 'cierre')
      const isoVencimiento = inferFechaIso(state.proximoVencimiento, 'vencimiento', isoCierre || undefined)
      const isoUltimoCierre = state.ultimoCierre ? inferFechaIso(state.ultimoCierre, 'ultimo_cierre', isoCierre || undefined) : null

      const nombreFinal = nombreTarjetaAGuardar(
        state.ultimos4,
        data?.tarjeta?.nombre
      )
      if (!nombreFinal) {
        sileo.error({ title: 'Ingresá los 4 últimos números de la tarjeta.' })
        dispatch({ type: 'SET_FIELD', field: 'loading', value: false })
        return
      }

      const payload: TarjetaCreditoCreate = {
        nombre: nombreFinal,
        apodo: state.apodo && state.apodo.trim() ? state.apodo.trim() : null,
        red: state.red,
        billetera_id: state.billeteraId,
        moneda: state.moneda,
        proximo_cierre: isoCierre || state.proximoCierre,
        proximo_vencimiento: isoVencimiento || state.proximoVencimiento,
        ultimo_cierre: isoUltimoCierre || null,
        limite_credito: state.limiteCredito !== null && state.limiteCredito !== undefined ? state.limiteCredito : undefined,
        percepcion_moneda_extranjera: Number(state.percepcionMonedaExtranjera),
        color: colorToSend,
      }

      if (data.tarjeta) {
        const res = await tarjetaService.updateTarjeta(data.tarjeta.id, payload)
        if (res?.cuotas_recalculadas && res.cuotas_recalculadas > 0) {
          const nCuotas = res.cuotas_recalculadas
          sileo.success({
            title:
              nCuotas === 1
                ? 'Tarjeta actualizada: cambió la fecha de 1 cuota que falta.'
                : `Tarjeta actualizada: cambiaron las fechas de ${nCuotas} cuotas que faltan.`,
          })
        } else {
          sileo.success({ title: 'Tarjeta actualizada.' })
        }
      } else {
        await tarjetaService.createTarjeta(payload)
        sileo.success({ title: 'Tarjeta guardada.' })
      }

      limpiar()
      data.onSuccess()
      close('tarjeta')
    } catch (err: unknown) {
      console.error('Error al guardar tarjeta:', err)
      const campos = erroresPorCampo(err)
      if (Object.keys(campos).length > 0) {
        setFieldErrors(campos)
        if (campos.nombre || campos.billetera_id || campos.red) setStep(1)
        else setStep(2)
        enfocarPrimerError(slidesRef.current, [
          campos.nombre ? 'tarjeta-ultimos4' : '',
          campos.proximo_cierre ? 'tarjeta-proximo-cierre' : '',
          campos.proximo_vencimiento ? 'tarjeta-proximo-vencimiento' : '',
          campos.ultimo_cierre ? 'tarjeta-ultimo-cierre' : '',
          campos.limite_credito ? 'tarjeta-limite-credito' : '',
          ...Object.keys(campos),
        ].filter(Boolean))
      } else {
        sileo.error({
          title: getErrorMessage(
            err,
            'No se pudo guardar la tarjeta. Probá de nuevo.'
          ),
        })
      }
    } finally {
      dispatch({ type: 'SET_FIELD', field: 'loading', value: false })
    }
  }

  const titular = usuario ? `${usuario.nombre || ''} ${usuario.apellido || ''}`.trim().toUpperCase() : 'TITULAR'

  return (
    <Modal
      isOpen={true}
      onClose={cerrarTarjeta}
      closeOnOverlayClick={!state.loading}
      closeOnEscape={!state.loading}
      showHeader={false}
      noPadding
      autoHeight
      stepDots={{ total: 3, current: step - 1 }}
      className={styles.modalTarjeta}
      ariaLabel={data.tarjeta ? 'Editar Tarjeta' : 'Nueva Tarjeta'}
    >
      <div
        ref={slidesRef}
        className={styles.slidesContainer}
      >
        {/* ════════════════════ PASO 1: Identificación y Red ════════════════════ */}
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
              {/* Header integrado directamente en el Frame */}
              <div className={styles.formHeader}>
                <h2 className={styles.headerTitle}>
                  {data.tarjeta ? 'Editar Tarjeta' : 'Nueva Tarjeta'}
                </h2>
                <IconButton
                  variant="close"
                  size="md"
                  onClick={() => close('tarjeta')}
                  title="Cerrar"
                  aria-label="Cerrar"
                />
              </div>

              <div className={styles.formBody} data-modal-stack>
                {/* Bloque 1: Red de la tarjeta y últimos 4 dígitos */}
                <div data-modal-block>
                  {/* Red de la tarjeta (Apple Interactive Brand Tiles con efecto 3D Wallet) */}
                  <div className={styles.formField} data-modal-field role="group" aria-labelledby={redLabelId}>
                    <span id={redLabelId} className={styles.fieldLabel}>Red de la tarjeta</span>
                    <div className={styles.redGrid}>
                      {Object.entries(RED_CUSTOM_LABELS).map(([id, label]) => {
                        const isActive = state.red === id
                        return (
                          <button
                            type="button"
                            key={id}
                            data-active={isActive}
                            className={styles.redTile}
                            onClick={() => dispatch({ type: 'SET_FIELD', field: 'red', value: id })}
                            title={label}
                            aria-label={`Seleccionar red ${label}`}
                          >
                            <div className={styles.redLogoWrapper}>
                              {RED_LOGOS[id] ? (
                                <img
                                  src={RED_LOGOS[id]}
                                  alt={label}
                                  className={styles.networkLogoImg}
                                />
                              ) : (
                                <span style={{ fontSize: '11px', fontWeight: 800 }}>{label}</span>
                              )}
                            </div>
                            <span className={styles.redTileLabel} title={label}>{label}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Últimos 4 Dígitos en un único renglón estricto */}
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
                  <div className={styles.formField} data-modal-field>
                    <label className={styles.fieldLabel} htmlFor="tarjeta-ultimos4">
                      Últimos 4 dígitos
                    </label>
                    <div className={styles.cardDigitsHero}>
                      <span className={styles.cardDigitsPrefix}>•••• •••• ••••</span>
                      <input
                        id="tarjeta-ultimos4"
                        name="nombre"
                        className={styles.cardDigitsInput}
                        value={state.ultimos4}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, '').slice(0, 4)
                          dispatch({ type: 'SET_FIELD', field: 'ultimos4', value: val })
                          if (fieldErrors.nombre) setFieldErrors({})
                        }}
                        aria-invalid={fieldErrors.nombre ? true : undefined}
                        aria-describedby={
                          fieldErrors.nombre ? 'tarjeta-ultimos4-error' : undefined
                        }
                        placeholder="0000"
                        maxLength={4}
                        inputMode="numeric"
                        autoFocus={esPunteroFino()}
                      />
                    </div>
                    {fieldErrors.nombre && (
                      <p id="tarjeta-ultimos4-error" className={fieldStyles.error}>
                        {fieldErrors.nombre}
                      </p>
                    )}
                  </div>
                </div>

                {/* Bloque 2: Apodo / Identificador */}
                <div data-modal-block>
                  <div className={styles.formField} data-modal-field>
                    <label className={styles.fieldLabel} htmlFor="tarjeta-apodo">
                      Apodo
                    </label>
                    <input
                      id="tarjeta-apodo"
                      type="text"
                      maxLength={50}
                      enterKeyHint="next"
                      autoCapitalize="sentences"
                      className={styles.fieldInput}
                      value={state.apodo}
                      onChange={(e) => dispatch({ type: 'SET_FIELD', field: 'apodo', value: e.target.value })}
                      placeholder="Ej. Black Signature, Platinum Rewards, Titanium"
                    />
                    <span className={styles.fieldHint}>
                      Alias para identificarla al instante en tus resúmenes y al registrar consumos por WhatsApp (ej. &quot;pagué con la Signature&quot;).
                    </span>
                  </div>
                </div>

                {/* Bloque 3: Cuenta bancaria asociada (solo si no viene fija) */}
                {(!data.billeteraId && !data.tarjeta && bancarias.length > 0) && (
                  <div data-modal-block>
                    <div className={styles.formField} data-modal-field role="group" aria-labelledby={cuentaLabelId}>
                      <span id={cuentaLabelId} className={styles.fieldLabel}>Cuenta bancaria asociada</span>
                      <div data-modal-carousel>
                        <div data-modal-carousel-track ref={carouselRef}>
                          {bancarias.map((b: Billetera) => (
                            <SelectableSurface
                              key={b.id}
                              selected={state.billeteraId === b.id}
                              onClick={() => {
                                dispatch({ type: 'SET_FIELD', field: 'billeteraId', value: b.id })
                                dispatch({ type: 'SET_FIELD', field: 'moneda', value: b.moneda })
                              }}
                              ref={(el) => {
                                if (el) cardRefs.current.set(b.id, el)
                                else cardRefs.current.delete(b.id)
                              }}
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
                    </div>
                  </div>
                )}
              </div>

              <div className={modalStyles.footer}>
                <ModalFooter
                  secondary={
                    <Button
                      type="button"
                      variant="secondary"
                      fullWidth
                      onClick={() => close('tarjeta')}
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
          </StepTransition>
        )}

        {/* ════════════════════ PASO 2: Ciclo y Límites ════════════════════ */}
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
              {/* Header integrado directamente en el Frame */}
              <div className={styles.formHeader}>
                <IconButton
                  variant="subtle"
                  size="md"
                  onClick={goBack}
                  title="Atrás"
                  aria-label="Atrás"
                >
                  <ChevronLeft size={20} aria-hidden="true" />
                </IconButton>
                <h2 className={styles.headerTitle}>Ciclo y Límites</h2>
                <IconButton
                  variant="close"
                  size="md"
                  onClick={() => close('tarjeta')}
                  title="Cerrar"
                  aria-label="Cerrar"
                />
              </div>

              <div className={styles.formBody} data-modal-stack>
                {/* Bloque 1: Fechas del resumen */}
                <div data-modal-block>
                  <div className={styles.formField} data-modal-field role="group" aria-labelledby={fechasLabelId}>
                    <div className={styles.fieldHeader}>
                      <span id={fechasLabelId} className={styles.fieldLabel}>Fechas del resumen</span>
                      <span className={styles.fieldHintTighter}>
                        <TextoConAyuda
                          texto="Las tres figuran en tu último resumen."
                          ayuda={AYUDAS.cierreVencimiento}
                        />
                      </span>
                    </div>
                    <div className={styles.fechasResumenGrid}>
                      <div className={styles.fechaCol}>
                        <label className={styles.subFieldLabel} htmlFor="tarjeta-proximo-cierre">
                          Próximo cierre
                        </label>
                        <input
                          id="tarjeta-proximo-cierre"
                          name="proximo_cierre"
                          type="text"
                          inputMode="numeric"
                          placeholder="dd/mm"
                          maxLength={5}
                          className={styles.dateInput}
                          value={state.proximoCierre}
                          onChange={(e) => {
                            handleDateInputChange('proximoCierre', e.target.value)
                            if (fieldErrors.proximo_cierre) setFieldErrors({})
                          }}
                          onBlur={() => handleDateBlur('proximoCierre')}
                          aria-invalid={fieldErrors.proximo_cierre ? true : undefined}
                          aria-describedby={
                            fieldErrors.proximo_cierre
                              ? 'tarjeta-proximo-cierre-error'
                              : undefined
                          }
                          required
                        />
                        {fieldErrors.proximo_cierre && (
                          <p id="tarjeta-proximo-cierre-error" className={fieldStyles.error}>
                            {fieldErrors.proximo_cierre}
                          </p>
                        )}
                      </div>
                      <div className={styles.fechaCol}>
                        <label className={styles.subFieldLabel} htmlFor="tarjeta-proximo-vencimiento">
                          Próximo vencimiento
                        </label>
                        <input
                          id="tarjeta-proximo-vencimiento"
                          name="proximo_vencimiento"
                          type="text"
                          inputMode="numeric"
                          placeholder="dd/mm"
                          maxLength={5}
                          className={styles.dateInput}
                          value={state.proximoVencimiento}
                          onChange={(e) => {
                            handleDateInputChange('proximoVencimiento', e.target.value)
                            if (fieldErrors.proximo_vencimiento) setFieldErrors({})
                          }}
                          onBlur={() => handleDateBlur('proximoVencimiento')}
                          aria-invalid={
                            fieldErrors.proximo_vencimiento ? true : undefined
                          }
                          aria-describedby={
                            fieldErrors.proximo_vencimiento
                              ? 'tarjeta-proximo-vencimiento-error'
                              : undefined
                          }
                          required
                        />
                        {fieldErrors.proximo_vencimiento && (
                          <p
                            id="tarjeta-proximo-vencimiento-error"
                            className={fieldStyles.error}
                          >
                            {fieldErrors.proximo_vencimiento}
                          </p>
                        )}
                      </div>
                      <div className={styles.fechaCol}>
                        <label className={styles.subFieldLabel} htmlFor="tarjeta-ultimo-cierre">
                          Último cierre (opcional)
                        </label>
                        <input
                          id="tarjeta-ultimo-cierre"
                          name="ultimo_cierre"
                          type="text"
                          inputMode="numeric"
                          placeholder="dd/mm"
                          maxLength={5}
                          className={styles.dateInput}
                          value={state.ultimoCierre}
                          onChange={(e) => {
                            handleDateInputChange('ultimoCierre', e.target.value)
                            if (fieldErrors.ultimo_cierre) setFieldErrors({})
                          }}
                          onBlur={() => handleDateBlur('ultimoCierre')}
                          aria-invalid={fieldErrors.ultimo_cierre ? true : undefined}
                          aria-describedby={
                            fieldErrors.ultimo_cierre
                              ? 'tarjeta-ultimo-cierre-error'
                              : undefined
                          }
                        />
                        {fieldErrors.ultimo_cierre && (
                          <p id="tarjeta-ultimo-cierre-error" className={fieldStyles.error}>
                            {fieldErrors.ultimo_cierre}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bloque 2: Límite de Crédito (Componente Universal MontoInput) */}
                <div data-modal-block>
                  <div className={styles.formField} data-modal-field>
                    <MontoInput
                      id="tarjeta-limite-credito"
                      name="limite_credito"
                      label="Límite de crédito"
                      value={state.limiteCredito}
                      onChange={(v) => {
                        dispatch({ type: 'SET_FIELD', field: 'limiteCredito', value: v })
                        if (fieldErrors.limite_credito) setFieldErrors({})
                      }}
                      error={fieldErrors.limite_credito || null}
                      moneda={state.moneda}
                      allowDecimals
                    />
                  </div>
                </div>

                {/* Bloque 3: Percepción Moneda Extranjera (Settings Row Card) */}
                <div data-modal-block>
                  <div className={styles.formField} data-modal-field>
                    <div className={styles.percepcionCard}>
                      <div className={styles.percepcionInfo}>
                        <span className={styles.percepcionTitle}>Recargo compras en Dólares</span>
                        <span className={styles.percepcionSubtitle}>
                          Percepción impositiva para gastos en el exterior
                        </span>
                      </div>
                      <div className={styles.percepcionBadgeInput}>
                        <input
                          aria-label="Recargo compras en Dólares (%)"
                          id="percepcion-me"
                          type="number"
                          inputMode="decimal"
                          min={0}
                          max={100}
                          step="0.5"
                          className={styles.percepcionInputNumber}
                          value={state.percepcionMonedaExtranjera}
                          onChange={(e) => dispatch({ type: 'SET_FIELD', field: 'percepcionMonedaExtranjera', value: Number(e.target.value) })}
                          onWheel={(e) => e.currentTarget.blur()}
                        />
                        <span className={styles.percepcionSuffixText}>%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className={modalStyles.footer}>
                <ModalFooter
                  secondary={
                    <Button type="button" variant="secondary" fullWidth onClick={goBack}>
                      Atrás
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

        {/* ════════════════════ PASO 3: Diseño y Confirmación ════════════════════ */}
        {step === 3 && (
          <StepTransition stepKey={3} direction={stepDirection} className={styles.slide} data-modal-frame>
            <form
              className={styles.formContainer}
              noValidate
              onSubmit={(e) => {
                e.preventDefault()
                handleSubmit()
              }}
            >
              {/* Header integrado directamente en el Frame */}
              <div className={styles.formHeader}>
                <IconButton
                  variant="subtle"
                  size="md"
                  onClick={goBack}
                  title="Atrás"
                  aria-label="Atrás"
                >
                  <ChevronLeft size={20} aria-hidden="true" />
                </IconButton>
                <h2 className={styles.headerTitle}>Diseño y Confirmación</h2>
                <IconButton
                  variant="close"
                  size="md"
                  onClick={() => close('tarjeta')}
                  title="Cerrar"
                  aria-label="Cerrar"
                />
              </div>

              <div className={styles.formBody} data-modal-stack>

                {/* Preview de Tarjeta Física */}
                <div className={styles.previewSection}>
                  <div className={styles.previewWithArrows}>
                    <IconButton
                      variant="subtle"
                      size="md"
                      title="Color anterior"
                      aria-label="Color anterior"
                      onClick={() => {
                        const currentIndex = colorOptions.findIndex(c => c.value === state.color)
                        const idx = (currentIndex - 1 + colorOptions.length) % colorOptions.length
                        dispatch({ type: 'SET_FIELD', field: 'color', value: colorOptions[idx].value })
                      }}
                    >
                      <ChevronLeft size={18} aria-hidden="true" />
                    </IconButton>

                    <RealCardPreview
                      ultimos4={state.ultimos4}
                      red={state.red}
                      titular={titular}
                      proximoCierre={state.proximoCierre}
                      proximoVencimiento={state.proximoVencimiento}
                      color={state.color || colorOptions[0].value}
                      billeteraNombre={selectedBilletera ? nombreCuenta(selectedBilletera) : ''}
                    />

                    <IconButton
                      variant="subtle"
                      size="md"
                      title="Siguiente color"
                      aria-label="Siguiente color"
                      onClick={() => {
                        const currentIndex = colorOptions.findIndex(c => c.value === state.color)
                        const idx = (currentIndex + 1) % colorOptions.length
                        dispatch({ type: 'SET_FIELD', field: 'color', value: colorOptions[idx].value })
                      }}
                    >
                      <ChevronRight size={18} aria-hidden="true" />
                    </IconButton>
                  </div>

                  {/* Selector de Swatches de Color con elevación 3D Apple/FinTech */}
                  <div className={styles.colorSwatchesGrid}>
                    {colorOptions.map((c) => {
                      const isActive = state.color === c.value || (!state.color && c.id === 'banco')
                      return (
                        <button
                          key={c.id}
                          type="button"
                          data-active={isActive}
                          className={styles.colorSwatchBtn}
                          onClick={() => dispatch({ type: 'SET_FIELD', field: 'color', value: c.value })}
                          title={`Color ${c.label}`}
                          aria-label={`Seleccionar color ${c.label}`}
                        >
                          <div
                            className={styles.colorSwatchCircle}
                            style={{ background: c.value }}
                          />
                          <span className={styles.colorSwatchLabel}>{c.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Resumen Final de la Tarjeta */}
                <div className={styles.summaryBox}>
                  <div className={styles.summaryRow}>
                    <span className={styles.summaryLbl}>Tarjeta</span>
                    <span className={styles.summaryVal}>
                      •••• {state.ultimos4} ({RED_LABEL[state.red] || state.red})
                    </span>
                  </div>

                  <div className={styles.summaryRow}>
                    <span className={styles.summaryLbl}>Banco emisor</span>
                    <span className={styles.summaryVal}>
                      {selectedBilletera ? nombreCuenta(selectedBilletera) : 'Cuenta Bancaria'}
                    </span>
                  </div>

                  <div className={styles.summaryRow}>
                    <span className={styles.summaryLbl}>Próximo resumen</span>
                    <span className={styles.summaryVal}>
                      Cierre {isoToDDMM(state.proximoCierre) || '-'} • Vence {isoToDDMM(state.proximoVencimiento) || '-'}
                    </span>
                  </div>

                  <div className={styles.summaryRow}>
                    <span className={styles.summaryLbl}>Límite disponible</span>
                    {state.limiteCredito ? (
                      <MontoFit
                        className={styles.summaryVal}
                        completo={formatMonto(state.limiteCredito, state.moneda)}
                        corto={formatMontoCorto(state.limiteCredito, state.moneda)}
                      />
                    ) : (
                      <span className={styles.summaryVal}>Sin límite fijado</span>
                    )}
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
                      disabled={state.loading}
                    >
                      Atrás
                    </Button>
                  }
                  primary={
                    <Button
                      type="submit"
                      variant="primary"
                      fullWidth
                      loading={state.loading}
                    >
                      {data.tarjeta ? 'Actualizar tarjeta' : 'Guardar tarjeta'}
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

export default TarjetaModal
