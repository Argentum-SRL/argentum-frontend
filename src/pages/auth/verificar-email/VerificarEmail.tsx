import { type FormEvent, useState, useEffect, useRef } from 'react'
import { esPunteroFino } from '@/utils/foco'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { ArrowLeft } from '@/components/ui/icons'
import AuthLayout from '@/components/auth/AuthLayout/AuthLayout'
import { Field, Button } from '@/components/ui'
import { verificarCodigoEmail, enviarCodigoEmail } from '@/services/auth.service'
import { manejarRespuestaAuth } from '@/utils/authRedirect'
import { useAuth } from '@/hooks/useAuth'
import { sileo } from 'sileo'
import { getErrorMessage } from '@/utils/errorMessages'
import styles from './VerificarEmail.module.css'
import { useTituloPagina } from '@/hooks/useTituloPagina'

const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export default function VerificarEmail() {
  useTituloPagina('Verificar email')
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
  const [emailInputError, setEmailInputError] = useState<string | null>(null)
  const [countdown, setCountdown] = useState(initialEmail ? 60 : 0)
  const inputRef = useRef<HTMLInputElement>(null)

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
    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail) {
      setEmailInputError('Ingresá tu correo electrónico.')
      return
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setEmailInputError('Ingresá un correo electrónico válido.')
      return
    }
    setEmailInputError(null)
    setReenvioLoading(true)
    setApiError(null)
    try {
      await enviarCodigoEmail(cleanEmail)
      setEmail(cleanEmail)
      setModoIngresoEmail(false)
      setCountdown(60)
      setCodigo('')
      sileo.success({ title: 'Si tu email tiene cuenta, te va a llegar un código nuevo.' })
    } catch (err: unknown) {
      const msg = getErrorMessage(err, 'No se pudo mandar el código. Probá de nuevo.')
      setApiError(msg)
      sileo.error({ title: msg })
    } finally {
      setReenvioLoading(false)
    }
  }

  async function handleVerificar(e: FormEvent) {
    e.preventDefault()
    if (codigo.length !== 6) {
      setApiError('Ingresá el código de 6 dígitos.')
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
            const msg = getErrorMessage(
        err,
        'No se pudo confirmar tu email. Pedí un código nuevo y probá.'
      )
      setApiError(msg)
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
          <Link to="/login" className={styles.submitBtn} style={{ textDecoration: 'none', textAlign: 'center', display: 'flex' }}>
            Ir a ingresar
          </Link>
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
        <form onSubmit={handlePedirCodigo} noValidate>
          <button type="button" onClick={() => navigate(fromPath || '/login')} className={styles.backBtn}>
            <ArrowLeft size={14} />
            {fromPath ? 'Volver al perfil' : 'Volver al login'}
          </button>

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
              if (emailInputError) setEmailInputError(null)
            }}
            placeholder="tu@email.com"
            error={emailInputError}
            autoFocus={esPunteroFino()}
          />

          {apiError && <p className={styles.error} role="alert">{apiError}</p>}

          <Button
            type="submit"
            disabled={!email.trim()}
            loading={reenvioLoading}
            fullWidth
            className={styles.submitBtn}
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
      <form onSubmit={handleVerificar} noValidate>
        <button type="button" onClick={() => navigate(fromPath || '/login')} className={styles.backBtn}>
          <ArrowLeft size={14} />
          {fromPath ? 'Volver al perfil' : 'Volver al login'}
        </button>

        <p className={styles.subtitle}>
          Se envió un mail a{' '}
          <span className={styles.emailHighlight}>{email}</span> para seguir.{' '}
          <button
            type="button"
            onClick={() => {
              setModoIngresoEmail(true)
              setApiError(null)
            }}
            className={styles.resendBtn}
            style={{ fontSize: '0.8125rem', textDecoration: 'underline', padding: 0 }}
          >
            Cambiar
          </button>
          <br />
          Si trae un código de 6 dígitos, escribilo acá. Revisá también la carpeta de spam.
        </p>

        <div className="mb-6">
          <label htmlFor="verificar-email-codigo" className={styles.label}>
            Código de verificación
          </label>
          <input
            id="verificar-email-codigo"
            ref={inputRef}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="one-time-code"
            enterKeyHint="done"
            maxLength={6}
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="000000"
            className={`${styles.codeInput} ${apiError ? styles.codeInputError : ''}`}
          />
        </div>

        {apiError && <p className={styles.error} role="alert">{apiError}</p>}

        <Button
          type="submit"
          disabled={codigo.length !== 6}
          loading={loading}
          fullWidth
          className={styles.submitBtn}
        >
          Verificar
        </Button>

        <div className={styles.resendWrap}>
          {countdown > 0 ? (
            <p className={styles.countdown}>Reenviar código en {countdown}s</p>
          ) : (
            <button
              type="button"
              onClick={handleReenviar}
              disabled={reenvioLoading}
              className={styles.resendBtn}
            >
              {reenvioLoading ? 'Enviando...' : 'Reenviar código'}
            </button>
          )}
        </div>
      </form>
    </AuthLayout>
  )
}

