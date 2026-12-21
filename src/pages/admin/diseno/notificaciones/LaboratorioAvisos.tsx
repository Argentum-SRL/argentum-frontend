import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpDown,
  Bell,
  Check,
  Search,
  ShieldCheck,
} from '@/components/ui/icons'
import { Button, ButtonLink } from '@/components/ui'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { useTheme } from '@/hooks/useTheme'
import { useScrollFade } from '@/hooks/useScrollFade'
import api from '@/services/api'
import catalogoJson from '@/data/catalogo-avisos.json'
import {
  type EntradaCatalogoAviso,
  grupoDeArchivo,
  opcionesPartidas,
  textoDeMuestra,
} from './avisosLab'
import styles from './LaboratorioAvisos.module.css'
import { useTituloPagina } from '@/hooks/useTituloPagina'

type ModoFormato = 'hoy' | 'partido'
type AnchoCelular = 320 | 360 | 393 | 440

interface MedicionVista {
  seCorta: boolean
  left: number
  right: number
  anchoVentana: number
}

interface ResultadoRevision {
  entrada: EntradaCatalogoAviso
  muestra: string
  corta320: boolean
  corta360: boolean
  corta1280: boolean
}

const CATALOGO: EntradaCatalogoAviso[] = catalogoJson as EntradaCatalogoAviso[]
const ANCHO_DESKTOP_PX = 1280
const ALTO_DESKTOP_PX = 720
const ALTO_CELULAR_PX = 640
const RUTA_MARCO = '/diseno/notificacion/marco'
const ESPERA_BATCH_MS = 2600

function puntoClasePorTipo(tipo: string): string {
  switch (tipo) {
    case 'success':
      return styles.dotSuccess
    case 'error':
      return styles.dotError
    case 'warning':
      return styles.dotWarning
    default:
      return styles.dotInfo
  }
}

export default function LaboratorioAvisos() {
  useTituloPagina('Laboratorio de avisos')
  const { theme } = useTheme()

  const [temaVista, setTemaVista] = useState<'light' | 'dark'>(theme)
  const [formato, setFormato] = useState<ModoFormato>('hoy')
  const [anchoCelular, setAnchoCelular] = useState<AnchoCelular>(360)
  const [busqueda, setBusqueda] = useState('')

  const [textoLibre, setTextoLibre] = useState('')
  const [tipoLibre, setTipoLibre] = useState<string>('info')

  const [elegido, setElegido] = useState<EntradaCatalogoAviso | null>(
    CATALOGO[0] ?? null
  )
  const [textoActivo, setTextoActivo] = useState<string>(
    CATALOGO[0] ? textoDeMuestra(CATALOGO[0].titulo) : ''
  )
  const [tipoActivo, setTipoActivo] = useState<string>(
    CATALOGO[0]?.tipo ?? 'info'
  )

  const [medCelular, setMedCelular] = useState<MedicionVista | null>(null)
  const [medDesktop, setMedDesktop] = useState<MedicionVista | null>(null)
  const [escalaDesktop, setEscalaDesktop] = useState<number>(0.45)

  const [revisando, setRevisando] = useState(false)
  const [progresoActual, setProgresoActual] = useState(0)
  const [resultados, setResultados] = useState<ResultadoRevision[]>([])
  const [ordenDesc, setOrdenDesc] = useState(true)
  const [sesionLista, setSesionLista] = useState(false)
  const catalogListRef = useRef<HTMLDivElement>(null)
  const tableWrapRef = useRef<HTMLDivElement>(null)

  useScrollFade(catalogListRef, 'y', 'sm')
  useScrollFade(tableWrapRef, 'x', 'sm', resultados.length > 0)

  // Asegura cookie de sesión fresca una sola vez antes de cargar los iframes
  useEffect(() => {
    let activo = true
    api
      .get('/usuarios/me')
      .catch(() => undefined)
      .finally(() => {
        if (activo) setSesionLista(true)
      })
    return () => {
      activo = false
    }
  }, [])

  const iframeCelRef = useRef<HTMLIFrameElement | null>(null)
  const iframeDeskRef = useRef<HTMLIFrameElement | null>(null)
  const cajaDeskRef = useRef<HTMLDivElement | null>(null)

  const oculto320Ref = useRef<HTMLIFrameElement | null>(null)
  const oculto360Ref = useRef<HTMLIFrameElement | null>(null)
  const oculto1280Ref = useRef<HTMLIFrameElement | null>(null)

  const cancelarBatchRef = useRef(false)
  const promesasBatchRef = useRef<Map<string, (m: MedicionVista) => void>>(
    new Map()
  )
  const listosBatchRef = useRef<Set<string>>(new Set())
  const resolverListosBatchRef = useRef<(() => void) | null>(null)

  const activoRef = useRef({ tipo: tipoActivo, texto: textoActivo })
  useEffect(() => {
    activoRef.current = { tipo: tipoActivo, texto: textoActivo }
  }, [textoActivo, tipoActivo])

  const temaVistaRef = useRef(temaVista)
  useEffect(() => {
    temaVistaRef.current = temaVista
  }, [temaVista])

  const formatoRef = useRef(formato)
  useEffect(() => {
    formatoRef.current = formato
  }, [formato])

  const cantidadCatalogo = CATALOGO.length

  // Escala automática del iframe de escritorio según el ancho de su columna
  useEffect(() => {
    const el = cajaDeskRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const actualizar = () => {
      const ancho = el.clientWidth
      if (ancho > 0) {
        setEscalaDesktop(Math.min(1, ancho / ANCHO_DESKTOP_PX))
      }
    }
    actualizar()
    const obs = new ResizeObserver(actualizar)
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  // Escucha respuestas de medición y señal "listo" de los iframes del mismo origen
  useEffect(() => {
    const origen = window.location.origin
    const enviarInicial = (win: Window, idVista: string) => {
      const { tipo, texto } = activoRef.current
      if (!texto) return
      const carga =
        formatoRef.current === 'partido'
          ? opcionesPartidas(tipo, texto)
          : { title: texto, description: undefined }
      win.postMessage(
        {
          accion: 'mostrar',
          id: idVista,
          tipo,
          titulo: carga.title,
          descripcion: carga.description,
          tema: temaVistaRef.current,
        },
        origen
      )
    }

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== origen) return
      const data = event.data as {
        accion?: string
        id?: string
        seCorta?: boolean
        left?: number
        right?: number
        anchoVentana?: number
      } | null
      if (!data) return

      if (data.accion === 'listo') {
        const celWin = iframeCelRef.current?.contentWindow
        if (celWin && event.source === celWin) {
          enviarInicial(celWin, 'vista-celular')
          return
        }
        const deskWin = iframeDeskRef.current?.contentWindow
        if (deskWin && event.source === deskWin) {
          enviarInicial(deskWin, 'vista-desktop')
          return
        }
        if (event.source === oculto320Ref.current?.contentWindow) {
          listosBatchRef.current.add('320')
        } else if (event.source === oculto360Ref.current?.contentWindow) {
          listosBatchRef.current.add('360')
        } else if (event.source === oculto1280Ref.current?.contentWindow) {
          listosBatchRef.current.add('1280')
        }
        if (listosBatchRef.current.size >= 3 && resolverListosBatchRef.current) {
          const resolver = resolverListosBatchRef.current
          resolverListosBatchRef.current = null
          resolver()
        }
        return
      }

      if (data.accion !== 'medida' || !data.id) return

      const medida: MedicionVista = {
        seCorta: Boolean(data.seCorta),
        left: Number(data.left ?? 0),
        right: Number(data.right ?? 0),
        anchoVentana: Number(data.anchoVentana ?? 0),
      }

      if (data.id === 'vista-celular') {
        setMedCelular(medida)
        return
      }
      if (data.id === 'vista-desktop') {
        setMedDesktop(medida)
        return
      }
      const resolver = promesasBatchRef.current.get(data.id)
      if (resolver) {
        promesasBatchRef.current.delete(data.id)
        resolver(medida)
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  const armarCarga = useCallback(
    (tipo: string, texto: string) => {
      if (formato === 'partido') {
        const opts = opcionesPartidas(tipo, texto)
        return { titulo: opts.title, descripcion: opts.description }
      }
      return { titulo: texto, descripcion: undefined }
    },
    [formato]
  )

  const dispararVistas = useCallback(
    (tipo: string, texto: string) => {
      const origen = window.location.origin
      const { titulo, descripcion } = armarCarga(tipo, texto)
      setMedCelular(null)
      setMedDesktop(null)

      iframeCelRef.current?.contentWindow?.postMessage(
        {
          accion: 'mostrar',
          id: 'vista-celular',
          tipo,
          titulo,
          descripcion,
          tema: temaVista,
        },
        origen
      )
      iframeDeskRef.current?.contentWindow?.postMessage(
        {
          accion: 'mostrar',
          id: 'vista-desktop',
          tipo,
          titulo,
          descripcion,
          tema: temaVista,
        },
        origen
      )
    },
    [armarCarga, temaVista]
  )

  const elegirEntrada = useCallback(
    (entrada: EntradaCatalogoAviso) => {
      const muestra = textoDeMuestra(entrada.titulo)
      setElegido(entrada)
      setTextoActivo(muestra)
      setTipoActivo(entrada.tipo)
      dispararVistas(entrada.tipo, muestra)
    },
    [dispararVistas]
  )

  // Re-dispara la vista previa al cambiar ancho de celular, tema o formato
  const primeraCargaRef = useRef(true)
  useEffect(() => {
    if (primeraCargaRef.current) {
      primeraCargaRef.current = false
      return
    }
    const { tipo, texto } = activoRef.current
    if (!texto) return
    const timer = window.setTimeout(() => {
      dispararVistas(tipo, texto)
    }, 60)
    return () => window.clearTimeout(timer)
  }, [anchoCelular, dispararVistas, formato, temaVista])

  const probarTextoLibre = useCallback(() => {
    const limpio = textoLibre.trim()
    if (!limpio) return
    setElegido(null)
    setTextoActivo(limpio)
    setTipoActivo(tipoLibre)
    dispararVistas(tipoLibre, limpio)
  }, [dispararVistas, textoLibre, tipoLibre])

  const medirEnOculto = (
    iframe: HTMLIFrameElement | null,
    id: string,
    tipo: string,
    titulo: string,
    descripcion: string | undefined,
    tema: 'light' | 'dark'
  ): Promise<MedicionVista | null> => {
    return new Promise((resolve) => {
      const win = iframe?.contentWindow
      if (!win) {
        resolve(null)
        return
      }
      const timeout = window.setTimeout(() => {
        promesasBatchRef.current.delete(id)
        resolve(null)
      }, ESPERA_BATCH_MS)

      promesasBatchRef.current.set(id, (medida) => {
        window.clearTimeout(timeout)
        resolve(medida)
      })
      win.postMessage(
        { accion: 'mostrar', id, tipo, titulo, descripcion, tema },
        window.location.origin
      )
    })
  }

  const esperarIframesBatch = () =>
    new Promise<void>((resolve) => {
      if (listosBatchRef.current.size >= 3) {
        resolve()
        return
      }
      const timeout = window.setTimeout(() => {
        resolverListosBatchRef.current = null
        resolve()
      }, 4000)
      resolverListosBatchRef.current = () => {
        window.clearTimeout(timeout)
        resolve()
      }
    })

  const revisarTodos = useCallback(async () => {
    if (revisando) {
      cancelarBatchRef.current = true
      return
    }
    cancelarBatchRef.current = false
    listosBatchRef.current.clear()
    // Garantiza que la cookie de sesión esté vigente antes de montar los marcos ocultos
    await api.get('/usuarios/me').catch(() => undefined)
    setRevisando(true)
    setProgresoActual(0)
    setResultados([])

    await esperarIframesBatch()

    const acumulados: ResultadoRevision[] = []
    for (let i = 0; i < CATALOGO.length; i++) {
      if (cancelarBatchRef.current) break
      const item = CATALOGO[i]
      const muestra = textoDeMuestra(item.titulo)
      const { titulo, descripcion } = armarCarga(item.tipo, muestra)
      setProgresoActual(i + 1)

      const [m320, m360, m1280] = await Promise.all([
        medirEnOculto(
          oculto320Ref.current,
          `b320-${i}`,
          item.tipo,
          titulo,
          descripcion,
          temaVista
        ),
        medirEnOculto(
          oculto360Ref.current,
          `b360-${i}`,
          item.tipo,
          titulo,
          descripcion,
          temaVista
        ),
        medirEnOculto(
          oculto1280Ref.current,
          `b1280-${i}`,
          item.tipo,
          titulo,
          descripcion,
          temaVista
        ),
      ])

      acumulados.push({
        entrada: item,
        muestra,
        corta320: Boolean(m320?.seCorta),
        corta360: Boolean(m360?.seCorta),
        corta1280: Boolean(m1280?.seCorta),
      })
      setResultados([...acumulados])
    }
    setRevisando(false)
  }, [armarCarga, revisando, temaVista])

  // Filtrado y agrupación del catálogo por carpeta de pantalla
  const gruposFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    const mapa = new Map<string, EntradaCatalogoAviso[]>()
    for (const item of CATALOGO) {
      if (q) {
        const muestra = textoDeMuestra(item.titulo).toLowerCase()
        const coincide =
          muestra.includes(q) ||
          item.titulo.toLowerCase().includes(q) ||
          item.archivo.toLowerCase().includes(q) ||
          item.tipo.toLowerCase().includes(q)
        if (!coincide) continue
      }
      const grupo = grupoDeArchivo(item.archivo)
      const lista = mapa.get(grupo) ?? []
      lista.push(item)
      mapa.set(grupo, lista)
    }
    return Array.from(mapa.entries()).sort((a, b) => a[0].localeCompare(b[0]))
  }, [busqueda])

  const filasCortadas = useMemo(() => {
    const soloCortadas = resultados.filter(
      (r) => r.corta320 || r.corta360 || r.corta1280
    )
    return soloCortadas.sort((a, b) =>
      ordenDesc
        ? b.entrada.largo - a.entrada.largo
        : a.entrada.largo - b.entrada.largo
    )
  }, [resultados, ordenDesc])

  const cortadosEnCelular = useMemo(() => {
    return resultados.filter((r) => r.corta320 || r.corta360).length
  }, [resultados])

  const altoDeskEscalado = Math.round(ALTO_DESKTOP_PX * escalaDesktop)

  return (
    <div className={styles.pageContainer}>
      <header className={styles.header}>
        <div className={styles.headerTop}>
          <div className={styles.breadcrumb}>
            <Link to="/admin" className={styles.breadcrumbLink}>
              Administración
            </Link>
            <span className={styles.breadcrumbSep}>/</span>
            <span className={styles.breadcrumbCurrent}>
              Laboratorio de avisos
            </span>
          </div>
          <div className={styles.authBadge}>
            <ShieldCheck size={14} strokeWidth={2.2} />
            <span>Acceso Admin Verificado</span>
          </div>
        </div>

        <div className={styles.headerMain}>
          <div className={styles.titleGroup}>
            <div className={styles.titleIcon}>
              <Bell size={22} strokeWidth={2} />
            </div>
            <div>
              <h1 className={styles.title}>Laboratorio de avisos</h1>
              <p className={styles.subtitle}>
                Probá cualquier aviso en celular y computadora al mismo tiempo y
                detectá cuáles se cortan ({cantidadCatalogo} en catálogo).
              </p>
            </div>
          </div>

          <div className={styles.headerActions}>
            <ButtonLink to="/admin" variant="secondary" size="sm" shape="pill" leftIcon={<ArrowLeft size={15} />}>
              Volver a Administración
            </ButtonLink>
            <Button
              variant="primary"
              size="sm"
              shape="pill"
              onClick={revisarTodos}
            >
              {revisando
                ? `Revisando ${progresoActual} de ${cantidadCatalogo}`
                : 'Revisar todos'}
            </Button>
          </div>
        </div>
      </header>

      {/* Probar un texto cualquiera */}
      <section className={styles.card} aria-label="Probar un texto">
        <div className={styles.probarRow}>
          <label htmlFor="lab-texto-libre" className={styles.fieldLabel}>
            Probar un texto
          </label>
          <input
            id="lab-texto-libre"
            type="text"
            className={styles.textInput}
            placeholder="Escribí un aviso para probar..."
            value={textoLibre}
            onChange={(e) => setTextoLibre(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') probarTextoLibre()
            }}
          />
          <SegmentedControl
            options={[
              { value: 'success', label: 'Éxito' },
              { value: 'error', label: 'Error' },
              { value: 'warning', label: 'Aviso' },
              { value: 'info', label: 'Info' },
            ]}
            value={tipoLibre}
            onChange={setTipoLibre}
            ariaLabel="Tipo de aviso de prueba"
            size="sm"
          />
          <Button
            variant="primary"
            size="sm"
            onClick={probarTextoLibre}
            disabled={!textoLibre.trim()}
          >
            Mostrar texto
          </Button>
        </div>
      </section>

      <div className={styles.mainLayout}>
        {/* Catálogo lateral */}
        <aside className={styles.sidebar} aria-label="Catálogo de avisos">
          <div className={styles.searchWrap}>
            <Search size={15} className={styles.searchIcon} />
            <input
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              className={styles.searchInput}
              placeholder="Buscar aviso o archivo..."
              aria-label="Buscar aviso o archivo"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>

          <div ref={catalogListRef} className={styles.catalogList}>
            {gruposFiltrados.length === 0 && (
              <p className={styles.emptyMsg}>No hay avisos que coincidan.</p>
            )}
            {gruposFiltrados.map(([grupo, items]) => (
              <div key={grupo} className={styles.groupBlock}>
                <div className={styles.groupTitle}>
                  <span>{grupo}</span>
                  <span>{items.length}</span>
                </div>
                {items.map((item) => {
                  const muestra = textoDeMuestra(item.titulo)
                  const activo = elegido?.id === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`${styles.catalogItem} ${
                        activo ? styles.catalogItemActive : ''
                      }`}
                      onClick={() => elegirEntrada(item)}
                      title={`${item.archivo}:${item.linea}`}
                    >
                      <span
                        className={`${styles.tipoDot} ${puntoClasePorTipo(
                          item.tipo
                        )}`}
                        aria-hidden="true"
                      />
                      <span className={styles.catalogText}>{muestra}</span>
                      <span className={styles.catalogLen}>{item.largo}</span>
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        </aside>

        {/* Área de vistas previas y tabla de revisión */}
        <main className={styles.contentArea}>
          <section className={styles.card}>
            <div className={styles.controlsBar}>
              <div className={styles.controlItem}>
                <span className={styles.controlLabel}>Tema</span>
                <SegmentedControl
                  options={[
                    { value: 'light', label: 'Claro' },
                    { value: 'dark', label: 'Oscuro' },
                  ]}
                  value={temaVista}
                  onChange={(v) => setTemaVista(v as 'light' | 'dark')}
                  ariaLabel="Tema de vista previa"
                  size="sm"
                />
              </div>

              <div className={styles.controlItem}>
                <span className={styles.controlLabel}>Formato</span>
                <SegmentedControl
                  options={[
                    { value: 'hoy', label: 'Como está hoy' },
                    { value: 'partido', label: 'Partido' },
                  ]}
                  value={formato}
                  onChange={(v) => setFormato(v as ModoFormato)}
                  ariaLabel="Formato del aviso"
                  size="sm"
                />
              </div>

              <div className={styles.controlItem}>
                <span className={styles.controlLabel}>Ancho celular</span>
                <SegmentedControl
                  options={[
                    { value: '320', label: '320' },
                    { value: '360', label: '360' },
                    { value: '393', label: '393' },
                    { value: '440', label: '440' },
                  ]}
                  value={String(anchoCelular)}
                  onChange={(v) => setAnchoCelular(Number(v) as AnchoCelular)}
                  ariaLabel="Ancho de celular"
                  size="sm"
                />
              </div>

              <Button
                variant="primary"
                size="sm"
                onClick={() => dispararVistas(tipoActivo, textoActivo)}
                disabled={!textoActivo}
              >
                Mostrar
              </Button>
            </div>

            {elegido && (
              <p className={styles.metaLine}>
                {elegido.archivo}:{elegido.linea} · {elegido.largo} caracteres
              </p>
            )}

            <div className={styles.previewsGrid}>
              {/* Vista Celular */}
              <div className={styles.previewCol}>
                <div className={styles.previewHead}>
                  <span className={styles.previewTitle}>
                    Celular ({anchoCelular} × {ALTO_CELULAR_PX})
                  </span>
                  {medCelular && (
                    <span
                      className={
                        medCelular.seCorta
                          ? styles.estadoCorta
                          : styles.estadoEntra
                      }
                    >
                      {medCelular.seCorta ? (
                        <>
                          <AlertTriangle size={13} />
                          <span>Se corta</span>
                        </>
                      ) : (
                        <>
                          <Check size={13} />
                          <span>Entra</span>
                        </>
                      )}
                    </span>
                  )}
                </div>

                <div className={styles.phoneScroll}>
                  <div
                    className={styles.phoneFrame}
                    style={{
                      width: `${anchoCelular}px`,
                      height: `${ALTO_CELULAR_PX}px`,
                    }}
                  >
                    {sesionLista && (
                      <iframe
                        ref={iframeCelRef}
                        title="Vista previa en celular"
                        src={RUTA_MARCO}
                        className={styles.iframeFull}
                        width={anchoCelular}
                        height={ALTO_CELULAR_PX}
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* Vista Computadora */}
              <div className={styles.previewCol}>
                <div className={styles.previewHead}>
                  <span className={styles.previewTitle}>
                    Computadora ({ANCHO_DESKTOP_PX} × {ALTO_DESKTOP_PX})
                  </span>
                  {medDesktop && (
                    <span
                      className={
                        medDesktop.seCorta
                          ? styles.estadoCorta
                          : styles.estadoEntra
                      }
                    >
                      {medDesktop.seCorta ? (
                        <>
                          <AlertTriangle size={13} />
                          <span>Se corta</span>
                        </>
                      ) : (
                        <>
                          <Check size={13} />
                          <span>Entra</span>
                        </>
                      )}
                    </span>
                  )}
                </div>

                <div
                  ref={cajaDeskRef}
                  className={styles.desktopStage}
                  style={{ height: `${altoDeskEscalado}px` }}
                >
                  {sesionLista && (
                    <iframe
                      ref={iframeDeskRef}
                      title="Vista previa en computadora"
                      src={RUTA_MARCO}
                      className={styles.desktopIframe}
                      width={ANCHO_DESKTOP_PX}
                      height={ALTO_DESKTOP_PX}
                      style={{
                        transform: `scale(${escalaDesktop})`,
                      }}
                    />
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Resultados de Revisar todos */}
          {resultados.length > 0 && (
            <section className={styles.card} aria-label="Resumen de revisión">
              <div className={styles.tableHeadBar}>
                <p className={styles.resumenTexto}>
                  {cortadosEnCelular} de {resultados.length} avisos se cortan en
                  celular
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<ArrowUpDown size={14} />}
                  onClick={() => setOrdenDesc((prev) => !prev)}
                >
                  Ordenar por largo ({ordenDesc ? 'mayor a menor' : 'menor a mayor'})
                </Button>
              </div>

              <div ref={tableWrapRef} className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Aviso</th>
                      <th>Ubicación</th>
                      <th>Largo</th>
                      <th>Se corta en</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filasCortadas.length === 0 ? (
                      <tr>
                        <td colSpan={4} className={styles.emptyCell}>
                          Ningún aviso se cortó en los anchos revisados.
                        </td>
                      </tr>
                    ) : (
                      filasCortadas.map((fila) => {
                        const anchos: string[] = []
                        if (fila.corta320) anchos.push('320')
                        if (fila.corta360) anchos.push('360')
                        if (fila.corta1280) anchos.push('1280')
                        return (
                          <tr
                            key={fila.entrada.id}
                            className={styles.tableRow}
                            onClick={() => elegirEntrada(fila.entrada)}
                          >
                            <td>{fila.muestra}</td>
                            <td className={styles.cellMono}>
                              {fila.entrada.archivo}:{fila.entrada.linea}
                            </td>
                            <td>{fila.entrada.largo}</td>
                            <td>{anchos.join(', ')} px</td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Iframes ocultos montados solo durante Revisar todos (320, 360 y 1280) */}
      {revisando && (
        <div className={styles.hiddenIframes} aria-hidden="true">
          <iframe
            ref={oculto320Ref}
            title="Medición oculta 320"
            src={RUTA_MARCO}
            width={320}
            height={ALTO_CELULAR_PX}
            tabIndex={-1}
          />
          <iframe
            ref={oculto360Ref}
            title="Medición oculta 360"
            src={RUTA_MARCO}
            width={360}
            height={ALTO_CELULAR_PX}
            tabIndex={-1}
          />
          <iframe
            ref={oculto1280Ref}
            title="Medición oculta 1280"
            src={RUTA_MARCO}
            width={ANCHO_DESKTOP_PX}
            height={ALTO_DESKTOP_PX}
            tabIndex={-1}
          />
        </div>
      )}
    </div>
  )
}
