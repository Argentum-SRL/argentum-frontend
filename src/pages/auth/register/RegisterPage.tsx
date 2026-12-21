import { type FormEvent, useState, useEffect, useCallback, useRef } from 'react'
import { esPunteroFino } from '@/utils/foco'
import { useNavigate, Link } from 'react-router-dom'
import { Eye, EyeOff } from '@/components/ui/icons'
import GoogleLoginButton from '@/components/ui/GoogleLoginButton/GoogleLoginButton'
import AuthLayout from '@/components/auth/AuthLayout/AuthLayout'
import DashboardMockup from '@/components/mock/DashboardMockup/DashboardMockup'
import { Field, Button, IconButton, Checkbox } from '@/components/ui'
import { registerWithEmail, loginWithGoogle } from '@/services/auth.service'
import { manejarRespuestaAuth } from '@/utils/authRedirect'
import { emailParaVerificar } from '@/utils/registro'
import { useAuth } from '@/hooks/useAuth'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import { validatePassword, validatePasswordConfirmation } from '@/utils/password.utils'
import { reportarErrorFrontend } from '@/services/reporteError.service'
import styles from './RegisterPage.module.css'
import { useTituloPagina } from '@/hooks/useTituloPagina'

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement | string,
        options: {
          sitekey: string
          theme?: 'light' | 'dark' | 'auto'
          callback?: (token: string) => void
          'expired-callback'?: () => void
          'error-callback'?: (err?: unknown) => void
        }
      ) => string
      reset: (widgetId?: string) => void
      remove: (widgetId: string) => void
      getResponse: (widgetId?: string) => string
      ready?: (callback: () => void) => void
    }
  }
}

const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

const validateEmail = (val: string): string | null => {
  const e = val.trim()
  if (!e) return 'Ingresá tu mail.'
  if (e.length > 255) return 'El correo electrónico no puede tener más de 255 caracteres.'
  if (!EMAIL_REGEX.test(e)) return 'Ingresá un correo electrónico válido.'
  return null
}

const validateName = (val: string, campo: string): string | null => {
  const t = val.trim()
  if (!t) return `Ingresá tu ${campo}.`
  if (t.length < 2) return `El ${campo} debe tener al menos 2 caracteres.`
  if (t.length > 100) return `El ${campo} no puede tener más de 100 caracteres.`
  return null
}

const IS_LOCALHOST = typeof window !== 'undefined' && (
  window.location.hostname === 'localhost' ||
  window.location.hostname === '127.0.0.1'
)

export default function RegisterPage() {
  useTituloPagina('Crear cuenta')

  const { login, isAuthenticated, usuario } = useAuth()
  const navigate = useNavigate()
  const [nombre, setNombre] = useState('')
  const [apellido, setApellido] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)
  const [errorShake, setErrorShake] = useState(false)
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const [touched, setTouched] = useState<{
    nombre?: boolean
    apellido?: boolean
    email?: boolean
    password?: boolean
    confirmPassword?: boolean
  }>({})
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({})
  const formRef = useRef<HTMLFormElement>(null)
  const [aceptaTerminos, setAceptaTerminos] = useState(false)
  const [turnstileToken, setTurnstileToken] = useState('')
  const turnstileContainerRef = useRef<HTMLDivElement>(null)
  const widgetIdRef = useRef<string | null>(null)
  const siteKey = (
    IS_LOCALHOST
      ? '1x00000000000000000000AA'
      : (import.meta.env.VITE_TURNSTILE_SITE_KEY || import.meta.env.TURNSTILE_SITE_KEY || '0x4AAAAAAEw9D_25MtFi7DYX')
  ) as string

  useEffect(() => {
    let isMounted = true
    let pollInterval: ReturnType<typeof setInterval> | null = null
    let retryTimer: ReturnType<typeof setTimeout> | null = null
    let attachedScript: HTMLScriptElement | null = null
    let onScriptLoad: (() => void) | null = null
    const container = turnstileContainerRef.current

    reportarErrorFrontend({ componente: 'TurnstileDiag', mensaje: 'TURNSTILE_DIAG:mount' })

    if (!siteKey && import.meta.env.DEV) {
      console.warn('[Turnstile] TURNSTILE_SITE_KEY no está configurada.')
    }

    const doRender = () => {
      reportarErrorFrontend({
        componente: 'TurnstileDiag',
        mensaje: `TURNSTILE_DIAG:render_attempt ref=${container ? 'ok' : 'null'}`,
      })
      if (
        !isMounted ||
        !window.turnstile?.render ||
        !container ||
        !container.isConnected ||
        widgetIdRef.current ||
        !siteKey
      ) {
        return
      }
      try {
        const id = window.turnstile.render(container, {
          sitekey: siteKey,
          theme: 'auto',
          callback: (token: string) => {
            reportarErrorFrontend({
              componente: 'TurnstileDiag',
              mensaje: `TURNSTILE_DIAG:render_success widgetId=${id}`,
            })
            if (isMounted) {
              setTurnstileToken(token)
              setApiError(null)
            }
          },
          'expired-callback': () => {
            if (isMounted) {
              setTurnstileToken('')
            }
          },
          'error-callback': (err?: unknown) => {
            if (isMounted) {
              if (IS_LOCALHOST || import.meta.env.DEV) {
                console.warn('[Turnstile] Error en entorno local, habilitando bypass de desarrollo:', err)
                setTurnstileToken('dummy-turnstile-token')
                setApiError(null)
              } else {
                setTurnstileToken('')
                setApiError('Error al validar el captcha de Turnstile. Recargá la página.')
              }
            }
          },
        })
        widgetIdRef.current = id
        reportarErrorFrontend({
          componente: 'TurnstileDiag',
          mensaje: `TURNSTILE_DIAG:widget_registered widgetId=${id}`,
        })
      } catch (e) {
        if (import.meta.env.DEV) {
          console.error('[Turnstile] Error rendering widget:', e)
        }
      }
    }

    const renderWidget = () => {
      if (!isMounted || !container || !container.isConnected || widgetIdRef.current || !siteKey) {
        return
      }
      if (window.turnstile?.render) {
        doRender()
      } else {
        let attempts = 0
        pollInterval = setInterval(() => {
          attempts++
          if (!isMounted || widgetIdRef.current || attempts > 50) {
            if (pollInterval) {
              clearInterval(pollInterval)
              pollInterval = null
            }
            return
          }
          if (window.turnstile?.render) {
            if (pollInterval) {
              clearInterval(pollInterval)
              pollInterval = null
            }
            doRender()
          }
        }, 100)
        retryTimer = setTimeout(() => {
          if (pollInterval) {
            clearInterval(pollInterval)
            pollInterval = null
          }
        }, 5000)
      }
    }

    // Diferir un tick evita crear y destruir un iframe a medio montar bajo React StrictMode en dev
    const mountTimer = setTimeout(() => {
      if (!isMounted) return

      const scriptId = 'cf-turnstile-script'
      let script = document.getElementById(scriptId) as HTMLScriptElement | null

      if (!script) {
        reportarErrorFrontend({ componente: 'TurnstileDiag', mensaje: 'TURNSTILE_DIAG:script_created' })
        script = document.createElement('script')
        script.id = scriptId
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
        script.async = true
        script.defer = true
        onScriptLoad = () => {
          reportarErrorFrontend({ componente: 'TurnstileDiag', mensaje: 'TURNSTILE_DIAG:script_loaded' })
          renderWidget()
        }
        attachedScript = script
        script.addEventListener('load', onScriptLoad)
        document.head.appendChild(script)
      } else if (window.turnstile?.render) {
        reportarErrorFrontend({ componente: 'TurnstileDiag', mensaje: 'TURNSTILE_DIAG:script_reused' })
        renderWidget()
      } else {
        reportarErrorFrontend({ componente: 'TurnstileDiag', mensaje: 'TURNSTILE_DIAG:script_reused' })
        onScriptLoad = () => {
          reportarErrorFrontend({ componente: 'TurnstileDiag', mensaje: 'TURNSTILE_DIAG:script_loaded' })
          renderWidget()
        }
        attachedScript = script
        script.addEventListener('load', onScriptLoad)
      }
    }, 0)

    return () => {
      isMounted = false
      clearTimeout(mountTimer)
      if (pollInterval) clearInterval(pollInterval)
      if (retryTimer) clearTimeout(retryTimer)
      if (attachedScript && onScriptLoad) {
        attachedScript.removeEventListener('load', onScriptLoad)
      }
      const activeWidgetId = widgetIdRef.current
      widgetIdRef.current = null
      if (activeWidgetId && window.turnstile && container?.childElementCount) {
        try {
          window.turnstile.remove(activeWidgetId)
        } catch {
          // ignore
        }
      }
    }
  }, [siteKey])

  const logGoogleError = (stage: string, error: unknown) => {
    if (!import.meta.env.DEV) return
    console.error(`[Auth][Google][Register] ${stage}`, error)
  }

  useEffect(() => {
    if (isAuthenticated && usuario) {
      navigate(usuario.onboarding_completo ? '/app/dashboard' : '/onboarding', { replace: true })
    }
  }, [isAuthenticated, usuario, navigate])

  const nombreError =
    serverErrors.nombre || (hasSubmitted || touched.nombre ? validateName(nombre, 'nombre') : null)
  const apellidoError =
    serverErrors.apellido || (hasSubmitted || touched.apellido ? validateName(apellido, 'apellido') : null)
  const emailError =
    serverErrors.email || (hasSubmitted || touched.email ? validateEmail(email) : null)
  const passwordError =
    serverErrors.password || (hasSubmitted || touched.password ? validatePassword(password) : null)
  const confirmPasswordError =
    serverErrors.confirm_password ||
    (hasSubmitted || touched.confirmPassword
      ? validatePasswordConfirmation(password, confirmPassword)
      : null)

  const dispararShake = useCallback(() => {
    setErrorShake(false)
    requestAnimationFrame(() => setErrorShake(true))
  }, [])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (loading) return
    setHasSubmitted(true)
    setServerErrors({})

    const nError = validateName(nombre, 'nombre')
    const aError = validateName(apellido, 'apellido')
    const eError = validateEmail(email)
    const pError = validatePassword(password)
    const cpError = validatePasswordConfirmation(password, confirmPassword)

    if (nError || aError || eError || pError || cpError || !aceptaTerminos) {
      const invalidos = [
        nError ? 'nombre' : '',
        aError ? 'apellido' : '',
        eError ? 'email' : '',
        pError ? 'password' : '',
        cpError ? 'confirm_password' : '',
        !aceptaTerminos ? 'acepta-terminos' : '',
      ].filter(Boolean)
      enfocarPrimerError(formRef.current, invalidos)
      dispararShake()
      return
    }

    if (!turnstileToken) {
      setApiError('Por favor completá la verificación de seguridad (captcha).')
      dispararShake()
      return
    }

    setLoading(true)
    setApiError(null)
    try {
      await registerWithEmail({
        nombre,
        apellido,
        email,
        password,
        turnstile_token: turnstileToken,
      })

      navigate('/auth/verificar-email', { replace: true, state: { email: emailParaVerificar(email) } })
    } catch (err: unknown) {
      const porCampo = erroresPorCampo(err)
      if (Object.keys(porCampo).length > 0) {
        setServerErrors(porCampo)
        enfocarPrimerError(formRef.current, Object.keys(porCampo))
        dispararShake()
        return
      }
      setApiError(
        getErrorMessage(
          err,
          "No se pudo crear tu cuenta. Probá de nuevo en unos minutos."
        )
      )
      dispararShake()
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleSuccess = useCallback(async (credentialResponse: { credential: string }) => {
    try {
      if (import.meta.env.DEV) {
        console.log('[Auth][Google][Register] onSuccess', {
          credentialLength: credentialResponse.credential.length,
          credentialPrefix: `${credentialResponse.credential.slice(0, 12)}...`,
        })
      }
      setLoading(true)
      setApiError(null)
      const respuesta = await loginWithGoogle(credentialResponse.credential)
      login(respuesta)
      manejarRespuestaAuth(respuesta, navigate)
    } catch (err: unknown) {
      logGoogleError('Error al llamar loginWithGoogle', err)
      setApiError(getErrorMessage(err, 'Falló el login con Google.'))
    } finally {
      setLoading(false)
    }
  }, [navigate, login])

  const handleGoogleError = useCallback(() => {
    if (import.meta.env.DEV) {
      console.error('[Auth][Google][Register] onError del botón Google')
    }
    setApiError('Falló el login con Google.')
  }, [])

  return (
    <AuthLayout
      title="Crear cuenta"
      mobileTitle="Crear cuenta"
      leftPanel={<DashboardMockup />}
      compact
    >
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        noValidate
        className={errorShake ? styles.formShake : undefined}
        onAnimationEnd={(ev) => {
          if (ev.target === ev.currentTarget) setErrorShake(false)
        }}
      >
        <div className={styles.nameRow}>
          <div className={styles.nameCol}>
            <Field
              id="register-nombre"
              name="nombre"
              autoComplete="given-name"
              autoCapitalize="words"
              enterKeyHint="next"
              label="Nombre"
              type="text"
              value={nombre}
              onChange={(val) => {
                setNombre(val)
                if (serverErrors.nombre) setServerErrors((prev) => ({ ...prev, nombre: '' }))
              }}
              onBlur={() => setTouched((prev) => ({ ...prev, nombre: true }))}
              autoFocus={esPunteroFino()}
              error={nombreError}
              placeholder="Juan"
            />
          </div>
          <div className={styles.nameCol}>
            <Field
              id="register-apellido"
              name="apellido"
              autoComplete="family-name"
              autoCapitalize="words"
              enterKeyHint="next"
              label="Apellido"
              type="text"
              value={apellido}
              onChange={(val) => {
                setApellido(val)
                if (serverErrors.apellido) setServerErrors((prev) => ({ ...prev, apellido: '' }))
              }}
              onBlur={() => setTouched((prev) => ({ ...prev, apellido: true }))}
              error={apellidoError}
              placeholder="Pérez"
            />
          </div>
        </div>

        <Field
          id="register-email"
          name="email"
          autoComplete="email"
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
          }}
          onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
          error={emailError}
          placeholder="tu@email.com"
        />

        <div className={styles.passwordRow}>
          <div className={styles.passwordCol}>
            <Field
              id="register-password"
              name="password"
              autoComplete="new-password"
              enterKeyHint="next"
              label="Contraseña"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(val) => {
                setPassword(val)
                if (serverErrors.password) setServerErrors((prev) => ({ ...prev, password: '' }))
              }}
              onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
              error={passwordError}
              placeholder="Mín. 8 caracteres"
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
          </div>
          <div className={styles.passwordCol}>
            <Field
              id="register-confirm-password"
              name="confirm_password"
              autoComplete="new-password"
              enterKeyHint="done"
              label="Repetir"
              type={showConfirmPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(val) => {
                setConfirmPassword(val)
                if (serverErrors.confirm_password) setServerErrors((prev) => ({ ...prev, confirm_password: '' }))
              }}
              onBlur={() => setTouched((prev) => ({ ...prev, confirmPassword: true }))}
              error={confirmPasswordError}
              placeholder="Repetí tu clave"
              rightSlot={
                <IconButton
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  aria-label={showConfirmPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  aria-pressed={showConfirmPassword}
                >
                  {showConfirmPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </IconButton>
              }
            />
          </div>
        </div>

        <div className={styles.termsRow}>
          <Checkbox
            id="acepta-terminos"
            name="acepta_terminos"
            checked={aceptaTerminos}
            onChange={setAceptaTerminos}
            className={styles.termsCheckbox}
            label={
              <span className={styles.termsText}>
                Acepto los{' '}
                <Link to="/terminos" target="_blank" rel="noopener noreferrer" className={styles.termsLink}>
                  Términos
                </Link>
                , la{' '}
                <Link to="/terminos#politica" target="_blank" rel="noopener noreferrer" className={styles.termsLink}>
                  Política de Privacidad
                </Link>{' '}
                (incl. IA) y confirmo ser mayor de 18 años.
              </span>
            }
          />
        </div>

        <div className={styles.turnstileWrap}>
          <div ref={turnstileContainerRef} />
        </div>

        {apiError && <p className={styles.error} role="alert">{apiError}</p>}

        <Button
          type="submit"
          size="md"
          shape="pill"
          disabled={!aceptaTerminos || !turnstileToken}
          loading={loading}
          fullWidth
        >
          Crear cuenta
        </Button>

        <div className={styles.divider}>
          <div className={styles.dividerLine} />
          <span className={styles.dividerText}>o</span>
          <div className={styles.dividerLine} />
        </div>

        <div className={styles.googleWrap}>
          <GoogleLoginButton onSuccess={handleGoogleSuccess} onError={handleGoogleError} />
        </div>

        <p className={styles.infoText}>
          Podés vincular WhatsApp después desde tu perfil.
        </p>

        <p className={styles.footer}>
          ¿Ya tenés cuenta?{' '}
          <Link to="/login" className={styles.footerLink}>
            Iniciá sesión
          </Link>
        </p>
      </form>
    </AuthLayout>
  )
}
