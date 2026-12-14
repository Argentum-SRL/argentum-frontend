import { useEffect, useMemo, useRef, useState } from 'react'
import { getCotizaciones, guardarMoneda } from '@/services/onboarding.service'
import type { CotizacionesDolarResponse } from '@/types'
import { sileo } from 'sileo'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import { Button, Skeleton, Switch } from '@/components/ui'
import styles from './StepMoneda.module.css'

interface Props {
  datosIniciales: {
    moneda_principal: string | null
    moneda_secundaria_activa?: boolean | null
    tipo_dolar?: string | null
  }
  onNext: (siguientePaso: string | null) => void
}

const DOLARES = [
  { id: 'oficial', label: 'Oficial' },
  { id: 'blue',    label: 'Blue' },
  { id: 'tarjeta', label: 'Tarjeta' },
  { id: 'mep',     label: 'MEP' },
] as const

function formatARS(valor: number | null | undefined): string {
  if (valor == null) return '-'
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(valor)
}

export default function StepMoneda({ datosIniciales, onNext }: Props) {
  const [moneda, setMoneda] = useState(datosIniciales.moneda_principal ?? 'ARS')
  const [secundaria, setSecundaria] = useState(Boolean(datosIniciales.moneda_secundaria_activa))
  const [tipoDolar, setTipoDolar] = useState<'oficial' | 'blue' | 'tarjeta' | 'mep'>(
    (datosIniciales.tipo_dolar as 'oficial' | 'blue' | 'tarjeta' | 'mep') || 'blue'
  )
  const [cotizaciones, setCotizaciones] = useState<CotizacionesDolarResponse | null>(null)
  const [cargando, setCargando] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const formRef = useRef<HTMLFormElement>(null)
  const [guardadoExitoso, setGuardadoExitoso] = useState(false)
  const [siguientePasoGuardado, setSiguientePasoGuardado] = useState<string | null>(null)

  useEffect(() => {
    getCotizaciones()
      .then(setCotizaciones)
      .catch(() => setCotizaciones(null))
      .finally(() => setCargando(false))
  }, [])

  const necesitaDolar = useMemo(() => moneda === 'USD' || secundaria, [moneda, secundaria])

  async function finalizar(paso: string | null) {
    onNext(paso)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (loading) return
    setError(null)
    setFieldErrors({})

    if (necesitaDolar && !tipoDolar) {
      setFieldErrors({
        tipo_dolar: 'Debés seleccionar una cotización de referencia para el dólar.',
      })
      enfocarPrimerError(formRef.current, ['tipo_dolar', 'moneda_principal'])
      return
    }

    setLoading(true)
    try {
      let paso = siguientePasoGuardado
      if (!guardadoExitoso) {
        const res = await guardarMoneda({
          moneda_principal: moneda,
          moneda_secundaria_activa: secundaria,
          tipo_dolar: necesitaDolar ? tipoDolar : null,
        })
        paso = res.siguiente_paso
        setSiguientePasoGuardado(paso)
        setGuardadoExitoso(true)
      }

      await finalizar(paso)
    } catch (err: unknown) {
      const campos = erroresPorCampo(err)
      if (Object.keys(campos).length > 0) {
        setFieldErrors(campos)
        enfocarPrimerError(formRef.current, Object.keys(campos))
      } else {
        const defaultMsg = guardadoExitoso
          ? 'No se pudo terminar de configurar tu cuenta. Probá de nuevo.'
          : 'No se pudo guardar tu moneda. Probá de nuevo.'
        const msg = getErrorMessage(err, defaultMsg)
        setError(msg)
        sileo.error({ title: msg })
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h2 className={styles.title}>Moneda y cotización</h2>
      <p className={styles.subtitle}>¿En qué moneda querés ver tus totales?</p>

      <form ref={formRef} onSubmit={handleSubmit} noValidate>
        <div className={styles.field}>
          <span id="step-moneda-principal-label" className={styles.label}>
            Seleccioná tu moneda principal
          </span>
          <div
            className={styles.currencyCards}
            role="group"
            aria-labelledby="step-moneda-principal-label"
          >
            {(['ARS', 'USD'] as const).map((m) => (
              <button
                key={m}
                type="button"
                data-field="moneda_principal"
                aria-invalid={fieldErrors.moneda_principal ? true : undefined}
                aria-describedby={
                  fieldErrors.moneda_principal ? 'moneda-principal-error' : undefined
                }
                onClick={() => {
                  setMoneda(m)
                  if (fieldErrors.moneda_principal) {
                    setFieldErrors((prev) => ({ ...prev, moneda_principal: '' }))
                  }
                }}
                className={[styles.currencyCard, moneda === m ? styles.currencyCardActive : ''].filter(Boolean).join(' ')}
              >
                <span className={styles.currencyCode}>{m === 'ARS' ? 'Pesos' : 'Dólares'}</span>
                <span className={styles.currencyName}>{m === 'ARS' ? 'Moneda local ($)' : 'Moneda extranjera (US$)'}</span>
              </button>
            ))}
          </div>
          {fieldErrors.moneda_principal && (
            <p id="moneda-principal-error" className={styles.error}>
              {fieldErrors.moneda_principal}
            </p>
          )}
        </div>

        <div className={styles.field}>
          <div className={styles.toggleRow}>
            <Switch
              id="step-moneda-secundaria"
              checked={secundaria}
              onChange={setSecundaria}
              aria-labelledby="step-moneda-secundaria-label"
            />
            <label
              id="step-moneda-secundaria-label"
              htmlFor="step-moneda-secundaria"
              className={styles.toggleText}
            >
              Mostrar moneda secundaria
            </label>
          </div>
        </div>

        {necesitaDolar && (
          <div className={styles.field}>
            <span id="step-tipo-cambio-label" className={styles.label}>
              Tipo de cambio de referencia
            </span>

            {cargando ? (
              <div className={styles.cotizacionGrid} aria-hidden="true">
                {[1, 2, 3].map(i => (
                  <div key={i} className={styles.cotizacionCard} style={{ pointerEvents: 'none', minHeight: '80px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <Skeleton variant="text" width="50%" height={12} />
                    <Skeleton variant="text" width="75%" height={18} />
                    <Skeleton variant="text" width="90%" height={10} />
                  </div>
                ))}
              </div>
            ) : cotizaciones ? (
              <div
                className={styles.cotizacionGrid}
                role="group"
                aria-labelledby="step-tipo-cambio-label"
              >
                {DOLARES.map((d) => {
                  const c = cotizaciones.cotizaciones[d.id]
                  const active = tipoDolar === d.id
                  return (
                    <button
                      key={d.id}
                      type="button"
                      data-field="tipo_dolar"
                      aria-invalid={fieldErrors.tipo_dolar ? true : undefined}
                      aria-describedby={
                        fieldErrors.tipo_dolar ? 'tipo-dolar-error' : undefined
                      }
                      onClick={() => {
                        setTipoDolar(d.id)
                        if (fieldErrors.tipo_dolar) {
                          setFieldErrors((prev) => ({ ...prev, tipo_dolar: '' }))
                        }
                      }}
                      className={[styles.cotizacionCard, active ? styles.cotizacionCardActive : ''].filter(Boolean).join(' ')}
                    >
                      <span className={styles.cotizacionNombre}>{d.label}</span>
                      <span className={styles.cotizacionValor}>{formatARS(c?.promedio)}</span>
                      <span className={styles.cotizacionDetalle}>
                        C: {formatARS(c?.compra)} · V: {formatARS(c?.venta)}
                      </span>
                    </button>
                  )
                })}
              </div>
            ) : null}
            {fieldErrors.tipo_dolar && (
              <p id="tipo-dolar-error" className={styles.error}>
                {fieldErrors.tipo_dolar}
              </p>
            )}
          </div>
        )}

        {error && <p className={styles.error}>{error}</p>}

        <Button
          type="submit"
          size="lg"
          loading={loading}
          fullWidth
        >
          {loading
            ? (guardadoExitoso ? 'Finalizando...' : 'Guardando...')
            : (guardadoExitoso ? 'Reintentar' : 'Continuar')}
        </Button>
      </form>
    </div>
  )
}
