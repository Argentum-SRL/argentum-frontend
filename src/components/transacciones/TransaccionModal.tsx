import { useState, useMemo, useEffect, useReducer, useRef, useCallback, useId } from 'react'
import { esPunteroFino } from '@/utils/foco'
import {
  ArrowUpRight,
  ArrowDownLeft,
  CreditCard,
  ArrowRightLeft,
  Layers,
  Banknote,
  ChevronLeft,
  Trash2,
  Wallet,
} from '@/components/ui/icons'
import Modal from '@/components/ui/Modal/Modal'
import type { Transaccion, Billetera, Categoria, TarjetaCredito, Subcategoria } from '@/types'
import transaccionService from '@/services/transaccion.service'
import categoriaService from '@/services/categoria.service'
import { nuevaClaveOperacion } from '@/services/api'
import CategoriaSelector from '@/components/ui/CategoriaSelector/CategoriaSelector'
import styles from './TransaccionModal.module.css'
import SegmentedControl from '@/components/ui/SegmentedControl'
import MontoInput from '@/components/ui/MontoInput/MontoInput'
import { sileo } from 'sileo'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import { useBorrador } from '@/hooks/useBorrador'
import modalStyles from '@/components/ui/Modal/Modal.module.css'
import fieldStyles from '@/components/ui/Field/Field.module.css'
import { DateInput, SelectableSurface, Button, IconButton, ModalFooter } from '@/components/ui'
import BilleteraCard from '@/components/billeteras/BilleteraCard'
import RealCardPreview from '@/components/tarjetas/RealCardPreview'
import { RED_LABEL } from '@/lib/utils/tarjeta.utils'
import { sortBilleteras, isBankLight } from '@/lib/utils/billeteras.utils'
import { cuentasPara, nombreCuenta } from '@/lib/utils/cuentas.utils'
import { useMemoriaComercio } from './useMemoriaComercio'
import MemoriaComercioDialog from './MemoriaComercioDialog'
import SugerenciaCategoriaTexto from './SugerenciaCategoriaTexto'
import { useResumenDeCompra } from '@/hooks/useResumenDeCompra'
import { obtenerVencimientosCompra } from './compraAnterior'
import DebitoEnDolares from './DebitoEnDolares'
import PasoPlanCuotas from './PasoPlanCuotas'
import CuotasSinTarjetaSwitch from './CuotasSinTarjetaSwitch'
import {
  armarPayloadTransaccion, errorFechaSinTarjeta, errorPlanCuotas, fechaMaximaCuota, primerVencimientoEfectivo,
} from './payloadTransaccion'
import AvisoSaldoAnterior from './AvisoSaldoAnterior'
import { ReintegroSwitchCard } from './ReintegroBloque'
import ReintegroPaso from './ReintegroPaso'
import { initialState, formReducer, calcularPasosConClaves, todayLocal } from './pasosTransaccion'
import { useReintegro } from './useReintegro'
import QueEsEstaPlataBloque from './QueEsEstaPlataBloque'
import { useQueEsEstaPlata } from './useQueEsEstaPlata'
import { useEliminarTransaccion } from './useEliminarTransaccion'

export interface TransaccionModalProps {
  open: boolean
  onClose: () => void
  transaccion?: Transaccion | null
  billeteraInicialId?: string
  tipoInicial?: 'egreso' | 'ingreso'
  billeteras: Billetera[]
  categorias: Categoria[]
  tarjetas: TarjetaCredito[]
  onSuccess: (tx?: Transaccion | null) => void
}


export default function TransaccionModal({
  open, onClose: onCloseProp, transaccion, billeteraInicialId, tipoInicial, billeteras, categorias, tarjetas, onSuccess,
}: TransaccionModalProps) {
  const metodoPagoLabelId = useId()
  const origenLabelId = useId()
  const [precioContado, setPrecioContado] = useState<number | null>(null)
  const onClose = useCallback(() => {
    setPrecioContado(null)
    onCloseProp()
  }, [onCloseProp])
  const isEdit = !!transaccion
  const isCuotaHija = isEdit && !!transaccion?.es_cuota_hija
  const [state, dispatch] = useReducer(formReducer, initialState)
  const carouselRef = useRef<HTMLDivElement>(null)
  const slidesContainerRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const submittingRef = useRef(false)
  const claveOperacionRef = useRef<string>('')
  const claveQueEsRef = useRef<string>('')

  useEffect(() => {
    if (open) {
      claveOperacionRef.current = nuevaClaveOperacion()
      claveQueEsRef.current = nuevaClaveOperacion()
    }
  }, [open])

  const {
    sugerenciaClave,
    origenSugerencia,
    marcarCategoriaManual,
    evaluarMemoriaPostGuardado,
    showMemoriaDialog,
    memoriaDialogData,
    cerrarMemoriaDialog,
  } = useMemoriaComercio({
    open,
    isEdit,
    descripcion: state.descripcion,
    tipo: state.tipo,
    categoriaId: state.categoriaId,
    subcategoriaId: state.subcategoriaId,
    categorias,
    onAutoSelectCategoria: (catId: string, subcatId: string) => {
      dispatch({ type: 'SET_FIELD', field: 'categoriaId', value: catId })
      dispatch({ type: 'SET_FIELD', field: 'subcategoriaId', value: subcatId })
    },
    onClose,
  })

  const setCardNode = useCallback((id: string, el: HTMLDivElement | null) => {
    if (el) cardRefs.current.set(id, el)
    else cardRefs.current.delete(id)
  }, [])

  const { handleDeleteTransaction } = useEliminarTransaccion({
    transaccion,
    isCuotaHija,
    onSuccess,
    onClose,
  })

  const {
    step, slideDirection, tipo, monto, moneda, descripcion, categoriaId, subcategoriaId,
    billeteraId, tarjetaId, fecha, metodoPago, cantidadCuotas, cuotaInicial, proximoResumen, tasaInteres, isSubmitting,
    montoPesosDebito, sinTarjeta, primerVencimiento,
  } = state

  const billeteraSeleccionada = billeteras.find(b => b.id === billeteraId)
  const esDebitoUsdEnPesos = moneda === 'USD' && tipo === 'egreso' && (metodoPago === 'debito' || metodoPago === 'transferencia') && billeteraSeleccionada?.moneda === 'ARS'
  // VG2: compra en cuotas sin tarjeta (cada cuota sale sola de la cuenta elegida)
  const admiteSinTarjeta = !isEdit && tipo === 'egreso' && (metodoPago === 'debito' || metodoPago === 'transferencia')
  const esSinTarjeta = sinTarjeta && admiteSinTarjeta

  const { resumen: resumenCompra, loading: loadingResumenCompra, error: errorResumenCompra } = useResumenDeCompra(
    metodoPago === 'credito' ? tarjetaId : null,
    fecha,
    proximoResumen
  )
  const { vencimientoDDMM, vencimientoResumenActualDDMM } = obtenerVencimientosCompra(
    resumenCompra, tarjetas, tarjetaId,
  )

  const reintegroHook = useReintegro({
    transaccion,
    montoCompra: monto,
    fechaCompra: fecha,
    moneda,
    isEdit,
    onReintegroQuitado: () => onSuccess(transaccion),
  })

  const [subcategorias, setSubcategorias] = useState<Subcategoria[]>([])

  useEffect(() => {
    if (!categoriaId) return
    let active = true
    categoriaService.getSubcategorias(categoriaId)
      .then((data) => { if (active) setSubcategorias(data) })
      .catch(console.error)
    return () => { active = false }
  }, [categoriaId])

  const subcategoriaNombre = useMemo(() => {
    if (!subcategoriaId) return ''
    const found = subcategorias.find((s) => s.id === subcategoriaId)
    if (found) return found.nombre
    if (transaccion?.subcategoria_id === subcategoriaId && transaccion?.subcategoria?.nombre) {
      return transaccion.subcategoria.nombre
    }
    return ''
  }, [subcategoriaId, subcategorias, transaccion])

  const mostrarQueEsEstaPlata = useMemo(() => {
    if (tipo !== 'ingreso') return false
    const nom = subcategoriaNombre.trim().toLowerCase()
    return nom === 'cobros de personas' || nom === 'pasó por mi cuenta' || nom === 'paso por mi cuenta'
  }, [tipo, subcategoriaNombre])

  const queEsPlataHook = useQueEsEstaPlata({
    subcategoriaNombre: mostrarQueEsEstaPlata ? subcategoriaNombre : null,
    moneda,
    fecha,
    monto: monto ? Number(monto) : null,
  })

  // Secuencia dinámica de pasos según tipo, método de pago y reintegros
  const activeSteps = useMemo(() => {
    return calcularPasosConClaves({
      metodoPago,
      tipo,
      isCuotaHija,
      tieneReintegro: reintegroHook.tieneReintegro,
      esDebitoUsdEnPesos,
      sinTarjeta: esSinTarjeta,
    })
  }, [metodoPago, tipo, isCuotaHija, reintegroHook.tieneReintegro, esDebitoUsdEnPesos, esSinTarjeta])

  const currentStepIndex = activeSteps.findIndex(s => s.step === step)
  const isStep3Last = !activeSteps.some(s => s.step > 3)

  const handleToggleReintegroFromStep3 = () => {
    if (!reintegroHook.tieneReintegro) {
      if (!categoriaId) {
        sileo.error({ title: 'Elegí primero una categoría.' })
        return
      }
      reintegroHook.setTieneReintegro(true)
      dispatch({ type: 'SET_STEP', step: 4, direction: 'forward' })
    } else {
      reintegroHook.setTieneReintegro(false)
    }
  }

  useEffect(() => {
    submittingRef.current = false
    if (open) {
      dispatch({
        type: 'RESET',
        transaccion: transaccion || null,
        billeteras,
        billeteraInicialId,
        tipoInicial,
      })
    }
  }, [open, transaccion, billeteras, billeteraInicialId, tipoInicial, isEdit])


  // Si cambia la tarjeta seleccionada, actualizar la billeteraId automáticamente
  useEffect(() => {
    if (metodoPago === 'credito' && tarjetaId) {
      const t = tarjetas.find(x => x.id === tarjetaId)
      if (t && t.billetera_id !== billeteraId) {
        dispatch({ type: 'SET_FIELD', field: 'billeteraId', value: t.billetera_id })
      }
    }
  }, [tarjetaId, metodoPago, tarjetas, billeteraId])

  // Tarjetas de crédito ordenadas: La tarjeta asociada a la cuenta principal primero, luego de mayor a menor saldo
  const tarjetasCarousel = useMemo(() => {
    const activas = tarjetas.filter(t => t.estado === 'activa' || t.id === tarjetaId)
    return activas.sort((a, b) => {
      const billA = billeteras.find(x => x.id === a.billetera_id)
      const billB = billeteras.find(x => x.id === b.billetera_id)

      const isPrincA = billA?.es_principal ?? false
      const isPrincB = billB?.es_principal ?? false
      if (isPrincA && !isPrincB) return -1
      if (!isPrincA && isPrincB) return 1

      const saldoA = Number(billA?.saldo_actual) || 0
      const saldoB = Number(billB?.saldo_actual) || 0
      return saldoB - saldoA
    })
  }, [tarjetas, tarjetaId, billeteras])

  // Cuentas que sirven para este movimiento, y las de la moneda seleccionada
  const guardadaId = transaccion?.billetera_id
  const utiles = useMemo(
    () => cuentasPara(billeteras, tipo === 'ingreso' ? 'ingreso' : 'gasto', guardadaId)
      .filter(b => b.estado === 'activa' || b.id === guardadaId),
    [billeteras, tipo, guardadaId])
  const billeterasMoneda = useMemo(() => utiles.filter(b => b.moneda === moneda), [utiles, moneda])
  const nombreDeTarjeta = (id: string) => billeteras.filter(b => b.id === id).map(nombreCuenta)[0]

  const hasBancos = useMemo(() => {
    if (billeterasMoneda.some(b => !b.es_efectivo)) return true
    if (tipo === 'egreso' && moneda === 'USD') {
      return utiles.some(b => b.moneda === 'ARS' && !b.es_efectivo)
    }
    return false
  }, [billeterasMoneda, tipo, moneda, utiles])

  const hasEfectivo = useMemo(() => {
    return billeterasMoneda.some(b => b.es_efectivo)
  }, [billeterasMoneda])

  const hasCredito = useMemo(() => {
    return tipo === 'egreso' && tarjetas.some(t => t.estado === 'activa' || t.id === tarjetaId)
  }, [tipo, tarjetas, tarjetaId])

  const availableMethods = useMemo(() => {
    const methods: Array<{
      key: 'debito' | 'transferencia' | 'credito' | 'efectivo'
      icon: React.ReactNode
      label: string
    }> = []
    if (tipo === 'ingreso') {
      if (hasBancos) {
        methods.push({ key: 'transferencia', icon: <ArrowRightLeft size={18} strokeWidth={2.2} />, label: 'Transferencia' })
      }
      if (hasEfectivo) {
        methods.push({ key: 'efectivo', icon: <Banknote size={18} strokeWidth={2.2} />, label: 'Efectivo' })
      }
      if (methods.length === 0) {
        methods.push({ key: 'transferencia', icon: <ArrowRightLeft size={18} strokeWidth={2.2} />, label: 'Transferencia' })
      }
      return methods
    }
    if (hasBancos) {
      methods.push({ key: 'debito', icon: <CreditCard size={18} strokeWidth={2.2} />, label: 'Débito' })
      methods.push({ key: 'transferencia', icon: <ArrowRightLeft size={18} strokeWidth={2.2} />, label: 'Transferencia' })
    }
    if (hasCredito) {
      methods.push({ key: 'credito', icon: <Layers size={18} strokeWidth={2.2} />, label: 'Crédito' })
    }
    if (hasEfectivo) {
      methods.push({ key: 'efectivo', icon: <Banknote size={18} strokeWidth={2.2} />, label: 'Efectivo' })
    }
    if (methods.length === 0) {
      methods.push({ key: 'efectivo', icon: <Banknote size={18} strokeWidth={2.2} />, label: 'Efectivo' })
    }
    return methods
  }, [tipo, hasBancos, hasCredito, hasEfectivo])

  // Auto-ajuste de método de pago cuando cambia moneda, tipo o billeteras disponibles
  useEffect(() => {
    if (!open) return
    const isCurrentValid = availableMethods.some(m => m.key === metodoPago)
    if (!isCurrentValid) {
      const bestWallet = billeterasMoneda.find(b => b.es_principal) || billeterasMoneda[0]
      const preferred = (bestWallet?.es_efectivo || !hasBancos)
        ? (availableMethods.find(m => m.key === 'efectivo')?.key || availableMethods[0]?.key)
        : (availableMethods.find(m => m.key !== 'efectivo')?.key || availableMethods[0]?.key)

      dispatch({ type: 'SET_FIELD', field: 'metodoPago', value: preferred || (tipo === 'ingreso' ? 'transferencia' : 'debito') })
    }
  }, [open, availableMethods, metodoPago, billeterasMoneda, hasBancos, tipo])

  // Billeteras ordenadas: La cuenta principal primero, luego de mayor a menor saldo
  const billeterasCarousel = useMemo(() => {
    let filtered = billeterasMoneda

    // Luego filtramos por tipo según el método de pago
    if (metodoPago === 'efectivo') {
      filtered = filtered.filter(b => b.es_efectivo)
    } else if (metodoPago === 'debito' || metodoPago === 'transferencia') {
      filtered = filtered.filter(b => !b.es_efectivo)
      if (tipo === 'egreso' && moneda === 'USD' && !esSinTarjeta) {
        const enPesos = utiles.filter(b => b.moneda === 'ARS' && !b.es_efectivo)
        filtered = [...filtered, ...enPesos]
      }
    }

    return sortBilleteras(filtered, moneda)
  }, [billeterasMoneda, metodoPago, moneda, tipo, utiles, esSinTarjeta])
  const puedeSinTarjeta = admiteSinTarjeta && billeterasMoneda.some(b => !b.es_efectivo)

  const handleSelectTipo = (nuevoTipo: 'egreso' | 'ingreso') => {
    if (isCuotaHija) return
    dispatch({ type: 'SET_FIELD', field: 'tipo', value: nuevoTipo })
    dispatch({ type: 'SET_FIELD', field: 'subcategoriaId', value: '' })
    if (nuevoTipo === 'ingreso' && (metodoPago === 'credito' || metodoPago === 'debito')) {
      const nextMethod = hasBancos ? 'transferencia' : 'efectivo'
      dispatch({ type: 'SET_FIELD', field: 'metodoPago', value: nextMethod })
      const firstWallet = sortBilleteras(billeterasMoneda, moneda).find(
        (b) => (nextMethod === 'efectivo' ? b.es_efectivo : !b.es_efectivo)
      )
      if (firstWallet) {
        dispatch({ type: 'SET_FIELD', field: 'billeteraId', value: firstWallet.id })
      }
    }
  }

  const handleSelectMetodo = (key: 'debito' | 'transferencia' | 'credito' | 'efectivo') => {
    if (isCuotaHija) return
    dispatch({ type: 'SET_FIELD', field: 'metodoPago', value: key })
    if (key === 'credito' || key === 'efectivo') dispatch({ type: 'SET_FIELD', field: 'sinTarjeta', value: false })

    if (key === 'credito') {
      if (tarjetasCarousel.length > 0) {
        dispatch({ type: 'SET_FIELD', field: 'tarjetaId', value: tarjetasCarousel[0].id })
        if (tarjetasCarousel[0].billetera_id) {
          dispatch({
            type: 'SET_FIELD',
            field: 'billeteraId',
            value: tarjetasCarousel[0].billetera_id,
          })
        }
      }
      return
    }
    const quiereEfectivo = key === 'efectivo'
    const candidatas = sortBilleteras(
      billeterasMoneda.filter((b) => b.es_efectivo === quiereEfectivo),
      moneda
    )
    if (candidatas.length > 0) {
      dispatch({ type: 'SET_FIELD', field: 'billeteraId', value: candidatas[0].id })
    }
  }

  // Auto-selección de billetera (principal primero, luego mayor saldo)
  useEffect(() => {
    if (!open || metodoPago === 'credito') return
    const esValida = billeterasCarousel.some((b) => b.id === billeteraId)
    if ((!billeteraId || !esValida) && billeterasCarousel.length > 0) {
      dispatch({ type: 'SET_FIELD', field: 'billeteraId', value: billeterasCarousel[0].id })
    }
  }, [moneda, open, billeteraId, billeterasCarousel, isEdit, metodoPago])

  // Auto-selección de tarjeta de crédito
  useEffect(() => {
    if (!open || metodoPago !== 'credito') return
    const esValida = tarjetasCarousel.some((t) => t.id === tarjetaId)
    if ((!tarjetaId || !esValida) && tarjetasCarousel.length > 0) {
      dispatch({ type: 'SET_FIELD', field: 'tarjetaId', value: tarjetasCarousel[0].id })
    }
  }, [open, metodoPago, tarjetaId, tarjetasCarousel, isEdit])

  useEffect(() => {
    if (!open) return
    const idToScroll = metodoPago === 'credito' ? tarjetaId : billeteraId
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
  }, [billeteraId, tarjetaId, open, metodoPago])

  useEffect(() => {
    if (slidesContainerRef.current) {
      slidesContainerRef.current.scrollLeft = 0
      slidesContainerRef.current.scrollTop = 0
    }
  }, [step, moneda])

  // Asegurar que si cambian opciones (tipo, método), el paso actual exista en activeSteps
  useEffect(() => {
    if (!open) return
    const isValid = activeSteps.some(s => s.step === step)
    if (!isValid) {
      const fallback = activeSteps[0]?.step ?? 1
      dispatch({ type: 'SET_STEP', step: fallback, direction: 'back' })
    }
  }, [open, activeSteps, step])

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const { recuperado, descartar, limpiar } = useBorrador(
    transaccion ? `transaccion:${transaccion.id}` : 'transaccion:nueva',
    { tipo, monto, moneda, descripcion, categoriaId, subcategoriaId, fecha, metodoPago, sinTarjeta, primerVencimiento },
    (b) => {
      for (const [k, v] of Object.entries(b)) {
        if (v !== undefined) dispatch({ type: 'SET_FIELD', field: k as never, value: v as never })
      }
    },
    {
      activo: open && !isCuotaHija,
      alDescartar: () =>
        dispatch({
          type: 'RESET',
          transaccion: transaccion || null,
          billeteras,
          billeteraInicialId,
          tipoInicial,
        }),
    }
  )

  const handleClose = useCallback(() => {
    limpiar()
    onClose()
  }, [limpiar, onClose])

  const fallarCampo = (campo: string, msg: string, focoId?: string) => {
    setFieldErrors({ [campo]: msg })
    enfocarPrimerError(slidesContainerRef.current, [focoId || campo, campo])
  }

  const goNext = () => {
    setFieldErrors({})
    if (step === 1) {
      if (!monto || Number(monto) <= 0 || !Number.isFinite(Number(monto))) {
        fallarCampo('monto', 'Ingresá un monto mayor a 0.', 'tx-monto')
        return
      }
      if (metodoPago === 'credito' ? !tarjetaId : !billeteraId) {
        const esCred = metodoPago === 'credito'
        fallarCampo(
          esCred ? 'tarjeta_id' : 'billetera_id',
          esCred ? 'Elegí una tarjeta.' : 'Elegí una billetera.'
        )
        return
      }
    } else if (step === 2) {
      if (!Number.isInteger(cantidadCuotas) || cantidadCuotas < 1 || cantidadCuotas > 120) {
        fallarCampo('cantidad_cuotas', 'Las cuotas tienen que ser entre 1 y 120.')
        return
      }
      const errorFecha = errorFechaSinTarjeta(esSinTarjeta, primerVencimiento, fecha, todayLocal())
      if (errorFecha) {
        fallarCampo(errorFecha.campo, errorFecha.mensaje, 'cuota-primer-vencimiento')
        return
      }
    } else if (step === 3) {
      if (!categoriaId) {
        fallarCampo('categoria_id', 'Elegí una categoría.')
        return
      }
    } else if (step === 4 && reintegroHook.tieneReintegro) {
      const mR = reintegroHook.montoFinal
      if (!mR || mR <= 0) {
        fallarCampo('reintegro', 'Ingresá el monto o el porcentaje del reintegro.')
        return
      }
      if (monto && mR > Number(monto)) {
        fallarCampo('reintegro', 'El reintegro no puede ser más que la compra.')
        return
      }
    }

    if (currentStepIndex >= 0 && currentStepIndex < activeSteps.length - 1) {
      const nextStep = activeSteps[currentStepIndex + 1].step
      dispatch({ type: 'SET_STEP', step: nextStep, direction: 'forward' })
    }
  }

  const goBack = () => {
    if (currentStepIndex > 0) {
      const prevStep = activeSteps[currentStepIndex - 1].step
      dispatch({ type: 'SET_STEP', step: prevStep, direction: 'back' })
    }
  }

  const isPendienteIA = isEdit &&
    transaccion?.estado_verificacion === 'pendiente' &&
    ['ia_wpp', 'ia_pdf'].includes(transaccion?.origen ?? '')

  const handleSubmit = async () => {
    if (isSubmitting || submittingRef.current) return
    setFieldErrors({})

    if (!monto || Number(monto) <= 0 || !Number.isFinite(Number(monto))) {
      fallarCampo('monto', 'Ingresá un monto mayor a 0.', 'tx-monto')
      return
    }
    if (esDebitoUsdEnPesos && (!montoPesosDebito || montoPesosDebito <= 0)) {
      fallarCampo('monto_pesos', 'Ingresá el monto que te cobró el banco en pesos.')
      return
    }
    if (!categoriaId) {
      fallarCampo('categoria_id', 'Elegí una categoría.')
      return
    }
    if (tipo === 'ingreso' && mostrarQueEsEstaPlata) {
      const val = queEsPlataHook.validar()
      if (!val.valido) {
        fallarCampo('que_es', val.mensaje || 'Completá los datos que faltan.')
        return
      }
    }
    if (tipo === 'egreso' && !isCuotaHija && reintegroHook.tieneReintegro) {
      const mR = reintegroHook.montoFinal
      if (!mR || mR <= 0) {
        fallarCampo('reintegro', 'Ingresá el monto o el porcentaje del reintegro.')
        return
      }
      if (monto && mR > Number(monto)) {
        fallarCampo('reintegro', 'El reintegro no puede ser más que la compra.')
        return
      }
    }

    let resolvedBilleteraId = billeteraId
    if (metodoPago === 'credito') {
      if (!tarjetaId) {
        fallarCampo('tarjeta_id', 'Elegí una tarjeta de crédito.')
        return
      }
      const tarjetaSel = tarjetas.find(t => t.id === tarjetaId)
      if (tarjetaSel?.billetera_id) resolvedBilleteraId = tarjetaSel.billetera_id
    } else if (!resolvedBilleteraId) {
      fallarCampo('billetera_id', 'Elegí una billetera.')
      return
    }
    const errorPlan = !isEdit && (metodoPago === 'credito' || esSinTarjeta)
      ? errorPlanCuotas(cantidadCuotas, cuotaInicial, tasaInteres)
      : null
    if (errorPlan) {
      fallarCampo(errorPlan.campo, errorPlan.mensaje)
      return
    }
    const errorFecha = !isEdit ? errorFechaSinTarjeta(esSinTarjeta, primerVencimiento, fecha, todayLocal()) : null
    if (errorFecha) {
      fallarCampo(errorFecha.campo, errorFecha.mensaje, 'cuota-primer-vencimiento')
      return
    }

    submittingRef.current = true
    dispatch({ type: 'SET_FIELD', field: 'isSubmitting', value: true })
    try {
      const payload = armarPayloadTransaccion({
        estado: state,
        isEdit,
        isCuotaHija,
        esSinTarjeta,
        esDebitoUsdEnPesos,
        billeteraId: resolvedBilleteraId,
        precioContado,
      })
      const guardarExtrasPostTx = async (txId: string) => {
        if (tipo === 'egreso' && !isCuotaHija && reintegroHook.debeGuardarReintegro) {
          try {
            await reintegroHook.guardarReintegro(txId)
          } catch (err) {
            console.error(err)
            sileo.error({
              title: getErrorMessage(
                err,
                'No se pudo guardar el reintegro. Probá de nuevo.'
              ),
            })
          }
        }
        if (tipo === 'ingreso' && mostrarQueEsEstaPlata) {
          try {
            await queEsPlataHook.responderQueEs(txId, claveQueEsRef.current)
          } catch (err) {
            console.error(err)
            sileo.error({
              title: getErrorMessage(
                err,
                'No se pudo cambiar el motivo del ingreso. Probá de nuevo.'
              ),
            })
          }
        }
      }

      let savedTx: Transaccion | null = null
      if (!isEdit) {
        savedTx = await transaccionService.createTransaccion(payload, claveOperacionRef.current)
        claveOperacionRef.current = nuevaClaveOperacion()
        if (savedTx) await guardarExtrasPostTx(savedTx.id)
        sileo.success({
          title: metodoPago === 'credito' || esSinTarjeta ? 'Compra en cuotas guardada.' : 'Transacción creada.',
        })
        limpiar()
        onSuccess(savedTx)
        onClose()
      } else if (transaccion) {
        savedTx = await transaccionService.updateTransaccion(transaccion.id, payload)
        if (savedTx) await guardarExtrasPostTx(transaccion.id)
        if (isPendienteIA) {
          await transaccionService.confirmarIA(transaccion.id)
          sileo.success({ title: 'Transacción confirmada.' })
        } else {
          sileo.success({ title: 'Transacción actualizada.' })
        }
        limpiar()
        onSuccess(savedTx)
        await evaluarMemoriaPostGuardado(transaccion)
      }
    } catch (e) {
      console.error(e)
      const campos = erroresPorCampo(e)
      if (Object.keys(campos).length > 0) {
        setFieldErrors(campos)
        if (campos.monto || campos.billetera_id || campos.tarjeta_id) {
          dispatch({ type: 'SET_STEP', step: 1, direction: 'back' })
        }
        enfocarPrimerError(slidesContainerRef.current, [
          campos.monto ? 'tx-monto' : '',
          campos.descripcion ? 'tx-desc' : '',
          campos.fecha ? 'tx-fecha' : '',
          ...Object.keys(campos),
        ].filter(Boolean))
      } else {
        sileo.error({
          title: getErrorMessage(
            e,
            'No se pudo guardar la transacción. Probá de nuevo.'
          ),
        })
      }
    } finally {
      submittingRef.current = false
      dispatch({ type: 'SET_FIELD', field: 'isSubmitting', value: false })
    }
  }

  const submitLabel = isSubmitting
    ? 'Guardando...'
    : isPendienteIA
    ? 'Confirmar transacción'
    : isEdit
    ? 'Guardar cambios'
    : 'Guardar transacción'

  const renderStepHeader = (titulo: string) => (
    <div className={styles.formHeader}>
      <div className={styles.headerLeft}>
        <IconButton
          variant="subtle"
          size="md"
          onClick={goBack}
          aria-label="Atrás"
        >
          <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" />
        </IconButton>
        <h2 className={styles.headerTitle}>{titulo}</h2>
      </div>
      <div className={styles.headerRightActions}>
        <IconButton
          variant="close"
          size="md"
          onClick={handleClose}
          aria-label="Cerrar"
        />
      </div>
    </div>
  )

  const renderStepFooter = (secLabel: string, onSec: () => void, priLabel: string, busy = false) => (
    <div className={modalStyles.footer}>
      <ModalFooter
        secondary={<Button type="button" variant="secondary" fullWidth onClick={onSec} disabled={busy}>{secLabel}</Button>}
        primary={<Button type="submit" variant="primary" fullWidth loading={busy}>{priLabel}</Button>}
      />
    </div>
  )

  const renderDeleteBlock = () =>
    isEdit ? (
      <div className={styles.bodyDeleteBlock} data-modal-block>
        <button
          type="button"
          className={styles.bodyDeleteBtn}
          onClick={handleDeleteTransaction}
          data-modal-delete
        >
          <Trash2 size={15} />
          <span>{isCuotaHija ? 'Eliminar esta cuota' : 'Eliminar transacción'}</span>
        </button>
      </div>
    ) : null

  const getSlideCls = (target: number) => {
    if (step === target) return `${styles.slide} ${styles.slideVisible}`
    const fwd = slideDirection === 'forward'
    if (target === 1) return `${styles.slide} ${fwd ? styles.slideExitLeft : styles.slideExitRight}`
    if (target === 2) {
      return `${styles.slide} ${step < 2 ? styles.slideEnterRight : styles.slideExitLeft}`
    }
    if (target === 3) {
      const cls =
        step < 3
          ? fwd ? styles.slideEnterRight : styles.slideEnterLeft
          : fwd ? styles.slideExitLeft : styles.slideExitRight
      return `${styles.slide} ${cls}`
    }
    return `${styles.slide} ${fwd ? styles.slideEnterRight : styles.slideEnterLeft}`
  }

  return (
    <>
    <Modal isOpen={open && !showMemoriaDialog} onClose={handleClose} showHeader={false} noPadding autoHeight ariaLabel="Nueva transacción">
      <div className={styles.modalRoot}>
        {/* Indicador de pasos superior centrado (estilo Nueva Billetera / BankPickerModal) */}
        {activeSteps.length > 1 && (
          <div className={styles.stepIndicator} aria-hidden="true">
            {activeSteps.map((s) => (
              <div
                key={s.key}
                className={`${styles.dot} ${step === s.step ? styles.dotActive : styles.dotInactive}`}
              />
            ))}
          </div>
        )}

        <div
          ref={slidesContainerRef}
          className={styles.slidesContainer}
        >

          {/* ════════════════════ PASO 1: Monto y Origen ════════════════════ */}
          <div className={getSlideCls(1)} data-modal-frame>
            <form 
              className={styles.formContainer}
              noValidate
              onSubmit={(e) => {
                e.preventDefault()
                goNext()
              }}
            >
              <div
                className={`${styles.formBody} ${styles.formBodyStep1}`}
              >
                <div className={styles.formHeader}>
                  <div className={styles.headerLeft}>
                    <div>
                      <h2 className={styles.headerTitle}>{isEdit ? (isCuotaHija ? 'Detalle de cuota' : 'Editar transacción') : 'Nueva transacción'}</h2>
                    </div>
                  </div>
                  <div className={styles.headerRightActions}>
                    <IconButton variant="close" size="md" onClick={onClose} title="Cerrar" aria-label="Cerrar" />
                  </div>
                </div>

                <div className={styles.formFields} data-modal-stack>
                  {/* Bloque 1: Tipo + Monto */}
                  <div data-modal-block>
                    {isCuotaHija && (
                      <div className={styles.cuotaHijaWarning}>
                        Monto, moneda, tipo y billetera no se pueden cambiar porque esta transacción es parte de una compra en cuotas.
                      </div>
                    )}

                    {/* 0. Tipo Ingreso/Egreso (SegmentedControl cápsula oficial) */}
                    <SegmentedControl<'egreso' | 'ingreso'>
                      ariaLabel="Tipo de transacción"
                      fullWidth
                      size="lg"
                      value={tipo}
                      onChange={handleSelectTipo}
                      options={[
                        {
                          value: 'egreso',
                          label: 'Egreso',
                          icon: <ArrowUpRight size={15} strokeWidth={2.2} />,
                          disabled: isCuotaHija,
                        },
                        {
                          value: 'ingreso',
                          label: 'Ingreso',
                          icon: <ArrowDownLeft size={15} strokeWidth={2.2} />,
                          disabled: isCuotaHija,
                        },
                      ]}
                    />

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
                      id="tx-monto"
                      name="monto"
                      value={monto}
                      onChange={(v) => {
                        dispatch({ type: 'SET_FIELD', field: 'monto', value: v })
                        if (fieldErrors.monto) setFieldErrors({})
                      }}
                      error={fieldErrors.monto || null}
                      moneda={moneda}
                      onMonedaChange={(m) =>
                        dispatch({ type: 'SET_FIELD', field: 'moneda', value: m })
                      }
                      disabled={isCuotaHija}
                      autoFocus={step === 1 && esPunteroFino()}
                      allowDecimals
                    />
                  </div>

                  {/* Bloque 2: Método de Pago (se oculta automáticamente si solo hay 1 método disponible) */}
                  {availableMethods.length > 1 && (
                    <div data-modal-block>
                      <div
                        data-modal-field
                        role="group"
                        aria-labelledby={metodoPagoLabelId}
                      >
                        <span id={metodoPagoLabelId} className={styles.fieldLabel}>{tipo === 'ingreso' ? '¿Cómo recibiste?' : '¿Cómo pagaste?'}</span>
                        <SegmentedControl<'debito' | 'transferencia' | 'credito' | 'efectivo'>
                          layout="stacked"
                          fullWidth
                          size="lg"
                          ariaLabel="Método de pago"
                          options={availableMethods.map(({ key, icon, label }) => ({
                            value: key,
                            label,
                            icon,
                            disabled: isCuotaHija,
                          }))}
                          value={metodoPago}
                          onChange={handleSelectMetodo}
                        />
                      </div>
                    </div>
                  )}

                  {/* VG2: compra en cuotas sin tarjeta (Mercado Crédito y parecidos) */}
                  {puedeSinTarjeta && (
                    <div data-modal-block>
                      <CuotasSinTarjetaSwitch
                        activo={esSinTarjeta}
                        onToggle={() => dispatch({ type: 'SET_FIELD', field: 'sinTarjeta', value: !esSinTarjeta })}
                      />
                    </div>
                  )}

                  {/* Bloque 3: Origen Dinámico */}
                  <div data-modal-block>
                    <div
                      data-modal-field
                      role="group"
                      aria-labelledby={origenLabelId}
                    >
                      <span id={origenLabelId} className={styles.fieldLabel}>
                        {metodoPago === 'credito'
                          ? 'Seleccioná tu tarjeta'
                          : esSinTarjeta
                            ? '¿De qué cuenta salen las cuotas?'
                            : (tipo === 'ingreso' ? '¿A qué billetera?' : '¿De qué billetera?')}
                      </span>

                      {metodoPago === 'credito' ? (
                        tarjetasCarousel.length === 0 ? (
                          <div className={styles.emptyWalletBox}>
                            <div className={styles.emptyWalletIcon}>
                              <CreditCard size={22} strokeWidth={1.75} />
                            </div>
                            <p className={styles.emptyWalletTitle}>No tenés tarjetas de crédito activas</p>
                            <p className={styles.emptyWalletSub}>
                              Agregá una tarjeta desde la sección de Tarjetas para poder financiar en cuotas.
                            </p>
                          </div>
                        ) : (
                          <div data-modal-carousel>
                            <div data-modal-carousel-track ref={carouselRef}>
                              {tarjetasCarousel.map(t => (
                                <SelectableSurface
                                  key={t.id}
                                  selected={tarjetaId === t.id}
                                  context="modal"
                                  onClick={() => dispatch({ type: 'SET_FIELD', field: 'tarjetaId', value: t.id })}
                                  ref={(el) => setCardNode(t.id, el as HTMLDivElement | null)}
                                  title={`Seleccionar tarjeta ${t.nombre}`}
                                  aria-label={`Seleccionar tarjeta ${t.nombre}`}
                                >
                                  <RealCardPreview
                                    ultimos4={t.nombre.replace('•••• ', '').slice(-4)}
                                    red={t.red}
                                    titular={t.nombre}
                                    diaCierre={t.dia_cierre}
                                    diaVencimiento={t.dia_vencimiento}
                                    proximoCierre={t.proximo_cierre}
                                    proximoVencimiento={t.proximo_vencimiento}
                                    color={t.color || '#0D2045'}
                                    billeteraNombre={
                                      nombreDeTarjeta(t.billetera_id) || RED_LABEL[t.red]}
                                  />
                                </SelectableSurface>
                              ))}
                            </div>
                          </div>
                        )
                      ) : (
                        billeterasCarousel.length === 0 ? (
                          <div className={styles.emptyWalletBox}>
                            <div className={styles.emptyWalletIcon}>
                              <Wallet size={22} strokeWidth={1.75} />
                            </div>
                            <p className={styles.emptyWalletTitle}>
                              {hasBancos || hasEfectivo
                                ? `No tenés billeteras para este método en ${moneda}`
                                : `No tenés billeteras en ${moneda}`}
                            </p>
                            <p className={styles.emptyWalletSub}>
                              {hasBancos || hasEfectivo
                                ? 'Probá cambiando el método de pago o creá una nueva billetera.'
                                : `Creá una billetera en ${moneda} desde la sección de Billeteras para registrar tus movimientos.`}
                            </p>
                          </div>
                        ) : (
                          <div data-modal-carousel>
                            <div data-modal-carousel-track ref={carouselRef}>
                              {billeterasCarousel.map(b => (
                                <SelectableSurface
                                  key={b.id}
                                  selected={billeteraId === b.id}
                                  context="modal"
                                  onClick={() => !isCuotaHija && dispatch({ type: 'SET_FIELD', field: 'billeteraId', value: b.id })}
                                  disabled={isCuotaHija}
                                  ref={(el) => setCardNode(b.id, el as HTMLDivElement | null)}
                                  title={`Seleccionar cuenta ${nombreCuenta(b)}`}
                                  aria-label={`Seleccionar cuenta ${nombreCuenta(b)}`}
                                >
                                  <BilleteraCard
                                    billetera={b}
                                    variant="select"
                                    slotBadge={moneda === 'USD' && b.moneda === 'ARS' ? (
                                      <span className={`${styles.cuentaEnPesosChip} ${isBankLight(b) ? '' : styles.cuentaEnPesosChipDark}`}>
                                        Cuenta en pesos
                                      </span>
                                    ) : undefined}
                                  />
                                </SelectableSurface>
                              ))}
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  </div>

                  {renderDeleteBlock()}
                </div>
              </div>

              {renderStepFooter('Cancelar', handleClose, 'Continuar')}
            </form>
          </div>

<<<<<<< HEAD
          {/* ════════════════════ PASO 2: Plan de cuotas (crédito o sin tarjeta) ════════════════════ */}
          {(metodoPago === 'credito' || esSinTarjeta) && (
            <PasoPlanCuotas
              slideClassName={getSlideCls(2)}
              header={renderStepHeader('Plan de cuotas')}
              onContinuar={goNext}
              footer={renderStepFooter('Atrás', goBack, 'Continuar')}
              calculo={{
                cantidadCuotas,
                cuotaInicial,
                tasaInteres,
                proximoResumen,
                monto,
                moneda,
                precioContado,
                onPrecioContadoChange: setPrecioContado,
                resumenCompra,
                loadingResumenCompra,
                errorResumenCompra,
                vencimientoDDMM,
                vencimientoResumenActualDDMM,
                onFieldChange: (field: string, value: number | boolean) => {
                  if (field === 'proximoResumen') {
                    dispatch({ type: 'SET_FIELD', field, value: Boolean(value) })
                  } else if (field === 'cantidadCuotas' || field === 'cuotaInicial' || field === 'tasaInteres') {
                    dispatch({ type: 'SET_FIELD', field, value: Number(value) })
                  }
                },
                sinTarjeta: esSinTarjeta,
                cuentaNombre: billeteraSeleccionada ? nombreCuenta(billeteraSeleccionada) : '',
                primerVencimiento: primerVencimientoEfectivo(primerVencimiento, fecha),
                onPrimerVencimientoChange: (iso) => {
                  dispatch({ type: 'SET_FIELD', field: 'primerVencimiento', value: iso })
                  if (fieldErrors.primer_vencimiento_manual) setFieldErrors({})
                },
                fechaCompra: fecha,
                fechaMaxima: fechaMaximaCuota(todayLocal()),
                errorPrimerVencimiento: fieldErrors.primer_vencimiento_manual || null,
              }}
            />
=======
          {/* ════════════════════ PASO 2: Configuración de Cuotas (Solo Crédito) ════════════════════ */}
          {metodoPago === 'credito' && (
            <div className={getSlideCls(2)} data-modal-frame>
              <form 
                className={styles.formContainer}
                noValidate
                onSubmit={(e) => {
                  e.preventDefault()
                  goNext()
                }}
              >
                <div className={styles.formBody}>
                  {renderStepHeader('Plan de cuotas')}

                  <div className={styles.formFields} data-modal-stack>
                    <div data-modal-block>
                      <CalculoCuotasResumen
                        cantidadCuotas={cantidadCuotas}
                        cuotaInicial={cuotaInicial}
                        tasaInteres={tasaInteres}
                        proximoResumen={proximoResumen}
                        monto={monto}
                        moneda={moneda}
                        precioContado={precioContado}
                        onPrecioContadoChange={setPrecioContado}
                        resumenCompra={resumenCompra}
                        loadingResumenCompra={loadingResumenCompra}
                        errorResumenCompra={errorResumenCompra}
                        vencimientoDDMM={vencimientoDDMM}
                        vencimientoResumenActualDDMM={vencimientoResumenActualDDMM}
                        onFieldChange={(field, value) => {
                          if (field === 'proximoResumen') {
                            dispatch({ type: 'SET_FIELD', field, value: Boolean(value) })
                          } else {
                            dispatch({ type: 'SET_FIELD', field, value: Number(value) })
                          }
                        }}
                      />
                    </div>
                  </div>
                </div>

                {renderStepFooter('Atrás', goBack, 'Continuar')}
              </form>
            </div>
>>>>>>> origin/main
          )}

          {/* ════════════════════ PASO 3: Detalles y Categoría ════════════════════ */}
          <div className={getSlideCls(3)} data-modal-frame>
            <form
              className={styles.formContainer}
              noValidate
              onSubmit={(e) => {
                e.preventDefault()
                if (isStep3Last) handleSubmit()
                else goNext()
              }}
            >
              <div className={styles.formBody}>
                {renderStepHeader('Detalles')}

                <div className={styles.formFields} data-modal-stack>
                  {/* Descripción + Fecha y aviso de saldo */}
                  <div data-modal-block>
                    <div className={styles.descFechaRow}>
                      <div className={`${styles.formField} ${styles.descCol}`}>
                        <label className={styles.fieldLabel} htmlFor="tx-desc">Descripción</label>
                        <input
                          id="tx-desc"
                          name="descripcion"
                          type="text"
                          enterKeyHint="next"
                          autoCapitalize="sentences"
                          className={styles.fieldInput}
                          value={descripcion}
                          onChange={(e) => {
                            dispatch({
                              type: 'SET_FIELD',
                              field: 'descripcion',
                              value: e.target.value,
                            })
                            if (fieldErrors.descripcion) setFieldErrors({})
                          }}
                          aria-invalid={fieldErrors.descripcion ? true : undefined}
                          aria-describedby={
                            fieldErrors.descripcion ? 'tx-desc-error' : undefined
                          }
                          placeholder="Ej: Supermercado"
                        />
                        {fieldErrors.descripcion && (
                          <p id="tx-desc-error" className={fieldStyles.error}>
                            {fieldErrors.descripcion}
                          </p>
                        )}
                      </div>
                      <div className={`${styles.formField} ${styles.fechaCol}`}>
                        <label className={styles.fieldLabel} htmlFor="tx-fecha">Fecha</label>
                        <DateInput
                          id="tx-fecha"
                          name="fecha"
                          value={fecha}
                          onChange={(val) => {
                            dispatch({ type: 'SET_FIELD', field: 'fecha', value: val })
                            if (fieldErrors.fecha) setFieldErrors({})
                          }}
                          error={fieldErrors.fecha || null}
                          disabled={isCuotaHija}
                          className={styles.fieldInput}
                        />
                      </div>
                    </div>

                    <AvisoSaldoAnterior
                      billetera={billeteraSeleccionada}
                      fecha={fecha}
                      metodoPago={metodoPago}
                    />
                  </div>

                  {/* Categoría y Subcategoría (reusado CategoriaSelector) */}
                  <CategoriaSelector
                    categorias={categorias}
                    categoriaId={categoriaId}
                    subcategoriaId={subcategoriaId}
                    tipo={tipo}
                    onSelectCategoria={(id) => {
                      marcarCategoriaManual()
                      dispatch({ type: 'SET_FIELD', field: 'categoriaId', value: id })
                      dispatch({ type: 'SET_FIELD', field: 'subcategoriaId', value: '' })
                      if (fieldErrors.categoria_id) setFieldErrors({})
                    }}
                    onSelectSubcategoria={(id) => {
                      marcarCategoriaManual()
                      dispatch({ type: 'SET_FIELD', field: 'subcategoriaId', value: id })
                    }}
                  />
                  {fieldErrors.categoria_id && (
                    <p id="tx-categoria-error" className={fieldStyles.error}>
                      {fieldErrors.categoria_id}
                    </p>
                  )}
                  {!isEdit && descripcion.trim() && (
                    <SugerenciaCategoriaTexto origen={origenSugerencia} clave={sugerenciaClave} />
                  )}

                  {/* ¿Qué es esta plata? para ingresos */}
                  {mostrarQueEsEstaPlata && (
                    <QueEsEstaPlataBloque
                      hook={queEsPlataHook}
                      moneda={moneda}
                      categorias={categorias}
                    />
                  )}

                  {/* En egresos: botón switch para habilitar reintegro */}
                  {tipo === 'egreso' && !isCuotaHija && (
                    <ReintegroSwitchCard
                      tieneReintegro={reintegroHook.tieneReintegro}
                      onToggle={handleToggleReintegroFromStep3}
                    />
                  )}

                  {renderDeleteBlock()}
                </div>
              </div>

              {renderStepFooter('Atrás', goBack, !isStep3Last ? 'Continuar' : submitLabel, isStep3Last && isSubmitting)}
            </form>
          </div>

          {/* ════════════════════ PASO 4: Reintegro ════════════════════ */}
          {tipo === 'egreso' && !isCuotaHija && (
            <ReintegroPaso
              step={step}
              slideDirection={slideDirection}
              isEdit={isEdit}
              isCuotaHija={isCuotaHija}
              isSubmitting={isSubmitting}
              isPendienteIA={isPendienteIA}
              esDebitoUsdEnPesos={esDebitoUsdEnPesos}
              reintegroHook={reintegroHook}
              onGoBack={goBack}
              onGoNext={goNext}
              onSubmit={handleSubmit}
              onClose={onClose}
              onDelete={handleDeleteTransaction}
              onToggleOff={() => {
                dispatch({ type: 'SET_STEP', step: 3, direction: 'back' })
              }}
            />
          )}

          {/* ════════════════════ PASO 5: Resumen de Cobro (Débito USD en pesos) ════════════════════ */}
          {esDebitoUsdEnPesos && (
            <div className={getSlideCls(5)} data-modal-frame>
              {(step === 5 || step === 4) && (
                <form 
                  className={styles.formContainer}
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault()
                    handleSubmit()
                  }}
                >
                  <div className={styles.formBody}>
                    {renderStepHeader('Resumen de cobro')}

                    <div className={styles.formFields} data-modal-stack>
                      <DebitoEnDolares
                        montoUsd={monto}
                        montoPesos={montoPesosDebito}
                        billeteraNombre={
                          billeteraSeleccionada && nombreCuenta(billeteraSeleccionada)}
                        descripcion={descripcion}
                        categoriaNombre={categorias.find(c => c.id === categoriaId)?.nombre}
                        onChangeMontoPesos={(val) => dispatch({ type: 'SET_FIELD', field: 'montoPesosDebito', value: val })}
                        autoFocus={step === 5 && esPunteroFino()}
                      />
                    </div>
                  </div>

                  {renderStepFooter('Atrás', goBack, submitLabel, isSubmitting)}
                </form>
              )}
            </div>
          )}

        </div>
      </div>
    </Modal>

    {showMemoriaDialog && memoriaDialogData && (
      <MemoriaComercioDialog
        isOpen={showMemoriaDialog}
        onClose={cerrarMemoriaDialog}
        clave={memoriaDialogData.clave}
        descripcion={memoriaDialogData.descripcion}
        tipo={memoriaDialogData.tipo}
        categoriaId={memoriaDialogData.categoriaId}
        subcategoriaId={memoriaDialogData.subcategoriaId}
        categoriaNombre={memoriaDialogData.categoriaNombre}
        subcategoriaNombre={memoriaDialogData.subcategoriaNombre}
        onSuccess={() => onSuccess()}
      />
    )}
    </>
  )
}
