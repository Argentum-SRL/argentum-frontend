import { type FormEvent, useState, useCallback, useEffect, useRef } from 'react'
import { esPunteroFino } from '@/utils/foco'
import { useNavigate, Link, useLocation } from 'react-router-dom'
import { Eye, EyeOff, CheckCircle2 } from '@/components/ui/icons'
import AuthLayout from '@/components/auth/AuthLayout/AuthLayout'
import WppChatMockup from '@/components/mock/WppChatMockup/WppChatMockup'
import GoogleLoginButton from '@/components/ui/GoogleLoginButton/GoogleLoginButton'
import { Field, Button, IconButton } from '@/components/ui'
import { loginWithEmail, loginWithGoogle } from '@/services/auth.service'
import { manejarRespuestaAuth } from '@/utils/authRedirect'
import { useAuth } from '@/hooks/useAuth'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import styles from './LoginPage.module.css'
import { useTituloPagina } from '@/hooks/useTituloPagina'

const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export default function LoginPage() {
  useTituloPagina('Ingresar')
  const { login, isAuthenticated, usuario } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)
  const [errorShake, setErrorShake] = useState(false)
  const [isEmailNoVerificado, setIsEmailNoVerificado] = useState(false)
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const [touched, setTouched] = useState<{ email?: boolean; password?: boolean }>({})
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({})
  const formRef = useRef<HTMLFormElement>(null)

  const successMessage = location.state?.message

  // Si ya está autenticado, redirigir al dashboard (o al onboarding si no lo completó)
  useEffect(() => {
    if (isAuthenticated && usuario) {
      navigate(usuario.onboarding_completo ? '/app/dashboard' : '/onboarding', { replace: true })
    }
  }, [isAuthenticated, usuario, navigate])

  const logGoogleError = (stage: string, error: unknown) => {
    if (!import.meta.env.DEV) return
    console.error(`[Auth][Google][Login] ${stage}`, error)
  }

  const validarEmail = (val: string): string | null => {
    const limpio = val.trim()
    if (!limpio) return 'Ingresá tu mail.'
    if (!EMAIL_REGEX.test(limpio)) return 'Ingresá un correo electrónico válido.'
    return null
  }

  const validarPassword = (val: string): string | null => (!val ? 'Ingresá tu contraseña.' : null)

  const emailError =
    serverErrors.email ?? (hasSubmitted || touched.email ? validarEmail(email) : null)
  const passwordError =
    serverErrors.password ?? (hasSubmitted || touched.password ? validarPassword(password) : null)

  const handleGoogleSuccess = useCallback(async ({ credential }: { credential: string }) => {
    try {
      if (import.meta.env.DEV) {
        console.log('[Auth][Google][Login] credential recibido', { length: credential.length })
      }
      setLoading(true)
      setApiError(null)
      const respuesta = await loginWithGoogle(credential)
      login(respuesta)
      manejarRespuestaAuth(respuesta, navigate)
    } catch (err: unknown) {
      logGoogleError('Error al llamar loginWithGoogle', err)
      setApiError(getErrorMessage(err, 'Falló el login con Google.'))
    } finally {
      setLoading(false)
    }
  }, [login, navigate])

  const handleGoogleError = useCallback(() => {
    if (import.meta.env.DEV) {
      console.error('[Auth][Google][Login] onError del botón Google')
    }
    setApiError('Falló el login con Google.')
  }, [])

  const dispararShake = useCallback(() => {
    setErrorShake(false)
    requestAnimationFrame(() => setErrorShake(true))
  }, [])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (loading) return
    setHasSubmitted(true)
    setServerErrors({})
    const eErr = validarEmail(email)
    const pErr = validarPassword(password)
    if (eErr || pErr) {
      const invalidos = [eErr ? 'email' : '', pErr ? 'password' : ''].filter(Boolean)
      enfocarPrimerError(formRef.current, invalidos)
      dispararShake()
      return
    }
    setLoading(true)
    setApiError(null)
    setIsEmailNoVerificado(false)
    try {
      const respuesta = await loginWithEmail({ email, password })
      login(respuesta)
      manejarRespuestaAuth(respuesta, navigate)
    } catch (err: unknown) {
      if (import.meta.env.DEV) {
        console.error('[Auth][Email][Login] Error visible en UI', err)
      }
      const porCampo = erroresPorCampo(err)
      if (Object.keys(porCampo).length > 0) {
        setServerErrors(porCampo)
        enfocarPrimerError(formRef.current, Object.keys(porCampo))
        dispararShake()
        return
      }
      const axiosError = err as { response?: { data?: { error?: { code?: string; message?: string } } } }
      const errCode = axiosError?.response?.data?.error?.code
      const msg = getErrorMessage(
        err,
        "No se pudo iniciar sesión. Revisá tus datos y probá de nuevo."
      )
      if (errCode === 'EMAIL_NO_VERIFICADO' || msg.includes('Todavía no verificaste tu cuenta')) {
        setIsEmailNoVerificado(true)
      }
      setApiError(msg)
      dispararShake()
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Iniciar sesión"
      mobileTitle="Iniciar sesión"
      leftPanel={<WppChatMockup />}
    >
      {successMessage && (
        <div className={styles.successBanner} role="status">
          <CheckCircle2 size={20} />
          <p className={styles.successText}>{successMessage}</p>
        </div>
      )}
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        noValidate
        className={errorShake ? styles.formShake : undefined}
        onAnimationEnd={(ev) => {
          if (ev.target === ev.currentTarget) setErrorShake(false)
        }}
      >
        <Field
          id="login-email"
          name="email"
          autoComplete="username email"
          inputMode="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
          label="Mail"
          type="email"
          value={email}
          onChange={(val) => {
            setEmail(val)
            if (serverErrors.email) setServerErrors((prev) => ({ ...prev, email: '' }))
            if (apiError) setApiError(null)
          }}
          onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
          autoFocus={esPunteroFino()}
          error={emailError}
          placeholder="tu@email.com"
        />

        <Field
          id="login-password"
          name="password"
          autoComplete="current-password"
          enterKeyHint="done"
          label="Contraseña"
          type={showPassword ? 'text' : 'password'}
          value={password}
          onChange={(val) => {
            setPassword(val)
            if (serverErrors.password) setServerErrors((prev) => ({ ...prev, password: '' }))
            if (apiError) setApiError(null)
          }}
          onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
          error={passwordError}
          placeholder="Tu contraseña"
          rightSlot={
            <IconButton
              variant="ghost"
              size="sm"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </IconButton>
          }
        />

        <div className={styles.forgotContainer}>
          <Link to="/auth/recuperar-password" className={styles.forgotLink}>
            ¿Olvidaste tu contraseña?
          </Link>
        </div>

        {apiError && (
          <div className={styles.errorContainer} role="alert">
            <p className={styles.error}>{apiError}</p>
            {isEmailNoVerificado && (
              <Link
                to={`/auth/verificar-email?email=${encodeURIComponent(email.trim())}`}
                className={styles.errorLink}
              >
                Verificar mi email
              </Link>
            )}
          </div>
        )}

        <Button
          type="submit"
          size="md"
          shape="pill"
          loading={loading}
          fullWidth
        >
          Ingresar
        </Button>

        <div className={styles.divider}>
          <div className={styles.dividerLine} />
          <span className={styles.dividerText}>o</span>
          <div className={styles.dividerLine} />
        </div>

        <GoogleLoginButton
          onSuccess={handleGoogleSuccess}
          onError={handleGoogleError}
        />

        <p className={styles.footer}>
          ¿No tenés cuenta?{' '}
          <Link to="/register" className={styles.footerLink}>
            Registrate
          </Link>
        </p>
      </form>
    </AuthLayout>
  )
}
