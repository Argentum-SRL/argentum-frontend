import React, { useState, useCallback } from 'react'
import { esPunteroFino } from '@/utils/foco'
import { AlertTriangle, AlertCircle } from '@/components/ui/icons'
import Modal from '@/components/ui/Modal/Modal'
import { Button, ModalFooter } from '@/components/ui'
import GoogleLoginButton from '@/components/ui/GoogleLoginButton/GoogleLoginButton'
import { useAuth } from '@/hooks/useAuth'
import usuarioService from '@/services/usuario.service'
import { sileo } from 'sileo'
import { getErrorMessage } from '@/utils/errorMessages'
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
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const tienePassword = Boolean(usuario?.password_configurada)

  const handleClose = useCallback(() => {
    if (isSubmitting) return
    setPassword('')
    setErrorMsg(null)
    onClose()
  }, [isSubmitting, onClose])

  const ejecutarEliminacion = async (payload: { password?: string; google_token?: string }) => {
    setIsSubmitting(true)
    setErrorMsg(null)
    try {
      await usuarioService.eliminarCuenta(payload)
      sileo.success({ title: 'Tu cuenta de Argentum se eliminó.' })
      onClose()
      await logout()
    } catch (err) {
      console.error('Error al eliminar la cuenta:', err)
      const msg = getErrorMessage(err, 'No se pudo eliminar la cuenta.')
      setErrorMsg(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!tienePassword) return
    const passLimpia = password.trim()
    if (!passLimpia || isSubmitting) return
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
      showHeader={false}
      size="md"
      autoHeight
      className={styles.modal}
    >
      <form className={confirmStyles.modalContent} onSubmit={handleSubmit} data-modal-frame>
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
            <span className={styles.descDesktop}>
              Esta acción es IRREVERSIBLE. Se borrarán todas tus billeteras, transacciones, presupuestos, suscripciones y datos personales sin posibilidad de recuperación.
            </span>
            <span className={styles.descMobile}>
              Esta acción es <strong>IRREVERSIBLE</strong>. Se borrarán todas tus billeteras, transacciones y datos sin posibilidad de recuperación.
            </span>
          </p>

          <div data-modal-block>
          {tienePassword ? (
            <div className={styles.inputWrap} data-modal-field>
              <input
                type="password"
                autoComplete="current-password"
                aria-label="Tu contraseña"
                placeholder="Tu contraseña"
                className={styles.passwordInput}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (errorMsg) setErrorMsg(null)
                }}
                disabled={isSubmitting}
                autoFocus={esPunteroFino()}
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
            <div className={styles.errorAlert}>
              <AlertCircle size={15} />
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
