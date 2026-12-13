import React, { useRef, useState } from 'react'
import { guardarCicloFinanciero } from '@/services/onboarding.service'
import { invalidateDashboardCache } from '@/services/dashboard.service'
import { Button } from '@/components/ui'
import { sileo } from 'sileo'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import { CicloFinancieroSelector, type CicloValue } from '@/components/ciclo/CicloFinancieroSelector'
import styles from './StepCicloFinanciero.module.css'

interface Props {
  datosIniciales: {
    ciclo_tipo: string | null
    ciclo_valor: string | null
    ciclo_ajuste_direccion?: string | null
  }
  onNext: (siguientePaso: string | null) => void
}

export default function StepCicloFinanciero({ datosIniciales, onNext }: Props) {
  const initialTipo = (datosIniciales.ciclo_tipo as 'dia_fijo' | 'regla') || 'dia_fijo'
  const initialValor = datosIniciales.ciclo_valor || (initialTipo === 'dia_fijo' ? '1' : 'dia_habil_4')
  const initialDir = initialTipo === 'regla'
    ? null
    : ((datosIniciales.ciclo_ajuste_direccion as 'anterior' | 'posterior' | null) ?? 'anterior')

  const [ciclo, setCiclo] = useState<CicloValue>({
    tipo: initialTipo,
    valor: initialValor,
    direccion: initialDir,
  })

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const formRef = useRef<HTMLFormElement>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (loading) return
    setError(null)
    setFieldErrors({})

    if (ciclo.tipo === 'dia_fijo') {
      const diaNum = parseInt(ciclo.valor, 10)
      if (isNaN(diaNum) || diaNum < 1 || diaNum > 31) {
        setFieldErrors({
          ciclo_valor: 'El día de corte debe ser un número entero entre 1 y 31.',
        })
        enfocarPrimerError(formRef.current, ['ciclo_valor', 'ciclo-campo'])
        return
      }
    } else if (ciclo.tipo === 'regla') {
      if (!ciclo.valor) {
        setFieldErrors({ ciclo_valor: 'Seleccioná un día hábil válido.' })
        enfocarPrimerError(formRef.current, ['ciclo_valor', 'ciclo-campo'])
        return
      }
    }

    setLoading(true)
    try {
      const res = await guardarCicloFinanciero({
        ciclo_tipo: ciclo.tipo,
        ciclo_valor: ciclo.valor,
        ciclo_ajuste_direccion: ciclo.tipo === 'regla' ? null : ciclo.direccion,
      })
      invalidateDashboardCache()
      onNext(res.siguiente_paso)
    } catch (err: unknown) {
      const campos = erroresPorCampo(err)
      if (Object.keys(campos).length > 0) {
        setFieldErrors(campos)
        enfocarPrimerError(formRef.current, [...Object.keys(campos), 'ciclo-campo'])
      } else {
        const msg = getErrorMessage(
          err,
          'No se pudieron guardar tus preferencias. Probá de nuevo.'
        )
        setError(msg)
        sileo.error({ title: msg })
      }
    } finally {
      setLoading(false)
    }
  }

  const cicloError = fieldErrors.ciclo_valor || fieldErrors.ciclo_tipo || null

  return (
    <div>
      <h2 className={styles.title}>Tu ciclo financiero</h2>
      <p className={styles.subtitle}>¿Cuándo empezás a contar tus gastos del mes?</p>

      <form ref={formRef} onSubmit={handleSubmit} noValidate>
        <div
          id="ciclo-campo"
          data-field="ciclo_valor"
          aria-invalid={cicloError ? true : undefined}
          aria-describedby={cicloError ? 'ciclo-campo-error' : undefined}
        >
          <CicloFinancieroSelector
            value={ciclo}
            onChange={(next) => {
              setCiclo(next)
              if (cicloError) setFieldErrors({})
            }}
            disabled={loading}
          />
          {cicloError && (
            <p
              id="ciclo-campo-error"
              className={`${styles.error} ${styles.fieldError}`}
            >
              {cicloError}
            </p>
          )}
        </div>

        {error && (
          <p className={`${styles.error} ${styles.formError}`}>
            {error}
          </p>
        )}

        <div className={styles.submitWrap}>
          <Button
            type="submit"
            loading={loading}
            fullWidth
          >
            Continuar
          </Button>
        </div>
      </form>
    </div>
  )
}
