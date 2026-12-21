import { type FormEvent, useState, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { Eye, EyeOff, CheckCircle2, ArrowLeft, Lock, AlertTriangle } from '@/components/ui/icons'
import AuthLayout from '@/components/auth/AuthLayout/AuthLayout'
import WppChatMockup from '@/components/mock/WppChatMockup/WppChatMockup'
import { Field, Button, IconButton, LunarLoader, StepTransition } from '@/components/ui'
import { validarResetToken, confirmarResetPassword } from '@/services/auth.service'
import { sileo } from 'sileo'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import { validatePassword, validatePasswordConfirmation } from '@/utils/password.utils'
import styles from './ResetPasswordPage.module.css'
import { useTituloPagina } from '@/hooks/useTituloPagina'


export default function ResetPasswordPage() {
  useTituloPagina('Restablecer contraseña')
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''

  // Estados del flujo
  const [status, setStatus] = useState<'validando' | 'invalido' | 'valido' | 'confirmado'>(
    token ? 'validando' : 'invalido'
  )
  const [nombre, setNombre] = useState('')
  const [nuevaPassword, setNuevaPassword] = useState('')
  const [confirmarPassword, setConfirmarPassword] = useState('')
  
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  
  const [loading, setLoading] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const [touched, setTouched] = useState<{ nuevaPassword?: boolean; confirmarPassword?: boolean }>({})
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({})
  const formRef = useRef<HTMLFormElement>(null)

  const initialized = useRef(false)

  // 1. Validar el token al montar el componente
  useEffect(() => {
    if (!token) return
    if (initialized.current) return
    initialized.current = true

    async function checkToken() {
      try {
        const res = await validarResetToken(token)
        if (res.success) {
          setNombre(res.data.nombre)
          setStatus('valido')
        } else {
          setStatus('invalido')
        }
      } catch {
        setStatus('invalido')
      }
    }

    checkToken()
  }, [token])

  // Validaciones inline
  const passwordError =
    serverErrors.nueva_password ||
    serverErrors.password ||
    (hasSubmitted || touched.nuevaPassword ? validatePassword(nuevaPassword) : null)
  const confirmarPasswordError =
    serverErrors.confirmar_password ||
    (hasSubmitted || touched.confirmarPassword
      ? validatePasswordConfirmation(nuevaPassword, confirmarPassword)
      : null)

  // 2. Procesar el envío de la nueva contraseña
  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (loading) return
    setHasSubmitted(true)
    setServerErrors({})

    const pError = validatePassword(nuevaPassword)
    const cpError = validatePasswordConfirmation(nuevaPassword, confirmarPassword)

    if (pError || cpError || !token) {
      const invalidos = [
        pError ? 'nueva_password' : '',
        cpError ? 'confirmar_password' : '',
      ].filter(Boolean)
      enfocarPrimerError(formRef.current, invalidos)
      return
    }

    setLoading(true)
    setApiError(null)

    try {
      await confirmarResetPassword(token, nuevaPassword)
      sileo.success({ title: 'Contraseña actualizada. Ya podés entrar con la nueva.' })
      setStatus('confirmado')
      setTimeout(() => {
        navigate('/login', {
          replace: true,
          state: { message: 'Tu contraseña se actualizó. Iniciá sesión con tu nueva contraseña.' },
        })
      }, 3000)
    } catch (err: unknown) {
      const porCampo = erroresPorCampo(err)
      if (Object.keys(porCampo).length > 0) {
        setServerErrors(porCampo)
        const campos = Object.keys(porCampo).map((c) => (c === 'password' ? 'nueva_password' : c))
        enfocarPrimerError(formRef.current, campos)
        return
      }
      const error = err as { response?: { data?: { error?: { code?: string; message?: string } } } }
      const code = error.response?.data?.error?.code

      if (code === 'TOKEN_INVALIDO') {
        setStatus('invalido')
      } else {
        const msg = getErrorMessage(
          err,
          'No se pudo cambiar tu contraseña. Pedí un enlace nuevo y probá.'
        )
        setApiError(msg)
        sileo.error({ title: msg })
      }
    } finally {
      setLoading(false)
    }
  }

  const layoutProps =
    status === 'validando'
      ? { title: 'Restablecer contraseña', mobileTitle: 'Validando enlace' }
      : status === 'invalido'
        ? {
            title: 'El link venció o ya se usó',
            mobileTitle: 'Enlace vencido',
            mobileBackTo: '/login',
            mobileBackLabel: 'Volver al inicio de sesión',
          }
        : status === 'confirmado'
          ? { title: '¡Contraseña actualizada!', mobileTitle: 'Contraseña actualizada' }
          : {
              title: 'Restablecer contraseña',
              mobileTitle: 'Nueva contraseña',
              mobileBackTo: '/login',
              mobileBackLabel: 'Volver al inicio de sesión',
            }

  const esValidando = status === 'validando'
  const esEnlaceVencido = status === 'invalido'
  const esConfirmado = status === 'confirmado'
  const esFormulario = status === 'valido'

  return (
    <AuthLayout {...layoutProps} leftPanel={<WppChatMockup />}>
      <StepTransition stepKey={status}>
        {esValidando && (
          <div className={styles.centerContainer}>
            <div className={`${styles.iconWrap} ${styles.loading}`}>
              <LunarLoader size={40} color="var(--primary)" />
            </div>
            <p className={styles.message}>Validando el enlace de recuperación...</p>
          </div>
        )}

        {esEnlaceVencido && (
          <div className={styles.centerContainer}>
            <div className={`${styles.iconWrap} ${styles.error}`}>
              <Lock size={48} />
            </div>
            <p className={styles.message}>
              Este link ya no sirve: venció o ya se usó. Pedí uno nuevo.
            </p>
            <div className={styles.backToLogin}>
              <Link to="/login" className={styles.backLink}>
                <ArrowLeft size={16} />
                Volver al inicio de sesión
              </Link>
            </div>
          </div>
        )}

        {esConfirmado && (
          <div className={styles.centerContainer}>
            <div className={`${styles.iconWrap} ${styles.success}`}>
              <CheckCircle2 size={48} />
            </div>
            <p className={styles.message}>
              Tu contraseña se cambió. Iniciá sesión con tu nueva contraseña.
            </p>
            <p className={styles.subText}>Serás redirigido al inicio de sesión en 3 segundos...</p>
          </div>
        )}

        {esFormulario && (
          <form ref={formRef} onSubmit={handleSubmit} noValidate>
            <div className={styles.stepHeader}>
              <p className={styles.description}>
                Hola <strong>{nombre}</strong>, elegí tu nueva contraseña.
              </p>
            </div>

            <div className={styles.passwordRow}>
              <div className={styles.passwordCol}>
                <Field
                  id="reset-nueva-password"
                  name="nueva_password"
                  label="Nueva contraseña"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  enterKeyHint="next"
                  value={nuevaPassword}
                  onChange={(val) => {
                    setNuevaPassword(val)
                    if (serverErrors.nueva_password || serverErrors.password) {
                      setServerErrors((prev) => ({ ...prev, nueva_password: '', password: '' }))
                    }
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
                      disabled={loading}
                    >
                      {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                    </IconButton>
                  }
                />
              </div>
              <div className={styles.passwordCol}>
                <Field
                  id="reset-confirmar-password"
                  name="confirmar_password"
                  label="Confirmar contraseña"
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
                      disabled={loading}
                    >
                      {showConfirmPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                    </IconButton>
                  }
                />
              </div>
            </div>

            {apiError && (
              <div className={styles.errorFlex} role="alert">
                <AlertTriangle size={16} />
                <span>{apiError}</span>
              </div>
            )}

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
        )}
      </StepTransition>
    </AuthLayout>
  )
}
