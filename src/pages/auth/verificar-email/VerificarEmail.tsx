import { type FormEvent, useState, useEffect, useRef } from 'react'
import { esPunteroFino } from '@/utils/foco'
import { useNavigate, useLocation } from 'react-router-dom'
import { ArrowLeft, AlertCircle } from '@/components/ui/icons'
import AuthLayout from '@/components/auth/AuthLayout/AuthLayout'
import { Field, Button, ButtonLink } from '@/components/ui'
import { verificarCodigoEmail, enviarCodigoEmail } from '@/services/auth.service'
import { manejarRespuestaAuth } from '@/utils/authRedirect'
import { useAuth } from '@/hooks/useAuth'
import { useViewport } from '@/hooks/useViewport'
import { sileo } from 'sileo'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import styles from './VerificarEmail.module.css'
import { useTituloPagina } from '@/hooks/useTituloPagina'

const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export default function VerificarEmail() {
  useTituloPagina('Verificar email')
  const { esCelular } = useViewport()
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  
  // Prioridad: 1. URL Params (?email=...), 2. Location State (registro previo)
  const queryParams = new URLSearchParams(location.search)
  const emailFromUrl = queryParams.get('email')
  const verificadoFromUrl = queryParams.get('verificado') === 'true'
  const errorFromUrl = queryParams.get('error')
  const state = location.state as { email?: string; from?: string } | null
  const emailFromState = state?.email ?? ''
  const fromPath = state?.from
  
  const initialEmail = emailFromUrl || emailFromState
  const [email, setEmail] = useState(initialEmail)
  const [modoIngresoEmail, setModoIngresoEmail] = useState(!initialEmail)
  const [yaVerificado] = useState(verificadoFromUrl)

  const [codigo, setCodigo] = useState('')
  const [loading, setLoading] = useState(false)
  const [reenvioLoading, setReenvioLoading] = useState(false)
  const [apiError, setApiError] = useState<string | null>(errorFromUrl || null)
  const [otpShake, setOtpShake] = useState(false)
  const [emailInputError, setEmailInputError] = useState<string | null>(null)
  const [codigoTouched, setCodigoTouched] = useState(false)
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({})
  const [countdown, setCountdown] = useState(initialEmail ? 60 : 0)
  const inputRef = useRef<HTMLInputElement>(null)
  const formRef = useRef<HTMLFormElement>(null)

  const validarEmail = (val: string): string | null => {
    const cleanEmail = val.trim().toLowerCase()
    if (!cleanEmail) return 'Ingresá tu correo electrónico.'
    if (!EMAIL_REGEX.test(cleanEmail)) return 'Ingresá un correo electrónico válido.'
    return null
  }

  const codigoClientError =
    codigoTouched && codigo.length !== 6 ? 'Ingresá el código de 6 dígitos.' : null
  const codigoErrorVisible = serverErrors.codigo || codigoClientError || apiError

  useEffect(() => {
    if (!yaVerificado && !modoIngresoEmail && esPunteroFino()) {
      inputRef.current?.focus()
    }
  }, [yaVerificado, modoIngresoEmail])

  useEffect(() => {
    if (countdown <= 0 || yaVerificado) return
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [countdown, yaVerificado])

  async function handlePedirCodigo(e: FormEvent) {
    e.preventDefault()
    if (reenvioLoading) return
    setServerErrors({})
    const cleanEmail = email.trim().toLowerCase()
    const eError = validarEmail(cleanEmail)
    if (eError) {
      setEmailInputError(eError)
      enfocarPrimerError(formRef.current, ['email'])
      return
    }
    setEmailInputError(null)
    setReenvioLoading(true)
    setApiError(null)
    try {
      await enviarCodigoEmail(cleanEmail)
      setEmail(cleanEmail)
      setModoIngresoEmail(false)
      setCodigoTouched(false)
      setCountdown(60)
      setCodigo('')
      sileo.success({ title: 'Si tu email tiene cuenta, te va a llegar un código nuevo.' })
    } catch (err: unknown) {
      const porCampo = erroresPorCampo(err)
      if (Object.keys(porCampo).length > 0) {
        setServerErrors(porCampo)
        if (porCampo.email) setEmailInputError(porCampo.email)
        enfocarPrimerError(formRef.current, Object.keys(porCampo))
        return
      }
      const msg = getErrorMessage(err, 'No se pudo mandar el código. Probá de nuevo.')
      setApiError(msg)
      sileo.error({ title: msg })
    } finally {
      setReenvioLoading(false)
    }
  }

  const dispararOtpShake = () => {
    setOtpShake(false)
    requestAnimationFrame(() => setOtpShake(true))
  }

  async function handleVerificar(e: FormEvent) {
    e.preventDefault()
    if (loading) return
    setServerErrors({})
    setCodigoTouched(true)
    if (codigo.length !== 6) {
      setApiError('Ingresá el código de 6 dígitos.')
      enfocarPrimerError(formRef.current, ['codigo'])
      dispararOtpShake()
      return
    }
    setLoading(true)
    setApiError(null)
    try {
      const respuesta = await verificarCodigoEmail(email.trim(), codigo)
      sileo.success({ title: 'Email verificado. Ya podés entrar.' })

      // Solo hacemos login si la respuesta ya trae tokens.
      if (respuesta.access_token) {
        login(respuesta)
      }

      manejarRespuestaAuth(respuesta, navigate)
    } catch (err: unknown) {
      const porCampo = erroresPorCampo(err)
      if (Object.keys(porCampo).length > 0) {
        setServerErrors(porCampo)
        enfocarPrimerError(formRef.current, Object.keys(porCampo))
        dispararOtpShake()
        return
      }
      const msg = getErrorMessage(
        err,
        'No se pudo confirmar tu email. Pedí un código nuevo y probá.'
      )
      setApiError(msg)
      dispararOtpShake()
      sileo.error({ title: msg })
    } finally {
      setLoading(false)
    }
  }

  async function handleReenviar() {
    if (countdown > 0 || !email.trim()) return
    setReenvioLoading(true)
    setApiError(null)
    try {
      await enviarCodigoEmail(email.trim())
      sileo.success({ title: 'Te va a llegar un código nuevo.' })
      setCountdown(60)
      setCodigo('')
    } catch (err: unknown) {
      const msg = getErrorMessage(err, 'No se pudo mandar otro código. Probá de nuevo.')
      setApiError(msg)
      sileo.error({ title: msg })
    } finally {
      setReenvioLoading(false)
    }
  }

  if (yaVerificado) {
    return (
      <AuthLayout
        title="¡Email Verificado!"
        mobileTitle="Mail verificado"
      >
        <div className={styles.successContainer}>
          <p className={styles.subtitle}>
            ¡Tu email quedó verificado! Ya podés entrar a Argentum.
          </p>
          <ButtonLink to="/login" variant="primary" shape="pill" fullWidth>
            Ir a ingresar
          </ButtonLink>
        </div>
      </AuthLayout>
    )
  }

  if (modoIngresoEmail) {
    return (
      <AuthLayout
        title="Verificá tu mail"
        mobileTitle="Verificá tu mail"
        mobileBackTo={fromPath || '/login'}
        mobileBackLabel={fromPath ? 'Volver al perfil' : 'Volver al login'}
      >
        <form ref={formRef} onSubmit={handlePedirCodigo} noValidate>
          {!esCelular && (
            <div className={styles.backWrap}>
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<ArrowLeft size={14} />}
                onClick={() => navigate(fromPath || '/login')}
              >
                {fromPath ? 'Volver al perfil' : 'Volver al login'}
              </Button>
            </div>
          )}

          <p className={styles.subtitle}>
            Ingresá tu correo electrónico para recibir un código de verificación de 6 dígitos.
          </p>

          <Field
            id="email-verificacion"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="send"
            label="Correo electrónico"
            value={email}
            onChange={(val) => {
              setEmail(val)
              if (emailInputError) setEmailInputError(validarEmail(val))
              if (serverErrors.email) setServerErrors((prev) => ({ ...prev, email: '' }))
              if (apiError) setApiError(null)
            }}
            onBlur={() => setEmailInputError(validarEmail(email))}
            placeholder="tu@email.com"
            error={serverErrors.email || emailInputError}
            autoFocus={esPunteroFino()}
          />

          {apiError && (
            <p className={styles.error} role="alert">
              <AlertCircle size={14} aria-hidden="true" className={styles.errorIcon} />
              <span>{apiError}</span>
            </p>
          )}

          <Button
            type="submit"
            size="md"
            shape="pill"
            disabled={!email.trim()}
            loading={reenvioLoading}
            fullWidth
          >
            Pedir código
          </Button>
        </form>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Verificá tu mail"
      mobileTitle="Verificá tu mail"
      mobileBackTo={fromPath || '/login'}
      mobileBackLabel={fromPath ? 'Volver al perfil' : 'Volver al login'}
    >
      <form ref={formRef} onSubmit={handleVerificar} noValidate>
        {!esCelular && (
          <div className={styles.backWrap}>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<ArrowLeft size={14} />}
              onClick={() => navigate(fromPath || '/login')}
            >
              {fromPath ? 'Volver al perfil' : 'Volver al login'}
            </Button>
          </div>
        )}

        <p className={styles.subtitle}>
          Se envió un mail a{' '}
          <span className={styles.emailHighlight}>{email}</span> para seguir.{' '}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setModoIngresoEmail(true)
              setCodigoTouched(false)
              setServerErrors({})
              setApiError(null)
            }}
          >
            Cambiar
          </Button>
          <br />
          Si trae un código de 6 dígitos, escribilo acá. Revisá también la carpeta de spam.
        </p>

        <div className={styles.codeFieldGroup}>
          <label htmlFor="verificar-email-codigo" className={styles.label}>
            Código de verificación
          </label>
          <input
            id="verificar-email-codigo"
            name="codigo"
            ref={inputRef}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="one-time-code"
            enterKeyHint="done"
            maxLength={6}
            value={codigo}
            onChange={(e) => {
              const next = e.target.value.replace(/\D/g, '').slice(0, 6)
              setCodigo(next)
              if (serverErrors.codigo) setServerErrors((prev) => ({ ...prev, codigo: '' }))
              if (apiError) setApiError(null)
            }}
            onBlur={() => setCodigoTouched(true)}
            aria-invalid={Boolean(codigoErrorVisible)}
            aria-describedby={codigoErrorVisible ? 'verificar-email-codigo-error' : undefined}
            placeholder="000000"
            className={`${styles.codeInput} ${codigoErrorVisible ? styles.codeInputError : ''} ${otpShake ? styles.codeInputShake : ''}`}
            onAnimationEnd={() => setOtpShake(false)}
          />
        </div>

        {codigoErrorVisible && (
          <p id="verificar-email-codigo-error" className={styles.error} role="alert">
            <AlertCircle size={14} aria-hidden="true" className={styles.errorIcon} />
            <span>{codigoErrorVisible}</span>
          </p>
        )}

        <Button
          type="submit"
          size="md"
          shape="pill"
          disabled={codigo.length !== 6}
          loading={loading}
          fullWidth
        >
          Verificar
        </Button>

        <div className={styles.resendWrap}>
          {countdown > 0 ? (
            <p className={styles.countdown}>Reenviar código en {countdown}s</p>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleReenviar}
              loading={reenvioLoading}
            >
              Reenviar código
            </Button>
          )}
        </div>
      </form>
    </AuthLayout>
  )
}

