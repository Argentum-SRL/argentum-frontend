import { useRef, useState } from 'react'
import { esPunteroFino } from '@/utils/foco'
import { guardarDatosPersonales } from '@/services/onboarding.service'
import { sileo } from 'sileo'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import { validarFechaNacimiento } from '@/utils/fechaNacimiento'
import styles from './StepDatosPersonales.module.css'
import { DateInput, SelectInput, Field, Button, type SelectOption } from '@/components/ui'

const OPCIONES_SEXO: SelectOption[] = [
  { value: '', label: 'Seleccionar' },
  { value: 'masculino', label: 'Masculino' },
  { value: 'femenino', label: 'Femenino' },
  { value: 'no_binario', label: 'No binario' },
  { value: 'prefiero_no_decir', label: 'Prefiero no decirlo' },
]

interface Props {
  datosIniciales: { 
    nombre: string | null; 
    apellido: string | null;
    fecha_nacimiento?: string | null;
    sexo?: string | null;
  }
  onNext: (siguientePaso: string | null) => void
}

export default function StepDatosPersonales({ datosIniciales, onNext }: Props) {
  const [nombre, setNombre] = useState(datosIniciales.nombre ?? '')
  const [apellido, setApellido] = useState(datosIniciales.apellido ?? '')
  const [fechaNacimiento, setFechaNacimiento] = useState(datosIniciales.fecha_nacimiento ?? '')
  const [fechaTexto, setFechaTexto] = useState(datosIniciales.fecha_nacimiento ?? '')
  const [sexo, setSexo] = useState(datosIniciales.sexo ?? '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [touched, setTouched] = useState<{ nombre?: boolean; apellido?: boolean }>({})
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({})
  const formRef = useRef<HTMLFormElement>(null)

  const nombreError =
    serverErrors.nombre ||
    ((submitted || touched.nombre) && !nombre.trim() ? 'El nombre es obligatorio.' : null)
  const apellidoError =
    serverErrors.apellido ||
    ((submitted || touched.apellido) && !apellido.trim() ? 'El apellido es obligatorio.' : null)

  const fechaNacimientoError =
    serverErrors.fecha_nacimiento ||
    (submitted ? validarFechaNacimiento(fechaTexto || fechaNacimiento) : null)

  const sexoError = serverErrors.sexo || (submitted && !sexo ? 'Elegí una opción.' : null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (loading) return
    setSubmitted(true)
    setServerErrors({})

    const errorFecha = validarFechaNacimiento(fechaTexto || fechaNacimiento)
    if (!nombre.trim() || !apellido.trim() || !fechaNacimiento || !sexo || errorFecha !== null) {
      const invalidos = [
        !nombre.trim() ? 'nombre' : '',
        !apellido.trim() ? 'apellido' : '',
        !fechaNacimiento || errorFecha !== null ? 'fecha_nacimiento' : '',
        !sexo ? 'sexo' : '',
      ].filter(Boolean)
      enfocarPrimerError(formRef.current, invalidos)
      return
    }

    setLoading(true)
    setError(null)
    try {
      const res = await guardarDatosPersonales({ 
        nombre: nombre.trim(), 
        apellido: apellido.trim(),
        fecha_nacimiento: fechaNacimiento,
        sexo: sexo
      })
      onNext(res.siguiente_paso)
    } catch (err: unknown) {
      const campos = erroresPorCampo(err)
      if (Object.keys(campos).length > 0) {
        setServerErrors(campos)
        enfocarPrimerError(formRef.current, Object.keys(campos))
        return
      }
      const msg = getErrorMessage(
        err,
        'No se pudieron guardar tus datos. Probá de nuevo.'
      )
      setError(msg)
      sileo.error({ title: msg })
    } finally {
      setLoading(false)
    }
  }

  const maxBirthDate = (() => {
    const d = new Date()
    d.setFullYear(d.getFullYear() - 18)
    return d.toISOString().split('T')[0]
  })()

  const minBirthDate = (() => {
    const d = new Date()
    d.setFullYear(d.getFullYear() - 120)
    return d.toISOString().split('T')[0]
  })()

  return (
    <div>
      <h2 className={styles.title}>Contanos quién sos</h2>
      <p className={styles.subtitle}>Necesitamos tus datos para personalizar tu experiencia.</p>

      <form ref={formRef} onSubmit={handleSubmit} noValidate>
        <Field
          id="nombre"
          name="nombre"
          label="Nombre"
          value={nombre}
          onChange={(val) => {
            setNombre(val)
            if (serverErrors.nombre) setServerErrors((prev) => ({ ...prev, nombre: '' }))
          }}
          onBlur={() => setTouched((prev) => ({ ...prev, nombre: true }))}
          error={nombreError}
          placeholder="¿Cómo te llamás?"
          autoFocus={esPunteroFino()}
          autoComplete="given-name"
          autoCapitalize="words"
          enterKeyHint="next"
          maxLength={100}
        />

        <Field
          id="apellido"
          name="apellido"
          label="Apellido"
          value={apellido}
          onChange={(val) => {
            setApellido(val)
            if (serverErrors.apellido) setServerErrors((prev) => ({ ...prev, apellido: '' }))
          }}
          onBlur={() => setTouched((prev) => ({ ...prev, apellido: true }))}
          error={apellidoError}
          autoComplete="family-name"
          autoCapitalize="words"
          enterKeyHint="next"
          maxLength={100}
        />

        <div className={styles.field}>
          <DateInput
            id="fecha_nacimiento"
            label="Fecha de nacimiento"
            value={fechaNacimiento}
            min={minBirthDate}
            max={maxBirthDate}
            pedirAnio
            onChange={(val) => {
              setFechaNacimiento(val)
              if (serverErrors.fecha_nacimiento) {
                setServerErrors((prev) => ({ ...prev, fecha_nacimiento: '' }))
              }
            }}
            onTextChange={(txt) => setFechaTexto(txt)}
            error={fechaNacimientoError || undefined}
          />
        </div>

        <div className={styles.field}>
          <SelectInput
            id="sexo"
            label="Sexo"
            value={sexo}
            onChange={(val) => {
              setSexo(val)
              if (serverErrors.sexo) setServerErrors((prev) => ({ ...prev, sexo: '' }))
            }}
            error={sexoError || undefined}
            options={OPCIONES_SEXO}
          />
        </div>

        {error && <p className={styles.error}>{error}</p>}

        <Button
          type="submit"
          size="lg"
          loading={loading}
          fullWidth
        >
          Continuar
        </Button>
      </form>
    </div>
  )
}
