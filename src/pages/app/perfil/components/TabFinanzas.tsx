import React, { useState, useEffect, useMemo, useRef } from 'react'
import { Coins, Calendar, Receipt, Save, Check, ChevronDown, Target, AlertCircle } from '@/components/ui/icons'
import { PRIORIDADES, alternarPrioridad, mismasPrioridades } from '@/utils/prioridades'
import type { Usuario, CotizacionesDolarResponse } from '@/types'
import usuarioService from '@/services/usuario.service'
import { getCotizaciones, getPreviewFechaCobro } from '@/services/onboarding.service'
import { invalidateDashboardCache } from '@/services/dashboard.service'
import { useViewport } from '@/hooks/useViewport'
import { sileo } from 'sileo'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import fieldStyles from '@/components/ui/Field/Field.module.css'
import { CicloFinancieroSelector, type CicloValue } from '@/components/ciclo/CicloFinancieroSelector'
import { REGLA_MAP } from '@/lib/utils/ciclo'
import { formatFechaCorta } from '@/utils/format'
import SegmentedControl from '@/components/ui/SegmentedControl'
import ComerciosRecordados from './ComerciosRecordados'
import { TextoConAyuda, Skeleton, LunarLoader, CollapseToggle } from '@/components/ui'
import { AYUDAS } from '@/data/ayudas'
import perfilStyles from '../PerfilPage.module.css'
import localStyles from './TabFinanzas.module.css'

interface TabFinanzasProps {
  usuario: Usuario | null
  updateUsuario: (u: Usuario) => void
}

const MONEDA_PRINCIPAL_OPTIONS = [
  { value: 'ARS', label: 'Pesos' },
  { value: 'USD', label: 'Dólares' },
]

const OPCIONES_TIPO_DOLAR: { value: 'oficial' | 'mep' | 'blue' | 'tarjeta'; label: string; desc: string }[] = [
  { value: 'oficial', label: 'Dólar Oficial', desc: 'Banco Nación Argentina' },
  { value: 'mep', label: 'Dólar MEP', desc: 'Bolsa financiera en bonos' },
  { value: 'blue', label: 'Dólar Blue', desc: 'Mercado libre informal' },
  { value: 'tarjeta', label: 'Dólar Tarjeta', desc: 'Oficial + percepción exterior' },
]

function formatARS(valor: number | null | undefined): string {
  if (valor == null) return ''
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(valor)
}

export const TabFinanzas: React.FC<TabFinanzasProps> = ({ usuario, updateUsuario }) => {
  // ── 1. Moneda & Divisas State ───────────────────────────────────────────
  const initialMonedaPrincipal = (usuario?.moneda_principal as 'ARS' | 'USD') || 'ARS'
  const initialMonedaSecundaria = !!usuario?.moneda_secundaria_activa
  const initialTipoDolar = (usuario?.tipo_dolar as 'oficial' | 'mep' | 'blue' | 'tarjeta') || 'oficial'

  const [monedaPrincipal, setMonedaPrincipal] = useState<'ARS' | 'USD'>(initialMonedaPrincipal)
  const [monedaSecundariaActiva, setMonedaSecundariaActiva] = useState(initialMonedaSecundaria)
  const [tipoDolar, setTipoDolar] = useState(initialTipoDolar)
  const [cotizaciones, setCotizaciones] = useState<CotizacionesDolarResponse | null>(null)
  const [loadingCotizaciones, setLoadingCotizaciones] = useState(true)

  // ── 2. Ciclo Financiero State ───────────────────────────────────────────
  // "Día hábil bancario" en primera posición y seleccionado por defecto
  const initialCicloTipo: 'dia_fijo' | 'regla' =
    (usuario?.ciclo_tipo as 'dia_fijo' | 'regla') || 'regla'
  const initialCicloValor =
    usuario?.ciclo_valor || (initialCicloTipo === 'regla' ? 'primer_dia_habil' : '1')
  const initialCicloDir =
    initialCicloTipo === 'regla'
      ? null
      : ((usuario?.ciclo_ajuste_direccion as 'anterior' | 'posterior' | null) ?? 'anterior')

  const [ciclo, setCiclo] = useState<CicloValue>({
    tipo: initialCicloTipo,
    valor: initialCicloValor,
    direccion: initialCicloDir,
  })

  // Estado de colapso de ciclo (colapsado por defecto para igualar la altura con Moneda de cuenta)
  const [cicloExpanded, setCicloExpanded] = useState(false)
  const [cicloPreview, setCicloPreview] = useState<{
    proxima_fecha_cobro: string
    fue_ajustada: boolean
  } | null>(null)
  const [loadingCicloPreview, setLoadingCicloPreview] = useState(false)

  // ── 3. Prioridades State ────────────────────────────────────────────────
  const initialPrioridades = usuario?.prioridades_consejos || []
  const [prioridades, setPrioridades] = useState<number[]>(initialPrioridades)

  // Estado unificado de guardado
  const [isSaving, setIsSaving] = useState(false)

  // En móvil (< 1024px), colapsar comercios por defecto para no abrumar la pantalla
  const { esEscritorio } = useViewport()
  const [comerciosExpanded, setComerciosExpanded] = useState(() => esEscritorio)

  // Sync state if usuario prop changes
  const [prevUsuario, setPrevUsuario] = useState(usuario)
  if (usuario !== prevUsuario) {
    setPrevUsuario(usuario)
    setMonedaPrincipal((usuario?.moneda_principal as 'ARS' | 'USD') || 'ARS')
    setMonedaSecundariaActiva(!!usuario?.moneda_secundaria_activa)
    setTipoDolar((usuario?.tipo_dolar as 'oficial' | 'mep' | 'blue' | 'tarjeta') || 'oficial')
    const syncTipo: 'dia_fijo' | 'regla' =
      (usuario?.ciclo_tipo as 'dia_fijo' | 'regla') || 'regla'
    setCiclo({
      tipo: syncTipo,
      valor: usuario?.ciclo_valor || (syncTipo === 'regla' ? 'primer_dia_habil' : '1'),
      direccion:
        syncTipo === 'regla'
          ? null
          : ((usuario?.ciclo_ajuste_direccion as 'anterior' | 'posterior' | null) ?? 'anterior'),
    })
    setPrioridades(usuario?.prioridades_consejos || [])
  }

  // Fetch dollar quotes
  useEffect(() => {
    const controller = new AbortController()
    getCotizaciones(controller.signal)
      .then(setCotizaciones)
      .catch(() => setCotizaciones(null))
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingCotizaciones(false)
        }
      })
    return () => controller.abort()
  }, [])

  // Sincronizar preview del próximo cobro para mostrar en la vista colapsada
  useEffect(() => {
    const isValid =
      ciclo.tipo === 'dia_fijo'
        ? !isNaN(parseInt(ciclo.valor, 10)) && parseInt(ciclo.valor, 10) >= 1 && parseInt(ciclo.valor, 10) <= 31
        : Boolean(ciclo.valor)

    if (!isValid) return

    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setLoadingCicloPreview(true)
      try {
        const data = await getPreviewFechaCobro(
          {
            tipo: ciclo.tipo,
            valor: ciclo.valor,
            direccion: ciclo.tipo === 'regla' ? null : ciclo.direccion,
          },
          controller.signal
        )
        setCicloPreview(data)
      } catch (err) {
        if (err instanceof Error && (err.name === 'AbortError' || err.name === 'CanceledError')) {
          return
        }
        setCicloPreview(null)
      } finally {
        if (!controller.signal.aborted) {
          setLoadingCicloPreview(false)
        }
      }
    }, 200)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [ciclo.tipo, ciclo.valor, ciclo.direccion])

  const cicloLabelText = useMemo(() => {
    if (ciclo.tipo === 'regla') {
      return REGLA_MAP[ciclo.valor] || '1° día hábil del mes'
    }
    return `Día ${ciclo.valor} del mes`
  }, [ciclo.tipo, ciclo.valor])

  const fechaCobro = cicloPreview?.proxima_fecha_cobro

  const proximoCobroTextoCorto = useMemo(() => {
    if (!fechaCobro) return 'Calculando...'
    return formatFechaCorta(fechaCobro) || fechaCobro
  }, [fechaCobro])

  const proximoCobroTexto = useMemo(() => {
    if (!fechaCobro) return 'Calculando...'
    try {
      const dt = new Date(fechaCobro + 'T12:00:00')
      const weekday = dt.toLocaleDateString('es-AR', { weekday: 'long' })
      const diaCap = weekday.charAt(0).toUpperCase() + weekday.slice(1)
      return `${diaCap} ${formatFechaCorta(fechaCobro)}`
    } catch {
      return formatFechaCorta(fechaCobro) || fechaCobro
    }
  }, [fechaCobro])

  // Detect dirty state for Moneda
  const isMonedaDirty = useMemo(() => {
    const origPrincipal = (usuario?.moneda_principal as 'ARS' | 'USD') || 'ARS'
    const origSecundaria = !!usuario?.moneda_secundaria_activa
    const origDolar = usuario?.tipo_dolar || 'oficial'

    return (
      monedaPrincipal !== origPrincipal ||
      monedaSecundariaActiva !== origSecundaria ||
      (monedaSecundariaActiva && tipoDolar !== origDolar)
    )
  }, [monedaPrincipal, monedaSecundariaActiva, tipoDolar, usuario])

  // Detect dirty state for Ciclo
  const isCicloDirty = useMemo(() => {
    const origTipo = (usuario?.ciclo_tipo as 'dia_fijo' | 'regla') || 'regla'
    const origValor =
      usuario?.ciclo_valor || (origTipo === 'regla' ? 'primer_dia_habil' : '1')
    const origDir =
      origTipo === 'regla'
        ? null
        : ((usuario?.ciclo_ajuste_direccion as 'anterior' | 'posterior' | null) ?? 'anterior')

    return (
      ciclo.tipo !== origTipo ||
      ciclo.valor !== origValor ||
      ciclo.direccion !== origDir
    )
  }, [ciclo, usuario])

  // Detect dirty state for Prioridades
  const isPrioridadesDirty = useMemo(() => {
    const orig = usuario?.prioridades_consejos || []
    return !mismasPrioridades(prioridades, orig)
  }, [prioridades, usuario])

  const isDirty = isMonedaDirty || isCicloDirty || isPrioridadesDirty

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const formRef = useRef<HTMLFormElement>(null)

  // ── 3. Guardado Unificado (Cero duplicidad de botones) ─────────────────────
  const handleSaveAll = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!isDirty || isSaving) return

    const nuevos: Record<string, string> = {}
    if ((monedaPrincipal === 'USD' || monedaSecundariaActiva) && !tipoDolar) {
      nuevos.tipo_dolar = 'Elegí qué dólar usar de referencia.'
    }

    if (ciclo.tipo === 'dia_fijo') {
      const diaNum = parseInt(ciclo.valor, 10)
      if (isNaN(diaNum) || diaNum < 1 || diaNum > 31) {
        nuevos.ciclo_valor = 'El día de corte tiene que ser del 1 al 31.'
      }
    } else if (ciclo.tipo === 'regla' && !ciclo.valor) {
      nuevos.ciclo_valor = 'Elegí un día hábil.'
    }

    if (Object.keys(nuevos).length > 0) {
      setFieldErrors(nuevos)
      if (nuevos.ciclo_valor) setCicloExpanded(true)
      enfocarPrimerError(formRef.current, Object.keys(nuevos))
      return
    }
    setFieldErrors({})

    setIsSaving(true)
    try {
      let updatedUser = usuario
      if (isMonedaDirty) {
        const u1 = await usuarioService.actualizarMoneda({
          moneda_principal: monedaPrincipal,
          moneda_secundaria_activa: monedaSecundariaActiva,
          tipo_dolar: tipoDolar,
        })
        updatedUser = u1
      }
      if (isCicloDirty) {
        const u2 = await usuarioService.actualizarCicloFinanciero({
          ciclo_tipo: ciclo.tipo,
          ciclo_valor: ciclo.valor,
          ciclo_ajuste_direccion: ciclo.tipo === 'regla' ? null : ciclo.direccion,
        })
        updatedUser = u2
      }
      if (isPrioridadesDirty) {
        const u3 = await usuarioService.actualizarPrioridadesConsejos(prioridades)
        updatedUser = u3
      }
      invalidateDashboardCache()
      if (updatedUser) {
        updateUsuario(updatedUser)
      }
      sileo.success({ title: 'Configuración financiera guardada.' })
    } catch (err: unknown) {
      const campos = erroresPorCampo(err)
      if (Object.keys(campos).length > 0) {
        setFieldErrors(campos)
        if (campos.ciclo_valor || campos.ciclo_tipo) setCicloExpanded(true)
        enfocarPrimerError(formRef.current, Object.keys(campos))
      } else {
        sileo.error({
          title: getErrorMessage(
            err,
            'No se pudo guardar la configuración financiera. Probá de nuevo.'
          ),
        })
      }
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className={localStyles.tabContainer}>
      <form ref={formRef} onSubmit={handleSaveAll} className={localStyles.tabForm}>
        {/* ── SECCIONES PRINCIPALES (2 cols en desktop / 1 col optimizada en mobile) ── */}
        <div className={localStyles.mainGrid}>
          {/* Card 1: Moneda & Mercado Cambiario */}
          <section className={perfilStyles.sectionCard}>
            <div className={perfilStyles.sectionHeader}>
              <div className={perfilStyles.sectionIconWrap} style={{ color: '#2563eb' }}>
                <Coins size={18} />
              </div>
              <div className={perfilStyles.sectionHeaderText}>
                <h3>Moneda de cuenta</h3>
              </div>
            </div>

            <div className={localStyles.formStack}>
              {/* Fila Moneda Principal (Adaptativa y 100% libre de espacio muerto en móvil) */}
              <div className={localStyles.monedaBlock}>
                <span className={localStyles.settingLabel}>Moneda principal</span>
                <div className={localStyles.monedaControlWrap}>
                  <SegmentedControl
                    options={MONEDA_PRINCIPAL_OPTIONS}
                    value={monedaPrincipal}
                    onChange={(val) => setMonedaPrincipal(val as 'ARS' | 'USD')}
                    ariaLabel="Moneda Principal"
                    fullWidth
                    size="lg"
                  />
                </div>
              </div>

              {/* Fila Operar en Dólares (Conciso y sin wrap en mobile) */}
              <div className={localStyles.settingRow}>
                <span className={localStyles.settingLabel}>Operar también en dólares</span>
                <label className={localStyles.switch}>
                  <input
                    type="checkbox"
                    checked={monedaSecundariaActiva}
                    onChange={(e) => {
                      const checked = e.target.checked
                      setMonedaSecundariaActiva(checked)
                      if (checked) {
                        setTipoDolar('oficial')
                      }
                    }}
                    aria-label="Operar también en dólares"
                  />
                  <span className={localStyles.slider} />
                </label>
              </div>

              {/* Grid 2x2 Compacto de Cotizaciones (Cero scroll excesivo en mobile) */}
              {monedaSecundariaActiva && (
                <div className={localStyles.dolarSection}>
                  <div className={localStyles.dolarGrid}>
                    {OPCIONES_TIPO_DOLAR.map((opt) => {
                      const cotiz = cotizaciones?.cotizaciones?.[opt.value]
                      const isSelected = tipoDolar === opt.value

                      return (
                        <button
                          key={opt.value}
                          type="button"
                          className={`${localStyles.dolarCard} ${isSelected ? localStyles.dolarCardActive : ''}`}
                          onClick={() => setTipoDolar(opt.value)}
                          aria-checked={isSelected}
                          role="radio"
                        >
                          <div className={localStyles.dolarCardTop}>
                            <span className={localStyles.dolarName}>{opt.label}</span>
                            <div className={localStyles.radioIndicator}>
                              {isSelected && <Check size={12} />}
                            </div>
                          </div>

                          <div className={localStyles.dolarPricesGroup}>
                            {loadingCotizaciones ? (
                              <Skeleton variant="text" width={56} height={18} />
                            ) : cotiz?.venta ? (
                              <span className={localStyles.dolarPriceVenta}>{formatARS(cotiz.venta)}</span>
                            ) : (
                              <span className={localStyles.dolarPriceCompra}>No disponible</span>
                            )}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                  {fieldErrors.tipo_dolar && (
                    <p
                      id="finanzas-tipo-dolar-error"
                      data-field="tipo_dolar"
                      className={fieldStyles.error}
                    >
                      {fieldErrors.tipo_dolar}
                    </p>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* Card 2: Ciclo de Ingresos y Cobro (Colapsable estilo Comercios Recordados para igualar altura con Moneda) */}
          <section className={perfilStyles.sectionCard}>
            <div
              className={localStyles.cicloHeaderBtn}
              onClick={() => setCicloExpanded((prev) => !prev)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  setCicloExpanded((prev) => !prev)
                }
              }}
              aria-expanded={cicloExpanded}
              aria-label="Alternar visibilidad de ciclo de ingresos y cobro"
            >
              <div className={localStyles.cicloHeaderInner}>
                <div className={perfilStyles.sectionIconWrap} style={{ color: '#10b981' }}>
                  <Calendar size={18} />
                </div>
                <div className={localStyles.cicloHeaderText}>
                  <h3 className={localStyles.cicloTitle} title="Ciclo de ingresos y cobro">
                    <TextoConAyuda
                      texto="Ciclo de ingresos y cobro"
                      ayuda={AYUDAS.ciclo}
                    />
                  </h3>
                </div>
                <CollapseToggle
                  expanded={cicloExpanded}
                  as="div"
                />
              </div>
            </div>

            <div className={localStyles.formStack}>
              {!cicloExpanded ? (
                <>
                  {/* Fila 1: Día o regla de cobro configurada */}
                  <div
                    className={localStyles.cicloSummaryRow}
                    onClick={() => setCicloExpanded(true)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setCicloExpanded(true)
                      }
                    }}
                    aria-label="Modificar día de cobro"
                  >
                    <span className={localStyles.settingLabel}>Día de cobro</span>
                    <span className={localStyles.cicloValuePill}>
                      {cicloLabelText}
                    </span>
                  </div>

                  {/* Fila 2: Próximo reinicio de mes */}
                  <div
                    className={localStyles.cicloSummaryRow}
                    onClick={() => setCicloExpanded(true)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setCicloExpanded(true)
                      }
                    }}
                    aria-label="Ver detalles del próximo reinicio de mes"
                  >
                    <span className={localStyles.settingLabel}>Próximo reinicio</span>
                    <div className={localStyles.cicloDateGroup}>
                      <span className={localStyles.cicloDateText}>
                        {loadingCicloPreview ? (
                          'Calculando...'
                        ) : (
                          <>
                            <span className={localStyles.dateMobile}>{proximoCobroTextoCorto}</span>
                            <span className={localStyles.dateDesktop}>{proximoCobroTexto}</span>
                          </>
                        )}
                      </span>
                      {cicloPreview?.fue_ajustada && (
                        <span
                          className={localStyles.cicloAdjustBadge}
                          title="Ajustado por feriado bancario"
                          aria-label="Ajustado por feriado bancario"
                        >
                          <AlertCircle size={11} />
                          <span className={localStyles.cicloAdjustText}>Ajustado</span>
                        </span>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <div
                  className={localStyles.cicloExpandedContent}
                  data-field="ciclo_valor"
                  aria-invalid={fieldErrors.ciclo_valor ? true : undefined}
                  aria-describedby={
                    fieldErrors.ciclo_valor ? 'finanzas-ciclo-error' : undefined
                  }
                >
                  <CicloFinancieroSelector
                    value={ciclo}
                    onChange={(next) => {
                      setCiclo(next)
                      if (fieldErrors.ciclo_valor || fieldErrors.ciclo_tipo) {
                        setFieldErrors((p) => ({
                          ...p,
                          ciclo_valor: '',
                          ciclo_tipo: '',
                        }))
                      }
                    }}
                    disabled={isSaving}
                  />
                  {(fieldErrors.ciclo_valor || fieldErrors.ciclo_tipo) && (
                    <p id="finanzas-ciclo-error" className={fieldStyles.error}>
                      {fieldErrors.ciclo_valor || fieldErrors.ciclo_tipo}
                    </p>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* ── PRIORIDADES DE CONSEJOS (¿Qué es lo más importante para vos?) ── */}
        <section className={`${perfilStyles.sectionCard} ${localStyles.comerciosSection}`}>
          <div className={perfilStyles.sectionHeader}>
            <div className={perfilStyles.sectionIconWrap} style={{ color: '#2563eb' }}>
              <Target size={18} />
            </div>
            <div className={perfilStyles.sectionHeaderText}>
              <h3 className={localStyles.prioridadesTitle} title="¿Qué es lo más importante para vos?">¿Qué es lo más importante para vos?</h3>
            </div>
          </div>

          <div className={localStyles.formStack}>
            <span className={localStyles.settingLabel}>Elegí hasta 3.</span>
            <div className={localStyles.dolarGrid}>
              {PRIORIDADES.map((p) => {
                const isSelected = prioridades.includes(p.id)
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`${localStyles.dolarCard} ${isSelected ? localStyles.dolarCardActive : ''}`}
                    onClick={() => setPrioridades((prev) => alternarPrioridad(prev, p.id))}
                    aria-checked={isSelected}
                    role="checkbox"
                  >
                    <div className={localStyles.dolarCardTop}>
                      <span className={localStyles.dolarName}>{p.texto}</span>
                      <div className={localStyles.radioIndicator}>
                        {isSelected && <Check size={12} />}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </section>

        {/* ── BARRA UNIFICADA DE GUARDADO (Cero botones duplicados en pantalla) ── */}
        <div className={localStyles.unifiedActionBar}>
          <div className={localStyles.dirtyStatusText}>
            {isDirty ? (
              <>
                <span className={localStyles.dirtyDotAmber} />
                <span>Cambios pendientes</span>
              </>
            ) : (
              <span>Preferencias al día</span>
            )}
          </div>

          <button
            type="submit"
            disabled={isSaving || !isDirty}
            className={`${localStyles.saveButton} ${!isDirty ? localStyles.saveButtonClean : ''}`}
          >
            {isSaving ? (
              <>
                <LunarLoader size={16} />
                <span>Guardando...</span>
              </>
            ) : (
              <>
                <Save size={16} />
                <span>Guardar cambios</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* ── 3. MEMORIA DE COMERCIOS (Sección Secundaria / Abajo en mobile y desktop) ── */}
      <section className={`${perfilStyles.sectionCard} ${localStyles.comerciosSection}`}>
        <div
          className={localStyles.comerciosHeader}
          onClick={() => setComerciosExpanded((prev) => !prev)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              setComerciosExpanded((prev) => !prev)
            }
          }}
          aria-expanded={comerciosExpanded}
          aria-label="Alternar visibilidad de comercios recordados"
        >
          <div className={perfilStyles.sectionHeader}>
            <div className={perfilStyles.sectionIconWrap} style={{ color: '#8b5cf6' }}>
              <Receipt size={18} />
            </div>
            <div className={perfilStyles.sectionHeaderText}>
              <div className={localStyles.comerciosTitleRow}>
                <h3>Comercios recordados</h3>
                <span className={localStyles.comerciosBadge}>
                  {comerciosExpanded ? 'Ocultar' : 'Ver lista'}
                </span>
              </div>
            </div>
            <div className={`${localStyles.chevronIcon} ${comerciosExpanded ? localStyles.chevronExpanded : ''}`}>
              <ChevronDown size={18} />
            </div>
          </div>
        </div>

        {comerciosExpanded && (
          <div className={localStyles.comerciosContent}>
            <ComerciosRecordados />
          </div>
        )}
      </section>
    </div>
  )
}

export default TabFinanzas
