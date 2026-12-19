// ─── BilleteraCard ────────────────────────────────────────────────────────────

import { useState, useEffect, useRef, memo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Edit2, Archive, DollarSign, Plus, Trash2, RotateCcw, TrendingUp, Star } from '@/components/ui/icons'
import type { Billetera, Contenedor } from '@/types'
import {
  bancoDeCuenta,
  getBankById,
  getBankLogoUrl,
  getInitials,
} from '@/lib/utils/billeteras.utils'
import { esPlazoFijo, nombreCuenta, tipoDeCuenta } from '@/lib/utils/cuentas.utils'
import { formatMonto, formatMontoCorto } from '@/utils/format'
import { useViewport } from '@/hooks/useViewport'
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence'
import { POPOVER_EXIT_MS } from '@/utils/motionTimings'
import { IconButton, MontoFit } from '@/components/ui'
import styles from './BilleteraCard.module.css'

export interface BilleteraCardProps {
  billetera: Billetera
  variant?: 'full' | 'select'
  slotBadge?: React.ReactNode
  isFront?: boolean
  onSetFront?: () => void
  onArchivar?: (id: string) => void
  onDesarchivar?: (id: string) => void
  desarchivando?: boolean
  onEliminar?: (id: string) => void
  onEditar?: (b: Billetera) => void
  className?: string
  disableNavigation?: boolean
  hideCurrencyChip?: boolean
  /** La billetera de la cuenta: si junta varias, la tarjeta muestra sus totales. */
  contenedor?: Contenedor
  onAgregarCuenta?: (c: Contenedor) => void
  onRenombrar?: (c: Contenedor) => void
  onArchivarTodo?: (c: Contenedor) => void
}

function tipoVisible(b: Billetera): string {
  if (esPlazoFijo(b)) return 'Plazo fijo'
  const tipo = tipoDeCuenta(b)
  if (tipo === 'apartado') return 'Apartado'
  if (tipo === 'inversion') return 'Inversión'
  return b.es_efectivo ? 'Efectivo' : 'Cuenta'
}

const EFECTIVO_BG: Record<'ARS' | 'USD', string> = {
  ARS: 'linear-gradient(135deg, #1A3D28 0%, #0D2A1A 100%)',
  USD: 'linear-gradient(135deg, #0C3D48 0%, #051E26 100%)',
}

const BilleteraCard = memo(({ 
  billetera, 
  variant = 'full',
  slotBadge,
  isFront,
  onSetFront,
  onArchivar, 
  onDesarchivar,
  desarchivando,
  onEliminar, 
  onEditar,
  className,
  disableNavigation,
  hideCurrencyChip = false,
  contenedor,
  onAgregarCuenta,
  onRenombrar,
  onArchivarTodo,
}: BilleteraCardProps) => {
  const navigate = useNavigate()
  const { esCelular } = useViewport()
  const [menuOpen, setMenuOpen] = useState(false)
  const {
    shouldRender: shouldRenderMenu,
    isClosing: isClosingMenu,
    onAnimationEnd: onMenuAnimationEnd,
  } = useAnimatedPresence(menuOpen, POPOVER_EXIT_MS + 60)
  const [logoErr, setLogoErr] = useState(false)
  const kebabRef = useRef<HTMLDivElement>(null)
  const kebabBtnRef = useRef<HTMLButtonElement>(null)
  const overlayBtnRef = useRef<HTMLButtonElement>(null)
  const suppressNextOverlayClickRef = useRef(false)

  useEffect(() => {
    if (kebabBtnRef.current) {
      kebabBtnRef.current.setAttribute('aria-expanded', menuOpen ? 'true' : 'false')
    }
  }, [menuOpen])

  const activas = contenedor?.cuentas.filter((c) => c.estado === billetera.estado) ?? []
  const junta = activas.length > 1
  const bank =
    junta && contenedor?.entidad_id
      ? getBankById(contenedor.entidad_id)
      : bancoDeCuenta(billetera)
  const nombre = junta ? contenedor!.nombre : nombreCuenta(billetera)
  const esPrincipal = junta ? activas.some((c) => c.es_principal) : billetera.es_principal
  const esInversion = junta
    ? activas.every((c) => tipoDeCuenta(c) === 'inversion')
    : tipoDeCuenta(billetera) === 'inversion'

  const bankLogoUrl = bank ? getBankLogoUrl(bank.logoPath) : ''

  let background: string
  if (billetera.es_efectivo) {
    background = EFECTIVO_BG[billetera.moneda]
  } else if (bank?.gradiente) {
    background = bank.gradiente
  } else if (bank?.colorPrimario) {
    background = bank.colorPrimario
  } else {
    background = 'linear-gradient(135deg, #0D2045 0%, #061228 100%)'
  }

  const isLight = !bank || bank.colorTexto === 'white'
  const labelNombre = junta ? 'Total' : bank?.nombre ?? nombre
  const totales = junta
    ? ([
        ['ARS', contenedor!.total_ars],
        ['USD', contenedor!.total_usd],
      ] as const).filter(([moneda]) => activas.some((c) => c.moneda === moneda))
    : ([[billetera.moneda, billetera.saldo_actual]] as const)

  const bgRef = useRef<HTMLDivElement>(null)

  // Cerrar dropdown al hacer click/tap fuera o presionar Escape
  useEffect(() => {
    if (!menuOpen) return
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null
      if (kebabRef.current && target && kebabRef.current.contains(target)) {
        return
      }
      if (overlayBtnRef.current && target === overlayBtnRef.current) {
        suppressNextOverlayClickRef.current = true
      }
      setMenuOpen(false)
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false)
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [menuOpen])

  // Set background variable via ref to avoid inline style lint errors
  useEffect(() => {
    if (bgRef.current) {
      bgRef.current.style.setProperty('--wc-bg', background)
    }
  }, [background])

  if (variant === 'select') {
    return (
      <div 
        className={`${styles.wcSelect} ${className || ''}`}
        data-icon-parent
      >
        {/* Fondo clipeado */}
        <div className={styles.wcBg} ref={bgRef}>
          <div className={styles.decoA} aria-hidden="true" />
          <div className={styles.decoB} aria-hidden="true" />
        </div>

        <div className={styles.selectInner}>
          {/* Top: Logo + Nombre + Estrella / Inversión + Slot */}
          <div className={styles.selectTop}>
            <div className={styles.selectLogoGroup}>
              <div className={styles.selectLogo}>
                {billetera.es_efectivo ? (
                  <DollarSign size={16} strokeWidth={2} color="white" />
                ) : bankLogoUrl && !logoErr ? (
                  <img
                    src={bankLogoUrl}
                    alt={bank?.nombre || nombre}
                    onError={() => setLogoErr(true)}
                  />
                ) : (
                  <span className={styles.selectLogoFallback}>
                    {getInitials(bank?.nombre ?? nombre)}
                  </span>
                )}
              </div>

              <div className={styles.selectIdentity}>
                <span
                  className={`${styles.selectName} ${isLight ? styles.textLight : styles.textDark}`}
                  title={nombre}
                >
                  {nombre}
                </span>
                {esPrincipal && (
                  <span
                    className={`${styles.selectBadgeIcon} ${isLight ? styles.starLight : styles.starDark}`}
                    title="Billetera principal"
                    aria-label="Billetera principal"
                  >
                    <Star size={13} strokeWidth={2.4} />
                  </span>
                )}
                {esInversion && (
                  <span
                    className={`${styles.selectBadgeIcon} ${isLight ? styles.inversionLight : styles.inversionDark}`}
                    title="Cuenta de inversión"
                    aria-label="Cuenta de inversión"
                  >
                    <TrendingUp size={13} strokeWidth={2.4} />
                  </span>
                )}
              </div>
            </div>

            {slotBadge && (
              <div className={styles.selectSlotBadge}>
                {slotBadge}
              </div>
            )}
          </div>

          {/* Bottom: Tipo + Moneda (pastilla) + Saldo */}
          <div className={styles.selectBottom}>
            <div className={styles.selectMetaRow}>
              <span className={`${styles.selectTipo} ${isLight ? styles.metaLight : styles.metaDark}`}>
                {tipoVisible(billetera)}
              </span>
              <span className={`${styles.selectMonedaBadge} ${isLight ? styles.monedaBadgeLight : styles.monedaBadgeDark}`}>
                {billetera.moneda}
              </span>
            </div>
            <div className={`${styles.selectSaldo} ${isLight ? styles.balAmtLight : styles.balAmtDark}`}>
              <MontoFit
                completo={formatMonto(billetera.saldo_actual, billetera.moneda)}
                corto={formatMontoCorto(billetera.saldo_actual, billetera.moneda)}
              />
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div 
      className={`${styles.wc} wc ${menuOpen || shouldRenderMenu ? styles.wcMenuOpen : ''} ${billetera.estado === 'archivada' ? styles.archived : ''} ${isFront ? styles.frontCard : ''} ${className || ''}`}
      data-icon-parent
    >
      {/* Fondo clipeado */}
      <div className={`${styles.wcBg} wcBg`} ref={bgRef}>
        <div className={styles.decoA} aria-hidden="true" />
        <div className={styles.decoB} aria-hidden="true" />
      </div>

      <div className={`${styles.wcInner} wcInner`}>
        <button
          ref={overlayBtnRef}
          type="button"
          className={styles.overlayBtn}
          onClick={(e) => {
            if (suppressNextOverlayClickRef.current) {
              suppressNextOverlayClickRef.current = false
              e.preventDefault()
              return
            }
            if (menuOpen) {
              e.preventDefault()
              setMenuOpen(false)
              return
            }
            if (disableNavigation) return
            // En mobile, el primer tap trae la tarjeta al frente si no lo está.
            // El segundo tap (cuando ya está al frente) navega al detalle.
            if (esCelular) {
              if (!isFront) {
                e.preventDefault()
                onSetFront?.()
                return
              }
            }
            navigate(`/app/billeteras/${billetera.id}`)
          }}
          aria-label={`Ver detalles de ${nombre}`}
        />
        {/* ── TOP ─────────────────────────────────────────────────────── */}
        <div className={`${styles.wcTop} wcTop`}>
          <div className={`${styles.wcLogo} wcLogo`}>
            {billetera.es_efectivo ? (
              <DollarSign size={18} strokeWidth={1.75} color="white" />
            ) : bankLogoUrl && !logoErr ? (
              <img src={bankLogoUrl} alt={bank?.nombre} onError={() => setLogoErr(true)} />
            ) : (
              <span className={`${styles.logoFallback} logoFallback`}>
                {getInitials(bank?.nombre ?? nombre)}
              </span>
            )}
          </div>

          {/* Identidad */}
          <div className={`${styles.wcIdentity} wcIdentity`}>
            <div className={`${styles.wcName} wcName ${isLight ? styles.textLight : styles.textDark}`}>
              <span className={`${styles.wcNameText} wcNameText`} title={nombre}>
                {nombre}
              </span>
              {esPrincipal && (
                <span
                  className={`${styles.starBadge} ${isLight ? styles.starLight : styles.starDark}`}
                  title="Billetera principal"
                  aria-label="Billetera principal"
                >
                  <Star size={15} strokeWidth={2.4} />
                </span>
              )}
              {esInversion && (
                <span
                  className={`${styles.inversionBadge} ${isLight ? styles.inversionLight : styles.inversionDark}`}
                  title="Cuenta de inversión"
                  aria-label="Cuenta de inversión"
                >
                  <TrendingUp size={15} strokeWidth={2.4} />
                </span>
              )}
            </div>
            {(!hideCurrencyChip || billetera.es_efectivo) && (
              <div className={`${styles.wcChipRow} wcChipRow`}>
                {!hideCurrencyChip && (
                  <span className={`${styles.chip} chip chipMoneda ${isLight ? styles.chipMonedaLight : styles.chipMonedaDark}`}>
                    {junta
                      ? `${activas.length} cuentas`
                      : billetera.moneda === 'USD' ? 'Dólares' : 'Pesos'}
                  </span>
                )}
                {billetera.es_efectivo && (
                  <span className={`${styles.chip} chip ${isLight ? styles.chipMonedaLight : styles.chipMonedaDark}`}>
                    Efectivo
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Kebab — opciones de gestión (la billetera Efectivo se maneja cuenta por cuenta) */}
          {!(junta && contenedor!.es_efectivo) && (
          <div ref={kebabRef} className={`${styles.wcKebab} wcKebab`}>
            <IconButton
              ref={kebabBtnRef}
              variant="ghost"
              size="sm"
              className={styles.kebabSurface}
              onClick={(e) => { e.stopPropagation(); setMenuOpen(p => !p) }}
              aria-label="Opciones"
              aria-haspopup="menu"
            >
              <span className={styles.kebabDots} aria-hidden="true">
                <span className={styles.dot} />
                <span className={styles.dot} />
                <span className={styles.dot} />
              </span>
            </IconButton>

            {shouldRenderMenu && (
              <div
                className={styles.dropdown}
                role="menu"
                data-closing={isClosingMenu ? 'true' : undefined}
                onAnimationEnd={onMenuAnimationEnd}
              >
                {junta ? (
                  <button type="button" className={styles.dropdownItem} role="menuitem"
                    onClick={(e) => {
                      e.stopPropagation()
                      onRenombrar?.(contenedor!)
                      setMenuOpen(false)
                    }}>
                    <Edit2 size={13} strokeWidth={1.75} /> Cambiar nombre
                  </button>
                ) : (
                  <button type="button" className={styles.dropdownItem} role="menuitem"
                    onClick={(e) => {
                      e.stopPropagation()
                      onEditar?.(billetera)
                      setMenuOpen(false)
                    }}>
                    <Edit2 size={13} strokeWidth={1.75} /> Editar
                  </button>
                )}

                {contenedor && !contenedor.es_efectivo && billetera.estado === 'activa' && (
                  <button type="button" className={styles.dropdownItem} role="menuitem"
                    onClick={(e) => {
                      e.stopPropagation()
                      onAgregarCuenta?.(contenedor)
                      setMenuOpen(false)
                    }}>
                    <Plus size={13} strokeWidth={1.75} /> Agregar cuenta
                  </button>
                )}

                {junta && billetera.estado === 'activa' ? (
                  !contenedor!.es_efectivo && (
                    <button type="button" className={styles.dropdownItem} role="menuitem"
                      onClick={(e) => {
                        e.stopPropagation()
                        onArchivarTodo?.(contenedor!)
                        setMenuOpen(false)
                      }}>
                      <Archive size={13} strokeWidth={1.75} /> Archivar
                    </button>
                  )
                ) : billetera.estado === 'activa' ? (
                  <>
                    {/* Reglas de Archivo / Eliminación */}
                    {billetera.es_efectivo ? (
                      <button type="button" className={styles.dropdownItem} role="menuitem"
                        onClick={(e) => { e.stopPropagation(); onArchivar?.(billetera.id); setMenuOpen(false) }}>
                        <Archive size={13} strokeWidth={1.75} /> Archivar
                      </button>
                    ) : (
                      <>
                        {billetera.tiene_transacciones ? (
                          <button type="button" className={styles.dropdownItem} role="menuitem"
                            onClick={(e) => { e.stopPropagation(); onArchivar?.(billetera.id); setMenuOpen(false) }}>
                            <Archive size={13} strokeWidth={1.75} /> Archivar
                          </button>
                        ) : (
                          <button type="button" className={`${styles.dropdownItem} ${styles.deleteItem}`} role="menuitem"
                            onClick={(e) => { e.stopPropagation(); onEliminar?.(billetera.id); setMenuOpen(false) }}>
                            <Trash2 size={13} strokeWidth={1.75} /> Eliminar
                          </button>
                        )}
                      </>
                    )}
                  </>
                ) : (
                  <>
                    {/* Estado Archivada */}
                    <button type="button" className={styles.dropdownItem} role="menuitem"
                      disabled={desarchivando}
                      aria-busy={desarchivando}
                      onClick={(e) => { e.stopPropagation(); onDesarchivar?.(billetera.id); setMenuOpen(false) }}>
                      <RotateCcw size={13} strokeWidth={1.75} /> Desarchivar
                    </button>
                    
                    {/* Solo eliminar si no es efectivo y no tiene transacciones */}
                    {!billetera.es_efectivo && !billetera.tiene_transacciones && (
                      <button type="button" className={`${styles.dropdownItem} ${styles.deleteItem}`} role="menuitem"
                        onClick={(e) => { e.stopPropagation(); onEliminar?.(billetera.id); setMenuOpen(false) }}>
                        <Trash2 size={13} strokeWidth={1.75} /> Eliminar
                      </button>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
          )}
        </div>

        {/* ── BALANCE ──────────────────────────────────────────────────── */}
        <div className={`${styles.wcBalance} wcBalance`}>
          <p className={`${styles.wcBalLbl} wcBalLbl ${isLight ? styles.balLblLight : styles.balLblDark}`} title={labelNombre}>
            {labelNombre}
          </p>
          {totales.map(([moneda, monto], i) => (
            <p
              key={moneda}
              className={`${styles.wcBalAmt} wcBalAmt ${i > 0 ? styles.wcBalAmtSegundo : ''} ${
                isLight ? styles.balAmtLight : styles.balAmtDark
              }`}
            >
              <MontoFit
                completo={formatMonto(monto, moneda)}
                corto={formatMontoCorto(monto, moneda)}
              />
            </p>
          ))}
        </div>
      </div>
    </div>
  )
})

BilleteraCard.displayName = 'BilleteraCard'

export default BilleteraCard

// ─── Card "Nueva billetera" — fila en mobile, columna en desktop ──────────────

export const NuevaBilleteraCard = memo(({ onClick }: { onClick: () => void }) => {
  return (
    <button type="button" className={styles.wcAdd} onClick={onClick} aria-label="Agregar nueva billetera">
      <div className={styles.addIcon}>
        <Plus size={16} strokeWidth={3} className={styles.plusIcon} />
      </div>
      <div className={styles.addText}>
        <span className={styles.addTitle}>Nueva billetera</span>
        <span className={styles.addSub}>Agregá un banco o billetera</span>
      </div>
    </button>
  )
})

NuevaBilleteraCard.displayName = 'NuevaBilleteraCard'
