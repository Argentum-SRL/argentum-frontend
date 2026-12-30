import { useMemo, useEffect, useReducer, useState, useCallback, useRef, useId } from 'react'
import { esPunteroFino } from '@/utils/foco'
import {
  Target,
  Calendar,
  X,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Settings,
  Search,
  Check,
  AlertCircle,
  Trash2,
  Layers,
  SlidersHorizontal,
} from '@/components/ui/icons'
import Modal from '@/components/ui/Modal/Modal'
import { Button, IconButton, ModalFooter, Input, Collapsible, StepTransition, type StepTransitionDirection } from '@/components/ui'
import type { Presupuesto, Categoria, Subcategoria, SugerenciaPresupuesto } from '@/types'
import presupuestoService from '@/services/presupuesto.service'
import categoriaService from '@/services/categoria.service'
import { CategoriaIcon } from '@/components/ui/CategoriaIcon'
import { SubcategoriaIcon } from '@/components/ui/SubcategoriaIcon'
import styles from './PresupuestoModal.module.css'
import MontoInput from '@/components/ui/MontoInput/MontoInput'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { sileo } from 'sileo'
import { useAuth } from '@/hooks/useAuth'
import { useModal } from '@/hooks/useModal'
import { useNotificaciones } from '@/hooks/useNotificaciones'
import { useViewport } from '@/hooks/useViewport'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import { useBorrador } from '@/hooks/useBorrador'
import modalStyles from '@/components/ui/Modal/Modal.module.css'
import fieldStyles from '@/components/ui/Field/Field.module.css'
import { etiquetaPeriodoPresupuesto } from '@/lib/utils/presupuesto.utils'
import AlertasPorcentajeCampo from './AlertasPorcentajeCampo'
import { validarAlertasFormulario } from './alertasPresupuesto'

interface PresupuestoModalProps {
  open: boolean
  onClose: () => void
  presupuesto?: Presupuesto | null
  categorias: Categoria[]
  onSuccess: () => void
  sugerencia?: SugerenciaPresupuesto | null
}

interface FormState {
  step: 1 | 2 | 3
  nombre: string
  monto: number | null
  moneda: 'ARS' | 'USD'
  periodo: 'semanal' | 'quincenal' | 'mensual'
  renovacion: 'automatica' | 'manual'
  modoInclusion: 'categorias' | 'manual'
  selectedCategorias: { categoria_id: string | null; subcategoria_id: string | null }[]
  alertasPorcentajes: Array<number | null>
  searchQuery: string
  localError: string | null
  isSubmitting: boolean
}

type FormAction =
  | { type: 'RESET'; presupuesto: Presupuesto | null; defaultMoneda?: 'ARS' | 'USD'; sugerencia?: SugerenciaPresupuesto | null }
  | { type: 'SET_STEP'; step: 1 | 2 | 3 }
  | { type: 'SET_FIELD'; field: keyof FormState; value: FormState[keyof FormState] }

const initialState: FormState = {
  step: 1,
  nombre: '',
  monto: null,
  moneda: 'ARS',
  periodo: 'mensual',
  renovacion: 'automatica',
  modoInclusion: 'categorias',
  selectedCategorias: [],
  alertasPorcentajes: [80, 100],
  searchQuery: '',
  localError: null,
  isSubmitting: false,
}

function formReducer(state: FormState, action: FormAction): FormState {
  switch (action.type) {
    case 'RESET':
      if (action.presupuesto) {
        return {
          ...initialState,
          nombre: action.presupuesto.nombre,
          monto: Number(action.presupuesto.monto),
          moneda: action.presupuesto.moneda as 'ARS' | 'USD',
          periodo: action.presupuesto.periodo as FormState['periodo'],
          renovacion: action.presupuesto.renovacion as FormState['renovacion'],
          modoInclusion: action.presupuesto.categorias.length === 0 ? 'manual' : 'categorias',
          selectedCategorias: action.presupuesto.categorias.map(c => ({
            categoria_id: c.categoria_id || null,
            subcategoria_id: c.subcategoria_id || null
          })),
          alertasPorcentajes: action.presupuesto.alertas_porcentajes?.length
            ? [...action.presupuesto.alertas_porcentajes].sort((a, b) => a - b)
            : [80, 100],
        }
      }
      if (action.sugerencia) {
        const s = action.sugerencia
        return {
          ...initialState,
          nombre: s.nombre,
          monto: s.monto,
          moneda: s.moneda,
          selectedCategorias: [{ categoria_id: s.categoria_id, subcategoria_id: null }]
        }
      }
      return {
        ...initialState,
        moneda: action.defaultMoneda || 'ARS'
      }
    case 'SET_STEP':
      return { ...state, step: action.step }
    case 'SET_FIELD':
      return { ...state, [action.field]: action.value }
    default:
      return state
  }
}

export default function PresupuestoModal({
  open, onClose, presupuesto, categorias, onSuccess, sugerencia
}: PresupuestoModalProps) {
  const isEdit = !!presupuesto
  const { usuario } = useAuth()
  const { confirm } = useModal()
  const { esCelular } = useViewport()
  const { config: notifConfig, fetchConfig: fetchNotifConfig } = useNotificaciones()
  const [state, dispatch] = useReducer(formReducer, initialState)
  const [fallbackCategorias, setFallbackCategorias] = useState<Categoria[]>([])
  const [allSubcategorias, setAllSubcategorias] = useState<Subcategoria[]>([])
  const [expandedCats, setExpandedCats] = useState<Set<string>>(new Set())
  const [stepDirection, setStepDirection] = useState<StepTransitionDirection>('forward')
  const [alertasExpanded, setAlertasExpanded] = useState(false)
  const [alertasSubmitAttempted, setAlertasSubmitAttempted] = useState(false)
  const alertasTocadasRef = useRef(false)
  const periodoLabelId = useId()

  const {
    step, nombre, monto, moneda, periodo, renovacion, modoInclusion, selectedCategorias, alertasPorcentajes, searchQuery, localError, isSubmitting
  } = state

  const setField = useCallback(<K extends keyof FormState>(field: K, value: FormState[K]) => {
    dispatch({ type: 'SET_FIELD', field, value } as FormAction)
    if (localError) dispatch({ type: 'SET_FIELD', field: 'localError', value: null } as FormAction)
  }, [localError])

  const handleAlertasChange = useCallback((nuevas: Array<number | null>) => {
    alertasTocadasRef.current = true
    setField('alertasPorcentajes', nuevas)
  }, [setField])

  const effectiveCategorias = categorias.length > 0 ? categorias : fallbackCategorias

  // FILTRO ESTRICTO: Únicamente categorías de tipo 'egreso'
  const egresoCategorias = useMemo(() => {
    return effectiveCategorias.filter(c => c.tipo === 'egreso')
  }, [effectiveCategorias])

  const loadData = useCallback(async () => {
    try {
      const [subs, cats] = await Promise.all([
        categoriaService.getAllSubcategorias(),
        categorias.length === 0 ? categoriaService.getCategorias() : Promise.resolve([])
      ])
      setAllSubcategorias(subs.filter(s => !s.es_sistema))
      if (cats && cats.length > 0) {
        setFallbackCategorias(cats.filter(c => c.tipo === 'egreso'))
      }
    } catch {
      console.error('Error loading subcategorias/categorias')
    }
  }, [categorias.length])

  useEffect(() => {
    if (open) {
      alertasTocadasRef.current = false
      const defaultMoneda = (usuario?.moneda_principal as 'ARS' | 'USD') || 'ARS'
      const timer = setTimeout(() => {
        dispatch({ type: 'RESET', presupuesto: presupuesto || null, defaultMoneda, sugerencia })
        setExpandedCats(new Set())
        setStepDirection('forward')
        setAlertasExpanded(false)
        setAlertasSubmitAttempted(false)
        void loadData()
      }, 0)
      return () => clearTimeout(timer)
    }
  }, [open, presupuesto, usuario?.moneda_principal, loadData, sugerencia])

  useEffect(() => {
    if (!open || notifConfig) return
    const controller = new AbortController()
    void fetchNotifConfig(controller.signal)
    return () => controller.abort()
  }, [open, notifConfig, fetchNotifConfig])

  useEffect(() => {
    if (!open || presupuesto) return
    const controller = new AbortController()

    const cargarAlertasPorDefecto = async () => {
      try {
        const lista = await presupuestoService.getAlertasPorDefecto(controller.signal)
        if (!controller.signal.aborted && !alertasTocadasRef.current && lista.length > 0) {
          dispatch({
            type: 'SET_FIELD',
            field: 'alertasPorcentajes',
            value: [...lista].sort((a, b) => a - b),
          })
        }
      } catch {
        // Conserva el valor inicial si falla la carga de preferencias
      }
    }

    void cargarAlertasPorDefecto()
    return () => controller.abort()
  }, [open, presupuesto])

  const filteredCategorias = useMemo(() => {
    if (!searchQuery.trim()) return egresoCategorias
    const q = searchQuery.toLowerCase().trim()
    return egresoCategorias.filter(cat => {
      const catMatch = cat.nombre.toLowerCase().includes(q)
      const subMatch = allSubcategorias.some(
        sub => sub.categoria_id === cat.id && sub.nombre.toLowerCase().includes(q)
      )
      return catMatch || subMatch
    })
  }, [egresoCategorias, allSubcategorias, searchQuery])

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const modalFormRef = useRef<HTMLDivElement>(null)

  const { recuperado, descartar, limpiar } = useBorrador(
    presupuesto ? `presupuesto:${presupuesto.id}` : 'presupuesto:nuevo',
    { nombre, monto, moneda, periodo, renovacion, modoInclusion, selectedCategorias },
    (b) => {
      if (typeof b.nombre === 'string') setField('nombre', b.nombre)
      if (typeof b.monto === 'number') setField('monto', b.monto)
      if (b.moneda === 'ARS' || b.moneda === 'USD') setField('moneda', b.moneda)
      if (typeof b.periodo === 'string') {
        setField('periodo', b.periodo as typeof periodo)
      }
      if (b.renovacion === 'automatica' || b.renovacion === 'manual') {
        setField('renovacion', b.renovacion)
      }
      if (b.modoInclusion === 'categorias' || b.modoInclusion === 'manual') {
        setField('modoInclusion', b.modoInclusion)
      }
      if (Array.isArray(b.selectedCategorias)) {
        setField('selectedCategorias', b.selectedCategorias as typeof selectedCategorias)
      }
    },
    {
      activo: open,
      alDescartar: () => {
        const defaultMoneda = (usuario?.moneda_principal as 'ARS' | 'USD') || 'ARS'
        dispatch({
          type: 'RESET',
          presupuesto: presupuesto || null,
          defaultMoneda,
          sugerencia,
        })
      },
    }
  )

  const handleClose = () => {
    limpiar()
    onClose()
  }

  const goNext = () => {
    if (step === 1) {
      const trimmed = nombre.trim()
      if (!trimmed) {
        setFieldErrors({ nombre: 'Ingresá un nombre para el presupuesto' })
        enfocarPrimerError(modalFormRef.current, ['presupuesto-nombre', 'nombre'])
        return
      }
      if (trimmed.length > 100) {
        setFieldErrors({
          nombre: 'El nombre no puede tener más de 100 caracteres',
        })
        enfocarPrimerError(modalFormRef.current, ['presupuesto-nombre', 'nombre'])
        return
      }
      if (monto === null || monto <= 0 || isNaN(monto)) {
        setFieldErrors({ monto: 'Ingresá un monto límite mayor a cero' })
        enfocarPrimerError(modalFormRef.current, ['presupuesto-monto', 'monto'])
        return
      }
      if (monto > 999_999_999_999.99) {
        setFieldErrors({
          monto: 'El monto límite no puede superar los 999.999.999.999',
        })
        enfocarPrimerError(modalFormRef.current, ['presupuesto-monto', 'monto'])
        return
      }
      const montoStr = monto.toString()
      if (montoStr.includes('.') && montoStr.split('.')[1].length > 2) {
        setFieldErrors({ monto: 'El monto no puede tener más de 2 decimales' })
        enfocarPrimerError(modalFormRef.current, ['presupuesto-monto', 'monto'])
        return
      }
    }

    if (step === 2 && modoInclusion === 'categorias' && selectedCategorias.length === 0) {
      dispatch({
        type: 'SET_FIELD',
        field: 'localError',
        value: 'Elegí al menos una categoría o cambiá a «Solo manual».',
      })
      return
    }

    setFieldErrors({})
    dispatch({ type: 'SET_FIELD', field: 'localError', value: null })
    setStepDirection('forward')
    dispatch({ type: 'SET_STEP', step: (step + 1) as 1 | 2 | 3 })
  }

  const goBack = () => {
    dispatch({ type: 'SET_FIELD', field: 'localError', value: null })
    setStepDirection('backward')
    dispatch({ type: 'SET_STEP', step: (step - 1) as 1 | 2 | 3 })
  }

  // Presets inteligentes para agilizar la selección en 1 toque
  const PRESET_ESENCIALES = useMemo(() => [
    'alimentacion', 'vivienda', 'servicios', 'transporte', 'salud', 'comunicacion', 'equipamiento del hogar', 'hogar', 'banco'
  ], [])
  const PRESET_OCIO = useMemo(() => [
    'gastronomia', 'restaurante', 'restaurantes', 'restaurantes y delivery', 'recreativo', 'entretenimiento', 'indumentaria', 'educacion'
  ], [])

  const isPresetActive = useCallback((preset: 'todas' | 'esenciales' | 'ocio') => {
    if (egresoCategorias.length === 0) return false
    if (preset === 'todas') {
      return egresoCategorias.every(cat =>
        selectedCategorias.some(s => s.categoria_id === cat.id && s.subcategoria_id === null)
      )
    }
    const targets = preset === 'esenciales' ? PRESET_ESENCIALES : PRESET_OCIO
    const matchingCats = egresoCategorias.filter(c => {
      const normName = c.nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()
      return targets.includes(normName)
    })
    if (matchingCats.length === 0) return false
    return matchingCats.every(cat => selectedCategorias.some(s => s.categoria_id === cat.id))
  }, [egresoCategorias, selectedCategorias, PRESET_ESENCIALES, PRESET_OCIO])

  const applyPreset = useCallback((preset: 'todas' | 'esenciales' | 'ocio' | 'limpiar') => {
    if (preset === 'limpiar') {
      dispatch({ type: 'SET_FIELD', field: 'selectedCategorias', value: [] })
      return
    }
    if (preset === 'todas') {
      if (isPresetActive('todas')) {
        dispatch({ type: 'SET_FIELD', field: 'selectedCategorias', value: [] })
      } else {
        const allSelected = egresoCategorias.map(c => ({ categoria_id: c.id, subcategoria_id: null }))
        dispatch({ type: 'SET_FIELD', field: 'selectedCategorias', value: allSelected })
        if (localError) dispatch({ type: 'SET_FIELD', field: 'localError', value: null })
      }
      return
    }

    const targets = preset === 'esenciales' ? PRESET_ESENCIALES : PRESET_OCIO
    const matchingCats = egresoCategorias.filter(c => {
      const normName = c.nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()
      return targets.includes(normName)
    })
    const matchingIds = new Set(matchingCats.map(c => c.id))
    const alreadyActive = matchingCats.length > 0 && matchingCats.every(cat => selectedCategorias.some(s => s.categoria_id === cat.id))

    if (alreadyActive) {
      dispatch({
        type: 'SET_FIELD',
        field: 'selectedCategorias',
        value: selectedCategorias.filter(s => !matchingIds.has(s.categoria_id || ''))
      })
    } else {
      const otherSelected = selectedCategorias.filter(s => !matchingIds.has(s.categoria_id || ''))
      const newItems = matchingCats.map(c => ({ categoria_id: c.id, subcategoria_id: null }))
      dispatch({
        type: 'SET_FIELD',
        field: 'selectedCategorias',
        value: [...otherSelected, ...newItems]
      })
      if (localError) dispatch({ type: 'SET_FIELD', field: 'localError', value: null })
    }
  }, [egresoCategorias, selectedCategorias, isPresetActive, localError, PRESET_ESENCIALES, PRESET_OCIO])

  const toggleSelection = (catId: string, subId: string | null) => {
    if (localError) dispatch({ type: 'SET_FIELD', field: 'localError', value: null })
    const catSubs = allSubcategorias.filter(s => s.categoria_id === catId)
    
    if (subId === null) {
      // Toggle de toda la categoría
      const isCurrentlySelected = selectedCategorias.some(s => s.categoria_id === catId)
      if (isCurrentlySelected) {
        dispatch({
          type: 'SET_FIELD',
          field: 'selectedCategorias',
          value: selectedCategorias.filter(s => s.categoria_id !== catId)
        })
      } else {
        dispatch({
          type: 'SET_FIELD',
          field: 'selectedCategorias',
          value: [
            ...selectedCategorias.filter(s => s.categoria_id !== catId),
            { categoria_id: catId, subcategoria_id: null }
          ]
        })
      }
    } else {
      // Toggle de subcategoría individual
      const isWholeCatSelected = selectedCategorias.some(s => s.categoria_id === catId && s.subcategoria_id === null)
      
      if (isWholeCatSelected) {
        // Si toda la categoría estaba seleccionada, ahora seleccionamos todas sus subcategorías EXCEPTO esta
        const otherSubs = catSubs.filter(s => s.id !== subId).map(s => ({ categoria_id: catId, subcategoria_id: s.id }))
        dispatch({
          type: 'SET_FIELD',
          field: 'selectedCategorias',
          value: [
            ...selectedCategorias.filter(s => s.categoria_id !== catId),
            ...otherSubs
          ]
        })
      } else {
        const isSubSelected = selectedCategorias.some(s => s.subcategoria_id === subId)
        if (isSubSelected) {
          dispatch({
            type: 'SET_FIELD',
            field: 'selectedCategorias',
            value: selectedCategorias.filter(s => s.subcategoria_id !== subId)
          })
        } else {
          // Agregamos la subcategoría
          const currentSubIds = new Set(
            selectedCategorias
              .filter(s => s.categoria_id === catId && s.subcategoria_id !== null)
              .map(s => s.subcategoria_id)
          )
          currentSubIds.add(subId)

          // Si ahora todas las subcategorías están seleccionadas, convertimos a selección total de categoría
          if (catSubs.length > 0 && currentSubIds.size === catSubs.length) {
            dispatch({
              type: 'SET_FIELD',
              field: 'selectedCategorias',
              value: [
                ...selectedCategorias.filter(s => s.categoria_id !== catId),
                { categoria_id: catId, subcategoria_id: null }
              ]
            })
          } else {
            dispatch({
              type: 'SET_FIELD',
              field: 'selectedCategorias',
              value: [
                ...selectedCategorias,
                { categoria_id: catId, subcategoria_id: subId }
              ]
            })
          }
        }
      }
    }
  }

  const toggleCatExpanded = (id: string) => {
    const next = new Set(expandedCats)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setExpandedCats(next)
  }

  const handleDelete = () => {
    if (!presupuesto) return
    confirm({
      title: '¿Eliminás este presupuesto?',
      description: 'Se borra con sus períodos anteriores. Tus gastos no cambian.',
      variant: 'danger',
      confirmLabel: 'Eliminar presupuesto',
      cancelLabel: 'Cancelar',
      onConfirm: async () => {
        try {
          await presupuestoService.eliminarPresupuesto(presupuesto.id)
          onSuccess()
          onClose()
          sileo.success({ title: 'Presupuesto eliminado.' })
        } catch (e) {
          console.error(e)
          sileo.error({
            title: getErrorMessage(e, 'No se pudo eliminar el presupuesto. Probá de nuevo.'),
          })
        }
      },
    })
  }

  const handleSubmit = async () => {
    if (isSubmitting) return
    const trimmed = nombre.trim()
    if (!trimmed) {
      dispatch({ type: 'SET_FIELD', field: 'localError', value: 'Ingresá un nombre para el presupuesto' })
      return
    }
    if (trimmed.length > 100) {
      dispatch({ type: 'SET_FIELD', field: 'localError', value: 'El nombre no puede tener más de 100 caracteres' })
      return
    }
    if (monto === null || monto <= 0 || isNaN(monto)) {
      dispatch({ type: 'SET_FIELD', field: 'localError', value: 'Ingresá un monto límite mayor a cero' })
      return
    }
    if (monto > 999_999_999_999.99) {
      dispatch({ type: 'SET_FIELD', field: 'localError', value: 'El monto límite no puede superar los 999.999.999.999' })
      return
    }
    const montoStr = monto.toString()
    if (montoStr.includes('.') && montoStr.split('.')[1].length > 2) {
      dispatch({ type: 'SET_FIELD', field: 'localError', value: 'El monto no puede tener más de 2 decimales' })
      return
    }
    const errorAlertas = validarAlertasFormulario(alertasPorcentajes)
    if (errorAlertas) {
      setAlertasExpanded(true)
      setAlertasSubmitAttempted(true)
      dispatch({ type: 'SET_FIELD', field: 'localError', value: errorAlertas })
      return
    }

    dispatch({ type: 'SET_FIELD', field: 'isSubmitting', value: true })
    try {
      // Deduplicar categorías seleccionadas (en modo manual siempre queda vacío)
      const seen = new Set<string>()
      const dedupedCategorias = modoInclusion === 'manual'
        ? []
        : selectedCategorias.filter(c => {
            const key = `${c.categoria_id}_${c.subcategoria_id}`
            if (seen.has(key)) return false
            seen.add(key)
            return true
          })

      const alertasOrdenadas = alertasPorcentajes
        .filter((v): v is number => v !== null)
        .sort((a, b) => a - b)

      const payload = {
        nombre: trimmed,
        monto,
        moneda,
        periodo,
        renovacion,
        categorias: dedupedCategorias,
        alertas_porcentajes: alertasOrdenadas,
      }

      if (isEdit) {
        await presupuestoService.updatePresupuesto(presupuesto!.id, payload)
        sileo.success({ title: 'Presupuesto actualizado.' })
      } else {
        await presupuestoService.createPresupuesto(payload)
        sileo.success({ title: 'Presupuesto creado.' })
      }
      limpiar()
      onSuccess()
      onClose()
    } catch (err: unknown) {
      const campos = erroresPorCampo(err)
      if (Object.keys(campos).length > 0) {
        setFieldErrors(campos)
        if (campos.nombre || campos.monto) {
          dispatch({ type: 'SET_STEP', step: 1 })
        }
        const ids = [
          campos.nombre ? 'presupuesto-nombre' : '',
          campos.monto ? 'presupuesto-monto' : '',
          ...Object.keys(campos),
        ].filter(Boolean)
        enfocarPrimerError(modalFormRef.current, ids)
      } else {
        dispatch({
          type: 'SET_FIELD',
          field: 'localError',
          value: getErrorMessage(
            err,
            'No se pudo guardar el presupuesto. Probá de nuevo.'
          ),
        })
      }
    } finally {
      dispatch({ type: 'SET_FIELD', field: 'isSubmitting', value: false })
    }
  }

  const handleModoInclusionChange = useCallback((modo: 'categorias' | 'manual') => {
    setField('modoInclusion', modo)
    if (modo === 'manual') {
      dispatch({ type: 'SET_FIELD', field: 'searchQuery', value: '' })
    }
  }, [setField])

  // Resumen visual de selección en el footer
  const selectedSummary = useMemo(() => {
    if (modoInclusion === 'manual') return 'Solo gastos asignados a mano'
    const totalSelected = selectedCategorias.length
    if (totalSelected === 0) return 'Ninguna categoría seleccionada'
    const catIds = new Set(selectedCategorias.map(s => s.categoria_id).filter(Boolean))
    const count = catIds.size
    return count === 1 ? '1 categoría' : `${count} categorías`
  }, [modoInclusion, selectedCategorias])

  return (
    <Modal
      isOpen={open}
      onClose={handleClose}
      closeOnOverlayClick={!isSubmitting}
      closeOnEscape={!isSubmitting}
      showHeader={false}
      noPadding
      autoHeight
      stepDots={{ total: 3, current: step - 1 }}
      className={styles.modalPresupuesto}
      ariaLabel="Editar presupuesto"
    >
      <div
        ref={modalFormRef}
        className={styles.slidesContainer}
      >
        {/* ──── STEP 1: Nombre y Monto Límite ──── */}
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
                  <h2 className={styles.headerTitle}>{isEdit ? 'Editar presupuesto' : 'Nuevo presupuesto'}</h2>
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

                {/* Bloque 1: Nombre del presupuesto */}
                <div data-modal-block>
                  <div className={styles.formField} data-modal-field>
                    <label htmlFor="presupuesto-nombre" className={styles.fieldLabel}>
                      Nombre del presupuesto
                    </label>
                    <input
                      id="presupuesto-nombre"
                      name="nombre"
                      type="text"
                      enterKeyHint="next"
                      autoCapitalize="sentences"
                      className={styles.fieldInput}
                      value={nombre}
                      onChange={(e) => {
                        setField('nombre', e.target.value)
                        if (fieldErrors.nombre) {
                          setFieldErrors((p) => ({ ...p, nombre: '' }))
                        }
                      }}
                      aria-invalid={fieldErrors.nombre ? true : undefined}
                      aria-describedby={
                        fieldErrors.nombre ? 'presupuesto-nombre-error' : undefined
                      }
                      placeholder="Ej. Supermercado, Salidas, Transporte"
                      maxLength={100}
                      autoFocus={esPunteroFino()}
                    />
                    {fieldErrors.nombre && (
                      <p id="presupuesto-nombre-error" className={fieldStyles.error}>
                        {fieldErrors.nombre}
                      </p>
                    )}
                  </div>
                </div>

                {/* Bloque 2: Monto límite */}
                <div data-modal-block>
                  <div className={styles.formField} data-modal-field>
                    <MontoInput
                      id="presupuesto-monto"
                      name="monto"
                      value={monto}
                      onChange={(v) => {
                        setField('monto', v)
                        if (fieldErrors.monto) {
                          setFieldErrors((p) => ({ ...p, monto: '' }))
                        }
                      }}
                      error={fieldErrors.monto || null}
                      moneda={moneda}
                      onMonedaChange={m => setField('moneda', m)}
                      allowDecimals={true}
                      max={999999999999.99}
                      label="Monto límite"
                    />
                    <p className={styles.fieldHint}>
                      {esCelular
                        ? 'Límite máximo de gasto del período.'
                        : 'Este será el límite máximo de gasto para el periodo seleccionado.'}
                    </p>
                  </div>
                </div>

                {isEdit && (
                  <div className={styles.bodyActionsBlock} data-modal-block>
                    <button
                      type="button"
                      className={styles.bodyDeleteBtn}
                      onClick={handleDelete}
                      data-modal-delete
                    >
                      <Trash2 size={15} />
                      <span>Eliminar presupuesto</span>
                    </button>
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

        {/* ──── STEP 2: Selección de Categorías de Egreso ──── */}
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
                <div className={styles.headerLeft}>
                  <IconButton variant="subtle" size="md" onClick={goBack} title="Atrás" aria-label="Atrás">
                    <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" />
                  </IconButton>
                  <h2 className={styles.headerTitle}>¿Qué incluye?</h2>
                </div>
                <div className={styles.headerRightActions}>
                  <IconButton variant="close" size="md" onClick={onClose} title="Cerrar" aria-label="Cerrar" />
                </div>
              </div>

              <div className={`${styles.formBody} ${styles.formBodyStep2}`} data-modal-stack>
                {localError && (
                  <div className={styles.localErrorAlert}>
                    <AlertCircle size={16} />
                    <span>{localError}</span>
                  </div>
                )}

                {/* Selector de modo: por categorías o solo asignación manual */}
                <div data-modal-block>
                  <SegmentedControl<'categorias' | 'manual'>
                    options={[
                      { value: 'categorias', label: 'Por categorías', icon: <Layers size={15} /> },
                      { value: 'manual', label: 'Solo manual', icon: <SlidersHorizontal size={15} /> },
                    ]}
                    value={modoInclusion}
                    onChange={handleModoInclusionChange}
                    ariaLabel="Cómo suma gastos este presupuesto"
                    fullWidth
                    ocultarIconosEnCelular
                    size="md"
                  />
                </div>

                {modoInclusion === 'manual' ? (
                  <div data-modal-block>
                    <div className={styles.manualModeCard}>
                      <div className={styles.manualModeIcon} aria-hidden="true">
                        <SlidersHorizontal size={22} strokeWidth={1.75} />
                      </div>
                      <div className={styles.manualModeBody}>
                        <p className={styles.manualModeTitle}>Solo gastos asignados a mano</p>
                        <p className={styles.manualModeDesc}>
                          No suma gastos automáticamente por categoría. Al cargar o editar un gasto, elegís este presupuesto en el paso Detalles.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                {/* Buscador Superior + Atajos Rápidos */}
                <div data-modal-block>
                  <Input
                    type="search"
                    enterKeyHint="search"
                    autoComplete="off"
                    icon={<Search size={16} strokeWidth={2} aria-hidden="true" />}
                    aria-label="Buscar categorías o subcategorías"
                    placeholder="Buscar categorías o subcategorías..."
                    value={searchQuery}
                    onChange={e => setField('searchQuery', e.target.value)}
                    rightSlot={
                      searchQuery ? (
                        <IconButton
                          variant="close"
                          size="sm"
                          onClick={() => setField('searchQuery', '')}
                          title="Limpiar búsqueda"
                          aria-label="Limpiar búsqueda"
                        >
                          <X size={13} aria-hidden="true" />
                        </IconButton>
                      ) : undefined
                    }
                  />

                  {/* Atajos Rápidos de Selección en 1 toque (Presets) */}
                  <div className={styles.presetsBar} role="toolbar" aria-label="Atajos de categorías">
                    <button
                      type="button"
                      className={`${styles.presetPill} ${isPresetActive('todas') ? styles.presetPillActive : ''}`}
                      onClick={() => applyPreset('todas')}
                    >
                      <span>{isPresetActive('todas') ? '✓ Todas' : 'Todas'}</span>
                    </button>
                    <button
                      type="button"
                      className={`${styles.presetPill} ${isPresetActive('esenciales') ? styles.presetPillActive : ''}`}
                      onClick={() => applyPreset('esenciales')}
                    >
                      <span>Fijos & Esenciales</span>
                    </button>
                    <button
                      type="button"
                      className={`${styles.presetPill} ${isPresetActive('ocio') ? styles.presetPillActive : ''}`}
                      onClick={() => applyPreset('ocio')}
                    >
                      <span>Variables & Ocio</span>
                    </button>
                    {selectedCategorias.length > 0 && (
                      <button
                        type="button"
                        className={`${styles.presetPill} ${styles.presetPillClear}`}
                        onClick={() => applyPreset('limpiar')}
                        title="Desmarcar todas"
                      >
                        <span>Limpiar</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Lista Espaciosa de Categorías */}
                <div data-modal-block>
                  <div className={styles.catList}>
                  {filteredCategorias.length === 0 ? (
                    <div className={styles.emptyCatList}>
                      <span>No se encontraron categorías de egreso</span>
                    </div>
                  ) : (
                    filteredCategorias.map(cat => {
                      const subs = allSubcategorias.filter(s => s.categoria_id === cat.id)
                      const isCatSelected = selectedCategorias.some(s => s.categoria_id === cat.id && s.subcategoria_id === null)
                      const selectedSubCount = selectedCategorias.filter(s => s.categoria_id === cat.id && s.subcategoria_id !== null).length
                      const isFull = isCatSelected || (subs.length > 0 && selectedSubCount === subs.length)
                      const isPartial = !isFull && selectedSubCount > 0
                      const hasAnySelection = isFull || isPartial
                      const isExpanded = expandedCats.has(cat.id) || (searchQuery.trim().length > 0 && subs.some(s => s.nombre.toLowerCase().includes(searchQuery.toLowerCase().trim())))

                      return (
                        <div
                          key={cat.id}
                          className={`${styles.catCard} ${hasAnySelection ? styles.catCardSelected : ''} ${isExpanded ? styles.catCardExpanded : ''}`}
                        >
                          {/* Área Principal de Toque (Toggle Rápido de Categoría) */}
                          <div
                            className={styles.catCardTop}
                            onClick={() => toggleSelection(cat.id, null)}
                            role="checkbox"
                            aria-checked={isPartial ? 'mixed' : isFull}
                            aria-label={`Seleccionar categoría ${cat.nombre}`}
                            tabIndex={0}
                            onKeyDown={(e) => {
                              const target = e.target as HTMLElement
                              const closestInteractive = target.closest('button, a, input, select, textarea, [role="button"]')
                              if (closestInteractive && closestInteractive !== e.currentTarget) return
                              if (e.key === ' ' || e.key === 'Enter') {
                                e.preventDefault()
                                toggleSelection(cat.id, null)
                              }
                            }}
                          >
                            <div className={styles.catCardLeft}>
                              <div className={styles.catIconWrap}>
                                <CategoriaIcon nombre={cat.nombre} size={32} />
                              </div>
                              <div className={styles.catCardInfo}>
                                <span className={styles.catCardTitle}>{cat.nombre}</span>
                                <span className={styles.catCardSubtitle}>
                                  {isFull ? (
                                    <span className={styles.subtextSuccess}>Todo incluido</span>
                                  ) : isPartial ? (
                                    <span className={styles.subtextPartial}>{selectedSubCount} de {subs.length} seleccionadas</span>
                                  ) : subs.length > 0 ? (
                                    <span>{subs.length} subcategorías</span>
                                  ) : (
                                    <span>General</span>
                                  )}
                                </span>
                              </div>
                            </div>

                            <div className={styles.catCardRight}>
                              {subs.length > 0 && (
                                <button
                                  type="button"
                                  className={`${styles.customSubcatBtn} ${isExpanded ? styles.customSubcatBtnActive : ''}`}
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    toggleCatExpanded(cat.id)
                                  }}
                                  title={isExpanded ? 'Ocultar subcategorías' : 'Ver y elegir subcategorías'}
                                  aria-label={isExpanded ? 'Ocultar subcategorías' : 'Ver y elegir subcategorías'}
                                >
                                  <span>
                                    {isExpanded
                                      ? 'Ocultar'
                                      : selectedSubCount > 0 && !isCatSelected
                                      ? `${selectedSubCount} de ${subs.length}`
                                      : `${subs.length} ${subs.length === 1 ? 'subcategoría' : 'subcategorías'}`}
                                  </span>
                                  {isExpanded ? <ChevronUp size={12} strokeWidth={2.5} /> : <ChevronDown size={12} strokeWidth={2.5} />}
                                </button>
                              )}

                              <div 
                                className={`${styles.checkCircle} ${isFull ? styles.checkCircleActive : isPartial ? styles.checkCirclePartial : ''}`}
                                aria-hidden="true"
                              >
                                {isFull ? (
                                  <Check size={13} strokeWidth={3} />
                                ) : isPartial ? (
                                  <div className={styles.partialDash} />
                                ) : null}
                              </div>
                            </div>
                          </div>

                          {/* Bandeja de Subcategorías (Chips compactos) */}
                          {subs.length > 0 && (
                            <Collapsible open={isExpanded}>
                              <div className={styles.subcatTray}>
                                <div className={styles.subcatTrayHeader}>
                                  <span className={styles.subcatTrayTitle}>Subcategorías</span>
                                  <button
                                    type="button"
                                    className={styles.subcatSelectAllBtn}
                                    onClick={() => toggleSelection(cat.id, null)}
                                  >
                                    {isFull ? 'Deseleccionar todas' : 'Seleccionar todas'}
                                  </button>
                                </div>

                                <div className={styles.subcatChipsGrid}>
                                  {subs.map(sub => {
                                    const isSubSelected = isFull || selectedCategorias.some(s => s.subcategoria_id === sub.id)
                                    return (
                                      <button
                                        type="button"
                                        key={sub.id}
                                        className={`${styles.subcatChip} ${isSubSelected ? styles.subcatChipActive : ''}`}
                                        onClick={() => toggleSelection(cat.id, sub.id)}
                                      >
                                        <SubcategoriaIcon nombre={sub.nombre} parentCategory={cat.nombre} size={15} />
                                        <span className={styles.subcatChipName}>{sub.nombre}</span>
                                        {isSubSelected && <Check size={11} strokeWidth={3} className={styles.subcatCheck} />}
                                      </button>
                                    )
                                  })}
                                </div>
                              </div>
                            </Collapsible>
                          )}
                        </div>
                      )
                    })
                  )}
                  </div>
                </div>
                  </>
                )}
              </div>

              <div className={`${modalStyles.footer} ${styles.formFooterStep2}`}>
                <div className={styles.selectedCount}>
                  <span>{selectedSummary}</span>
                </div>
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

        {/* ──── STEP 3: Frecuencia y Renovación ──── */}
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
              <div className={styles.formHeader}>
                <div className={styles.headerLeft}>
                  <IconButton variant="subtle" size="md" onClick={goBack} title="Atrás" aria-label="Atrás">
                    <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" />
                  </IconButton>
                  <h2 className={styles.headerTitle}>Frecuencia</h2>
                </div>
                <div className={styles.headerRightActions}>
                  <IconButton variant="close" size="md" onClick={onClose} title="Cerrar" aria-label="Cerrar" />
                </div>
              </div>

              <div className={`${styles.formBody} ${styles.formBodyStep3}`} data-modal-stack>
                {localError && (
                  <div className={styles.localErrorAlert}>
                    <AlertCircle size={16} />
                    <span>{localError}</span>
                  </div>
                )}

                {/* Bloque 1: Periodo de tiempo */}
                <div data-modal-block>
                  <div className={styles.formField} data-modal-field role="group" aria-labelledby={periodoLabelId}>
                    <span id={periodoLabelId} className={styles.fieldLabel}>Periodo de tiempo</span>
                    <SegmentedControl<'semanal' | 'quincenal' | 'mensual'>
                      options={[
                        { value: 'semanal', label: etiquetaPeriodoPresupuesto('semanal'), icon: <Calendar size={15} /> },
                        { value: 'quincenal', label: etiquetaPeriodoPresupuesto('quincenal'), icon: <Calendar size={15} /> },
                        { value: 'mensual', label: etiquetaPeriodoPresupuesto('mensual'), icon: <Calendar size={15} /> },
                      ]}
                      value={periodo}
                      onChange={(v) => setField('periodo', v)}
                      ariaLabel="Periodo de tiempo"
                      fullWidth
                      ocultarIconosEnCelular
                      size="lg"
                    />
                  </div>
                </div>

                {/* Bloque 2: Renovación */}
                <div data-modal-block>
                  <fieldset className={styles.fieldsetReset} data-modal-field>
                    <legend className={styles.fieldLabel}>Renovación</legend>
                    <div className={styles.renewalOptions} role="radiogroup" aria-label="Tipo de renovación" data-modal-options>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={renovacion === 'automatica'}
                        className={`${styles.renewalCard} ${renovacion === 'automatica' ? styles.renewalCardActive : ''}`}
                        onClick={() => setField('renovacion', 'automatica')}
                        onKeyDown={(e) => {
                          if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
                            e.preventDefault()
                            setField('renovacion', 'manual')
                          }
                        }}
                      >
                        <div className={styles.renewalLeft}>
                          <div className={styles.renewalIconWrap}>
                            <Settings size={18} strokeWidth={1.75} />
                          </div>
                          <div className={styles.renewalInfo}>
                            <span className={styles.renewalTitle}>Automática</span>
                            <span className={styles.renewalDesc}>Se reinicia solo cada periodo</span>
                          </div>
                        </div>
                        <div className={`${styles.radioCircle} ${renovacion === 'automatica' ? styles.radioCircleActive : ''}`} aria-hidden="true">
                          {renovacion === 'automatica' && <div className={styles.radioDot} />}
                        </div>
                      </button>

                      <button
                        type="button"
                        role="radio"
                        aria-checked={renovacion === 'manual'}
                        className={`${styles.renewalCard} ${renovacion === 'manual' ? styles.renewalCardActive : ''}`}
                        onClick={() => setField('renovacion', 'manual')}
                        onKeyDown={(e) => {
                          if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
                            e.preventDefault()
                            setField('renovacion', 'automatica')
                          }
                        }}
                      >
                        <div className={styles.renewalLeft}>
                          <div className={styles.renewalIconWrap}>
                            <Target size={18} strokeWidth={1.75} />
                          </div>
                          <div className={styles.renewalInfo}>
                            <span className={styles.renewalTitle}>Manual</span>
                            <span className={styles.renewalDesc}>Cerrás o renovás cuando decidas</span>
                          </div>
                        </div>
                        <div className={`${styles.radioCircle} ${renovacion === 'manual' ? styles.radioCircleActive : ''}`} aria-hidden="true">
                          {renovacion === 'manual' && <div className={styles.radioDot} />}
                        </div>
                      </button>
                    </div>
                  </fieldset>
                </div>

                <AlertasPorcentajeCampo
                  alertas={alertasPorcentajes}
                  onChange={handleAlertasChange}
                  expanded={alertasExpanded}
                  onToggleExpanded={() => setAlertasExpanded((prev) => !prev)}
                  mostrarErrores={alertasSubmitAttempted}
                  presupuestosActivo={notifConfig?.presupuestos_activo ?? true}
                />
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
                      {isEdit ? 'Guardar cambios' : 'Crear presupuesto'}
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
