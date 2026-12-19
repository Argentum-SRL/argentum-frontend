import { type FormEvent, useState, useRef } from 'react'
import { esPunteroFino } from '@/utils/foco'
import { useNavigate, Link, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff, CheckCircle2, ArrowLeft } from '@/components/ui/icons'
import AuthLayout from '@/components/auth/AuthLayout/AuthLayout'
import WppChatMockup from '@/components/mock/WppChatMockup/WppChatMockup'
import { Field, Button, IconButton, StepTransition, type StepTransitionDirection } from '@/components/ui'
import { recuperarPassword, verificarRecuperacion } from '@/services/auth.service'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import { validatePassword, validatePasswordConfirmation } from '@/utils/password.utils'
import styles from './RecuperarPassword.module.css'
import { useTituloPagina } from '@/hooks/useTituloPagina'

const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

const validateEmail = (val: string): string | null => {
  const e = val.trim()
  if (!e) return 'Ingresá tu mail.'
  if (e.length > 255) return 'El correo electrónico no puede tener más de 255 caracteres.'
  if (!EMAIL_REGEX.test(e)) return 'Ingresá un correo electrónico válido.'
  return null
}


const validateCodigo = (val: string): string | null => {
  const c = val.trim()
  if (!c) return 'Ingresá el código de recuperación.'
  if (!/^\d{6}$/.test(c)) return 'El código debe tener 6 dígitos numéricos.'
  return null
}

export default function RecuperarPassword() {
  useTituloPagina('Recuperar contraseña')
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const emailParam = searchParams.get('email') || ''
  const codigoParam = searchParams.get('codigo') || ''
  const tieneParams = Boolean(emailParam && codigoParam)

  const [email, setEmail] = useState(emailParam)
  const [codigo, setCodigo] = useState(codigoParam)
  const [nuevaPassword, setNuevaPassword] = useState('')
  const [confirmarPassword, setConfirmarPassword] = useState('')

  const [modoManual, setModoManual] = useState(false)
  const [stepDirection, setStepDirection] = useState<StepTransitionDirection>('forward')
  
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  
  const [enviado, setEnviado] = useState(false)
  const [loading, setLoading] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const [touched, setTouched] = useState<{
    email?: boolean
    codigo?: boolean
    nuevaPassword?: boolean
    confirmarPassword?: boolean
  }>({})
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({})
  const formRef = useRef<HTMLFormElement>(null)

  const resetValidacion = () => {
    setHasSubmitted(false)
    setTouched({})
    setServerErrors({})
    setApiError(null)
  }

  const emailError =
    serverErrors.email ||
    ((hasSubmitted || touched.email) && (!tieneParams || modoManual) ? validateEmail(email) : null)
  const codigoError =
    serverErrors.codigo ||
    ((hasSubmitted || touched.codigo) && modoManual ? validateCodigo(codigo) : null)

  const passwordError =
    serverErrors.nueva_password ||
    ((hasSubmitted || touched.nuevaPassword) && (tieneParams || modoManual)
      ? validatePassword(nuevaPassword)
      : null)
  const confirmarPasswordError =
    serverErrors.confirmar_password ||
    ((hasSubmitted || touched.confirmarPassword) && (tieneParams || modoManual)
      ? validatePasswordConfirmation(nuevaPassword, confirmarPassword)
      : null)

  async function handleSendCode(e: FormEvent) {
    e.preventDefault()
    if (loading) return
    setHasSubmitted(true)
    setServerErrors({})
    const eError = validateEmail(email)
    if (eError) {
      enfocarPrimerError(formRef.current, ['email'])
      return
    }

    setLoading(true)
    setApiError(null)

    try {
      await recuperarPassword(email)
      setStepDirection('forward')
      setEnviado(true)
      resetValidacion()
    } catch (err: unknown) {
      const porCampo = erroresPorCampo(err)
      if (Object.keys(porCampo).length > 0) {
        setServerErrors(porCampo)
        enfocarPrimerError(formRef.current, Object.keys(porCampo))
        return
      }
      setApiError(
        getErrorMessage(
          err,
          "No se pudo enviar el correo de recuperación. Revisá el email y probá de nuevo."
        )
      )
    } finally {
      setLoading(false)
    }
  }

  async function handleResetPassword(e: FormEvent) {
    e.preventDefault()
    if (loading) return
    setHasSubmitted(true)
    setServerErrors({})

    const eError = modoManual ? validateEmail(email) : null
    const cError = modoManual ? validateCodigo(codigo) : null
    const pError = validatePassword(nuevaPassword)
    const cpError = validatePasswordConfirmation(nuevaPassword, confirmarPassword)

    if (eError || cError || pError || cpError || !codigo.trim() || !email.trim()) {
      const invalidos = [
        eError ? 'email' : '',
        cError ? 'codigo' : '',
        pError ? 'nueva_password' : '',
        cpError ? 'confirmar_password' : '',
      ].filter(Boolean)
      enfocarPrimerError(formRef.current, invalidos)
      return
    }

    setLoading(true)
    setApiError(null)

    try {
      await verificarRecuperacion({
        email: email.trim(),
        codigo: codigo.trim(),
        nueva_password: nuevaPassword
      })

      navigate('/login', {
        state: { message: 'Tu contraseña se actualizó. Ya podés iniciar sesión.' }
      })
    } catch (err: unknown) {
      const porCampo = erroresPorCampo(err)
      if (Object.keys(porCampo).length > 0) {
        setServerErrors(porCampo)
        enfocarPrimerError(formRef.current, Object.keys(porCampo))
        return
      }
      setApiError(
        getErrorMessage(
          err,
          "No se pudo cambiar tu contraseña. " +
            "El código o enlace puede haber vencido: pedí uno nuevo."
        )
      )
    } finally {
      setLoading(false)
    }
  }

  if (tieneParams) {
    return (
      <AuthLayout
        title="Restablecer contraseña"
        mobileTitle="Nueva contraseña"
        mobileBackTo="/login"
        mobileBackLabel="Volver al inicio de sesión"
        leftPanel={<WppChatMockup />}
      >
        <StepTransition stepKey="params" direction={stepDirection}>
        <form ref={formRef} onSubmit={handleResetPassword} noValidate>
          <div className={styles.stepHeader}>
            <p className={styles.description}>
              Ingresá tu nueva contraseña para <strong>{email}</strong>.
            </p>
          </div>

          <div className={styles.passwordRow}>
            <div className={styles.passwordCol}>
              <Field
                id="recuperar-nueva-password"
                name="nueva_password"
                label="Nueva contraseña"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                enterKeyHint="next"
                value={nuevaPassword}
                onChange={(val) => {
                  setNuevaPassword(val)
                  if (serverErrors.nueva_password) setServerErrors((prev) => ({ ...prev, nueva_password: '' }))
                  if (apiError) setApiError(null)
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, nuevaPassword: true }))}
                error={passwordError}
                placeholder="Mínimo 8 caracteres"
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
                id="recuperar-confirmar-password"
                name="confirmar_password"
                label="Confirmar"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                enterKeyHint="done"
                value={confirmarPassword}
                onChange={(val) => {
                  setConfirmarPassword(val)
                  if (serverErrors.confirmar_password) {
                    setServerErrors((prev) => ({ ...prev, confirmar_password: '' }))
                  }
                  if (apiError) setApiError(null)
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, confirmarPassword: true }))}
                error={confirmarPasswordError}
                placeholder="Repetí tu contraseña"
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

          {apiError && <p className={styles.error} role="alert">{apiError}</p>}

          <Button
            type="submit"
            size="md"
            shape="pill"
            loading={loading}
            fullWidth
          >
            Restablecer contraseña
          </Button>

          <div className={styles.backToLogin}>
            <Link to="/login" className={styles.backLink}>
              <ArrowLeft size={16} />
              Volver al inicio de sesión
            </Link>
          </div>
        </form>
        </StepTransition>
      </AuthLayout>
    )
  }

  if (modoManual) {
    return (
      <AuthLayout
        title="Restablecer contraseña"
        mobileTitle="Ingresar código"
        onMobileBack={() => {
          setStepDirection('backward')
          setModoManual(false)
          resetValidacion()
        }}
        mobileBackLabel="Volver a solicitar código"
        leftPanel={<WppChatMockup />}
      >
        <StepTransition stepKey="manual" direction={stepDirection}>
        <form ref={formRef} onSubmit={handleResetPassword} noValidate>
          <p className={styles.description}>
            Ingresá tu mail, el código de 6 dígitos recibido y tu nueva contraseña.
          </p>

          <Field
            id="recuperar-manual-email"
            name="email"
            label="Mail"
            type="email"
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="next"
            value={email}
            onChange={(val) => {
              setEmail(val)
              if (serverErrors.email) setServerErrors((prev) => ({ ...prev, email: '' }))
              if (apiError) setApiError(null)
            }}
            onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
            error={emailError}
            placeholder="tu@email.com"
          />

          <Field
            id="recuperar-manual-codigo"
            name="codigo"
            label="Código de recuperación"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            enterKeyHint="next"
            maxLength={6}
            placeholder="123456"
            value={codigo}
            onChange={(val) => {
              setCodigo(val.replace(/\D/g, '').slice(0, 6))
              if (serverErrors.codigo) setServerErrors((prev) => ({ ...prev, codigo: '' }))
              if (apiError) setApiError(null)
            }}
            onBlur={() => setTouched((prev) => ({ ...prev, codigo: true }))}
            error={codigoError}
          />

          <div className={styles.passwordRow}>
            <div className={styles.passwordCol}>
              <Field
                id="recuperar-manual-nueva-password"
                name="nueva_password"
                label="Nueva contraseña"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                enterKeyHint="next"
                value={nuevaPassword}
                onChange={(val) => {
                  setNuevaPassword(val)
                  if (serverErrors.nueva_password) setServerErrors((prev) => ({ ...prev, nueva_password: '' }))
                  if (apiError) setApiError(null)
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, nuevaPassword: true }))}
                error={passwordError}
                placeholder="Mínimo 8 caracteres"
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
                id="recuperar-manual-confirmar-password"
                name="confirmar_password"
                label="Confirmar"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                enterKeyHint="done"
                value={confirmarPassword}
                onChange={(val) => {
                  setConfirmarPassword(val)
                  if (serverErrors.confirmar_password) {
                    setServerErrors((prev) => ({ ...prev, confirmar_password: '' }))
                  }
                  if (apiError) setApiError(null)
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, confirmarPassword: true }))}
                error={confirmarPasswordError}
                placeholder="Repetí tu contraseña"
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

          {apiError && <p className={styles.error} role="alert">{apiError}</p>}

          <Button
            type="submit"
            size="md"
            shape="pill"
            loading={loading}
            fullWidth
          >
            Restablecer contraseña
          </Button>

          <div className={styles.manualCodeToggle}>
            <button
              type="button"
              className={styles.manualCodeLink}
              onClick={() => {
                setStepDirection('backward')
                setModoManual(false)
                resetValidacion()
              }}
            >
              Volver a solicitar código
            </button>
          </div>

          <div className={styles.backToLogin}>
            <Link to="/login" className={styles.backLink}>
              <ArrowLeft size={16} />
              Volver al inicio de sesión
            </Link>
          </div>
        </form>
        </StepTransition>
      </AuthLayout>
    )
  }

  if (enviado) {
    return (
      <AuthLayout
        title="Código de recuperación enviado"
        mobileTitle="Revisá tu mail"
        onMobileBack={() => {
          setStepDirection('backward')
          setEnviado(false)
          resetValidacion()
        }}
        mobileBackLabel="Cambiar email"
        leftPanel={<WppChatMockup />}
      >
        <StepTransition stepKey="enviado" direction={stepDirection}>
        <div className={styles.successContainer}>
          <div className={styles.successIconWrap}>
            <CheckCircle2 size={48} className={styles.successIcon} />
          </div>
          <p className={styles.successMessage}>
            Si hay una cuenta con ese email, te va a llegar un código y un enlace
            para cambiar tu contraseña.
          </p>
          <p className={styles.instructions}>
            Revisá tu casilla de correo (y la carpeta de spam o correo no deseado). Podés hacer clic en el botón del correo o ingresar el código recibido a continuación.
          </p>
          <Button
            size="md"
            shape="pill"
            fullWidth
            onClick={() => {
              setStepDirection('forward')
              setModoManual(true)
              resetValidacion()
            }}
          >
            Ingresar código recibido
          </Button>
          <Button
            variant="secondary"
            size="md"
            shape="pill"
            fullWidth
            style={{ marginTop: 10 }}
            onClick={() => {
              setStepDirection('backward')
              setEnviado(false)
              resetValidacion()
            }}
          >
            Reenviar o cambiar email
          </Button>
          <div className={styles.backToLogin}>
            <Link to="/login" className={styles.backLink}>
              <ArrowLeft size={16} />
              Volver al inicio de sesión
            </Link>
          </div>
        </div>
        </StepTransition>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Restablecer contraseña"
      mobileTitle="Recuperar contraseña"
      mobileBackTo="/login"
      mobileBackLabel="Volver al inicio de sesión"
      leftPanel={<WppChatMockup />}
    >
      <StepTransition stepKey="solicitar" direction={stepDirection}>
      <form ref={formRef} onSubmit={handleSendCode} noValidate>
        <p className={styles.description}>
          Ingresá tu mail y te va a llegar un enlace y un código para restablecer tu contraseña.
        </p>

        <Field
          id="recuperar-email"
          name="email"
          label="Mail"
          type="email"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="send"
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

        {apiError && <p className={styles.error} role="alert">{apiError}</p>}

        <Button
          type="submit"
          size="md"
          shape="pill"
          loading={loading}
          fullWidth
        >
          Enviar enlace de recuperación
        </Button>

        <div className={styles.manualCodeToggle}>
          <button
            type="button"
            className={styles.manualCodeLink}
            onClick={() => {
              setStepDirection('forward')
              setModoManual(true)
              resetValidacion()
            }}
          >
            ¿Ya tenés un código de recuperación? Ingresalo acá
          </button>
        </div>

        <div className={styles.backToLogin}>
          <Link to="/login" className={styles.backLink}>
            <ArrowLeft size={16} />
            Volver al inicio de sesión
          </Link>
        </div>
      </form>
      </StepTransition>
    </AuthLayout>
  )
}
