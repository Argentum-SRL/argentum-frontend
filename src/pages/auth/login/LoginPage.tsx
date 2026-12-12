import { type FormEvent, useState, useCallback, useEffect } from 'react'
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
  const [isEmailNoVerificado, setIsEmailNoVerificado] = useState(false)
  const [hasSubmitted, setHasSubmitted] = useState(false)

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

  const emailError = hasSubmitted
    ? !email.trim()
      ? 'Ingresá tu mail.'
      : !EMAIL_REGEX.test(email.trim())
        ? 'Ingresá un correo electrónico válido.'
        : null
    : null
  const passwordError = hasSubmitted && !password ? 'Ingresá tu contraseña.' : null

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

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setHasSubmitted(true)
    if (!email.trim() || !password) return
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
      <form onSubmit={handleSubmit} noValidate>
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
          onChange={setEmail}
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
          onChange={setPassword}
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
