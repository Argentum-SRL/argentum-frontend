import { useState, useEffect, useCallback, useMemo, type ReactNode } from 'react'
import { Plus, Sparkles, ChevronLeft } from '@/components/ui/icons'
import { Button, IconButton } from '@/components/ui'
import ViewerKpisBlock from './ViewerKpisBlock'
import analisisService, { type AnalisisResumenResponse, type InformePersonalizadoItem } from '@/services/analisis.service'
import { PLANTILLAS_RAPIDAS, type PlantillaRapidaItem } from './plantillasInforme'
import { getErrorMessage } from '@/utils/errorMessages'
import { sileo } from 'sileo'
import EvolucionCiclosCard from './EvolucionCiclosCard'
import DesgloseCategoriasCard from './DesgloseCategoriasCard'
import ComparativaCiclosCard from './ComparativaCiclosCard'
import ProyeccionCuotasCard from './ProyeccionCuotasCard'
import InformeEditor from './InformeEditor'
import InformeTarjeta, { PlantillaTarjeta } from './InformeTarjeta'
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
  const [modoVista, setModoVista] = useState<'galeria' | 'visor'>('galeria')
  const [editorOpen, setEditorOpen] = useState<boolean>(false)
  const [editingInforme, setEditingInforme] = useState<InformePersonalizadoItem | null>(null)
  const [activeInforme, setActiveInforme] = useState<InformePersonalizadoItem | null>(null)
  const [visorData, setVisorData] = useState<AnalisisResumenResponse | null>(null)
  const [loadingVisor, setLoadingVisor] = useState<boolean>(false)
  const [visorCicloA, setVisorCicloA] = useState<string | undefined>(undefined)
  const [visorCicloB, setVisorCicloB] = useState<string | undefined>(undefined)
  const [visorMeses, setVisorMeses] = useState<number>(6)

  const fetchInformes = useCallback(async (signal?: AbortSignal) => {
    setLoadingList(true)
    try {
      const items = await analisisService.getInformes(signal)
      if (!signal?.aborted) setInformes(items)
    } catch {
      // Silencioso en carga inicial
    } finally {
      if (!signal?.aborted) setLoadingList(false)
    }
  }, [])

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

  useEffect(() => {
    if (modoVista !== 'visor' || !visorQueryParams) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      setLoadingVisor(true)
      analisisService
        .getResumen(visorQueryParams, controller.signal)
        .then((res) => { if (!controller.signal.aborted) setVisorData(res) })
        .catch(() => { /* Silencioso */ })
        .finally(() => { if (!controller.signal.aborted) setLoadingVisor(false) })
    }, 0)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [modoVista, visorQueryParams])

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
          <div className={styles.loadingCard}>Cargando bloques del informe...</div>
        ) : (
          <div className={styles.viewerBlocks}>
            {tiposActivos.includes('kpis') && visorData && (
              <ViewerKpisBlock visorData={visorData} monedaVis={monedaVis} />
            )}

            {mobileActionsSlot}

            {tiposActivos.includes('evolucion_ciclos') && visorData && (
              <EvolucionCiclosCard
                serie={visorData.serie_ciclos}
                monedaVisual={monedaVis}
                promedioHistoricoGastos={visorData.kpis.promedio_gasto_ciclo ?? null}
                collapsible
              />
            )}

            {tiposActivos.includes('desglose_categorias') && visorData && (
              <DesgloseCategoriasCard
                categorias={visorData.desglose_categorias}
                monedaVisual={monedaVis}
                gastoTotal={visorData.kpis.gastos_totales}
                queryParams={visorQueryParams}
                collapsible
              />
            )}

            {tiposActivos.includes('comparativa_ciclos') && (
              <ComparativaCiclosCard
                queryParams={visorQueryParams}
                monedaVisual={monedaVis}
                cicloA={visorCicloA}
                cicloB={visorCicloB}
                onCiclosChange={(a, b) => {
                  setVisorCicloA(a)
                  setVisorCicloB(b)
                }}
                collapsible
              />
            )}

            {tiposActivos.includes('proyeccion_cuotas') && (
              <ProyeccionCuotasCard
                monedaModo={visorQueryParams.moneda_modo}
                monedaVisual={monedaVis}
                billeteraId={visorQueryParams.billetera_id}
                tarjetaId={visorQueryParams.tarjeta_id}
                horizonteExterno={String(visorMeses) as '6' | '12'}
                onHorizonteChange={(h) => setVisorMeses(h === '12' ? 12 : 6)}
                collapsible
              />
            )}
          </div>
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
        <div className={styles.loadingCard}>Cargando tus informes...</div>
      ) : informes.length === 0 ? (
        <div className={styles.heroCalloutCard}>
          <div className={styles.heroCalloutLeft}>
            <div className={styles.heroCalloutIconBox}>
              <Sparkles size={20} />
            </div>
            <div className={styles.heroCalloutTexts}>
              <h3 className={styles.heroCalloutTitle}>Creá tu primer informe</h3>
              <p className={styles.heroCalloutDesc}>
                Combiná bloques a medida o usá una plantilla de abajo.
              </p>
            </div>
          </div>
          <Button variant="primary" size="sm" shape="pill" leftIcon={<Plus size={15} />} onClick={handleIniciarNuevo}>
            Crear desde cero
          </Button>
        </div>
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
      <div className={styles.templatesSection}>
        <div className={styles.templatesHeader}>
          <Sparkles size={16} />
          <h3 className={styles.templatesTitle}>Plantillas listas en 1 clic</h3>
        </div>

        <div className={styles.reportsGrid}>
          {PLANTILLAS_RAPIDAS.map((tpl) => (
            <PlantillaTarjeta
              key={tpl.id}
              plantilla={tpl}
              onVerAhora={handleAbrirPlantilla}
              onGuardarCopia={(t) => void handleGuardarCopiaPlantilla(t)}
            />
          ))}
        </div>
      </div>
    </div>
    {editorModal}
    </>
  )
}
