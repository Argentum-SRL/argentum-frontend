import React, { useRef, useState } from 'react'
import { Button, Input, Modal, ModalFooter } from '@/components/ui'
import GoogleLoginButton from '@/components/ui/GoogleLoginButton/GoogleLoginButton'
import { useAuth } from '@/hooks/useAuth'
import { esPunteroFino } from '@/utils/foco'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import type { ReauthPayload } from '@/types/admin'
import fieldStyles from '@/components/ui/Field/Field.module.css'
import styles from './IdentidadModal.module.css'

export type ModoIdentidadAdmin = 'hacer_admin' | 'quitar_admin' | 'eliminar'

interface IdentidadModalProps {
  isOpen: boolean
  modo: ModoIdentidadAdmin
  nombreObjetivo: string
  emailObjetivo: string | null
  telefonoObjetivo?: string | null
  loading: boolean
  errorMsg: string | null
  onClose: () => void
  onSubmit: (payload: { reauth: ReauthPayload; emailConfirmacion?: string }) => Promise<void> | void
}

export const IdentidadModal: React.FC<IdentidadModalProps> = ({
  isOpen,
  modo,
  nombreObjetivo,
  emailObjetivo,
  telefonoObjetivo,
  loading,
  errorMsg,
  onClose,
  onSubmit,
}) => {
  const { usuario: adminActual } = useAuth()
  const tienePassword = Boolean(adminActual?.password_configurada)

  const [emailConfirmacion, setEmailConfirmacion] = useState('')
  const [passwordActual, setPasswordActual] = useState('')
  const [googleError, setGoogleError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const formRef = useRef<HTMLFormElement>(null)

  const usaTelefonoComoIdentificador = !emailObjetivo && Boolean(telefonoObjetivo)
  const identificadorEsperado = (emailObjetivo || telefonoObjetivo || '').trim().toLowerCase()
  const emailIngresado = emailConfirmacion.trim().toLowerCase()
  const emailValido =
    modo !== 'eliminar' ||
    (identificadorEsperado ? emailIngresado === identificadorEsperado : emailIngresado.length > 0)
  const camposCompletos = emailValido && (!tienePassword || passwordActual.length > 0)

  const textoAccion =
    modo === 'hacer_admin'
      ? `Vas a darle permisos de admin a ${nombreObjetivo}.`
      : modo === 'quitar_admin'
      ? `Vas a quitarle los permisos de admin a ${nombreObjetivo}.`
      : `Vas a eliminar la cuenta de ${nombreObjetivo} y todos sus datos. No se puede deshacer.`

  const textoBotonPrincipal =
    modo === 'hacer_admin'
      ? 'Dar permisos'
      : modo === 'quitar_admin'
      ? 'Quitar permisos'
      : 'Eliminar cuenta'

  const enviarConPassword = async () => {
    if (loading) return
    const nuevos: Record<string, string> = {}
    if (!emailValido) {
      nuevos.email = usaTelefonoComoIdentificador
        ? 'Escribí el teléfono de la cuenta para confirmar.'
        : 'Escribí el correo de la cuenta para confirmar.'
    }
    if (tienePassword && !passwordActual) {
      nuevos.password_actual = 'Ingresá tu contraseña.'
    }
    if (Object.keys(nuevos).length > 0) {
      setFieldErrors(nuevos)
      const ids = [
        nuevos.email ? 'admin-identidad-email' : '',
        nuevos.password_actual ? 'admin-identidad-password' : '',
      ].filter(Boolean)
      enfocarPrimerError(formRef.current, ids)
      return
    }
    setFieldErrors({})
    setGoogleError(null)
    try {
      await onSubmit({
        reauth: { password_actual: passwordActual },
        emailConfirmacion: modo === 'eliminar' ? emailConfirmacion.trim() : undefined,
      })
    } catch (err: unknown) {
      const campos = erroresPorCampo(err)
      if (Object.keys(campos).length > 0) {
        setFieldErrors(campos)
        enfocarPrimerError(formRef.current, [
          ...Object.keys(campos),
          'admin-identidad-email',
          'admin-identidad-password',
        ])
      }
    }
  }

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (loading) return
    if (tienePassword) {
      void enviarConPassword()
    }
  }

  const mensajeErrorVisible = googleError || errorMsg

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Confirmá que sos vos"
      size="sm"
      footer={
        tienePassword ? (
          <ModalFooter
            secondary={
              <Button
                type="button"
                variant="secondary"
                fullWidth
                onClick={onClose}
                disabled={loading}
              >
                Cancelar
              </Button>
            }
            primary={
              <Button
                type="button"
                variant={modo === 'eliminar' ? 'danger' : 'primary'}
                fullWidth
                loading={loading}
                disabled={!camposCompletos}
                onClick={() => void enviarConPassword()}
              >
                {textoBotonPrincipal}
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
                onClick={onClose}
                disabled={loading}
              >
                Cancelar
              </Button>
            }
          />
        )
      }
    >
      <form ref={formRef} noValidate onSubmit={handleFormSubmit} data-modal-stack="">
        <p className={styles.introText} data-modal-block="">
          {textoAccion}
        </p>

        {modo === 'eliminar' && (
          <div className={styles.fieldGroup} data-modal-field="">
            <label htmlFor="admin-identidad-email" className={styles.fieldLabel}>
              {usaTelefonoComoIdentificador
                ? 'Escribí el teléfono de la cuenta'
                : 'Escribí el email de la cuenta'}
            </label>
            <Input
              id="admin-identidad-email"
              name="email"
              type={usaTelefonoComoIdentificador ? 'text' : 'email'}
              value={emailConfirmacion}
              onChange={(e) => {
                setEmailConfirmacion(e.target.value)
                if (fieldErrors.email) {
                  setFieldErrors((prev) => ({ ...prev, email: '' }))
                }
              }}
              placeholder={
                usaTelefonoComoIdentificador
                  ? (telefonoObjetivo ?? '+54 9 11 ...')
                  : (emailObjetivo ?? 'usuario@ejemplo.com')
              }
              autoComplete="off"
              aria-invalid={fieldErrors.email ? true : undefined}
              aria-describedby={
                fieldErrors.email ? 'admin-identidad-email-error' : undefined
              }
              autoFocus={esPunteroFino()}
              disabled={loading}
            />
            {fieldErrors.email && (
              <p id="admin-identidad-email-error" className={fieldStyles.error}>
                {fieldErrors.email}
              </p>
            )}
          </div>
        )}

        {tienePassword ? (
          <div className={styles.fieldGroup} data-modal-field="">
            <label htmlFor="admin-identidad-password" className={styles.fieldLabel}>
              Tu contraseña
            </label>
            <Input
              id="admin-identidad-password"
              name="password_actual"
              type="password"
              value={passwordActual}
              onChange={(e) => {
                setPasswordActual(e.target.value)
                if (fieldErrors.password_actual) {
                  setFieldErrors((prev) => ({ ...prev, password_actual: '' }))
                }
              }}
              autoComplete="current-password"
              aria-invalid={fieldErrors.password_actual ? true : undefined}
              aria-describedby={
                fieldErrors.password_actual
                  ? 'admin-identidad-password-error'
                  : undefined
              }
              autoFocus={modo !== 'eliminar' && esPunteroFino()}
              disabled={loading}
            />
            {fieldErrors.password_actual && (
              <p id="admin-identidad-password-error" className={fieldStyles.error}>
                {fieldErrors.password_actual}
              </p>
            )}
          </div>
        ) : (
          <div className={styles.googleSection} data-modal-block="">
            <p className={styles.googleHint}>Elegí tu cuenta de Google para confirmar.</p>
            <div className={!emailValido ? styles.googleDisabled : undefined}>
              <GoogleLoginButton
                onSuccess={({ credential }) => {
                  if (!emailValido || loading) return
                  setGoogleError(null)
                  void onSubmit({
                    reauth: { google_credential: credential },
                    emailConfirmacion: modo === 'eliminar' ? emailConfirmacion.trim() : undefined,
                  })
                }}
                onError={() => {
                  setGoogleError('No se pudo abrir Google. Probá de nuevo.')
                }}
              />
            </div>
          </div>
        )}

        {mensajeErrorVisible && (
          <p className={styles.errorText} role="alert" data-modal-block="">
            {mensajeErrorVisible}
          </p>
        )}
      </form>
    </Modal>
  )
}

export default IdentidadModal
