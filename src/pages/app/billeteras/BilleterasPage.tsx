// ─── BilleterasPage ───────────────────────────────────────────────────────────

import { useState, useEffect, useCallback, useMemo, useRef, memo } from 'react'
import { Plus, Eye, EyeOff, Wallet, ArrowRightLeft, ArrowLeft } from '@/components/ui/icons'
import { useAuth } from '@/hooks/useAuth'
import { sileo } from 'sileo'
import { useModal } from '@/hooks/useModal'
import { useNotificaciones } from '@/hooks/useNotificaciones'
import { useViewport } from '@/hooks/useViewport'
import { getErrorMessage, isRequestCanceled } from '@/utils/errorMessages'
import { sortBilleteras } from '@/lib/utils/billeteras.utils'
import { formatMonto, formatMontoCorto } from '@/utils/format'
import BilleteraCard, { NuevaBilleteraCard } from '@/components/billeteras/BilleteraCard'
import type { CreatePayload } from '@/components/billeteras/BankPickerModal'
import type { EditPayload } from '@/components/billeteras/EditBilleteraModal'
import billeteraService from '@/services/billetera.service'
import contenedoresService, { guardarCuenta } from '@/services/contenedores.service'
import AgregarCuentaModal from '@/components/billeteras/AgregarCuentaModal'
import RenombrarBilleteraModal from '@/components/billeteras/RenombrarBilleteraModal'
import AvisoUnion from '@/components/billeteras/AvisoUnion'
import { nombreCuenta, tarjetasPorBilletera } from '@/lib/utils/cuentas.utils'
import { dashboardService } from '@/services/dashboard.service'
import type {
  Billetera,
  Contenedor,
  CotizacionDolar,
  TotalesBilleterasResponse,
} from '@/types'
import styles from './BilleterasPage.module.css'
import { EmptyState, ErrorState, MontoFit, PageSummaryBar, CardsGridSkeleton, SummaryBarSkeleton, Button } from '@/components/ui'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { TransferenciaModal, TransferenciasTab } from '@/components/transferencias'
import transferenciaService from '@/services/transferencia.service'
import type { TransferenciaInterna } from '@/types'
import { useTituloPagina } from '@/hooks/useTituloPagina'

// ── Skeleton unificado vía CardsGridSkeleton ──────────────────────────────────

// ── Estado vacío ──────────────────────────────────────────────────────────────

const EstadoVacio = memo(({ onCrear }: { onCrear: () => void }) => {
  return (
    <EmptyState
      icon={Wallet}
      title="Todavía no creaste ninguna billetera."
      description="Agregá tu primera billetera para empezar a llevar el control de tu plata."
      actionLabel="Crear primera billetera"
      onActionClick={onCrear}
    />
  )
})
EstadoVacio.displayName = 'EstadoVacio'


// ── Página principal ──────────────────────────────────────────────────────────

export default function BilleterasPage() {
  useTituloPagina('Billeteras')
  const { usuario } = useAuth()
  const { esCelular } = useViewport()
  const { open, confirm } = useModal()
  const { lastDataUpdate } = useNotificaciones()
  const [billeteras, setBilleteras] = useState<Billetera[]>([])
  const [frontCardId, setFrontCardId] = useState<string | null>(null)
  const [prevBilleteras, setPrevBilleteras] = useState<Billetera[]>([])
  const [contenedores, setContenedores] = useState<Contenedor[]>([])
  const [agregandoEn, setAgregandoEn] = useState<Contenedor | null>(null)
  const [renombrando, setRenombrando] = useState<Contenedor | null>(null)
  const [cotizacion, setCotizacion] = useState<CotizacionDolar | null>(null)
  const [totalesServidor, setTotalesServidor] =
    useState<TotalesBilleterasResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [transferenciasError, setTransferenciasError] = useState<string | null>(null)
  const hasBilleterasRef = useRef(false)
  const hasTransferenciasRef = useRef(false)
  const [desarchivandoIds, setDesarchivandoIds] = useState<Set<string>>(() => new Set())
  const desarchivandoIdsRef = useRef<Set<string>>(new Set())

  const [activeTab, setActiveTab] = useState<'billeteras' | 'transferencias'>('billeteras')
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false)
  const [transferencias, setTransferencias] = useState<TransferenciaInterna[]>([])
  const [loadingTransferencias, setLoadingTransferencias] = useState(false)

  const fetchPageData = useCallback(async (signal?: AbortSignal) => {
    setIsLoading(true)
    setLoadError(null)
    try {
      const [bRes, cRes, tRes, contRes] = await Promise.all([
        billeteraService.list(signal),
        dashboardService.getCotizacion(signal).catch(() => null),
        billeteraService.getTotales(signal).catch(() => null),
        contenedoresService.list(signal).catch(() => []),
      ])

      if (signal?.aborted) return

      if (Array.isArray(bRes)) {
        setBilleteras(bRes.map((d: Billetera) => ({
          ...d,
          saldo_actual: Number(d.saldo_actual),
          saldo_inicial: Number(d.saldo_inicial)
        })))
        hasBilleterasRef.current = bRes.length > 0
      }
      setCotizacion(cRes)
      setTotalesServidor(tRes)
      setContenedores(contRes)
    } catch (err) {
      if (isRequestCanceled(err, signal)) {
        return
      }
      console.error('Error fetching billeteras data:', err)
      const msg = getErrorMessage(err, 'No se pudieron cargar los datos. Probá de nuevo.')
      if (hasBilleterasRef.current) {
        sileo.error({ title: msg })
      } else {
        setLoadError(msg)
      }
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false)
      }
    }
  }, [])

  const handleRetryPageData = useCallback(() => {
    if (isLoading) return
    setLoadError(null)
    void fetchPageData()
  }, [isLoading, fetchPageData])

  const fetchTransferenciasData = useCallback(async (signal?: AbortSignal) => {
    setLoadingTransferencias(true)
    setTransferenciasError(null)
    try {
      const data = await transferenciaService.getTransferencias()
      if (signal?.aborted) return
      setTransferencias(data)
      hasTransferenciasRef.current = data.length > 0
    } catch (err) {
      if (isRequestCanceled(err, signal)) return
      console.error('Error fetching transferencias:', err)
      const msg = getErrorMessage(err, 'No se pudieron cargar las transferencias. Probá de nuevo.')
      if (hasTransferenciasRef.current) {
        sileo.error({ title: msg })
      } else {
        setTransferenciasError(msg)
      }
    } finally {
      if (!signal?.aborted) {
        setLoadingTransferencias(false)
      }
    }
  }, [])

  const handleRetryTransferencias = useCallback(() => {
    if (loadingTransferencias) return
    setTransferenciasError(null)
    void fetchTransferenciasData()
  }, [loadingTransferencias, fetchTransferenciasData])

  useEffect(() => {
    if (activeTab === 'transferencias') {
      const controller = new AbortController()
      const tid = setTimeout(() => {
        void fetchTransferenciasData(controller.signal)
      }, 0)
      return () => {
        clearTimeout(tid)
        controller.abort()
      }
    }
  }, [activeTab, fetchTransferenciasData])

  const handleDeleteTransferencia = useCallback((id: string) => {
    confirm({
      title: 'Eliminar transferencia',
      description: '¿Estás seguro de que querés eliminar esta transferencia? Esto revertirá los saldos de las billeteras involucradas.',
      variant: 'danger',
      confirmLabel: 'Eliminar',
      onConfirm: async () => {
        try {
          await transferenciaService.deleteTransferencia(id)
          sileo.success({ title: 'Transferencia eliminada.' })
          void fetchTransferenciasData()
          void fetchPageData()
        } catch (e) {
          console.error(e)
          sileo.error({
            title: getErrorMessage(e, 'No se pudo eliminar la transferencia. Probá de nuevo.'),
          })
        }
      },
    })
  }, [confirm, fetchPageData, fetchTransferenciasData])

  useEffect(() => {
    const controller = new AbortController()
    const tid = setTimeout(() => {
      void fetchPageData(controller.signal)
    }, 0)
    return () => {
      clearTimeout(tid)
      controller.abort()
    }
  }, [fetchPageData])

  // Auto-refresco en vivo ante eventos SSE de actualización de datos
  useEffect(() => {
    if (lastDataUpdate?.entidad === 'billeteras' || lastDataUpdate?.entidad === 'transacciones') {
      const controller = new AbortController()
      const tid = setTimeout(() => {
        void fetchPageData(controller.signal)
        void fetchTransferenciasData(controller.signal)
      }, 0)
      return () => {
        clearTimeout(tid)
        controller.abort()
      }
    }
  }, [lastDataUpdate?.timestamp, lastDataUpdate?.entidad, fetchPageData, fetchTransferenciasData])

  const [showArchived, setShowArchived] = useState(false)

  const monedaUsuario = usuario?.moneda_principal ?? 'ARS'

  const { 
    billeterasActivas, 
    billeterasArchivadas
  } = useMemo(() => {
    const activas = sortBilleteras(
      billeteras.filter((b) => b.estado === 'activa'),
      monedaUsuario
    )
    const archivadas = sortBilleteras(
      billeteras.filter((b) => b.estado === 'archivada'),
      monedaUsuario
    )
    
    return {
      billeterasActivas: activas,
      billeterasArchivadas: archivadas
    }
  }, [billeteras, monedaUsuario])

  const tarjetas = useMemo(
    () => tarjetasPorBilletera(billeterasActivas, contenedores),
    [billeterasActivas, contenedores]
  )
  // En celular la pila tipo Apple Wallet muestra la tarjeta activa al frente (última en el DOM para alinear orden visual y foco)
  const tarjetasVisibles = useMemo(() => {
    if (!esCelular || !frontCardId) return tarjetas
    const idx = tarjetas.findIndex((t) => t.cuenta.id === frontCardId)
    if (idx === -1 || idx === tarjetas.length - 1) return tarjetas
    return [...tarjetas.slice(0, idx), ...tarjetas.slice(idx + 1), tarjetas[idx]]
  }, [tarjetas, esCelular, frontCardId])
  const avisosDeUnion = contenedores.filter(
    (c) => c.aviso_union_pendiente && c.puede_separar
  )

  const totalARS = Number(totalesServidor?.total_ars ?? 0)
  const totalUSD = Number(totalesServidor?.total_usd ?? 0)

  const formatCurrency = (monto: number) => formatMonto(monto, 'ARS')

  // Ajustar frontCardId durante el render cuando la lista de billeteras cambia
  if (billeterasActivas !== prevBilleteras) {
    setPrevBilleteras(billeterasActivas)
    const principal = billeterasActivas.find(b => b.es_principal)
    const targetId = principal ? principal.id : (billeterasActivas[0]?.id || null)
    setFrontCardId(targetId)
  }

  const handleArchivar = useCallback(async (id: string) => {
    const b = billeteras.find((b) => b.id === id)
    if (!b) return
    confirm({
      title: '¿Archivás esta billetera?',
      description: 'Va a dejar de aparecer en el Inicio, pero podés desarchivarla cuando quieras.',
      variant: 'danger',
      confirmLabel: 'Archivar',
      onConfirm: async () => {
        try {
          await billeteraService.archivar(id)
          await fetchPageData()
          sileo.success({ title: `Cuenta ${nombreCuenta(b)} archivada.` })
        } catch (error: unknown) {
          sileo.error({
            title: getErrorMessage(error, 'No se pudo archivar la billetera. Probá de nuevo.'),
          })
        }
      }
    })
  }, [billeteras, confirm, fetchPageData])

  const handleArchivarBilletera = useCallback((c: Contenedor) => {
    confirm({
      title: `¿Archivás ${c.nombre}?`,
      description:
        'Se archivan todas sus cuentas. Podés desarchivarlas cuando quieras.',
      variant: 'danger',
      confirmLabel: 'Archivar',
      onConfirm: async () => {
        try {
          await contenedoresService.archivar(c.id)
          await fetchPageData()
          sileo.success({ title: `Billetera ${c.nombre} archivada.` })
        } catch (error: unknown) {
          sileo.error({
            title: getErrorMessage(error, 'No se pudo archivar la billetera. Probá de nuevo.'),
          })
        }
      },
    })
  }, [confirm, fetchPageData])

  const handleDesarchivar = useCallback(async (id: string) => {
    if (desarchivandoIdsRef.current.has(id)) return
    const b = billeteras.find((b) => b.id === id)
    desarchivandoIdsRef.current.add(id)
    setDesarchivandoIds((prev) => new Set(prev).add(id))
    try {
      await billeteraService.desarchivar(id)
      await fetchPageData()
      if (b) sileo.success({ title: `Cuenta ${nombreCuenta(b)} reactivada.` })
    } catch (err: unknown) {
      sileo.error({
        title: getErrorMessage(err, 'No se pudo reactivar la billetera. Probá de nuevo.'),
      })
    } finally {
      desarchivandoIdsRef.current.delete(id)
      setDesarchivandoIds((prev) => {
        const next = new Set(prev)
        next.delete(id)
        return next
      })
    }
  }, [billeteras, fetchPageData])

  const handleEliminar = useCallback(async (id: string) => {
    const b = billeteras.find((b) => b.id === id)
    if (!b) return

    confirm({
      title: '¿Eliminás esta billetera?',
      description: 'Se va a borrar para siempre y no hay forma de recuperarla.',
      variant: 'danger',
      confirmLabel: 'Eliminar',
      onConfirm: async () => {
        try {
          await billeteraService.delete(id)
          await fetchPageData()
          sileo.success({ title: `Cuenta ${nombreCuenta(b)} eliminada.` })
        } catch (error: unknown) {
          sileo.error({
            title: getErrorMessage(error, 'No se pudo eliminar la billetera. Probá de nuevo.'),
          })
        }
      },
    })
  }, [billeteras, confirm, fetchPageData])

  const handleGuardarEdicion = useCallback(async (id: string, payload: EditPayload) => {
    try {
      await guardarCuenta(id, payload)
      await fetchPageData()
      sileo.success({ title: 'Billetera actualizada.' })
    } catch (err: unknown) {
      sileo.error({
        title: getErrorMessage(err, 'No se pudo actualizar la billetera. Probá de nuevo.'),
      })
    }
  }, [fetchPageData])

  const handleEditar = useCallback((b: Billetera) => {
    open('editBilletera', {
      data: {
        billetera: b,
        billeteraPrincipalActual: billeteras.find((item) => item.es_principal),
        onEditar: handleGuardarEdicion,
      },
    })
  }, [billeteras, open, handleGuardarEdicion])

  const handleCrear = useCallback(async (payload: CreatePayload) => {
    try {
      const creada = await billeteraService.create({
        nombre: payload.nombre,
        moneda: payload.moneda,
        saldo_inicial: payload.saldo_inicial,
        es_principal: payload.es_principal,
        es_inversion: payload.es_inversion,
        tna: payload.tna,
        bank_id: payload.bank_id,
      })
      const contenedorExistente = contenedores.find(
        (c) => c.id === creada.contenedor_id && c.cuentas.length > 0
      )
      await fetchPageData()
      if (contenedorExistente) {
        sileo.success({
          title: `Cuenta agregada a tu billetera ${contenedorExistente.nombre}.`,
        })
      } else {
        sileo.success({ title: `Billetera ${payload.nombre} creada.` })
      }
    } catch (err: unknown) {
      sileo.error({
        title: getErrorMessage(err, 'No se pudo crear la billetera. Probá de nuevo.'),
      })
    }
  }, [contenedores, fetchPageData])

  const monedaPrincipal = (usuario?.moneda_principal as 'ARS' | 'USD') ?? 'ARS'

  const openCrearModal = useCallback(() => {
    open('bankPicker', {
      data: {
        billeterasActuales: billeteras,
        monedaPrincipalUsuario: monedaPrincipal,
        onCrear: handleCrear,
      },
    })
  }, [billeteras, open, monedaPrincipal, handleCrear])

  const toggleShowArchived = useCallback(() => {
    setShowArchived(prev => !prev)
  }, [])



  return (
    <div className={styles.root}>
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className={styles.pageHeader}>
        <div className={styles.titleGroup}>
          <h1>{activeTab === 'transferencias' ? 'Movimientos entre cuentas' : 'Billeteras'}</h1>
          <p className={styles.subtitle}>
            {activeTab === 'transferencias'
              ? 'Pasá plata entre tus cuentas, extraé efectivo o registrá compra y venta de dólares'
              : 'Controlá tus cuentas bancarias, tarjetas y efectivo'}
          </p>
        </div>
        <div className={styles.headerActions}>
          {!esCelular && (
            <Button
              variant={activeTab === 'transferencias' ? 'secondary' : 'ghost'}
              size="sm"
              leftIcon={
                activeTab === 'transferencias' ? (
                  <ArrowLeft size={15} />
                ) : (
                  <ArrowRightLeft size={15} />
                )
              }
              onClick={() => setActiveTab(prev => prev === 'billeteras' ? 'transferencias' : 'billeteras')}
            >
              {activeTab === 'transferencias'
                ? 'Volver a mis billeteras'
                : 'Transferir entre cuentas'}
            </Button>
          )}
          <Button
            variant="primary"
            size="sm"
            shape="pill"
            leftIcon={
              activeTab === 'billeteras' ? (
                <Plus size={15} strokeWidth={2.5} />
              ) : (
                <ArrowRightLeft size={15} strokeWidth={2.5} />
              )
            }
            onClick={activeTab === 'billeteras' ? openCrearModal : () => setIsTransferModalOpen(true)}
            aria-label={activeTab === 'billeteras' ? 'Agregar nueva billetera' : 'Transferir'}
          >
            {activeTab === 'billeteras' ? (
              <span>Nueva<span className={styles.btnSuffix}> billetera</span></span>
            ) : (
              'Transferir'
            )}
          </Button>
        </div>
      </div>

      {/* Selector de pestañas oficial solo para mobile */}
      {esCelular && (
        <SegmentedControl<'billeteras' | 'transferencias'>
          options={[
            { value: 'billeteras', label: 'Mis Billeteras' },
            { value: 'transferencias', label: 'Transferencias' },
          ]}
          value={activeTab}
          onChange={setActiveTab}
          fullWidth
          ariaLabel="Secciones de billeteras"
          size="md"
          className={styles.tabsMobileOnly}
        />
      )}

      {activeTab === 'billeteras' ? (
        <>
          {/* ── Resumen móvil o barra desktop sin doble montaje ────────────────── */}
          {isLoading && billeterasActivas.length === 0 ? (
            <SummaryBarSkeleton items={3} mobileVariant="card" />
          ) : !isLoading && billeterasActivas.length > 0 ? (
            esCelular ? (
              <div className={`${styles.mobileSummaryCard} ${styles.contentIn}`}>
                <div className={styles.cardTopRow}>
                  <span className={styles.cardLabel}>Todo lo que tenés</span>
                  <span className={styles.cardBadge}>
                    {billeterasActivas.length} {billeterasActivas.length === 1 ? 'cuenta' : 'cuentas'}
                  </span>
                </div>
                <span className={styles.cardAmount}>
                  <MontoFit
                    completo={formatCurrency(totalARS)}
                    corto={formatMontoCorto(totalARS, 'ARS')}
                  />
                </span>
                <div className={styles.cardSubline}>
                  <span>≈ {formatMonto(totalUSD, 'USD')}</span>
                </div>
              </div>
            ) : (
              <PageSummaryBar
                mobileVariant="none"
                items={[
                  {
                    label: "Total en Pesos",
                    value: formatCurrency(totalARS),
                    valorCorto: formatMontoCorto(totalARS, 'ARS'),
                    highlight: true,
                  },
                  {
                    label: "Total en Dólares",
                    value: formatMonto(totalUSD, 'USD'),
                    valorCorto: formatMontoCorto(totalUSD, 'USD'),
                  },
                  {
                    label: "Billeteras activas",
                    value: String(tarjetas.length),
                  },
                ]}
              />
            )
          ) : null}

          {!isLoading &&
            avisosDeUnion.map((c) => (
              <AvisoUnion key={c.id} contenedor={c} onResuelto={() => void fetchPageData()} />
            ))}

          {/* ── Grid / Skeleton / Error / Estado vacío ───────────────────────── */}
          {isLoading && billeteras.length === 0 ? (
            <CardsGridSkeleton count={4} overlap />
          ) : loadError && billeteras.length === 0 ? (
            <ErrorState
              title="No se pudieron cargar tus billeteras."
              description={loadError}
              onRetry={handleRetryPageData}
              retrying={isLoading}
            />
          ) : billeterasActivas.length === 0 ? (
            <EstadoVacio onCrear={openCrearModal} />
          ) : (
            <div className={`${styles.grid} ${styles.contentIn}`}>
              {tarjetasVisibles.map(({ cuenta: b, contenedor }) => (
                <BilleteraCard
                  key={contenedor?.id ?? b.id}
                  billetera={b}
                  contenedor={contenedor}
                  isFront={frontCardId === b.id}
                  onSetFront={() => setFrontCardId(b.id)}
                  onArchivar={handleArchivar}
                  onDesarchivar={handleDesarchivar}
                  onEliminar={handleEliminar}
                  onEditar={handleEditar}
                  onAgregarCuenta={setAgregandoEn}
                  onRenombrar={setRenombrando}
                  onArchivarTodo={handleArchivarBilletera}
                />
              ))}
              <NuevaBilleteraCard onClick={openCrearModal} />
            </div>
          )}

          {/* ── Sección de archivadas ─────────────────────────────────────────── */}
          {!isLoading && billeterasArchivadas.length > 0 && (
            <div className={styles.archivedSection}>
              <div className={styles.archivedHeader}>
                <h2 className={styles.archivedTitle}>
                  Cuentas archivadas ({billeterasArchivadas.length})
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon={showArchived ? <EyeOff size={15} /> : <Eye size={15} />}
                  onClick={toggleShowArchived}
                >
                  {showArchived ? 'Ocultar' : 'Ver todas'}
                </Button>
              </div>

              {showArchived && (
                <div className={`${styles.grid} ${styles.contentIn}`}>
                  {billeterasArchivadas.map((b) => (
                    <BilleteraCard
                      key={b.id}
                      billetera={b}
                      onDesarchivar={handleDesarchivar}
                      desarchivando={desarchivandoIds.has(b.id)}
                      onEliminar={handleEliminar}
                      onEditar={handleEditar}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      ) : transferenciasError && transferencias.length === 0 ? (
        <ErrorState
          title="No se pudieron cargar las transferencias."
          description={transferenciasError}
          onRetry={handleRetryTransferencias}
          retrying={loadingTransferencias}
        />
      ) : (
        <TransferenciasTab
          transferencias={transferencias}
          billeteras={billeterasActivas}
          loading={loadingTransferencias}
          onDelete={handleDeleteTransferencia}
          onOpenTransferModal={() => setIsTransferModalOpen(true)}
        />
      )}


      {agregandoEn && (
        <AgregarCuentaModal
          contenedor={agregandoEn}
          onClose={() => setAgregandoEn(null)}
          onSuccess={() => void fetchPageData()}
        />
      )}
      {renombrando && (
        <RenombrarBilleteraModal
          contenedor={renombrando}
          onClose={() => setRenombrando(null)}
          onSuccess={() => void fetchPageData()}
        />
      )}

      {/* Modal de Transferencia */}
      {isTransferModalOpen && (
        <TransferenciaModal
          isOpen={isTransferModalOpen}
          onClose={() => setIsTransferModalOpen(false)}
          onSuccess={() => {
            void fetchTransferenciasData()
            void fetchPageData()
          }}
          billeteras={billeteras}
          cotizacionOficial={cotizacion}
        />
      )}
    </div>
  )
}
