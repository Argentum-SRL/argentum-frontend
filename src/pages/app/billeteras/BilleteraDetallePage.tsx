import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, CreditCard, Plus, DollarSign, TrendingUp, Edit2, RefreshCw, Trash2, Star } from '@/components/ui/icons'
import type {
  Billetera,
  TarjetaCredito,
  Categoria,
  RendimientoEstimadoResponse,
  AjustesBilleteraResponse,
  AjusteSaldo,
  EntidadTasa,
  MovimientoItem,
  Contenedor,
} from '@/types'
import billeteraService from '@/services/billetera.service'
import tarjetaService from '@/services/tarjeta.service'
import movimientoService from '@/services/movimiento.service'
import categoriaService from '@/services/categoria.service'
import { Button, EmptyState, ErrorState, IconButton, MontoFit, BilleteraDetalleSkeleton, TransactionsListSkeleton, CardsGridSkeleton } from '@/components/ui'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { sileo } from 'sileo'
import { useModal } from '@/hooks/useModal'
import { useTituloPagina } from '@/hooks/useTituloPagina'
import { useViewport } from '@/hooks/useViewport'
import DayGroup from '@/components/transacciones/DayGroup'
import ProximosBloque from '@/components/transacciones/ProximosBloque'
import TarjetaCard from '@/components/tarjetas/TarjetaCard'
import TarjetaSummary from '@/components/tarjetas/TarjetaSummary'
import { PresionFuturaCard } from '@/components/tarjetas/PresionFuturaCard'
import RegistrarRendimientoModal from '@/components/billeteras/RegistrarRendimientoModal'
import PlazosFijosVencidos from '@/components/billeteras/PlazosFijosVencidos'
import AvisosDeCuenta from '@/components/billeteras/AvisosDeCuenta'
import SaldoNegativo from '@/components/billeteras/SaldoNegativo'
import ActualizarSaldoModal from '@/components/billeteras/ActualizarSaldoModal'
import { DEFAULT_WALLET_BG, EFECTIVO_BG } from '@/lib/constants/banks'
import {
  bancoDeCuenta,
  getBankById,
  getBankLogoUrl,
  getInitials,
} from '@/lib/utils/billeteras.utils'
import {
  admiteUso,
  esPlazoFijo,
  nombreCuenta,
  plazoFijoVencido,
  tipoDeCuenta,
} from '@/lib/utils/cuentas.utils'
import contenedoresService, { guardarCuenta } from '@/services/contenedores.service'
import CuentasDeBilletera from '@/components/billeteras/CuentasDeBilletera'
import AgregarCuentaModal from '@/components/billeteras/AgregarCuentaModal'
import { formatFechaCorta, formatMonto, formatMontoCorto } from '@/utils/format'
import { posicionLineaSaldo, textoLineaSaldo } from '@/utils/lineaSaldo'
import { getErrorMessage, isRequestCanceled } from '@/utils/errorMessages'
import {
  porcentajeTasa,
  preguntaRevisarTasa,
  tasaVisible,
  textoDiasRendimiento,
  textoTasaAutomatica,
  textoTasaManual,
} from '@/lib/utils/tasas.utils'
import { todayLocal } from '@/components/transacciones/pasosTransaccion'
import { descripcionBorradoControl } from './borrarControl'
import styles from './BilleteraDetallePage.module.css'

function formatDiaMesAnio(fechaStr: string | null | undefined): string {
  return formatFechaCorta(fechaStr)
}

const DetalleDeCuenta: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { open, confirm } = useModal()
  const { esCelular } = useViewport()

  const [billetera, setBilletera] = useState<Billetera | null>(null)
  useTituloPagina(billetera ? nombreCuenta(billetera) : 'Billetera')
  const [contenedores, setContenedores] = useState<Contenedor[]>([])
  const [agregando, setAgregando] = useState(false)
  const headerElRef = useRef<HTMLDivElement | null>(null)
  const [rendimientoEstimado, setRendimientoEstimado] = useState<RendimientoEstimadoResponse | null>(null)
  const [isRegistrarModalOpen, setIsRegistrarModalOpen] = useState(false)
  const [isActualizarModalOpen, setIsActualizarModalOpen] = useState(false)
  const [ajustesData, setAjustesData] = useState<AjustesBilleteraResponse | null>(null)
  const [billeteras, setBilleteras] = useState<Billetera[]>([])
  const [tarjetas, setTarjetas] = useState<TarjetaCredito[]>([])
  const [movimientos, setMovimientos] = useState<MovimientoItem[]>([])
  const [proximos, setProximos] = useState<MovimientoItem[]>([])
  const [proximosTotal, setProximosTotal] = useState(0)
  const [hasMoreMovimientos, setHasMoreMovimientos] = useState(false)
  const [loadingMoreMovimientos, setLoadingMoreMovimientos] = useState(false)
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [entidades, setEntidades] = useState<EntidadTasa[]>([])
  const [selectedTarjetaIndex, setSelectedTarjetaIndex] = useState<number>(0)
  const [isResumenExpanded, setIsResumenExpanded] = useState(false)
  const [activeTab, setActiveTab] = useState<'movimientos' | 'credito'>('movimientos')
  
  const [loading, setLoading] = useState(true)
  const [billeteraError, setBilleteraError] = useState<string | null>(null)
  const [loadingData, setLoadingData] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const hasMovimientosRef = useRef(false)
  const [logoErr, setLogoErr] = useState(false)
  const tarjetaIdParam = searchParams.get('tarjeta_id')

  useEffect(() => {
    billeteraService.getEntidades().then(setEntidades).catch(console.error)
  }, [])

  // Función para manejar la selección de tarjeta desde URL
  const checkUrlParams = useCallback((cards: TarjetaCredito[]) => {
    if (tarjetaIdParam && cards.length > 0) {
      const idx = cards.findIndex(t => t.id === tarjetaIdParam)
      if (idx !== -1) {
        setSelectedTarjetaIndex(idx)
      }
    }
  }, [tarjetaIdParam])

  // Resetear la expansion al cambiar de tarjeta
  const [prevTarjetaIndex, setPrevTarjetaIndex] = useState(selectedTarjetaIndex)
  if (selectedTarjetaIndex !== prevTarjetaIndex) {
    setPrevTarjetaIndex(selectedTarjetaIndex)
    setIsResumenExpanded(false)
  }

  // Obtener información del banco para estilo
  const bank = useMemo(() => {
    if (!billetera || billetera.es_efectivo) return undefined
    return bancoDeCuenta(billetera)
  }, [billetera])

  const logoUrl = useMemo(() => {
    return bank ? getBankLogoUrl(bank.logoPath) : ''
  }, [bank])

  const background = useMemo(() => {
    if (!billetera) return DEFAULT_WALLET_BG
    if (billetera.es_efectivo) {
      return EFECTIVO_BG[billetera.moneda] || DEFAULT_WALLET_BG
    } else if (bank?.gradiente) {
      return bank.gradiente || DEFAULT_WALLET_BG
    } else if (bank?.colorPrimario) {
      return bank.colorPrimario || DEFAULT_WALLET_BG
    } else {
      return DEFAULT_WALLET_BG
    }
  }, [billetera, bank])

  const isLight = !bank || bank.colorTexto === 'white'

  const accentColor = useMemo(() => {
    if (!billetera) return '#4878B8'
    if (billetera.es_efectivo) {
      return billetera.moneda === 'USD' ? '#3B82F6' : '#1A7A4A'
    }
    const color = bank?.colorPrimario?.trim()
    if (!color || color.toUpperCase() === '#FFFFFF' || color.toUpperCase() === '#FFF') {
      return '#5C2D91'
    }
    return color
  }, [billetera, bank])

  const headerCardRef = useCallback((node: HTMLDivElement | null) => {
    headerElRef.current = node
    if (node !== null) {
      node.style.setProperty('--bdh-bg', background)
    }
  }, [background])

  const loadBilletera = useCallback(async (signal?: AbortSignal) => {
    if (!id) return
    setLoading(true)
    setBilleteraError(null)
    try {
      const [data, ajustesRes] = await Promise.all([
        billeteraService.getById(id, signal),
        billeteraService.getAjustes(id, signal),
      ])
      if (!signal?.aborted) {
        setBilletera(data)
        setAjustesData(ajustesRes)
        if (!data.es_efectivo) {
          billeteraService.getRendimientoEstimado(data.id, signal)
            .then(res => {
              if (!signal?.aborted) setRendimientoEstimado(res)
            })
            .catch(err => {
              if (!isRequestCanceled(err, signal)) console.error(err)
            })
        } else {
          setRendimientoEstimado(null)
        }
      }
    } catch (error) {
      if (isRequestCanceled(error, signal)) {
        return
      }
      console.error(error)
      const status = (error as { response?: { status?: number } })?.response?.status
      if (status === 404) {
        sileo.error({ title: 'No se encontró esa billetera. Volvé a Billeteras.' })
        navigate('/app/billeteras')
      } else {
        setBilleteraError(getErrorMessage(error, 'No se pudo cargar la billetera. Probá de nuevo.'))
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false)
      }
    }
  }, [id, navigate])

  // Cargar billetera inicial
  useEffect(() => {
    const controller = new AbortController()
    const tid = setTimeout(() => {
      void loadBilletera(controller.signal)
    }, 0)
    return () => {
      clearTimeout(tid)
      controller.abort()
    }
  }, [loadBilletera])

  const handleRetryBilletera = useCallback(() => {
    if (loading) return
    setBilleteraError(null)
    void loadBilletera()
  }, [loading, loadBilletera])

  // Cargar datos según el tab activo
  useEffect(() => {
    if (!id || !billetera) return
    const controller = new AbortController()

    const loadTabData = async () => {
      setLoadingData(true)
      setLoadError(null)
      try {
        const [movRes, cats, allBills] = await Promise.all([
          movimientoService.getMovimientos({ modo: 'billetera', billetera_id: id, skip: 0, limit: 100 }, controller.signal),
          categoriaService.getCategorias(),
          billeteraService.list(controller.signal)
        ])
        if (controller.signal.aborted) return

        setMovimientos(movRes.items)
        hasMovimientosRef.current = movRes.items.length > 0
        setHasMoreMovimientos(movRes.hay_mas)
        setProximos(movRes.proximos ?? [])
        setProximosTotal(movRes.proximos_total ?? 0)
        setCategorias(cats)
        setBilleteras(allBills)

        // Cargar tarjetas si no es efectivo
        if (billetera && !billetera.es_efectivo) {
          const data = await tarjetaService.getTarjetasPorBilletera(id, controller.signal)
          if (!controller.signal.aborted) {
            setTarjetas(data)
            checkUrlParams(data)
          }
        }
      } catch (error) {
        if (isRequestCanceled(error, controller.signal)) {
          return
        }
        console.error(error)
        const msg = getErrorMessage(error, 'No se pudieron cargar los datos. Probá de nuevo.')
        if (hasMovimientosRef.current) {
          sileo.error({ title: msg })
        } else {
          setLoadError(msg)
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingData(false)
        }
      }
    }

    loadTabData()
    return () => {
      controller.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, billetera?.id, checkUrlParams])

  const cargarContenedores = useCallback(async () => {
    try {
      setContenedores(await contenedoresService.list())
    } catch (error) {
      if (isRequestCanceled(error)) return
      console.error(error)
      sileo.error({
        title: getErrorMessage(error, 'No se pudieron cargar las cuentas. Probá de nuevo.'),
      })
    }
  }, [])

  useEffect(() => {
    const tid = setTimeout(() => void cargarContenedores(), 0)
    return () => clearTimeout(tid)
  }, [cargarContenedores])

  // Agrupar movimientos por día (excluyendo el registro técnico de saldo inicial)
  const groupedMovimientos = useMemo(() => {
    const groups: Record<string, MovimientoItem[]> = {}
    movimientos
      .filter(mov => mov.clase !== 'saldo_inicial')
      .forEach(mov => {
        const date = mov.fecha.split('T')[0]
        if (!groups[date]) groups[date] = []
        groups[date].push(mov)
      })
    return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]))
  }, [movimientos])

  const fechaSaldoLinea = billetera?.fecha_saldo || null
  const indiceLineaSaldo = useMemo(
    () =>
      posicionLineaSaldo(
        groupedMovimientos.map(([fecha]) => ({ fecha })),
        fechaSaldoLinea,
        hasMoreMovimientos
      ),
    [groupedMovimientos, fechaSaldoLinea, hasMoreMovimientos]
  )
  const textoSaldoCargado = useMemo(
    () => (fechaSaldoLinea ? textoLineaSaldo(fechaSaldoLinea) : ''),
    [fechaSaldoLinea]
  )

  const refreshData = useCallback(async () => {
    if (!id) return
    setLoadingData(true)
    setLoadError(null)
    try {
      const [movRes, bill, cards, ajustesRes] = await Promise.all([
        movimientoService.getMovimientos({ modo: 'billetera', billetera_id: id, skip: 0, limit: 100 }),
        billeteraService.getById(id),
        tarjetaService.getTarjetasPorBilletera(id),
        billeteraService.getAjustes(id),
      ])
      setMovimientos(movRes.items)
      hasMovimientosRef.current = movRes.items.length > 0
      setHasMoreMovimientos(movRes.hay_mas)
      setProximos(movRes.proximos ?? [])
      setProximosTotal(movRes.proximos_total ?? 0)
      setBilletera(bill)
      void cargarContenedores()
      setTarjetas(cards)
      setAjustesData(ajustesRes)
      checkUrlParams(cards)
      if (!bill.es_efectivo) {
        try {
          const est = await billeteraService.getRendimientoEstimado(bill.id)
          setRendimientoEstimado(est)
        } catch (e) {
          if (!isRequestCanceled(e)) {
            console.error('Error al cargar rendimiento estimado', e)
          }
        }
      } else {
        setRendimientoEstimado(null)
      }
    } catch (error) {
      if (isRequestCanceled(error)) return
      console.error(error)
      const msg = getErrorMessage(error, 'No se pudieron cargar los datos. Probá de nuevo.')
      if (hasMovimientosRef.current) {
        sileo.error({ title: msg })
      } else {
        setLoadError(msg)
      }
    } finally {
      setLoadingData(false)
    }
  }, [id, checkUrlParams, cargarContenedores])

  const handleRetryData = useCallback(() => {
    if (loadingData) return
    setLoadError(null)
    void refreshData()
  }, [loadingData, refreshData])

  const entidadNombre = useMemo(() => {
    const entId = rendimientoEstimado?.entidad_id || billetera?.bank_id || billetera?.entidad_efectiva
    if (entId) {
      const b = getBankById(entId)
      if (b) return b.nombre
    }
    return bank?.nombre || billetera?.nombre || ''
  }, [rendimientoEstimado?.entidad_id, billetera, bank])

  const tasaFuenteNombre = useMemo(() => {
    const entId = rendimientoEstimado?.entidad_id || billetera?.bank_id || billetera?.entidad_efectiva
    const baseEntidad = entId ? entidades.find((e) => e.id === entId) : null

    const esBase = Boolean(
      baseEntidad?.clave_base && rendimientoEstimado?.clave_tasa === baseEntidad.clave_base
    )
    if (!esBase && rendimientoEstimado?.etiqueta_tasa) {
      return rendimientoEstimado.etiqueta_tasa
    }
    return entidadNombre
  }, [entidades, rendimientoEstimado, billetera, entidadNombre])

  const handleConfirmarTasa = useCallback(async () => {
    if (!billetera || billetera.tna == null) return
    try {
      // Volver a mandar la misma tasa la confirma desde hoy (VE)
      await billeteraService.update(billetera.id, { tna: billetera.tna })
      sileo.success({ title: 'Tasa confirmada.' })
      await refreshData()
    } catch (err: unknown) {
      sileo.error({ title: getErrorMessage(err, 'No se pudo confirmar la tasa. Probá de nuevo.') })
    }
  }, [billetera, refreshData])

  const handleUsarTasaAutomatica = useCallback(async () => {
    if (!billetera) return
    try {
      await billeteraService.update(billetera.id, { tna: null })
      sileo.success({ title: 'Tasa automática activada.' })
      await refreshData()
    } catch (err: unknown) {
      sileo.error({ title: getErrorMessage(err, 'No se pudo actualizar la tasa. Probá de nuevo.') })
    }
  }, [billetera, refreshData])

  const handleLoadMoreMovimientos = useCallback(async () => {
    if (!id || loadingMoreMovimientos || !hasMoreMovimientos) return
    setLoadingMoreMovimientos(true)
    try {
      const res = await movimientoService.getMovimientos({
        modo: 'billetera',
        billetera_id: id,
        skip: movimientos.length,
        limit: 100
      })
      setMovimientos(prev => [...prev, ...res.items])
      setHasMoreMovimientos(res.hay_mas)
    } catch (err: unknown) {
      console.error(err)
      sileo.error({ title: 'No se pudieron cargar más transacciones. Probá de nuevo.' })
    } finally {
      setLoadingMoreMovimientos(false)
    }
  }, [id, loadingMoreMovimientos, hasMoreMovimientos, movimientos.length])

  const handleCargarMovimiento = useCallback((tipo?: 'egreso' | 'ingreso') => {
    if (!billetera) return
    open('transaccion', {
      data: {
        transaccion: null,
        billeteraInicialId: billetera.id,
        tipoInicial: tipo,
        billeteras,
        categorias,
        tarjetas,
        onSuccess: refreshData,
      },
    })
  }, [open, billetera, billeteras, categorias, tarjetas, refreshData])

  const handleEliminarAjuste = useCallback(async (ajuste: AjusteSaldo) => {
    if (!billetera) return
    let preview
    try {
      preview = await billeteraService.previsualizarBorradoAjuste(
        billetera.id,
        ajuste.id
      )
    } catch (err: unknown) {
      sileo.error({
        title: getErrorMessage(
          err,
          'No se pudo revisar el control. Probá de nuevo.'
        ),
      })
      return
    }

    const descripcion = descripcionBorradoControl(
      nombreCuenta(billetera),
      billetera.moneda,
      preview.saldo_hoy,
      preview.saldo_despues
    )

    confirm({
      title: '¿Borrar este control?',
      description: descripcion,
      variant: 'danger',
      confirmLabel: 'Borrar',
      onConfirm: async () => {
        try {
          await billeteraService.eliminarAjuste(billetera.id, ajuste.id)
          sileo.success({ title: 'Control eliminado.' })
          await refreshData()
        } catch (err: unknown) {
          sileo.error({
            title: getErrorMessage(
              err,
              'No se pudo eliminar el control. Probá de nuevo.'
            ),
          })
        }
      },
    })
  }, [billetera, confirm, refreshData])

  const handleEditarBilletera = useCallback(() => {
    if (!billetera) return
    open('editBilletera', {
      data: {
        billetera,
        billeteraPrincipalActual: billeteras.find((item) => item.es_principal),
        onEditar: async (billeteraId, payload) => {
          try {
            await guardarCuenta(billeteraId, payload)
            await refreshData()
            sileo.success({ title: 'Billetera actualizada.' })
          } catch (err: unknown) {
                        sileo.error({
              title: getErrorMessage(err, 'No se pudo actualizar la billetera. Probá de nuevo.'),
            })
          }
        },
      },
    })
  }, [billetera, billeteras, open, refreshData])

  const archivarCuenta = (cuenta: Billetera) => {
    confirm({
      title: '¿Archivás esta cuenta?',
      description: 'Va a dejar de aparecer en el Inicio, pero podés desarchivarla cuando quieras.',
      variant: 'danger',
      confirmLabel: 'Archivar',
      onConfirm: async () => {
        try {
          await billeteraService.archivar(cuenta.id)
          sileo.success({ title: 'Cuenta archivada.' })
          navigate('/app/billeteras')
        } catch (err: unknown) {
          sileo.error({
            title: getErrorMessage(err, 'No se pudo archivar la cuenta. Probá de nuevo.'),
          })
        }
      },
    })
  }

  const desarchivarCuenta = async (cuenta: Billetera) => {
    try {
      await billeteraService.desarchivar(cuenta.id)
      sileo.success({ title: 'Cuenta reactivada.' })
      await refreshData()
    } catch (err: unknown) {
      sileo.error({
        title: getErrorMessage(err, 'No se pudo reactivar la cuenta. Probá de nuevo.'),
      })
    }
  }

  const eliminarCuenta = (cuenta: Billetera) => {
    confirm({
      title: '¿Eliminás esta cuenta?',
      description: 'Se va a borrar para siempre y no hay forma de recuperarla.',
      variant: 'danger',
      confirmLabel: 'Eliminar',
      onConfirm: async () => {
        try {
          await billeteraService.delete(cuenta.id)
          sileo.success({ title: 'Cuenta eliminada.' })
          navigate('/app/billeteras')
        } catch (err: unknown) {
          sileo.error({
            title: getErrorMessage(err, 'No se pudo eliminar la cuenta. Probá de nuevo.'),
          })
        }
      },
    })
  }

  const loadTarjetas = async () => {
    if (!id) return
    const data = await tarjetaService.getTarjetasPorBilletera(id)
    setTarjetas(data)
  }

  const handleCreateTarjeta = async () => {
    try {
      const allBilleteras = await billeteraService.list()
      open('tarjeta', {
        data: {
          tarjeta: null,
          billeteras: allBilleteras,
          billeteraId: id,
          onSuccess: loadTarjetas
        }
      })
    } catch (error: unknown) {
      console.error(error)
      sileo.error({ title: 'No se pudieron cargar las billeteras. Probá de nuevo.' })
    }
  }

  const handleEditTarjeta = async (tarjeta: TarjetaCredito) => {
    try {
      const allBilleteras = await billeteraService.list()
      open('tarjeta', {
        data: {
          tarjeta,
          billeteras: allBilleteras,
          onSuccess: loadTarjetas
        }
      })
    } catch (error: unknown) {
      console.error(error)
      sileo.error({ title: 'No se pudieron cargar las billeteras. Probá de nuevo.' })
    }
  }

  const handleArchiveTarjeta = async (tarjeta: TarjetaCredito) => {
    confirm({
      title: 'Archivar tarjeta',
      description: `¿Estás seguro de que querés archivar "${tarjeta.nombre}"?`,
      variant: 'warning',
      confirmLabel: 'Archivar',
      onConfirm: async () => {
        try {
          await tarjetaService.archivarTarjeta(tarjeta.id)
          sileo.success({ title: 'Tarjeta archivada.' })
          const data = await tarjetaService.getTarjetasPorBilletera(id!)
          setTarjetas(data)
        } catch (err: unknown) {
          sileo.error({
            title: getErrorMessage(err, 'No se pudo archivar la tarjeta. Probá de nuevo.'),
          })
        }
      }
    })
  }

  const handleDeleteTarjeta = async (tarjeta: TarjetaCredito) => {
    confirm({
      title: '¿Eliminás esta tarjeta?',
      description: `Se va a borrar "${tarjeta.nombre}" para siempre. Solo se puede eliminar si no tiene transacciones registradas; si tiene, podés archivarla.`,
      variant: 'danger',
      confirmLabel: 'Eliminar',
      onConfirm: async () => {
        try {
          await tarjetaService.deleteTarjeta(tarjeta.id)
          sileo.success({ title: 'Tarjeta eliminada.' })
          setTarjetas(tarjetas.filter(t => t.id !== tarjeta.id))
        } catch (err: unknown) {
          sileo.error({
            title: getErrorMessage(
              err,
              'No se puede eliminar una tarjeta con transacciones. Archivala.'
            ),
          })
        }
      }
    })
  }

  if (loading) {
    return (
      <div className={styles.container}>
        <BilleteraDetalleSkeleton />
      </div>
    )
  }

  if (!billetera) {
    if (billeteraError) {
      return (
        <div className={styles.container}>
          <ErrorState
            title="No se pudo cargar la billetera."
            description={billeteraError}
            onRetry={handleRetryBilletera}
            retrying={loading}
          />
        </div>
      )
    }
    return null
  }

  const contenedor = contenedores.find((c) => c.id === billetera.contenedor_id)
  const plazoFijo = esPlazoFijo(billetera)
  const tasaMostrada = tasaVisible(billetera, rendimientoEstimado)
  // V8 (1A): la sección de tarjetas aparece solo si la cuenta tiene alguna tarjeta;
  // si no tiene y la cuenta las admite, queda el botón "Agregar tarjeta" del encabezado.
  const conTarjetas = !billetera.es_efectivo && tarjetas.length > 0
  const puedeAgregarTarjeta =
    !billetera.es_efectivo &&
    !loadingData &&
    tarjetas.length === 0 &&
    billetera.estado !== 'archivada' &&
    admiteUso(billetera, 'tarjeta')

  return (
    <div className={styles.container}>
      <div 
        ref={headerCardRef}
        className={styles.headerCard}
      >
        {/* Fondo clipeado */}
        <div className={styles.headerBg}>
          <div className={styles.decoA} aria-hidden="true" />
          <div className={styles.decoB} aria-hidden="true" />
        </div>

        {/* Contenido del header adaptativo */}
        <div className={styles.headerInner}>
          <div className={styles.headerLeftCol}>
            {/* Back button */}
            <IconButton
              variant="ghost"
              size="md"
              className={styles.headerBackSurface}
              onClick={() => navigate('/app/billeteras')}
              title="Volver a Billeteras"
              aria-label="Volver a Billeteras"
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </IconButton>

            {/* Logo */}
            <div className={styles.headerLogo}>
              {billetera.es_efectivo ? (
                billetera.moneda === 'ARS'
                  ? <CreditCard size={20} strokeWidth={1.75} color="var(--on-dark-text)" />
                  : <DollarSign size={20} strokeWidth={1.75} color="var(--on-dark-text)" />
              ) : logoUrl && !logoErr ? (
                <img src={logoUrl} alt={bank?.nombre} onError={() => setLogoErr(true)} />
              ) : (
                <span className={styles.logoFallback}>
                  {getInitials(bank?.nombre ?? nombreCuenta(billetera))}
                </span>
              )}
            </div>

            {/* Nombre y badge */}
            <div className={styles.headerIdentity} data-icon-parent>
              {contenedor ? (
                <CuentasDeBilletera
                  contenedor={contenedor}
                  actualId={billetera.id}
                  titulo={nombreCuenta(billetera)}
                  isLight={isLight}
                  accentColor={accentColor}
                  titleClassName={styles.headerName}
                  headerCardElRef={headerElRef}
                  onElegir={(otra) => navigate(`/app/billeteras/${otra}`)}
                  onAgregar={() => setAgregando(true)}
                  onArchivar={archivarCuenta}
                  onDesarchivar={(c) => void desarchivarCuenta(c)}
                  onEliminar={eliminarCuenta}
                />
              ) : (
                <h1
                  className={`${styles.headerName} ${isLight ? styles.textLight : styles.textDark}`}
                  title={nombreCuenta(billetera)}
                >
                  {nombreCuenta(billetera)}
                </h1>
              )}
              {billetera.es_principal && (
                <span
                  className={`${styles.starBadge} ${isLight ? styles.starLight : styles.starDark}`}
                  title="Billetera principal"
                  aria-label="Billetera principal"
                >
                  <Star size={18} strokeWidth={2.4} />
                </span>
              )}
              {tipoDeCuenta(billetera) === 'inversion' && (
                <span
                  className={`${styles.inversionBadge} ${isLight ? styles.inversionLight : styles.inversionDark}`}
                  title="Cuenta de inversión"
                  aria-label="Cuenta de inversión"
                >
                  <TrendingUp size={18} strokeWidth={2.4} />
                </span>
              )}
            </div>

            {/* Acciones */}
            <div className={styles.headerActions}>
              <IconButton
                variant="ghost"
                size="sm"
                className={styles.headerEditSurface}
                onClick={handleEditarBilletera}
                title="Editar billetera"
                aria-label="Editar billetera"
              >
                <Edit2 size={14} aria-hidden="true" />
              </IconButton>

              {billetera.estado !== 'archivada' && !plazoFijo && (
                esCelular ? (
                  <IconButton
                    variant="ghost"
                    size="md"
                    className={styles.headerEditSurface}
                    onClick={() => setIsActualizarModalOpen(true)}
                    title="Actualizar saldo"
                    aria-label="Actualizar saldo"
                  >
                    <RefreshCw size={14} aria-hidden="true" />
                  </IconButton>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    className={styles.headerEditSurface}
                    leftIcon={<RefreshCw size={13} />}
                    onClick={() => setIsActualizarModalOpen(true)}
                    title="Actualizar saldo"
                    aria-label="Actualizar saldo"
                  >
                    Actualizar saldo
                  </Button>
                )
              )}

              {puedeAgregarTarjeta && (
                esCelular ? (
                  <IconButton
                    variant="ghost"
                    size="md"
                    onClick={handleCreateTarjeta}
                    title="Agregar tarjeta"
                    aria-label="Agregar tarjeta"
                    className={styles.headerEditSurface}
                  >
                    <CreditCard size={14} aria-hidden="true" />
                  </IconButton>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleCreateTarjeta}
                    title="Agregar tarjeta"
                    aria-label="Agregar tarjeta"
                    className={styles.headerEditSurface}
                    leftIcon={<CreditCard size={13} />}
                  >
                    Agregar tarjeta
                  </Button>
                )
              )}

            </div>
          </div>

          {/* Saldo */}
          <div className={styles.headerSaldo}>
            <span className={`${styles.headerSaldoLabel} ${isLight ? styles.textLight : styles.textDark}`}>
              Saldo actual
            </span>
            <div className={`${styles.headerSaldoValue} ${isLight ? styles.textLight : styles.textDark}`}>
              <MontoFit
                completo={formatMonto(billetera.saldo_actual, billetera.moneda)}
                corto={formatMontoCorto(billetera.saldo_actual, billetera.moneda)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Bloque Rendimiento Estimado: tasa manual o automática vigente (VE) */}
      {tasaMostrada != null && (
        <section className={styles.rendimientoSection} aria-label="Rendimiento de la billetera">
          <div className={styles.rendimientoCard}>
            <div className={styles.rendimientoLeft}>
              <div className={styles.rendimientoIconCircle}>
                <TrendingUp size={16} strokeWidth={2.4} />
              </div>
              <div className={styles.rendimientoInfo}>
                <div className={styles.rendimientoHeaderRow}>
                  <span className={styles.rendimientoTitle}>
                    {plazoFijo ? 'Plazo fijo' : 'Rendimiento'}
                  </span>
                  <span
                    className={styles.rendimientoTnaTag}
                    title={plazoFijo ? 'Tasa del plazo fijo' : `Tasa según ${tasaFuenteNombre}`}
                  >
                    {porcentajeTasa(tasaMostrada)} por año
                  </span>
                </div>
                {/* Un plazo fijo sin nada ganado todavía no muestra "+$ 0" */}
                {(!plazoFijo || (rendimientoEstimado?.rendimiento_estimado ?? 0) > 0) && (
                <div className={styles.rendimientoMontoRow}>
                  <span className={styles.rendimientoMonto}>
                    <MontoFit
                      completo={`+${formatMonto(rendimientoEstimado?.rendimiento_estimado ?? 0, billetera.moneda)}`}
                      corto={`+${formatMontoCorto(rendimientoEstimado?.rendimiento_estimado ?? 0, billetera.moneda)}`}
                    />
                  </span>
                  <span className={styles.rendimientoDias}>
                    {textoDiasRendimiento(rendimientoEstimado?.dias_transcurridos)}
                  </span>
                </div>
                )}
                {plazoFijo ? (
                  <div className={styles.rendimientoDisclaimer}>
                    <span>
                      {plazoFijoVencido(billetera)
                        ? `Venció el ${formatDiaMesAnio(billetera.pf_fecha_vencimiento)}. ` +
                          'Pasá la plata a otra cuenta con Transferir.'
                        : `Vence el ${formatDiaMesAnio(billetera.pf_fecha_vencimiento)}. ` +
                          'Hasta ese día no recibe ni manda plata.'}
                    </span>
                  </div>
                ) : rendimientoEstimado?.tasa_vieja ? (
                  <div className={styles.rendimientoDisclaimer}>
                    <span>Tasa desactualizada ({formatDiaMesAnio(rendimientoEstimado.fecha_dato_tasa)})</span>
                  </div>
                ) : rendimientoEstimado?.origen_tasa === 'manual' ? (
                  <div className={styles.rendimientoDisclaimer}>
                    <span>{textoTasaManual(rendimientoEstimado.fecha_tasa_manual)}</span>
                    {rendimientoEstimado.revisar_tasa && (
                      <div className={styles.rendimientoManualRow}>
                        <span>{preguntaRevisarTasa(tasaMostrada)}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={handleConfirmarTasa}
                        >
                          Sí, sigue igual
                        </Button>
                      </div>
                    )}
                    {rendimientoEstimado.tna_automatica != null && (
                      <div className={styles.rendimientoManualRow}>
                        <span>Hoy en {entidadNombre}: {rendimientoEstimado.tna_automatica}%.</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={handleUsarTasaAutomatica}
                        >
                          Usar automática
                        </Button>
                      </div>
                    )}
                  </div>
                ) : rendimientoEstimado?.origen_tasa === 'automatica' ? (
                  <div className={styles.rendimientoDisclaimer}>
                    <span>
                      {textoTasaAutomatica(rendimientoEstimado.fecha_dato_tasa, todayLocal())}
                    </span>
                  </div>
                ) : null}
              </div>
            </div>

            {!plazoFijo && (
            <div className={styles.rendimientoAction}>
              <Button
                variant="secondary"
                size="sm"
                shape="pill"
                leftIcon={<Plus size={14} strokeWidth={2.5} />}
                onClick={() => setIsRegistrarModalOpen(true)}
              >
                {esCelular ? 'Registrar' : 'Registrar rendimiento'}
              </Button>
            </div>
            )}
          </div>
        </section>
      )}

      {/* V6: plazo fijo vencido de esta cuenta (3A) y avisos de la cuenta (16A) */}
      <PlazosFijosVencidos billeteraId={billetera.id} onActualizado={refreshData} />
      <AvisosDeCuenta billeteraId={billetera.id} version={billetera.saldo_actual} />
      {/* 7.1 T7b: cuenta en negativo (pregunta del descubierto o falta anotar) */}
      <SaldoNegativo
        billeteraId={billetera.id}
        version={billetera.saldo_actual}
        onActualizarSaldo={() => setIsActualizarModalOpen(true)}
        onActualizado={refreshData}
      />

      {/* Switch de pestañas solo para mobile (solo si la cuenta lleva tarjetas) */}
      {esCelular && conTarjetas && (
        <SegmentedControl<'movimientos' | 'credito'>
          options={[
            { value: 'movimientos', label: 'Movimientos' },
            { value: 'credito', label: 'Crédito' },
          ]}
          value={activeTab}
          onChange={setActiveTab}
          fullWidth
          ariaLabel="Secciones de la billetera"
          size="md"
          className={styles.tabsMobileOnly}
        />
      )}

      <div className={styles.contentGrid}>
        {/* Columna izquierda: Movimientos */}
        {(!esCelular || !conTarjetas || activeTab === 'movimientos') && (
        <section key="tab-movimientos" className={`${styles.movimientosSection} ${styles.contentIn}`}>
          <h2 className={styles.sectionTitle}>Movimientos</h2>
          {loadingData ? (
            <div style={{ padding: '8px 0' }}>
              <TransactionsListSkeleton groupsCount={1} rowsPerGroup={3} />
            </div>
          ) : (
            <>
              <ProximosBloque
                proximos={proximos}
                total={proximosTotal}
                categorias={categorias}
                billeteras={billeteras.length > 0 ? billeteras : [billetera]}
                hideWallet={true}
                modo="billetera"
              />
              {loadError && groupedMovimientos.length === 0 ? (
                <ErrorState
                  title="No se pudieron cargar los movimientos."
                  description={loadError}
                  onRetry={handleRetryData}
                  retrying={loadingData}
                />
              ) : groupedMovimientos.length === 0 ? (
                <EmptyState
                  icon={CreditCard}
                  title="Sin movimientos"
                  description="Esta cuenta aún no tiene transacciones registradas."
                />
              ) : (
                <div className={`${styles.movimientosList} ${styles.contentIn}`}>
                  {groupedMovimientos.map(([fecha, movs], idx) => (
                    <React.Fragment key={fecha}>
                      {indiceLineaSaldo === idx && textoSaldoCargado && (
                        <div className={styles.lineaSaldo} role="separator">
                          <span>{textoSaldoCargado}</span>
                        </div>
                      )}
                      <DayGroup
                        fecha={fecha}
                        movimientos={movs}
                        categorias={categorias}
                        billeteras={billeteras.length > 0 ? billeteras : [billetera]}
                        hideWallet={true}
                        modo="billetera"
                      />
                    </React.Fragment>
                  ))}
                  {indiceLineaSaldo === groupedMovimientos.length && textoSaldoCargado && (
                    <div className={styles.lineaSaldo} role="separator">
                      <span>{textoSaldoCargado}</span>
                    </div>
                  )}
                  {hasMoreMovimientos && (
                    <div className={styles.verMasContainer}>
                      <Button
                        variant="secondary"
                        size="sm"
                        shape="pill"
                        onClick={handleLoadMoreMovimientos}
                        loading={loadingMoreMovimientos}
                      >
                        Ver más
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
          {/* Sección Controles de Saldo — visible solo si hay ajustes */}
          {ajustesData && ajustesData.ajustes.length > 0 && (
            <div className={styles.controlesSection}>
              <h3 className={styles.controlesTitle}>Controles de saldo</h3>
              {ajustesData.cobertura.mostrar && ajustesData.cobertura.desde && (
                <p className={styles.coberturaFrase}>
                  Desde el {formatDiaMesAnio(ajustesData.cobertura.desde)}, de cada $100 que
                  salieron de {nombreCuenta(billetera)}, cargaste $
                  {ajustesData.cobertura.por_cada_100}.
                </p>
              )}
              <div className={styles.controlesList}>
                {ajustesData.ajustes.map((ajuste) => {
                  const montoNum = ajuste.monto
                  const montoLabel = montoNum === 0
                    ? 'Sin diferencia'
                    : `Ajuste de ${montoNum > 0 ? '+' : ''}${formatMonto(montoNum, billetera.moneda)}`
                  return (
                    <div key={ajuste.id} className={styles.controlRow}>
                      <div className={styles.controlInfo}>
                        <span className={styles.controlFecha}>{formatDiaMesAnio(ajuste.fecha)}</span>
                        <span className={styles.controlMonto}>{montoLabel}</span>
                      </div>
                      {ajuste.se_puede_borrar && (
                        <IconButton
                          variant="danger-ghost"
                          size="sm"
                          onClick={() => handleEliminarAjuste(ajuste)}
                          title="Borrar control"
                          aria-label="Borrar control"
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </IconButton>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </section>
        )}

        {/* Columna derecha: Tarjetas (solo si la cuenta lleva tarjetas) */}
        {conTarjetas && (!esCelular || activeTab === 'credito') && (
          <section key="tab-credito" className={`${styles.tarjetasSection} ${styles.contentIn}`}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>Tarjetas de crédito</h2>
            </div>

            {loadingData ? (
              <div style={{ padding: '8px 0' }}>
                <CardsGridSkeleton count={1} columns={1} />
              </div>
            ) : (
              <>
                {/* Carousel de tarjetas */}
                <div className={`${styles.carouselContainer} ${isResumenExpanded ? styles.carouselContainerShrunk : ''}`}>
                  <IconButton
                    variant="subtle"
                    size="md"
                    className={styles.carouselSurface}
                    onClick={() => setSelectedTarjetaIndex((i) => (i - 1 + (tarjetas.length + 1)) % (tarjetas.length + 1))}
                    aria-label="Tarjeta anterior"
                  >
                    <ChevronLeft size={20} aria-hidden="true" />
                  </IconButton>

                  <div className={styles.carouselPreview}>
                    {selectedTarjetaIndex < tarjetas.length ? (
                      <TarjetaCard
                        tarjeta={tarjetas[selectedTarjetaIndex]}
                        billetera={billetera}
                        onEdit={handleEditTarjeta}
                        onArchive={handleArchiveTarjeta}
                        onDelete={handleDeleteTarjeta}
                        isShrunk={isResumenExpanded}
                      />
                    ) : (
                      <div
                        className={styles.nuevaTarjetaGhost}
                        role="button"
                        tabIndex={0}
                        onClick={handleCreateTarjeta}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            handleCreateTarjeta()
                          }
                        }}
                      >
                        <div className={styles.ghostInner}>
                          <Plus size={32} strokeWidth={1.5} />
                          <span>Nueva tarjeta</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <IconButton
                    variant="subtle"
                    size="md"
                    className={styles.carouselSurface}
                    onClick={() => setSelectedTarjetaIndex((i) => (i + 1) % (tarjetas.length + 1))}
                    aria-label="Próxima tarjeta"
                  >
                    <ChevronRight size={20} aria-hidden="true" />
                  </IconButton>
                </div>

                {/* Indicador de posición del carrusel */}
                <div className={styles.carouselIndicator}>
                  {[...Array(tarjetas.length + 1)].map((_, index) => (
                    <button
                      type="button"
                      key={index}
                      className={`${styles.indicator} ${index === selectedTarjetaIndex ? styles.indicatorActive : ''}`}
                      onClick={() => setSelectedTarjetaIndex(index)}
                      aria-label={`Ir a slide ${index + 1}`}
                    />
                  ))}
                </div>

                {/* Resumen de la tarjeta seleccionada — solo si no es el slide ghost */}
                {tarjetas.length > 0 && selectedTarjetaIndex < tarjetas.length && (
                  <div className={styles.tarjetaSummary}>
                    <TarjetaSummary 
                      tarjeta={tarjetas[selectedTarjetaIndex]} 
                      billeteras={billeteras}
                      onRefresh={refreshData}
                      isExpanded={isResumenExpanded}
                      onToggleExpand={() => setIsResumenExpanded(!isResumenExpanded)}
                    />
                  </div>
                )}

                {/* Componente de compromisos de cuotas futuras de la tarjeta actual */}
                {selectedTarjetaIndex < tarjetas.length && (
                  <PresionFuturaCard 
                    tarjetaId={tarjetas[selectedTarjetaIndex].id}
                    tarjetaNombre={tarjetas[selectedTarjetaIndex].nombre}
                    meses={6} 
                  />
                )}
              </>
            )}
          </section>
        )}
      </div>

      <RegistrarRendimientoModal
        isOpen={isRegistrarModalOpen}
        onClose={() => setIsRegistrarModalOpen(false)}
        onSuccess={(updated) => {
          setBilletera(updated)
          refreshData()
        }}
        billetera={billetera}
        rendimientoEstimado={rendimientoEstimado?.rendimiento_estimado}
      />

      <ActualizarSaldoModal
        billetera={billetera}
        isOpen={isActualizarModalOpen}
        onClose={() => setIsActualizarModalOpen(false)}
        onActualizado={refreshData}
        onCargarMovimiento={handleCargarMovimiento}
      />

      {agregando && contenedor && (
        <AgregarCuentaModal
          contenedor={contenedor}
          onClose={() => setAgregando(false)}
          onSuccess={(cuenta) => navigate(`/app/billeteras/${cuenta.id}`)}
        />
      )}
    </div>
  )
}

/** Al cambiar de cuenta la pantalla arranca de cero, sin datos de la anterior. */
const BilleteraDetallePage: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  return <DetalleDeCuenta key={id} />
}

export default BilleteraDetallePage
