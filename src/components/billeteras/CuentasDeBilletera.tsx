// Selector desplegable de cuentas estilo Mercury/Linear/Apple:
// cerámica esmerilada (light) y obsidiana mate ahumada (dark),
// coherente con la barra flotante de AppLayout.

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Archive,
  Check,
  ChevronDown,
  Clock,
  Plus,
  Target,
  Trash2,
  TrendingUp,
} from '@/components/ui/icons'
import { MontoFit } from '@/components/ui'
import Modal from '@/components/ui/Modal/Modal'
import { useDevolverFoco } from '@/hooks/useDevolverFoco'
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence'
import { useScrollFade } from '@/hooks/useScrollFade'
import { useViewport } from '@/hooks/useViewport'
import { POPOVER_EXIT_MS } from '@/utils/motionTimings'
import type { Billetera, Contenedor } from '@/types'
import {
  esPlazoFijo,
  nombreEnBilletera,
  plazoFijoVencido,
  tipoDeCuenta,
} from '@/lib/utils/cuentas.utils'
import { sortBilleteras } from '@/lib/utils/billeteras.utils'
import { formatFechaCorta, formatMoneda, formatMonto, formatMontoCorto } from '@/utils/format'
import styles from './CuentasDeBilletera.module.css'

export interface CuentasDeBilleteraProps {
  contenedor: Contenedor
  actualId: string
  titulo: string
  isLight: boolean
  accentColor: string
  titleClassName: string
  headerCardElRef: React.RefObject<HTMLDivElement | null>
  onElegir: (id: string) => void
  onAgregar: () => void
  onArchivar: (cuenta: Billetera) => void
  onDesarchivar: (cuenta: Billetera) => void
  onEliminar: (cuenta: Billetera) => void
}

const GRUPOS = [
  { tipo: 'dia_a_dia', titulo: null },
  { tipo: 'apartado', titulo: 'Apartados' },
  { tipo: 'inversion', titulo: 'Inversiones' },
] as const

function nombreMencionaMoneda(nombre: string, moneda: Billetera['moneda']): boolean {
  const norm = nombre
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
  return moneda === 'USD' ? norm.includes('dolar') : norm.includes('peso')
}

function subtituloCuenta(cuenta: Billetera, nombreVisible: string): string {
  const monedaTxt = formatMoneda(cuenta.moneda)
  const sufijoMoneda = nombreMencionaMoneda(nombreVisible, cuenta.moneda) ? '' : ` · ${monedaTxt}`
  let base: string

  if (esPlazoFijo(cuenta)) {
    const vence = cuenta.pf_fecha_vencimiento
    if (!vence) {
      base = 'Plazo fijo'
    } else {
      base = plazoFijoVencido(cuenta)
        ? `Venció el ${formatFechaCorta(vence)}`
        : `Vence el ${formatFechaCorta(vence)}`
    }
  } else {
    const tipo = tipoDeCuenta(cuenta)
    if (tipo === 'apartado') {
      const proposito =
        cuenta.proposito_apartado === 'gastos_mes' ? 'Gastos del mes' : 'Para ahorrar'
      base = `${proposito}${cuenta.moneda === 'USD' ? sufijoMoneda : ''}`
    } else if (tipo === 'inversion') {
      base = `Inversión${sufijoMoneda}`
    } else {
      base = `Día a día${sufijoMoneda}`
    }
  }

  return cuenta.estado === 'archivada' ? `${base} · Archivada` : base
}

function IconoTipoSecundario({ cuenta }: { cuenta: Billetera }) {
  if (esPlazoFijo(cuenta)) {
    return <Clock size={12} strokeWidth={2} className={styles.metaIcono} aria-hidden="true" />
  }
  const tipo = tipoDeCuenta(cuenta)
  if (tipo === 'inversion') {
    return <TrendingUp size={12} strokeWidth={2} className={styles.metaIcono} aria-hidden="true" />
  }
  if (tipo === 'apartado') {
    return <Target size={12} strokeWidth={2} className={styles.metaIcono} aria-hidden="true" />
  }
  return null
}

export default function CuentasDeBilletera({
  contenedor,
  actualId,
  titulo,
  isLight,
  accentColor,
  titleClassName,
  headerCardElRef,
  onElegir,
  onAgregar,
  onArchivar,
  onDesarchivar,
  onEliminar,
}: CuentasDeBilleteraProps) {
  const [open, setOpen] = useState(false)
  const { esCelular } = useViewport()
  const {
    shouldRender: shouldRenderPanel,
    isClosing: isClosingPanel,
    onAnimationEnd: onPanelAnimationEnd,
  } = useAnimatedPresence(open && !esCelular, POPOVER_EXIT_MS + 60)
  useDevolverFoco(open && !esCelular)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelElRef = useRef<HTMLDivElement | null>(null)
  const panelScrollRef = useRef<HTMLDivElement>(null)
  useScrollFade(panelScrollRef, 'y', 'sm', open && !esCelular)

  const visibles = sortBilleteras(
    contenedor.cuentas.filter((c) => c.estado === 'activa' || c.id === actualId)
  )
  const actual = contenedor.cuentas.find((c) => c.id === actualId)
  const varias = visibles.length > 1
  const puedeAgregar = !contenedor.es_efectivo
  const interactivo = varias || puedeAgregar

  const cerrar = useCallback(() => {
    setOpen(false)
  }, [])

  const updatePosition = useCallback(() => {
    if (esCelular || !triggerRef.current || !panelElRef.current) return
    const triggerRect = triggerRef.current.getBoundingClientRect()
    const cardRect = headerCardElRef.current?.getBoundingClientRect() ?? triggerRect
    const viewportW = window.innerWidth
    const viewportH = window.innerHeight

    const panelWidth = Math.min(324, Math.max(296, triggerRect.width + 96), viewportW - 24)
    const spaceBelow = viewportH - cardRect.bottom - 16
    const spaceAbove = cardRect.top - 16
    const openBelow = spaceBelow >= 200 || spaceBelow >= spaceAbove
    const availableH = Math.max(180, Math.min(420, openBelow ? spaceBelow : spaceAbove))

    // Alineación óptica: el texto interior del panel (6px + 10px) cae exacto bajo el título
    let left = triggerRect.left - 16
    if (left + panelWidth > viewportW - 12) {
      left = viewportW - panelWidth - 12
    }
    if (left < 12) left = 12

    const el = panelElRef.current
    el.style.setProperty('--cuentas-accent', accentColor)
    el.style.width = `${panelWidth}px`
    el.style.left = `${left}px`
    el.style.maxHeight = `${availableH}px`
    if (openBelow) {
      el.style.top = `${cardRect.bottom + 8}px`
      el.style.bottom = 'auto'
      el.style.transformOrigin = 'top left'
      el.dataset.placement = 'bottom'
    } else {
      el.style.top = 'auto'
      el.style.bottom = `${viewportH - cardRect.top + 8}px`
      el.style.transformOrigin = 'bottom left'
      el.dataset.placement = 'top'
    }
  }, [esCelular, headerCardElRef, accentColor])

  const panelRef = useCallback(
    (node: HTMLDivElement | null) => {
      panelElRef.current = node
      if (node) {
        updatePosition()
      }
    },
    [updatePosition]
  )

  const sheetBodyRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (node) {
        node.style.setProperty('--cuentas-accent', accentColor)
      }
    },
    [accentColor]
  )

  useEffect(() => {
    if (!open || esCelular) return
    const onScrollOrResize = () => updatePosition()
    window.addEventListener('resize', onScrollOrResize)
    window.addEventListener('scroll', onScrollOrResize, true)
    return () => {
      window.removeEventListener('resize', onScrollOrResize)
      window.removeEventListener('scroll', onScrollOrResize, true)
    }
  }, [open, esCelular, updatePosition])

  useEffect(() => {
    if (!open || esCelular) return
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        panelElRef.current &&
        !panelElRef.current.contains(target)
      ) {
        cerrar()
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        cerrar()
      }
    }
    document.addEventListener('mousedown', onMouseDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onMouseDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, esCelular, cerrar])

  if (!interactivo) {
    return (
      <h1
        className={`${titleClassName} ${isLight ? styles.textoClaro : styles.textoOscuro}`}
        title={titulo}
      >
        {titulo}
      </h1>
    )
  }

  const totales = (
    [
      ['ARS', contenedor.total_ars],
      ['USD', contenedor.total_usd],
    ] as const
  ).filter(([moneda]) => visibles.some((c) => c.moneda === moneda))

  const gruposConItems = GRUPOS.map((g) => ({
    ...g,
    items: visibles.filter((c) => tipoDeCuenta(c) === g.tipo),
  })).filter((g) => g.items.length > 0)
  const mostrarTitulosGrupo = gruposConItems.length > 1

  const esSoloArchivable = Boolean(actual && (actual.es_efectivo || actual.tiene_transacciones))

  const handleElegir = (id: string) => {
    cerrar()
    if (id !== actualId) {
      onElegir(id)
    }
  }

  const handleAgregar = () => {
    cerrar()
    onAgregar()
  }

  const handleAccionActual = () => {
    if (!actual) return
    cerrar()
    if (actual.estado === 'archivada') {
      onDesarchivar(actual)
      return
    }
    if (esSoloArchivable) {
      onArchivar(actual)
    } else {
      onEliminar(actual)
    }
  }

  const etiquetaSecundariaCorta =
    actual?.estado === 'archivada'
      ? 'Desarchivar'
      : esSoloArchivable
        ? 'Archivar'
        : 'Eliminar'

  const etiquetaSecundariaLarga =
    actual?.estado === 'archivada'
      ? 'Desarchivar esta cuenta'
      : esSoloArchivable
        ? 'Archivar esta cuenta'
        : 'Eliminar esta cuenta'

  const listaCuentas = (
    <div className={styles.gruposWrap}>
      {gruposConItems.map((grupo) => (
        <div key={grupo.tipo} className={styles.grupoLista}>
          {mostrarTitulosGrupo && grupo.titulo && (
            <div className={styles.grupoEtiqueta}>{grupo.titulo}</div>
          )}
          <ul className={styles.lista} role="menu" aria-label={`Cuentas de ${contenedor.nombre}`}>
            {grupo.items.map((c) => {
              const esActual = c.id === actualId
              const nombre = nombreEnBilletera(c, contenedor.nombre)
              const subtitulo = subtituloCuenta(c, nombre)
              return (
                <li key={c.id} role="none">
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={esActual}
                    className={`${styles.opcion} ${esActual ? styles.opcionActual : ''}`}
                    onClick={() => handleElegir(c.id)}
                  >
                    <span className={styles.opcionTextos}>
                      <span className={styles.opcionNombre} title={nombre}>
                        {nombre}
                      </span>
                      <span className={styles.opcionMeta} title={subtitulo}>
                        <IconoTipoSecundario cuenta={c} />
                        <span className={styles.opcionMetaTexto}>{subtitulo}</span>
                      </span>
                    </span>
                    <span className={styles.opcionDer}>
                      <span className={styles.opcionSaldo}>
                        <MontoFit
                          completo={formatMonto(c.saldo_actual, c.moneda)}
                          corto={formatMontoCorto(c.saldo_actual, c.moneda)}
                        />
                      </span>
                      <span className={styles.checkSlot} aria-hidden="true">
                        {esActual && <Check size={14} strokeWidth={2.5} />}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )

  const barraAcciones = (
    <div className={styles.barraAcciones}>
      {puedeAgregar && (
        <button type="button" className={styles.btnAgregar} onClick={handleAgregar}>
          <span className={styles.agregarIcono} aria-hidden="true">
            <Plus size={14} strokeWidth={2.4} />
          </span>
          <span>Agregar cuenta</span>
        </button>
      )}
      {varias && actual && (
        <button
          type="button"
          className={`${styles.btnSecundario} ${
            actual.estado === 'activa' && !esSoloArchivable ? styles.btnPeligro : ''
          }`}
          onClick={handleAccionActual}
          title={etiquetaSecundariaLarga}
          aria-label={etiquetaSecundariaLarga}
        >
          {actual.estado === 'archivada' || esSoloArchivable ? (
            <Archive size={13} strokeWidth={2} aria-hidden="true" />
          ) : (
            <Trash2 size={13} strokeWidth={2} aria-hidden="true" />
          )}
          <span>{etiquetaSecundariaCorta}</span>
        </button>
      )}
    </div>
  )

  return (
    <h1 className={styles.headingWrap}>
      <button
        ref={triggerRef}
        type="button"
        className={`${styles.trigger} ${isLight ? styles.sobreOscuro : styles.sobreClaro}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${titulo}. Cambiar o agregar cuenta`}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className={`${titleClassName} ${styles.tituloTexto}`} title={titulo}>
          {titulo}
        </span>
        <ChevronDown
          size={18}
          strokeWidth={2.4}
          className={`${styles.chevron} ${open ? styles.chevronAbierto : ''}`}
          aria-hidden="true"
        />
      </button>

      {shouldRenderPanel &&
        !esCelular &&
        createPortal(
          <div
            ref={panelRef}
            className={styles.panel}
            data-closing={isClosingPanel ? 'true' : undefined}
            onAnimationEnd={onPanelAnimationEnd}
            role="dialog"
            aria-label={`Cuentas de ${contenedor.nombre}`}
          >
            {varias && (
              <div className={styles.panelHeader}>
                <span className={styles.panelContador}>
                  <span className={styles.acentoPunto} aria-hidden="true" />
                  {visibles.length} cuentas
                </span>
                <span className={styles.panelTotales}>
                  <span className={styles.panelTotalLabel}>Total</span>
                  {totales.map(([moneda, monto], idx) => (
                    <span key={moneda} className={styles.panelTotalItem}>
                      {idx > 0 && <span aria-hidden="true">·</span>}
                      <MontoFit
                        completo={formatMonto(monto, moneda)}
                        corto={formatMontoCorto(monto, moneda)}
                      />
                    </span>
                  ))}
                </span>
              </div>
            )}

            <div ref={panelScrollRef} className={styles.panelScroll}>{listaCuentas}</div>
            {barraAcciones}
          </div>,
          document.body
        )}

      {esCelular && (
        <Modal
          isOpen={open}
          onClose={cerrar}
          variant="sheet"
          title={contenedor.nombre}
          ariaLabel={`Cuentas de ${contenedor.nombre}`}
        >
          <div ref={sheetBodyRef} className={styles.sheetWrap}>
            {varias && (
              <p className={styles.sheetSubtitulo}>
                <span className={styles.acentoPunto} aria-hidden="true" />
                <span>{visibles.length} cuentas</span>
                <span aria-hidden="true">·</span>
                <span>Total</span>
                {totales.map(([moneda, monto], idx) => (
                  <span key={moneda} className={styles.panelTotalItem}>
                    {idx > 0 && <span aria-hidden="true">·</span>}
                    <MontoFit
                      completo={formatMonto(monto, moneda)}
                      corto={formatMontoCorto(monto, moneda)}
                    />
                  </span>
                ))}
              </p>
            )}

            {listaCuentas}
            {barraAcciones}
          </div>
        </Modal>
      )}
    </h1>
  )
}
