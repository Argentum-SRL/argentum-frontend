import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { 
  CreditCard, 
  Search, 
  ChevronRight,
} from '@/components/ui/icons'
import styles from './GruposCuotasTab.module.css'
import grupoCuotasService from '@/services/grupoCuotas.service'
import { nuevaClaveOperacion } from '@/services/api'
import billeteraService from '@/services/billetera.service'
import categoriaService from '@/services/categoria.service'
import tarjetaService from '@/services/tarjeta.service'
import transaccionService from '@/services/transaccion.service'
import suscripcionService from '@/services/suscripcion.service'
import type {
  GrupoCuotasResumen,
  GrupoCuotasUpdate,
  Billetera,
  Categoria,
  TarjetaCredito,
  Subcategoria,
  Suscripcion,
  TotalesGruposCuotas,
} from '@/types'
import { formatFechaCorta, formatMonto, formatMontoCorto } from '@/utils/format'
import { sortBilleteras } from '@/lib/utils/billeteras.utils'
import { sileo } from 'sileo'
import { useModal } from '@/hooks/useModal'
import { useNotificaciones } from '@/hooks/useNotificaciones'
import { useViewport } from '@/hooks/useViewport'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo } from '@/utils/erroresCampo'
import {
  TextoConAyuda,
  EmptyState,
  IconButton,
  GruposCuotasSkeleton,
  MontoFit,
  PageSummaryBar,
} from '@/components/ui'
import { AYUDAS } from '@/data/ayudas'
import SegmentedControl from '@/components/ui/SegmentedControl'
import GrupoCuotasAvatar from './GrupoCuotasAvatar'
import GrupoCuotasDetalleModal from './GrupoCuotasDetalleModal'
import GrupoCuotasEditarModal from './GrupoCuotasEditarModal'
import { cuentasPara } from '@/lib/utils/cuentas.utils'
import { cambiosMontoYPresupuesto } from './cambiosGrupoCuotas'
import { textoConfirmarSinTarjeta } from './payloadTransaccion'
import { useCompraPagada } from './useCompraPagada'

interface GruposCuotasTabProps {
  refreshTrigger?: number
  onRefreshNeeded?: () => void
  onOpenNew?: () => void
  grupoInicialId?: string | null
}

export default function GruposCuotasTab({ refreshTrigger, onRefreshNeeded, onOpenNew, grupoInicialId }: GruposCuotasTabProps = {}) {
  const { esCelular } = useViewport()
  const [grupos, setGrupos] = useState<GrupoCuotasResumen[]>([])
  const [totalesServidor, setTotalesServidor] = useState<TotalesGruposCuotas>({})
  const [loading, setLoading] = useState(true)
  const [selectedGrupo, setSelectedGrupo] = useState<GrupoCuotasResumen | null>(null)
  const [editingGrupo, setEditingGrupo] = useState<GrupoCuotasResumen | null>(null)
  const [search, setSearch] = useState('')
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState<'todas' | 'activas' | 'completadas'>('activas')
  const searchInputRef = useRef<HTMLInputElement>(null)
  
  // States for the 2-step edit modal (matching TransaccionModal)
  const [editStep, setEditStep] = useState<1 | 2>(1)
  const [editSlideDirection, setEditSlideDirection] = useState<'forward' | 'back'>('forward')
  const [editDesc, setEditDesc] = useState('')
  const [editMonto, setEditMonto] = useState<number | null>(null)
  const [editCategoriaId, setEditCategoriaId] = useState('')
  const [editSubcategoriaId, setEditSubcategoriaId] = useState('')
  const [editPresupuesto, setEditPresupuesto] = useState({ id: '', excluir: false })
  const [saving, setSaving] = useState(false)

  // States for the 2-slide Detail & Prepay modal
  const [detailSlide, setDetailSlide] = useState<'detail' | 'prepay' | 'reintegro'>('detail')
  const [detailSlideDirection, setDetailSlideDirection] = useState<'forward' | 'back'>('forward')
  const [billeteraSeleccionada, setBilleteraSeleccionada] = useState<string>('')
  const [billeteras, setBilleteras] = useState<Billetera[]>([])
  const detailWalletsCarouselRef = useRef<HTMLDivElement>(null)
  const claveOperacionRef = useRef<string>('')

  useEffect(() => {
    if (selectedGrupo) {
      claveOperacionRef.current = nuevaClaveOperacion()
    }
  }, [selectedGrupo])

  // Categories and subscriptions lists
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [subcategorias, setSubcategorias] = useState<Subcategoria[]>([])
  const [suscripciones, setSuscripciones] = useState<Suscripcion[]>([])

  // Tarjetas state
  const [tarjetas, setTarjetas] = useState<TarjetaCredito[]>([])

  // States for card and reference date in edit form
  const [editTarjetaId, setEditTarjetaId] = useState('')
  const [editTarjetaTouched, setEditTarjetaTouched] = useState(false)
  const [editFechaReferencia, setEditFechaReferencia] = useState('')
  const [editFechaTouched, setEditFechaTouched] = useState(false)
  const [editFieldErrors, setEditFieldErrors] = useState<Record<string, string>>({})
  const tarjetasCarouselRef = useRef<HTMLDivElement>(null)
  // VG2: cuenta de la que salen las cuotas sin tarjeta
  const [editCuentaId, setEditCuentaId] = useState('')
  const [editCuentaTouched, setEditCuentaTouched] = useState(false)

  // Tarjetas ordenadas: tarjeta asociada a billetera principal primero, luego por mayor saldo
  const tarjetasCarousel = useMemo(() => {
    const activas = tarjetas.filter(t => t.estado === 'activa' || t.id === editTarjetaId)
    return [...activas].sort((a, b) => {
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
  }, [tarjetas, editTarjetaId, billeteras])

  // VG2: cuentas de las que pueden salir las cuotas sin tarjeta (misma moneda, sin efectivo ni inversión)
  const cuentasSinTarjeta = useMemo(() => {
    if (!editingGrupo?.sin_tarjeta) return []
    return sortBilleteras(
      cuentasPara(billeteras, 'gasto', editingGrupo.billetera_id)
        .filter(b => b.moneda === editingGrupo.moneda && !b.es_efectivo),
      editingGrupo.moneda
    )
  }, [editingGrupo, billeteras])

  // Datos computados para el modal de detalle
  const detailSelectedCat = useMemo(() => {
    if (!selectedGrupo) return undefined
    return categorias.find(c => c.id === selectedGrupo.categoria_id)
  }, [selectedGrupo, categorias])

  const detailMatchingWallets = useMemo(() => {
    if (!selectedGrupo) return []
    return sortBilleteras(
      cuentasPara(billeteras, 'pago_tarjeta').filter(b => b.moneda === selectedGrupo.moneda),
      selectedGrupo.moneda
    )
  }, [selectedGrupo, billeteras])

  const detailProgressPercent = useMemo(() => {
    if (!selectedGrupo) return 0
    return Math.min(100, Math.max(0, Math.round((selectedGrupo.cantidad_pagadas / Math.max(selectedGrupo.cantidad_cuotas, 1)) * 100)))
  }, [selectedGrupo])

  const { confirm } = useModal()
  const { preguntarSiEstabaPagada } = useCompraPagada()
  const { lastDataUpdate } = useNotificaciones()

  const fetchGrupos = useCallback(async () => {
    try {
      const [data, tot] = await Promise.all([
        grupoCuotasService.getGruposCuotas(),
        grupoCuotasService.getTotales().catch(() => ({} as TotalesGruposCuotas)),
      ])
      setGrupos(data)
      setTotalesServidor(tot)
    } catch (e) {
      console.error(e)
              sileo.error({
          title: getErrorMessage(e, 'No se pudieron cargar las compras en cuotas. Probá de nuevo.'),
        })
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchBilleteras = useCallback(async () => {
    try {
      const data = await billeteraService.list()
      setBilleteras(data.filter(b => b.estado === 'activa'))
    } catch (e) {
      console.error(e)
    }
  }, [])

  const fetchCategorias = useCallback(async () => {
    try {
      const data = await categoriaService.getCategorias()
      setCategorias(data)
    } catch (e) {
      console.error(e)
    }
  }, [])

  const fetchSubcategorias = useCallback(async () => {
    try {
      const data = await categoriaService.getAllSubcategorias()
      setSubcategorias(data)
    } catch (e) {
      console.error(e)
    }
  }, [])

  const fetchSuscripciones = useCallback(async () => {
    try {
      const data = await suscripcionService.getSuscripciones()
      setSuscripciones(data)
    } catch (e) {
      console.error(e)
    }
  }, [])

  const fetchTarjetas = useCallback(async () => {
    try {
      const data = await tarjetaService.getTarjetas()
      setTarjetas(data.filter(t => t.estado === 'activa'))
    } catch (e) {
      console.error(e)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchGrupos()
      fetchBilleteras()
      fetchCategorias()
      fetchSubcategorias()
      fetchSuscripciones()
      fetchTarjetas()
    }, 0)
    return () => clearTimeout(timer)
  }, [fetchGrupos, fetchBilleteras, fetchCategorias, fetchSubcategorias, fetchSuscripciones, fetchTarjetas])

  useEffect(() => {
    if (grupoInicialId && grupos.length > 0) {
      const match = grupos.find(g => g.id === grupoInicialId)
      if (match) {
        const timer = setTimeout(() => {
          setSelectedGrupo(match)
          setDetailSlide('detail')
        }, 0)
        return () => clearTimeout(timer)
      }
    }
  }, [grupoInicialId, grupos])

  // Auto-refresco en vivo ante eventos SSE de actualización de datos
  useEffect(() => {
    if (
      lastDataUpdate?.entidad === 'cuotas' ||
      lastDataUpdate?.entidad === 'transacciones' ||
      lastDataUpdate?.entidad === 'tarjetas'
    ) {
      const timer = setTimeout(() => {
        void fetchGrupos()
      }, 0)
      return () => clearTimeout(timer)
    }
  }, [lastDataUpdate?.timestamp, lastDataUpdate?.entidad, fetchGrupos])

  // Refresco ante cambios en refreshTrigger (ej: creación de transacción)
  const isFirstRender = useRef(true)
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    const timer = setTimeout(() => {
      void fetchGrupos()
    }, 0)
    return () => clearTimeout(timer)
  }, [refreshTrigger, fetchGrupos])

  useEffect(() => {
    const idElegido = editingGrupo?.sin_tarjeta ? editCuentaId : editTarjetaId
    if (!editingGrupo || !idElegido) return

    const timer = setTimeout(() => {
      const container = tarjetasCarouselRef.current
      if (!container) return
      const card = container.querySelector(`[data-id="${idElegido}"]`) as HTMLElement | null
      const scroller = container.closest('[data-modal-carousel]') as HTMLElement | null
      if (card && scroller) {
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
    }, 100)

    return () => clearTimeout(timer)
  }, [editingGrupo, editTarjetaId, editCuentaId])

  const handleEditClick = (grupo: GrupoCuotasResumen) => {
    setSelectedGrupo(null)
    setEditingGrupo(grupo)
    setEditStep(1)
    setEditSlideDirection('forward')
    setEditDesc(grupo.descripcion || '')
    setEditMonto(grupo.monto_total)
    setEditCategoriaId(grupo.categoria_id || '')
    setEditSubcategoriaId(grupo.subcategoria_id || '')
    setEditPresupuesto({ id: grupo.presupuesto_id || '', excluir: Boolean(grupo.excluir_presupuestos) })

    const matchingTarjeta = tarjetas.find(t => t.nombre === grupo.tarjeta_nombre)
    setEditTarjetaId(matchingTarjeta ? matchingTarjeta.id : (tarjetas[0]?.id || ''))
    setEditTarjetaTouched(false)
    setEditCuentaId(grupo.billetera_id || '')
    setEditCuentaTouched(false)

    const fechaComp = grupo.fecha_compra ? grupo.fecha_compra.split('T')[0] : ''
    // VD: sin tarjeta se edita la fecha de la próxima cuota, no la de la compra
    setEditFechaReferencia(grupo.sin_tarjeta ? (grupo.proximo_vencimiento || '').split('T')[0] : fechaComp)
    setEditFechaTouched(false)
  }

  const goEditStep2 = (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (editMonto === null || editMonto <= 0) {
      sileo.error({ title: 'Ingresá un monto total mayor a 0.' })
      return
    }
    if (!editingGrupo?.sin_tarjeta && !editTarjetaId && tarjetas.length > 0) {
      sileo.error({ title: 'Elegí una tarjeta de crédito.' })
      return
    }
    setEditSlideDirection('forward')
    setEditStep(2)
  }

  const goEditStep1 = () => {
    setEditSlideDirection('back')
    setEditStep(1)
  }

  // Auto-scroll billetera seleccionada en el carrusel de prepago
  useEffect(() => {
    if (!selectedGrupo || !billeteraSeleccionada || detailSlide !== 'prepay') return

    const timer = setTimeout(() => {
      const container = detailWalletsCarouselRef.current
      if (!container) return
      const card = container.querySelector(`[data-id="${billeteraSeleccionada}"]`) as HTMLElement | null
      const scroller = container.closest('[data-modal-carousel]') as HTMLElement | null
      if (card && scroller) {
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
    }, 100)

    return () => clearTimeout(timer)
  }, [selectedGrupo, billeteraSeleccionada, detailSlide])

  const handleOpenDetail = (grupo: GrupoCuotasResumen) => {
    setSelectedGrupo(grupo)
    setDetailSlide('detail')
    setDetailSlideDirection('forward')
    const matchingWallets = sortBilleteras(
      cuentasPara(billeteras, 'pago_tarjeta').filter(b => b.moneda === grupo.moneda),
      grupo.moneda
    )
    const principal = matchingWallets.find(b => b.es_principal)
    // VG2: sin tarjeta, se propone la cuenta de la que salen las cuotas
    const propia = grupo.sin_tarjeta ? matchingWallets.find(b => b.id === grupo.billetera_id) : undefined
    setBilleteraSeleccionada((propia || principal || matchingWallets[0])?.id || '')
  }

  const handleCloseDetail = () => {
    setSelectedGrupo(null)
    setDetailSlide('detail')
    setBilleteraSeleccionada('')
  }

  const handleGoPrepay = () => {
    setDetailSlideDirection('forward')
    setDetailSlide('prepay')
  }

  const handleGoReintegro = () => {
    setDetailSlideDirection('forward')
    setDetailSlide('reintegro')
  }

  const handleReintegroGuardado = async () => {
    sileo.success({ title: 'Reintegro guardado.' })
    try {
      const [data, tot] = await Promise.all([
        grupoCuotasService.getGruposCuotas(),
        grupoCuotasService.getTotales().catch(() => ({} as TotalesGruposCuotas)),
      ])
      setGrupos(data)
      setTotalesServidor(tot)
      if (selectedGrupo) {
        const updated = data.find(g => g.id === selectedGrupo.id)
        if (updated) {
          setSelectedGrupo(updated)
        }
      }
    } catch (e) {
      console.error(e)
    }
    onRefreshNeeded?.()
    setDetailSlideDirection('back')
    setDetailSlide('detail')
  }

  const handleBackToDetail = () => {
    setDetailSlideDirection('back')
    setDetailSlide('detail')
  }

  const handleCancelar = async (grupo: GrupoCuotasResumen) => {
    const esSingular = grupo.cantidad_pendientes === 1
    const baseDesc = esSingular
      ? 'La cuota que falta deja de figurar en tus vencimientos futuros. Esta acción no mueve plata ni registra un pago.'
      : 'Las cuotas que faltan dejan de figurar en tus vencimientos futuros. Esta acción no mueve plata ni registra un pago.'
    const reintegro = grupo.reintegro
    let ajustaDevolucion =
      !grupo.sin_tarjeta &&
      reintegro != null &&
      Number(grupo.total_pagado) > 0 &&
      Number(reintegro.monto) > Number(grupo.total_pagado)
    if (ajustaDevolucion && reintegro?.estado === 'recibido' && grupo.transaccion_padre_id) {
      // La que ya entró en un resumen pagado no se toca: no hay nada que avisar
      ajustaDevolucion = await transaccionService
        .getResumenReintegro(grupo.transaccion_padre_id)
        .then((r) => r.donde !== 'pagado')
        .catch(() => false)
    }
    const description = ajustaDevolucion
      ? `${baseDesc} La devolución pasa a contar por los ${formatMonto(grupo.total_pagado, grupo.moneda)} que pagaste.`
      : baseDesc
    confirm({
      title: esSingular ? '¿Cancelás la cuota restante?' : '¿Cancelás las cuotas restantes?',
      description,
      variant: 'danger',
      confirmLabel: esSingular ? 'Cancelar cuota' : 'Cancelar cuotas',
      onConfirm: async () => {
        try {
          await grupoCuotasService.cancelarGrupo(grupo.id)
                    sileo.success({
            title: esSingular
              ? 'Cuota restante cancelada.'
              : 'Compra en cuotas cancelada.',
          })
          handleCloseDetail()
          fetchGrupos()
          onRefreshNeeded?.()
        } catch (e) {
          console.error(e)
          sileo.error({
            title: getErrorMessage(
              e,
              'No se pudo cancelar la compra en cuotas. Probá de nuevo.'
            ),
          })
        }
      }
    })
  }

  const handleAdelantar = (grupo: GrupoCuotasResumen) => {
    const ddmm = formatFechaCorta(grupo.vencimiento_adelanto)
    const fechaTexto = ddmm ? ` que vence el ${ddmm}` : ''
    const esSingular = grupo.cantidad_pendientes === 1
    const linea = esSingular
      ? `La cuota pendiente pasa al próximo resumen de tu tarjeta${fechaTexto}. El banco te la cobrará en ese resumen.`
      : `Todas las cuotas pendientes (${grupo.cantidad_pendientes}) pasan al próximo resumen de tu tarjeta${fechaTexto}. El banco te las cobrará juntas en ese resumen.`
    confirm({
      title: esSingular ? '¿Adelantar cuota?' : '¿Adelantar cuotas?',
      description: linea,
      confirmLabel: esSingular ? 'Adelantar cuota' : 'Adelantar cuotas',
      onConfirm: async () => {
        try {
          await grupoCuotasService.adelantarGrupo(grupo.id)
          const ddmmToast = ddmm.replace(/^0/, '')
          sileo.success({
            title: esSingular
              ? `La cuota que faltaba pasa al resumen que vence el ${ddmmToast}.`
              : `Las cuotas que faltaban pasan al resumen que vence el ${ddmmToast}.`,
          })
          handleCloseDetail()
          fetchGrupos()
          onRefreshNeeded?.()
        } catch (e) {
          console.error(e)
                    sileo.error({
            title: getErrorMessage(e, 'No se pudieron adelantar las cuotas. Probá de nuevo.'),
          })
        }
      }
    })
  }

  const ejecutarPrepago = async (grupoId: string) => {
    if (!billeteraSeleccionada) return
    setSaving(true)
    try {
      await grupoCuotasService.prepagarGrupo(grupoId, billeteraSeleccionada, claveOperacionRef.current)
      claveOperacionRef.current = nuevaClaveOperacion()
      sileo.success({ title: 'Cuotas que faltaban saldadas.' })
      handleCloseDetail()
      fetchGrupos()
      onRefreshNeeded?.()
    } catch (e) {
      console.error(e)
            sileo.error({
        title: getErrorMessage(e, 'No se pudieron saldar las cuotas. Probá de nuevo.'),
      })
    } finally {
      setSaving(false)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingGrupo) return

    if (editMonto === null || editMonto <= 0) {
      sileo.error({ title: 'Ingresá un monto total mayor a 0.' })
      return
    }

    const cambiaProximaCuota = Boolean(
      editingGrupo.sin_tarjeta && editFechaTouched && editFechaReferencia
      && editFechaReferencia !== (editingGrupo.proximo_vencimiento || '').split('T')[0]
    )
    const cambiaCuentaSinTarjeta = Boolean(
      editingGrupo.sin_tarjeta && editCuentaTouched && editCuentaId !== editingGrupo.billetera_id
    )

    const ejecutarGuardado = async () => {
      setSaving(true)
      try {
        const payload: GrupoCuotasUpdate = {
          ...cambiosMontoYPresupuesto(editingGrupo, editMonto, editPresupuesto),
          descripcion: editDesc.trim(),
          categoria_id: editCategoriaId || null,
          subcategoria_id: editSubcategoriaId || null
        }

        const cambiaCuenta = Boolean(
          editingGrupo.sin_tarjeta && editCuentaTouched && editCuentaId
          && editCuentaId !== editingGrupo.billetera_id
        )
        if (cambiaCuenta) {
          payload.billetera_id = editCuentaId
        } else if (!editingGrupo.sin_tarjeta && editTarjetaTouched && editTarjetaId) {
          payload.tarjeta_id = editTarjetaId
          const selT = tarjetas.find(t => t.id === editTarjetaId)
          if (selT?.billetera_id) {
            payload.billetera_id = selT.billetera_id
          }
        }

        if (!editingGrupo.sin_tarjeta && editFechaTouched && editFechaReferencia) {
          payload.fecha_referencia = editFechaReferencia
        }
        if (cambiaProximaCuota) {
          payload.proxima_cuota = editFechaReferencia
        }

        setEditFieldErrors({})
        await grupoCuotasService.updateGrupoCuotas(editingGrupo.id, payload)
        sileo.success({ title: 'Compra en cuotas actualizada.' })
        setEditingGrupo(null)
        fetchGrupos()
        onRefreshNeeded?.()
      } catch (e: unknown) {
        console.error(e)
        const campos = erroresPorCampo(e)
        if (Object.keys(campos).length > 0) {
          setEditFieldErrors(campos)
        } else {
          sileo.error({
            title: getErrorMessage(
              e,
              'No se pudo actualizar la compra en cuotas. Probá de nuevo.'
            ),
          })
        }
      } finally {
        setSaving(false)
      }
    }

    if (cambiaCuentaSinTarjeta || cambiaProximaCuota) {
      confirm({
        title: '¿Confirmar cambios?',
        description: textoConfirmarSinTarjeta(
          editingGrupo.cantidad_pendientes,
          cambiaCuentaSinTarjeta,
          cambiaProximaCuota ? editFechaReferencia : null,
        ),
        variant: 'default',
        confirmLabel: 'Confirmar',
        cancelLabel: 'Cancelar',
        onConfirm: ejecutarGuardado
      })
      return
    }

    if (!editingGrupo.sin_tarjeta && (editTarjetaTouched || editFechaTouched)) {
      const esSingular = editingGrupo?.cantidad_pendientes === 1
      confirm({
        title: '¿Confirmar cambios?',
        description: esSingular
          ? 'Esto va a recalcular la cuota pendiente con la tarjeta y fecha elegidas. Las cuotas ya pagadas no se modifican.'
          : 'Esto va a recalcular las cuotas pendientes con la tarjeta y fecha elegidas. Las cuotas ya pagadas no se modifican.',
        variant: 'default',
        confirmLabel: 'Confirmar',
        cancelLabel: 'Cancelar',
        onConfirm: ejecutarGuardado
      })
      return
    }

    await ejecutarGuardado()
  }

  const handleDeleteClick = async (id: string) => {
    const grupo = grupos.find(g => g.id === id) || selectedGrupo
    const tienePagadas = (grupo?.cantidad_pagadas ?? 0) > 0
    if (grupo && tienePagadas && !grupo.sin_tarjeta && grupo.transaccion_padre_id) {
      const abrio = await preguntarSiEstabaPagada(grupo.transaccion_padre_id, () => {
        handleCloseDetail()
        fetchGrupos()
        onRefreshNeeded?.()
      })
      if (abrio) return
    }
    confirm({
      title: '¿Eliminás esta compra en cuotas?',
      description: tienePagadas
        ? 'Se borra la compra completa con todas sus cuotas, incluidas las ya pagadas. Esta acción no se puede deshacer.'
        : 'Se va a borrar toda la compra junto con sus cuotas para siempre. Esta acción no se puede deshacer.',
      variant: 'danger',
      confirmLabel: 'Eliminar',
      onConfirm: async () => {
        try {
          await grupoCuotasService.deleteGrupoCuotas(id)
          sileo.success({ title: 'Compra en cuotas eliminada.' })
          setSelectedGrupo(null)
          fetchGrupos()
          onRefreshNeeded?.()
        } catch (e) {
          console.error(e)
          sileo.error({
            title: getErrorMessage(
              e,
              'No se pudo eliminar la compra en cuotas. Probá de nuevo.'
            ),
          })
        }
      }
    })
  }

  const handleOpenMobileSearch = () => {
    setMobileSearchOpen(true)
    setTimeout(() => {
      searchInputRef.current?.focus()
    }, 50)
  }

  const handleCloseMobileSearch = () => {
    setMobileSearchOpen(false)
    setSearch('')
  }

  const formatFecha = (fechaStr: string) => formatFechaCorta(fechaStr) || fechaStr

  // Métricas globales (Desktop only): montos calculados en el servidor
  const metricas = useMemo(() => {
    let cuotasActivas = 0
    grupos.forEach((g) => {
      if (g.cantidad_pendientes > 0 && g.estado !== 'cancelado') {
        cuotasActivas++
      }
    })
    return {
      cuotasActivas,
      cuotaMensualARS: Number(totalesServidor.ARS?.cuota_mensual ?? 0),
      cuotaMensualUSD: Number(totalesServidor.USD?.cuota_mensual ?? 0),
      deudaPendienteARS: Number(totalesServidor.ARS?.deuda_pendiente ?? 0),
      deudaPendienteUSD: Number(totalesServidor.USD?.deuda_pendiente ?? 0),
    }
  }, [grupos, totalesServidor])

  // Filtrado
  const filteredGrupos = useMemo(() => {
    return grupos.filter((g) => {
      const isCompleted = g.cantidad_pendientes === 0
      const isCancelled = g.estado === 'cancelado'

      if (statusFilter === 'activas' && (isCompleted || isCancelled)) return false
      if (statusFilter === 'completadas' && (!isCompleted && !isCancelled)) return false

      if (search.trim()) {
        const query = search.toLowerCase().trim()
        const matchesDesc = (g.descripcion || '').toLowerCase().includes(query)
        const matchesCard = (g.tarjeta_nombre || g.billetera_nombre || '').toLowerCase().includes(query)
        return matchesDesc || matchesCard
      }

      return true
    })
  }, [grupos, search, statusFilter])

  if (loading) {
    return <GruposCuotasSkeleton count={4} />
  }

  if (grupos.length === 0) {
    return (
      <EmptyState
        icon={CreditCard}
        title="No tenés compras en cuotas"
        description="Las compras en cuotas, con tarjeta o sin tarjeta, aparecen acá."
        actionLabel={onOpenNew ? "Registrar compra en cuotas" : undefined}
        onActionClick={onOpenNew}
      />
    )
  }

  const compromisoArs = Math.round(metricas.cuotaMensualARS)
  const compromisoUsd = Math.round(metricas.cuotaMensualUSD)
  const deudaArs = Math.round(metricas.deudaPendienteARS)
  const deudaUsd = Math.round(metricas.deudaPendienteUSD)

  return (
    <div className={styles.container}>
      {/* ── 1. Resumen Superior (Desktop Only) ─────────────────────────── */}
      <PageSummaryBar
        mobileVariant="none"
        items={[
          {
            label: 'Compras activas',
            value: String(metricas.cuotasActivas),
          },
          {
            label: 'Compromiso / mes',
            value: `${formatMonto(compromisoArs, 'ARS')}${
              compromisoUsd > 0
                ? ` + ${formatMonto(compromisoUsd, 'USD')}`
                : ''
            }`,
            valorCorto: `${formatMontoCorto(compromisoArs, 'ARS')}${
              compromisoUsd > 0
                ? ` + ${formatMontoCorto(compromisoUsd, 'USD')}`
                : ''
            }`,
          },
          {
            label: 'Total pendiente',
            value: `${formatMonto(deudaArs, 'ARS')}${
              deudaUsd > 0
                ? ` + ${formatMonto(deudaUsd, 'USD')}`
                : ''
            }`,
            valorCorto: `${formatMontoCorto(deudaArs, 'ARS')}${
              deudaUsd > 0
                ? ` + ${formatMontoCorto(deudaUsd, 'USD')}`
                : ''
            }`,
            highlight: true,
            tone: 'negative',
          },
        ]}
      />

      {/* ── 2. Controles de Búsqueda y Filtro de Estado ────────────────── */}
      <div className={styles.controlsRow}>
        {esCelular ? (
          <>
            {/* Barra móvil de controles (oculta cuando se expande la búsqueda) */}
            <div className={`${styles.mobileControlsBar} ${mobileSearchOpen ? styles.mobileControlsHidden : ''}`}>
              <div className={styles.filterTabsWrapperMobile}>
                <SegmentedControl<'activas' | 'completadas' | 'todas'>
                  options={[
                    { value: 'activas', label: 'Activas' },
                    { value: 'completadas', label: 'Finalizadas' },
                    { value: 'todas', label: 'Todas' },
                  ]}
                  value={statusFilter}
                  onChange={setStatusFilter}
                  fullWidth
                  size="sm"
                  ariaLabel="Filtrar cuotas por estado"
                />
              </div>

              <span>
                <TextoConAyuda texto="" ayuda={AYUDAS.compraEnCuotas} />
              </span>
              <IconButton
                variant="subtle"
                size="md"
                onClick={handleOpenMobileSearch}
                aria-label="Buscar cuotas"
              >
                <Search size={16} aria-hidden="true" />
              </IconButton>
            </div>

            {/* Buscador expandido móvil */}
            <div className={`${styles.mobileExpandedSearch} ${mobileSearchOpen ? styles.mobileExpandedSearchActive : ''}`}>
              <Search size={16} className={styles.mobileExpandedSearchIcon} />
              <input
                ref={searchInputRef}
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                className={styles.mobileExpandedSearchInput}
                aria-label="Buscar cuotas"
                placeholder="Buscar cuotas..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <IconButton
                variant="close"
                size="sm"
                className={styles.mobileExpandedSearchDismissPos}
                onClick={handleCloseMobileSearch}
                aria-label="Cerrar búsqueda"
              />
            </div>
          </>
        ) : (
          /* Controles de tablet y escritorio */
          <div className={styles.desktopControlsContainer}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <SegmentedControl<'activas' | 'completadas' | 'todas'>
                options={[
                  { value: 'activas', label: `Activas (${metricas.cuotasActivas})` },
                  { value: 'completadas', label: 'Finalizadas' },
                  { value: 'todas', label: `Todas (${grupos.length})` },
                ]}
                value={statusFilter}
                onChange={setStatusFilter}
                size="sm"
                ariaLabel="Filtrar cuotas por estado"
              />
              <span>
                <TextoConAyuda texto="" ayuda={AYUDAS.compraEnCuotas} />
              </span>
            </div>

            <div className={styles.searchBoxDesktop}>
              <Search size={15} className={styles.searchIcon} />
              <input
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                className={styles.searchInput}
                aria-label="Buscar cuotas"
                placeholder="Buscar cuotas..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        )}
      </div>

      {/* ── 3. Listado de Cuotas (TransaccionRow-Style) ─────────────────── */}
      {filteredGrupos.length === 0 ? (
        <EmptyState
          variant="compact"
          icon={Search}
          title="No se encontraron cuotas"
          description="No hay compras en cuotas que coincidan con los filtros seleccionados."
          actionLabel={search.trim() || statusFilter !== 'todas' ? 'Limpiar filtros' : undefined}
          onActionClick={
            search.trim() || statusFilter !== 'todas'
              ? () => {
                  setSearch('')
                  setStatusFilter('todas')
                  setMobileSearchOpen(false)
                }
              : undefined
          }
        />
      ) : (
        <div className={styles.listContainer}>
          {filteredGrupos.map((grupo) => {
            const isSinglePayment = (grupo.cantidad_cuotas || 1) <= 1
            const isCompleted = grupo.cantidad_pendientes === 0 && grupo.cantidad_pagadas >= grupo.cantidad_cuotas
            const isCancelled = grupo.estado === 'cancelado' || (grupo.cantidad_pendientes === 0 && grupo.cantidad_pagadas < grupo.cantidad_cuotas)

            const progressPercent = grupo.cantidad_cuotas > 0 
              ? Math.min(100, Math.max(0, (grupo.cantidad_pagadas / grupo.cantidad_cuotas) * 100))
              : 0

            const tituloCompra = grupo.descripcion?.trim() || 'Compra en cuotas'
            // VG2: sin tarjeta se muestra la cuenta de la que salen las cuotas
            const origenNombre = grupo.tarjeta_nombre || grupo.billetera_nombre
            const montoPrincipal = isSinglePayment ? grupo.monto_total : grupo.monto_cuota

            if (esCelular) {
              return (
                <button
                  type="button"
                  key={grupo.id}
                  className={`${styles.row} ${isCancelled ? styles.rowCancelled : ''}`}
                  onClick={() => handleOpenDetail(grupo)}
                >
                  <div className={styles.rowAvatar}>
                    <GrupoCuotasAvatar
                      grupo={grupo}
                      categorias={categorias}
                      subcategorias={subcategorias}
                      suscripciones={suscripciones}
                      size={22}
                      fallbackIconSize={18}
                      fallbackClassName={styles.rowAvatarIcon}
                    />
                  </div>

                  <div className={styles.rowInfo}>
                    <div className={styles.rowTitleRow}>
                      <span className={styles.rowTitle} title={tituloCompra}>
                        {tituloCompra}
                      </span>
                    </div>
                    {origenNombre && (
                      <span className={styles.rowMobileCard} title={origenNombre}>
                        {origenNombre}
                      </span>
                    )}
                  </div>

                  <div className={styles.rowAmountArea}>
                    <span className={styles.rowMonthlyAmount}>
                      <MontoFit
                        completo={formatMonto(montoPrincipal, grupo.moneda)}
                        corto={formatMontoCorto(montoPrincipal, grupo.moneda)}
                      />
                    </span>
                    {isCancelled ? (
                      <span className={styles.rowMobileStatusCancelled}>Cancelada</span>
                    ) : isCompleted ? (
                      <span className={styles.rowMobileStatusCompleted}>Listo</span>
                    ) : isSinglePayment ? (
                      <span className={styles.rowMobileStatusMuted}>Pago único</span>
                    ) : (
                      <span className={styles.rowMobileStatusMuted}>
                        {grupo.cantidad_pagadas} de {grupo.cantidad_cuotas}
                      </span>
                    )}
                  </div>
                </button>
              )
            }

            return (
              <button
                type="button"
                key={grupo.id}
                className={`${styles.row} ${isCancelled ? styles.rowCancelled : ''}`}
                onClick={() => handleOpenDetail(grupo)}
              >
                {/* Left: Avatar (Subscription logo, subcategory icon or fallback) */}
                <div className={styles.rowAvatar}>
                  <GrupoCuotasAvatar
                    grupo={grupo}
                    categorias={categorias}
                    subcategorias={subcategorias}
                    suscripciones={suscripciones}
                    size={24}
                    fallbackIconSize={18}
                    fallbackClassName={styles.rowAvatarIcon}
                  />
                </div>

                {/* Center Column: Title + Clean, Non-Redundant Subtitle */}
                <div className={styles.rowInfo}>
                  <div className={styles.rowTitleRow}>
                    <span className={styles.rowTitle} title={tituloCompra}>
                      {tituloCompra}
                    </span>

                    {isCompleted && (
                      <span className={styles.badgeCompleted}>Listo</span>
                    )}
                    {isCancelled && (
                      <span className={styles.badgeCancelled}>Cancelada</span>
                    )}
                  </div>

                  <div className={styles.rowMeta}>
                    {origenNombre && (
                      <>
                        <span
                          className={
                            grupo.tarjeta_nombre
                              ? styles.metaCard
                              : `${styles.metaCard} ${styles.metaCuenta}`
                          }
                          title={origenNombre}
                        >
                          {origenNombre}
                        </span>
                        <span className={styles.metaDot}>•</span>
                      </>
                    )}

                    {isSinglePayment ? (
                      <span className={styles.metaCuotas}>
                        Pago único
                      </span>
                    ) : (
                      <span className={styles.metaCuotas}>
                        Cuota <strong>{grupo.cantidad_pagadas}</strong> de <strong>{grupo.cantidad_cuotas}</strong>
                      </span>
                    )}

                    {grupo.cantidad_pendientes > 0 && grupo.proximo_vencimiento && (
                      <>
                        <span className={styles.metaDot}>•</span>
                        <span
                          className={styles.metaVencimiento}
                          title={`Vence ${formatFecha(grupo.proximo_vencimiento)}`}
                        >
                          Vence {formatFecha(grupo.proximo_vencimiento)}
                        </span>
                      </>
                    )}
                  </div>

                  {/* Progress Line only for multi-installment plans */}
                  {!isSinglePayment && (
                    <div className={styles.miniProgressBar}>
                      <div 
                        className={styles.miniProgressFill}
                        style={{ transform: `translateX(calc(-100% + ${Math.max(0, Math.min(progressPercent, 100))}%))` }}
                      />
                    </div>
                  )}
                </div>

                {/* Right Column: Clean Amount Hierarchy */}
                <div className={styles.rowAmountArea}>
                  {isSinglePayment ? (
                    <span className={styles.rowMonthlyAmount}>
                      {formatMonto(grupo.monto_total, grupo.moneda)}
                    </span>
                  ) : (
                    <>
                      <span className={styles.rowMonthlyAmount}>
                        {formatMonto(grupo.monto_cuota, grupo.moneda)}
                        <span className={styles.rowPerMonth}>/cuota</span>
                      </span>
                      <span className={styles.rowPendingAmount}>
                        {grupo.cantidad_pendientes > 0 
                          ? `${grupo.cantidad_pendientes} rest.`
                          : 'Al día'}
                      </span>
                    </>
                  )}
                </div>

                {/* Desktop Chevron */}
                <ChevronRight size={16} className={styles.rowChevron} />
              </button>
            )
          })}
        </div>
      )}

      {/* ── MODAL DE DETALLE & ACCIONES DE CUOTA ────────────────────────── */}
      <GrupoCuotasDetalleModal
        selectedGrupo={selectedGrupo}
        detailSlide={detailSlide}
        detailSlideDirection={detailSlideDirection}
        detailSelectedCat={detailSelectedCat}
        categorias={categorias}
        subcategorias={subcategorias}
        suscripciones={suscripciones}
        detailProgressPercent={detailProgressPercent}
        detailMatchingWallets={detailMatchingWallets}
        billeteras={billeteras}
        billeteraSeleccionada={billeteraSeleccionada}
        saving={saving}
        handleCloseDetail={handleCloseDetail}
        handleDeleteClick={handleDeleteClick}
        formatFecha={formatFecha}
        handleCancelar={handleCancelar}
        handleAdelantar={handleAdelantar}
        handleEditClick={handleEditClick}
        handleGoPrepay={handleGoPrepay}
        handleGoReintegro={handleGoReintegro}
        handleBackToDetail={handleBackToDetail}
        handleReintegroGuardado={handleReintegroGuardado}
        ejecutarPrepago={ejecutarPrepago}
        setBilleteraSeleccionada={setBilleteraSeleccionada}
        detailWalletsCarouselRef={detailWalletsCarouselRef}
      />

      {/* ── MODAL DE EDICIÓN (2 PASOS - ESTILO TRANSACCIONMODAL) ────────── */}
      <GrupoCuotasEditarModal
        editingGrupo={editingGrupo}
        setEditingGrupo={setEditingGrupo}
        editStep={editStep}
        editSlideDirection={editSlideDirection}
        editMonto={editMonto}
        setEditMonto={setEditMonto}
        tarjetasCarousel={tarjetasCarousel}
        editTarjetaId={editTarjetaId}
        setEditTarjetaId={setEditTarjetaId}
        setEditTarjetaTouched={setEditTarjetaTouched}
        billeteras={billeteras}
        editDesc={editDesc}
        setEditDesc={setEditDesc}
        editFechaReferencia={editFechaReferencia}
        setEditFechaReferencia={setEditFechaReferencia}
        setEditFechaTouched={setEditFechaTouched}
        categorias={categorias}
        editCategoriaId={editCategoriaId}
        editPresupuestoId={editPresupuesto.id}
        editExcluirPresupuestos={editPresupuesto.excluir}
        setEditPresupuesto={(id, excluir) => setEditPresupuesto({ id, excluir })}
        setEditCategoriaId={setEditCategoriaId}
        editSubcategoriaId={editSubcategoriaId}
        setEditSubcategoriaId={setEditSubcategoriaId}
        saving={saving}
        goEditStep1={goEditStep1}
        goEditStep2={goEditStep2}
        handleSave={handleSave}
        tarjetasCarouselRef={tarjetasCarouselRef}
        serverFieldErrors={editFieldErrors}
        cuentasSinTarjeta={cuentasSinTarjeta}
        editCuentaId={editCuentaId}
        setEditCuentaId={setEditCuentaId}
        setEditCuentaTouched={setEditCuentaTouched}
      />

    </div>
  )
}
