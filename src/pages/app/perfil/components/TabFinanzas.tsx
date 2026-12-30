import React, { useState, useEffect, useMemo, useRef } from 'react'
import { Coins, Receipt, Save, Check, ChevronDown, Target } from '@/components/ui/icons'
import { PRIORIDADES, alternarPrioridad, mismasPrioridades } from '@/utils/prioridades'
import type { Usuario, CotizacionesDolarResponse } from '@/types'
import usuarioService from '@/services/usuario.service'
import { getCotizaciones } from '@/services/onboarding.service'
import { invalidateDashboardCache } from '@/services/dashboard.service'
import { useViewport } from '@/hooks/useViewport'
import { sileo } from 'sileo'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import fieldStyles from '@/components/ui/Field/Field.module.css'
import CobrosCard from '@/components/ciclo/CobrosCard'
import SegmentedControl from '@/components/ui/SegmentedControl'
import ComerciosRecordados from './ComerciosRecordados'
import { Skeleton, Button, Switch } from '@/components/ui'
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

function formatPesos(valor: number | null | undefined): string {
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

  // ── 2. Prioridades State ────────────────────────────────────────────────
  const initialPrioridades = usuario?.prioridades_consejos || []
  const [prioridades, setPrioridades] = useState<number[]>(initialPrioridades)

  // Estado de guardado para moneda y prioridades
  const [isSaving, setIsSaving] = useState(false)

  // En móvil (< 1024px), colapsar comercios por defecto para no abrumar la pantalla
  const { esEscritorio } = useViewport()
  const [comerciosExpanded, setComerciosExpanded] = useState(() => esEscritorio)

  // Sincroniza solo los campos que cambiaron en el servidor para no pisar cambios locales sin guardar (ej. al guardar un cobro)
  const [prevSync, setPrevSync] = useState({
    id: usuario?.id ?? null,
    monedaPrincipal: initialMonedaPrincipal,
    monedaSecundaria: initialMonedaSecundaria,
    tipoDolar: initialTipoDolar,
    prioridades: initialPrioridades,
  })
  const nextId = usuario?.id ?? null
  const nextMonedaPrincipal = (usuario?.moneda_principal as 'ARS' | 'USD') || 'ARS'
  const nextMonedaSecundaria = !!usuario?.moneda_secundaria_activa
  const nextTipoDolar = (usuario?.tipo_dolar as 'oficial' | 'mep' | 'blue' | 'tarjeta') || 'oficial'
  const nextPrioridades = usuario?.prioridades_consejos || []

  if (
    nextId !== prevSync.id ||
    nextMonedaPrincipal !== prevSync.monedaPrincipal ||
    nextMonedaSecundaria !== prevSync.monedaSecundaria ||
    nextTipoDolar !== prevSync.tipoDolar ||
    !mismasPrioridades(nextPrioridades, prevSync.prioridades)
  ) {
    const cambioUsuario = nextId !== prevSync.id
    setPrevSync({
      id: nextId,
      monedaPrincipal: nextMonedaPrincipal,
      monedaSecundaria: nextMonedaSecundaria,
      tipoDolar: nextTipoDolar,
      prioridades: nextPrioridades,
    })
    if (cambioUsuario || nextMonedaPrincipal !== prevSync.monedaPrincipal) {
      setMonedaPrincipal(nextMonedaPrincipal)
    }
    if (cambioUsuario || nextMonedaSecundaria !== prevSync.monedaSecundaria) {
      setMonedaSecundariaActiva(nextMonedaSecundaria)
    }
    if (cambioUsuario || nextTipoDolar !== prevSync.tipoDolar) {
      setTipoDolar(nextTipoDolar)
    }
    if (cambioUsuario || !mismasPrioridades(nextPrioridades, prevSync.prioridades)) {
      setPrioridades(nextPrioridades)
    }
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

  // Detect dirty state for Prioridades
  const isPrioridadesDirty = useMemo(() => {
    const orig = usuario?.prioridades_consejos || []
    return !mismasPrioridades(prioridades, orig)
  }, [prioridades, usuario])

  const isDirty = isMonedaDirty || isPrioridadesDirty

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const formRef = useRef<HTMLFormElement>(null)

  const handleSaveAll = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!isDirty || isSaving) return

    const nuevos: Record<string, string> = {}
    if ((monedaPrincipal === 'USD' || monedaSecundariaActiva) && !tipoDolar) {
      nuevos.tipo_dolar = 'Elegí qué dólar usar de referencia.'
    }

    if (Object.keys(nuevos).length > 0) {
      setFieldErrors(nuevos)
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
        enfocarPrimerError(formRef.current, Object.keys(campos))
      } else {
        sileo.error({
          title: getErrorMessage(
            err,
            'No se pudo guardar la configuración financiera. Probá de nuevo.',
          ),
        })
      }
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className={localStyles.tabContainer}>
      <form ref={formRef} onSubmit={handleSaveAll} noValidate className={localStyles.tabForm}>
        {/* ── SECCIONES PRINCIPALES (2 cols en desktop / 1 col optimizada en mobile) ── */}
        <div className={localStyles.mainGrid}>
          {/* Card 1: Moneda & Mercado Cambiario */}
          <section className={perfilStyles.sectionCard}>
            <div className={perfilStyles.sectionHeader}>
              <div className={perfilStyles.sectionIconWrap} style={{ color: 'var(--info)' }}>
                <Coins size={18} />
              </div>
              <div className={perfilStyles.sectionHeaderText}>
                <h3>Moneda de cuenta</h3>
              </div>
            </div>

            <div className={localStyles.formStack}>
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

              <div className={localStyles.settingRow}>
                <span className={localStyles.settingLabel}>Operar también en dólares</span>
                <Switch
                  checked={monedaSecundariaActiva}
                  onChange={(checked) => {
                    setMonedaSecundariaActiva(checked)
                    if (checked) {
                      setTipoDolar('oficial')
                    }
                  }}
                  aria-label="Operar también en dólares"
                />
              </div>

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
                              <span className={localStyles.dolarPriceVenta}>{formatPesos(cotiz.venta)}</span>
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

          {/* Card 2: Cómo cobrás (guarda en el momento sin pasar por la barra inferior) */}
          <CobrosCard
            usuario={usuario}
            updateUsuario={updateUsuario}
          />
        </div>

        {/* ── PRIORIDADES DE CONSEJOS (¿Qué es lo más importante para vos?) ── */}
        <section className={`${perfilStyles.sectionCard} ${localStyles.comerciosSection}`}>
          <div className={perfilStyles.sectionHeader}>
            <div className={perfilStyles.sectionIconWrap} style={{ color: 'var(--info)' }}>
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

        {/* ── BARRA UNIFICADA DE GUARDADO (moneda y prioridades) ── */}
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

          <Button
            type="submit"
            variant={isDirty ? 'primary' : 'secondary'}
            size="sm"
            shape="pill"
            disabled={!isDirty}
            loading={isSaving}
            leftIcon={<Save size={15} />}
          >
            Guardar cambios
          </Button>
        </div>
      </form>

      {/* ── 3. MEMORIA DE COMERCIOS (Sección Secundaria / Abajo en mobile y desktop) ── */}
      <section className={`${perfilStyles.sectionCard} ${localStyles.comerciosSection}`}>
        <button
          type="button"
          className={localStyles.comerciosHeader}
          onClick={() => setComerciosExpanded((prev) => !prev)}
          aria-expanded={comerciosExpanded}
          aria-label="Alternar visibilidad de comercios recordados"
        >
          <div className={perfilStyles.sectionHeader}>
            <div className={perfilStyles.sectionIconWrap} style={{ color: 'var(--purple)' }}>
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
        </button>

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
