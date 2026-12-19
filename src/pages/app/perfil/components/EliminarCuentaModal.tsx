import React, { useRef, useState, useCallback } from 'react'
import { esPunteroFino } from '@/utils/foco'
import { AlertTriangle, AlertCircle, Eye, EyeOff } from '@/components/ui/icons'
import Modal from '@/components/ui/Modal/Modal'
import { Button, Field, IconButton, ModalFooter } from '@/components/ui'
import GoogleLoginButton from '@/components/ui/GoogleLoginButton/GoogleLoginButton'
import { useAuth } from '@/hooks/useAuth'
import { useViewport } from '@/hooks/useViewport'
import usuarioService from '@/services/usuario.service'
import { sileo } from 'sileo'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import confirmStyles from '@/components/ui/ConfirmModal/ConfirmModal.module.css'
import styles from './EliminarCuentaModal.module.css'

interface EliminarCuentaModalProps {
  isOpen: boolean
  onClose: () => void
}

export const EliminarCuentaModal: React.FC<EliminarCuentaModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { usuario, logout } = useAuth()
  const { esCelular } = useViewport()
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [touched, setTouched] = useState(false)
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const formRef = useRef<HTMLFormElement>(null)

  const tienePassword = Boolean(usuario?.password_configurada)

  const passwordError =
    serverErrors.password ||
    ((hasSubmitted || touched) && !password.trim()
      ? 'Ingresá tu contraseña actual.'
      : null)

  const handleClose = useCallback(() => {
    if (isSubmitting) return
    setPassword('')
    setShowPassword(false)
    setTouched(false)
    setHasSubmitted(false)
    setServerErrors({})
    setErrorMsg(null)
    onClose()
  }, [isSubmitting, onClose])

  const ejecutarEliminacion = async (payload: { password?: string; google_token?: string }) => {
    setIsSubmitting(true)
    setErrorMsg(null)
    setServerErrors({})
    try {
      await usuarioService.eliminarCuenta(payload)
      sileo.success({ title: 'Tu cuenta de Argentum se eliminó.' })
      onClose()
      await logout()
    } catch (err) {
      console.error('Error al eliminar la cuenta:', err)
      const porCampo = erroresPorCampo(err)
      if (Object.keys(porCampo).length > 0) {
        setServerErrors(porCampo)
        enfocarPrimerError(formRef.current, Object.keys(porCampo))
        return
      }
      const msg = getErrorMessage(err, 'No se pudo eliminar la cuenta.')
      setErrorMsg(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return
    if (!tienePassword) return
    setHasSubmitted(true)
    const passLimpia = password.trim()
    if (!passLimpia) {
      enfocarPrimerError(formRef.current, ['password'])
      return
    }
    ejecutarEliminacion({ password: passLimpia })
  }

  const handleGoogleSuccess = ({ credential }: { credential: string }) => {
    if (isSubmitting) return
    ejecutarEliminacion({ google_token: credential })
  }

  const handleGoogleError = () => {
    setErrorMsg('No se pudo verificar tu cuenta de Google. Intentá nuevamente.')
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      closeOnOverlayClick={!isSubmitting}
      closeOnEscape={!isSubmitting}
      showHeader={false}
      size="md"
      autoHeight
      className={styles.modal}
    >
      <form
        ref={formRef}
        className={confirmStyles.modalContent}
        onSubmit={handleSubmit}
        noValidate
        data-modal-frame
      >
        <div className={confirmStyles.modalHeader}>
          <div className={[confirmStyles.iconWrap, confirmStyles.iconWrapDanger, styles.iconWrap].join(' ')}>
            <AlertTriangle className={styles.iconAlert} size={32} />
          </div>

          <h2 className={[confirmStyles.title, styles.title].join(' ')}>
            ¿Eliminar tu cuenta de Argentum permanentemente?
          </h2>
        </div>

        <div className={confirmStyles.modalBody} data-modal-stack>
          <p className={[confirmStyles.description, styles.description].join(' ')}>
            {esCelular ? (
              <span className={styles.descMobile}>
                Esta acción es <strong>IRREVERSIBLE</strong>. Se borrarán todas tus billeteras, transacciones y datos sin posibilidad de recuperación.
              </span>
            ) : (
              'Esta acción es IRREVERSIBLE. Se borrarán todas tus billeteras, transacciones, presupuestos, suscripciones y datos personales sin posibilidad de recuperación.'
            )}
          </p>

          <div data-modal-block>
          {tienePassword ? (
            <div className={styles.inputWrap} data-modal-field>
              <Field
                id="eliminar-cuenta-password"
                name="password"
                label="Contraseña actual"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                enterKeyHint="done"
                placeholder="Ingresá tu contraseña"
                value={password}
                onChange={(val) => {
                  setPassword(val)
                  if (serverErrors.password) setServerErrors((prev) => ({ ...prev, password: '' }))
                  if (errorMsg) setErrorMsg(null)
                }}
                onBlur={() => setTouched(true)}
                error={passwordError}
                disabled={isSubmitting}
                autoFocus={esPunteroFino()}
                className={styles.passwordField}
                rightSlot={
                  <IconButton
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    aria-pressed={showPassword}
                    disabled={isSubmitting}
                  >
                    {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                  </IconButton>
                }
              />
            </div>
          ) : (
            <div className={styles.googleWrap} data-modal-field>
              <p className={styles.googleInstruction}>Para confirmar, elegí tu cuenta de Google.</p>
              <div className={styles.googleBtnContainer}>
                <GoogleLoginButton
                  onSuccess={handleGoogleSuccess}
                  onError={handleGoogleError}
                />
              </div>
            </div>
          )}
          </div>

          {errorMsg && (
            <div className={styles.errorAlert} role="alert">
              <AlertCircle size={15} aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {tienePassword ? (
          <ModalFooter
            secondary={
              <Button
                type="button"
                variant="secondary"
                fullWidth
                onClick={handleClose}
                disabled={isSubmitting}
              >
                Cancelar
              </Button>
            }
            primary={
              <Button
                type="submit"
                variant="danger"
                fullWidth
                loading={isSubmitting}
                disabled={!password.trim()}
                data-modal-delete
              >
                Eliminar cuenta definitivamente
              </Button>
            }
          />
        ) : (
          <ModalFooter
            primary={
              <Button
                type="button"
                variant="secondary"
                fullWidth
                onClick={handleClose}
                disabled={isSubmitting}
              >
                Cancelar
              </Button>
            }
          />
        )}
      </form>
    </Modal>
  )
}
