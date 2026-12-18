import { useState, useEffect, useCallback, useMemo, useRef, type ReactNode } from 'react'
import { Plus, ChevronLeft } from '@/components/ui/icons'
import { Button, CardsGridSkeleton, ErrorState, IconButton, Skeleton, SummaryBarSkeleton } from '@/components/ui'
import analisisService, { type AnalisisResumenResponse, type InformePersonalizadoItem } from '@/services/analisis.service'
import { type PlantillaRapidaItem } from './plantillasInforme'
import { getErrorMessage, isRequestCanceled } from '@/utils/errorMessages'
import { sileo } from 'sileo'
import InformeEditor from './InformeEditor'
import InformeTarjeta from './InformeTarjeta'
import InformeVisorContenido from './InformeVisorContenido'
import PlantillasInformesSection, { InformeVacioCallout } from './PlantillasInformesSection'
import { armarPedidoDescarga, type PedidoDescarga } from './descargaAnalisis'
import styles from './MisInformesTab.module.css'

export interface InformeActivoHeader {
  nombre: string
  descripcion?: string | null
  onVolver: () => void
}

interface MisInformesTabProps {
  onPedidoInformeChange?: (pedido: PedidoDescarga | null) => void
  onInformeActivoChange?: (info: InformeActivoHeader | null) => void
  mobileActionsSlot?: ReactNode
}

export default function MisInformesTab({
  onPedidoInformeChange,
  onInformeActivoChange,
  mobileActionsSlot,
}: MisInformesTabProps = {}) {
  const [informes, setInformes] = useState<InformePersonalizadoItem[]>([])
  const [mostrarTodosInformes, setMostrarTodosInformes] = useState<boolean>(false)
  const [loadingList, setLoadingList] = useState<boolean>(true)
  const [listError, setListError] = useState<string | null>(null)
  const hasInformesRef = useRef(false)
  const [modoVista, setModoVista] = useState<'galeria' | 'visor'>('galeria')
  const [editorOpen, setEditorOpen] = useState<boolean>(false)
  const [editingInforme, setEditingInforme] = useState<InformePersonalizadoItem | null>(null)
  const [activeInforme, setActiveInforme] = useState<InformePersonalizadoItem | null>(null)
  const [visorData, setVisorData] = useState<AnalisisResumenResponse | null>(null)
  const [loadingVisor, setLoadingVisor] = useState<boolean>(false)
  const [visorError, setVisorError] = useState<string | null>(null)
  const hasVisorDataRef = useRef(false)
  const [visorCicloA, setVisorCicloA] = useState<string | undefined>(undefined)
  const [visorCicloB, setVisorCicloB] = useState<string | undefined>(undefined)
  const [visorMeses, setVisorMeses] = useState<number>(6)

  const fetchInformes = useCallback(async (signal?: AbortSignal) => {
    setLoadingList(true)
    setListError(null)
    try {
      const items = await analisisService.getInformes(signal)
      if (!signal?.aborted) {
        setInformes(items)
        hasInformesRef.current = items.length > 0
      }
    } catch (err) {
      if (isRequestCanceled(err, signal)) return
      console.error('Error al cargar informes:', err)
      const msg = getErrorMessage(err, 'No se pudieron cargar los informes. Probá de nuevo.')
      if (hasInformesRef.current) {
        sileo.error({ title: msg })
      } else {
        setListError(msg)
      }
    } finally {
      if (!signal?.aborted) setLoadingList(false)
    }
  }, [])

  const handleRetryInformes = useCallback(() => {
    if (loadingList) return
    setListError(null)
    void fetchInformes()
  }, [loadingList, fetchInformes])

  useEffect(() => {
    const controller = new AbortController()
    const timer = setTimeout(() => void fetchInformes(controller.signal), 0)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [fetchInformes])

  const visorQueryParams = useMemo(() => {
    if (!activeInforme) return null
    const cfg = activeInforme.configuracion
    return {
      moneda_modo: cfg.moneda_modo ?? 'solo_ars',
      ciclos: cfg.ciclos ?? 6,
      naturaleza: cfg.naturaleza ?? 'todos',
      billetera_id: cfg.billetera_id,
      tarjeta_id: cfg.tarjeta_id,
    }
  }, [activeInforme])

  const fetchVisorData = useCallback(async (signal?: AbortSignal) => {
    if (!visorQueryParams) return
    setLoadingVisor(true)
    setVisorError(null)
    try {
      const res = await analisisService.getResumen(visorQueryParams, signal)
      if (!signal?.aborted) {
        setVisorData(res)
        hasVisorDataRef.current = true
      }
    } catch (err) {
      if (isRequestCanceled(err, signal)) return
      console.error('Error al cargar visor de informe:', err)
      const msg = getErrorMessage(err, 'No se pudo cargar el informe. Probá de nuevo.')
      if (hasVisorDataRef.current) {
        sileo.error({ title: msg })
      } else {
        setVisorError(msg)
      }
    } finally {
      if (!signal?.aborted) setLoadingVisor(false)
    }
  }, [visorQueryParams])

  const handleRetryVisor = useCallback(() => {
    if (loadingVisor) return
    setVisorError(null)
    void fetchVisorData()
  }, [loadingVisor, fetchVisorData])

  useEffect(() => {
    if (modoVista !== 'visor' || !visorQueryParams) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      void fetchVisorData(controller.signal)
    }, 0)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [modoVista, visorQueryParams, fetchVisorData])

  const handleIniciarNuevo = () => {
    setEditingInforme(null)
    setEditorOpen(true)
  }

  const handleEditarInforme = (inf: InformePersonalizadoItem) => {
    setEditingInforme(inf)
    setEditorOpen(true)
  }

  const handleCerrarEditor = () => {
    setEditorOpen(false)
    setEditingInforme(null)
  }

  const handleGuardarExito = (guardado: InformePersonalizadoItem) => {
    setInformes((prev) => {
      const idx = prev.findIndex((i) => i.id === guardado.id)
      if (idx >= 0) {
        const copy = [...prev]
        copy[idx] = guardado
        return copy
      }
      return [guardado, ...prev]
    })
    setActiveInforme(guardado)
    setModoVista('visor')
  }

  const handleEliminarDesdeModal = (id: string) => {
    setInformes((prev) => prev.filter((i) => i.id !== id))
    if (activeInforme?.id === id) {
      setActiveInforme(null)
      setModoVista('galeria')
    }
  }

  const handleEliminarInforme = async (id: string) => {
    try {
      await analisisService.deleteInforme(id)
      setInformes((prev) => prev.filter((i) => i.id !== id))
      sileo.success({ title: 'Informe eliminado.' })
    } catch (err) {
                sileo.error({
            title: getErrorMessage(err, 'No se pudo eliminar el informe. Probá de nuevo.'),
          })
    }
  }

  const handleAbrirPlantilla = (tpl: PlantillaRapidaItem) => {
    const virtualInforme: InformePersonalizadoItem = {
      id: tpl.id,
      nombre: tpl.nombre,
      descripcion: tpl.descripcion,
      icono: 'sparkles',
      es_favorito: false,
      configuracion: tpl.configuracion,
      fecha_creacion: null,
      fecha_actualizacion: null,
    }
    setActiveInforme(virtualInforme)
    setModoVista('visor')
  }

  const handleGuardarCopiaPlantilla = async (tpl: PlantillaRapidaItem) => {
    try {
      const creado = await analisisService.createInforme({
        nombre: tpl.nombre.trim(),
        descripcion: tpl.descripcion,
        icono: 'pie-chart',
        configuracion: tpl.configuracion,
      })
      setInformes((prev) => [creado, ...prev])
      setActiveInforme(creado)
      setModoVista('visor')
      sileo.success({ title: 'Plantilla guardada en Mis Informes.' })
    } catch (err) {
            sileo.error({
        title: getErrorMessage(err, 'No se pudo guardar la plantilla. Probá de nuevo.'),
      })
    }
  }

  useEffect(() => {
    if (modoVista !== 'visor' || !activeInforme || !visorQueryParams) {
      onPedidoInformeChange?.(null)
      return
    }
    const pedido = armarPedidoDescarga({
      tabActiva: 'mis_informes',
      tituloInforme: activeInforme.nombre,
      bloquesInforme: activeInforme.configuracion.bloques,
      filtros: {
        moneda_modo: visorQueryParams.moneda_modo,
        ciclos: visorQueryParams.ciclos,
        naturaleza: visorQueryParams.naturaleza,
        billetera_id: visorQueryParams.billetera_id,
        tarjeta_id: visorQueryParams.tarjeta_id,
        ciclo_a: visorCicloA,
        ciclo_b: visorCicloB,
        meses: visorMeses,
      },
      datosVisor: visorData ?? undefined,
    })
    onPedidoInformeChange?.(pedido)
  }, [
    modoVista,
    activeInforme,
    visorQueryParams,
    visorCicloA,
    visorCicloB,
    visorMeses,
    visorData,
    onPedidoInformeChange,
  ])

  const handleVolverGaleria = useCallback(() => setModoVista('galeria'), [])

  useEffect(() => {
    if (modoVista === 'visor' && activeInforme) {
      onInformeActivoChange?.({
        nombre: activeInforme.nombre,
        descripcion: activeInforme.descripcion,
        onVolver: handleVolverGaleria,
      })
      return
    }
    onInformeActivoChange?.(null)
  }, [modoVista, activeInforme, onInformeActivoChange, handleVolverGaleria])

  useEffect(() => () => {
    onPedidoInformeChange?.(null)
    onInformeActivoChange?.(null)
  }, [onPedidoInformeChange, onInformeActivoChange])

  const editorModal = (
    <InformeEditor
      open={editorOpen}
      initialInforme={editingInforme}
      onClose={handleCerrarEditor}
      onGuardarExito={handleGuardarExito}
      onEliminarExito={handleEliminarDesdeModal}
    />
  )

  if (modoVista === 'visor' && activeInforme && visorQueryParams) {
    const monedaVis = visorData?.moneda_visual ?? (visorQueryParams.moneda_modo.includes('usd') ? 'USD' : 'ARS')
    const tiposActivos = activeInforme.configuracion.bloques.map((b) => b.tipo)

    return (
      <>
      <div className={styles.viewerWrap}>
        {!onInformeActivoChange && (
          <header className={styles.viewerHeader}>
            <div className={styles.viewerTitleGroup}>
              <IconButton
                variant="subtle"
                size="md"
                onClick={handleVolverGaleria}
                aria-label="Atrás"
                title="Atrás"
              >
                <ChevronLeft size={18} aria-hidden="true" />
              </IconButton>
              <div className={styles.viewerTitleText}>
                <h2 className={styles.viewerTitle} title={activeInforme.nombre}>{activeInforme.nombre}</h2>
                {activeInforme.descripcion && (
                  <p className={styles.viewerSub}>{activeInforme.descripcion}</p>
                )}
              </div>
            </div>
          </header>
        )}

        {loadingVisor && !visorData ? (
          <div role="status" aria-label="Cargando bloques del informe..." className={styles.viewerBlocks}>
            <SummaryBarSkeleton items={3} mobileVariant="strip" />
            <Skeleton variant="rounded" width="100%" height={240} borderRadius={18} />
          </div>
        ) : visorError && !visorData ? (
          <ErrorState
            title="No se pudo cargar el informe."
            description={visorError}
            onRetry={handleRetryVisor}
            retrying={loadingVisor}
          />
        ) : (
          <InformeVisorContenido
            tiposActivos={tiposActivos}
            visorData={visorData}
            monedaVis={monedaVis}
            visorQueryParams={visorQueryParams}
            visorCicloA={visorCicloA}
            visorCicloB={visorCicloB}
            onCiclosChange={(a, b) => {
              setVisorCicloA(a)
              setVisorCicloB(b)
            }}
            visorMeses={visorMeses}
            onMesesChange={setVisorMeses}
            mobileActionsSlot={mobileActionsSlot}
          />
        )}
      </div>
      {editorModal}
      </>
    )
  }

  return (
    <>
    <div className={styles.galleryContainer}>
      {/* Acción Nuevo Informe cuando hay informes guardados */}
      {informes.length > 0 && (
        <div className={styles.sectionTopBar}>
          <Button onClick={handleIniciarNuevo} leftIcon={<Plus size={16} />}>
            Nuevo Informe
          </Button>
        </div>
      )}

      {/* Lista de informes guardados por el usuario */}
      {loadingList ? (
        <CardsGridSkeleton count={3} />
      ) : listError && informes.length === 0 ? (
        <ErrorState
          title="No se pudieron cargar tus informes."
          description={listError}
          onRetry={handleRetryInformes}
          retrying={loadingList}
        />
      ) : informes.length === 0 ? (
        <InformeVacioCallout onCrear={handleIniciarNuevo} />
      ) : (
        <>
          <div className={styles.reportsGrid}>
            {(mostrarTodosInformes ? informes : informes.slice(0, 8)).map((inf) => (
              <InformeTarjeta
                key={inf.id}
                informe={inf}
                onEditar={handleEditarInforme}
                onEliminar={(id) => void handleEliminarInforme(id)}
                onAbrir={(inf) => {
                  setActiveInforme(inf)
                  setModoVista('visor')
                }}
              />
            ))}
          </div>
          {informes.length > 8 && (
            <div className={styles.verMasWrap}>
              <Button variant="ghost" size="sm" shape="pill" onClick={() => setMostrarTodosInformes(!mostrarTodosInformes)}>
                {mostrarTodosInformes ? 'Ver menos' : `Ver todas (${informes.length})`}
              </Button>
            </div>
          )}
        </>
      )}

      {/* Plantillas Rápidas en 1 clic */}
      <PlantillasInformesSection
        onVerAhora={handleAbrirPlantilla}
        onGuardarCopia={(t) => void handleGuardarCopiaPlantilla(t)}
      />
    </div>
    {editorModal}
    </>
  )
}
