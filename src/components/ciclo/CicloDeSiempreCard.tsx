import React, { useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, Calendar, Save } from '@/components/ui/icons'
import type { Usuario } from '@/types'
import usuarioService from '@/services/usuario.service'
import { getPreviewFechaCobro } from '@/services/onboarding.service'
import { invalidateDashboardCache } from '@/services/dashboard.service'
import { useViewport } from '@/hooks/useViewport'
import { sileo } from 'sileo'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import { Button, CollapseToggle, Collapsible, TextoConAyuda } from '@/components/ui'
import fieldStyles from '@/components/ui/Field/Field.module.css'
import { CicloFinancieroSelector, type CicloValue } from '@/components/ciclo/CicloFinancieroSelector'
import { REGLA_MAP } from '@/lib/utils/ciclo'
import { formatFechaCorta } from '@/utils/format'
import { AYUDAS } from '@/data/ayudas'
import perfilStyles from '@/pages/app/perfil/PerfilPage.module.css'
import localStyles from '@/pages/app/perfil/components/TabFinanzas.module.css'
import { crearGuardaUnica } from './cobrosForma'

export interface CicloDeSiempreCardProps {
  usuario: Usuario | null
  updateUsuario: (u: Usuario) => void
}

// Tarjeta original de configuración de día de corte para respaldo si el servidor responde 404 en /cobros.
export const CicloDeSiempreCard: React.FC<CicloDeSiempreCardProps> = ({
  usuario,
  updateUsuario,
}) => {
  const initialTipo: 'dia_fijo' | 'regla' =
    (usuario?.ciclo_tipo as 'dia_fijo' | 'regla') || 'regla'
  const initialValor =
    usuario?.ciclo_valor || (initialTipo === 'regla' ? 'primer_dia_habil' : '1')
  const initialDir =
    initialTipo === 'regla'
      ? null
      : ((usuario?.ciclo_ajuste_direccion as 'anterior' | 'posterior' | null) ?? 'anterior')

  const [ciclo, setCiclo] = useState<CicloValue>({
    tipo: initialTipo,
    valor: initialValor,
    direccion: initialDir,
  })
  const [expanded, setExpanded] = useState(false)
  const [preview, setPreview] = useState<{
    proxima_fecha_cobro: string
    fue_ajustada: boolean
  } | null>(null)
  const [loadingPreview, setLoadingPreview] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const formRef = useRef<HTMLDivElement>(null)
  const guardaRef = useRef(crearGuardaUnica())
  const { esCelular } = useViewport()

  const [prevCicloKey, setPrevCicloKey] = useState(
    `${usuario?.ciclo_tipo ?? ''}|${usuario?.ciclo_valor ?? ''}|${usuario?.ciclo_ajuste_direccion ?? ''}`,
  )
  const currentCicloKey = `${usuario?.ciclo_tipo ?? ''}|${usuario?.ciclo_valor ?? ''}|${usuario?.ciclo_ajuste_direccion ?? ''}`
  if (currentCicloKey !== prevCicloKey) {
    setPrevCicloKey(currentCicloKey)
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
  }

  useEffect(() => {
    const isValid =
      ciclo.tipo === 'dia_fijo'
        ? !Number.isNaN(Number.parseInt(ciclo.valor, 10)) &&
          Number.parseInt(ciclo.valor, 10) >= 1 &&
          Number.parseInt(ciclo.valor, 10) <= 31
        : Boolean(ciclo.valor)

    if (!isValid) return

    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setLoadingPreview(true)
      try {
        const data = await getPreviewFechaCobro(
          {
            tipo: ciclo.tipo,
            valor: ciclo.valor,
            direccion: ciclo.tipo === 'regla' ? null : ciclo.direccion,
          },
          controller.signal,
        )
        setPreview(data)
      } catch (err) {
        if (err instanceof Error && (err.name === 'AbortError' || err.name === 'CanceledError')) {
          return
        }
        setPreview(null)
      } finally {
        if (!controller.signal.aborted) {
          setLoadingPreview(false)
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

  const fechaCobro = preview?.proxima_fecha_cobro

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

  const isDirty = useMemo(() => {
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

  const handleSave = async () => {
    if (!isDirty || isSaving) return

    const nuevos: Record<string, string> = {}
    if (ciclo.tipo === 'dia_fijo') {
      const diaNum = Number.parseInt(ciclo.valor, 10)
      if (Number.isNaN(diaNum) || diaNum < 1 || diaNum > 31) {
        nuevos.ciclo_valor = 'El día tiene que ser del 1 al 31.'
      }
    } else if (ciclo.tipo === 'regla' && !ciclo.valor) {
      nuevos.ciclo_valor = 'Elegí un día hábil.'
    }

    if (Object.keys(nuevos).length > 0) {
      setFieldErrors(nuevos)
      setExpanded(true)
      enfocarPrimerError(formRef.current, Object.keys(nuevos))
      return
    }
    setFieldErrors({})

    await guardaRef.current.correr(async () => {
      setIsSaving(true)
      try {
        const updated = await usuarioService.actualizarCicloFinanciero({
          ciclo_tipo: ciclo.tipo,
          ciclo_valor: ciclo.valor,
          ciclo_ajuste_direccion: ciclo.tipo === 'regla' ? null : ciclo.direccion,
        })
        invalidateDashboardCache()
        updateUsuario(updated)
        setExpanded(false)
        sileo.success({ title: 'Inicio de tu mes actualizado.' })
      } catch (err: unknown) {
        const campos = erroresPorCampo(err)
        if (Object.keys(campos).length > 0) {
          setFieldErrors(campos)
          setExpanded(true)
          enfocarPrimerError(formRef.current, Object.keys(campos))
        } else {
          sileo.error({
            title: getErrorMessage(
              err,
              'No se pudo cambiar el inicio de tu mes. Probá de nuevo.',
            ),
          })
        }
      } finally {
        setIsSaving(false)
      }
    })
  }

  return (
    <section className={perfilStyles.sectionCard}>
      <div
        className={localStyles.cicloHeaderBtn}
        onClick={() => setExpanded((prev) => !prev)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          const target = e.target as HTMLElement
          const closestInteractive = target.closest('button, a, input, select, textarea, [role="button"]')
          if (closestInteractive && closestInteractive !== e.currentTarget) return
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            setExpanded((prev) => !prev)
          }
        }}
        aria-expanded={expanded}
        aria-label="Alternar visibilidad de cómo cobrás"
      >
        <div className={localStyles.cicloHeaderInner}>
          <div className={perfilStyles.sectionIconWrap} style={{ color: 'var(--success)' }}>
            <Calendar size={18} />
          </div>
          <div className={localStyles.cicloHeaderText}>
            <h3 className={localStyles.cicloTitle} title="Cómo cobrás">
              <TextoConAyuda texto="Cómo cobrás" ayuda={AYUDAS.ciclo} />
            </h3>
          </div>
          <CollapseToggle expanded={expanded} as="div" />
        </div>
      </div>

      <div className={localStyles.formStack}>
        {!expanded && (
          <>
            <button
              type="button"
              className={localStyles.cicloSummaryRow}
              onClick={() => setExpanded(true)}
              aria-label="Modificar día de cobro"
            >
              <span className={localStyles.settingLabel}>Día de cobro</span>
              <span className={localStyles.cicloValuePill}>{cicloLabelText}</span>
            </button>

            <button
              type="button"
              className={localStyles.cicloSummaryRow}
              onClick={() => setExpanded(true)}
              aria-label="Ver detalles del próximo reinicio de mes"
            >
              <span className={localStyles.settingLabel}>Próximo reinicio</span>
              <div className={localStyles.cicloDateGroup}>
                <span className={localStyles.cicloDateText}>
                  {loadingPreview
                    ? 'Calculando...'
                    : esCelular
                      ? proximoCobroTextoCorto
                      : proximoCobroTexto}
                </span>
                {preview?.fue_ajustada && (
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
            </button>
          </>
        )}

        <Collapsible open={expanded}>
          <div ref={formRef} className={localStyles.cicloExpandedContent}>
            <div
              data-field="ciclo_valor"
              aria-invalid={fieldErrors.ciclo_valor ? true : undefined}
              aria-describedby={fieldErrors.ciclo_valor ? 'finanzas-ciclo-error' : undefined}
            >
              <CicloFinancieroSelector
                value={ciclo}
                onChange={(next) => {
                  setCiclo(next)
                  if (fieldErrors.ciclo_valor || fieldErrors.ciclo_tipo) {
                    setFieldErrors({})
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

            {isDirty && (
              <div className={localStyles.unifiedActionBar}>
                <span className={localStyles.dirtyStatusText}>
                  <span className={localStyles.dirtyDotAmber} />
                  <span>Cambios pendientes</span>
                </span>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  shape="pill"
                  loading={isSaving}
                  leftIcon={<Save size={15} />}
                  onClick={() => void handleSave()}
                >
                  Guardar
                </Button>
              </div>
            )}
          </div>
        </Collapsible>
      </div>
    </section>
  )
}

export default CicloDeSiempreCard
