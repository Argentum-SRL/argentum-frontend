import React, { useState, useRef } from 'react'
import { esPunteroFino } from '@/utils/foco'
import { Eye, EyeOff, LogOut } from '@/components/ui/icons'
import type { Usuario } from '@/types'
import { useAuth } from '@/hooks/useAuth'
import { sileo } from 'sileo'
import usuarioService from '@/services/usuario.service'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import {
  getPasswordMissingError,
  validatePassword,
  validatePasswordConfirmation,
} from '@/utils/password.utils'
import AuthLayout from '@/components/auth/AuthLayout/AuthLayout'
import { Field, Button, IconButton } from '@/components/ui'
import styles from './CrearPasswordBloqueo.module.css'

interface Props {
  usuario: Usuario
}

export default function CrearPasswordBloqueo({ usuario }: Props) {
  const { updateUsuario, logout } = useAuth()

  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false)
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const [touched, setTouched] = useState<{ password?: boolean; confirm?: boolean }>({})
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({})
  const formRef = useRef<HTMLFormElement>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [errorShake, setErrorShake] = useState(false)

  const passwordError =
    serverErrors.password_nueva ||
    (hasSubmitted || touched.password ? getPasswordMissingError(password) : null)
  const confirmError =
    serverErrors.password_nueva_confirmacion ||
    (hasSubmitted || touched.confirm ? validatePasswordConfirmation(password, passwordConfirm) : null)

  const dispararShake = () => {
    setErrorShake(false)
    requestAnimationFrame(() => setErrorShake(true))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return
    setHasSubmitted(true)
    setServerErrors({})
    setErrorMsg(null)

    const pErr = validatePassword(password)
    const cErr = validatePasswordConfirmation(password, passwordConfirm)
    if (pErr || cErr) {
      const invalidos = [
        pErr ? 'password_nueva' : '',
        cErr ? 'password_nueva_confirmacion' : '',
      ].filter(Boolean)
      enfocarPrimerError(formRef.current, invalidos)
      dispararShake()
      return
    }

    setIsSubmitting(true)
    try {
      await usuarioService.actualizarPassword({
        password_nueva: password,
        password_nueva_confirmacion: passwordConfirm,
      })
      sileo.success({ title: 'Contraseña creada.' })
      updateUsuario({ ...usuario, password_configurada: true })
    } catch (err: unknown) {
      const porCampo = erroresPorCampo(err)
      if (Object.keys(porCampo).length > 0) {
        setServerErrors(porCampo)
        enfocarPrimerError(formRef.current, Object.keys(porCampo))
        dispararShake()
        return
      }
      const msg = getErrorMessage(
        err,
        'No se pudo guardar la contraseña. Revisá los datos y probá de nuevo.'
      )
      setErrorMsg(msg)
      dispararShake()
      sileo.error({ title: msg })
    } finally {
      setIsSubmitting(false)
    }
  }

  const formBlock = (
    <>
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
          id="bloqueo-nueva-pw"
          name="password_nueva"
          label="Nueva contraseña"
          type={showPassword ? 'text' : 'password'}
          value={password}
          onChange={(val) => {
            setPassword(val)
            if (serverErrors.password_nueva) setServerErrors((prev) => ({ ...prev, password_nueva: '' }))
            if (errorMsg) setErrorMsg(null)
          }}
          onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
          placeholder="Mínimo 8 caracteres"
          autoComplete="new-password"
          enterKeyHint="next"
          autoFocus={esPunteroFino()}
          maxLength={128}
          error={passwordError}
          disabled={isSubmitting}
          rightSlot={
            <IconButton
              variant="ghost"
              size="sm"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              aria-pressed={showPassword}
              disabled={isSubmitting}
            >
              {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </IconButton>
          }
        />

        <Field
          id="bloqueo-confirm-pw"
          name="password_nueva_confirmacion"
          label="Confirmar contraseña"
          type={showPasswordConfirm ? 'text' : 'password'}
          value={passwordConfirm}
          onChange={(val) => {
            setPasswordConfirm(val)
            if (serverErrors.password_nueva_confirmacion) {
              setServerErrors((prev) => ({ ...prev, password_nueva_confirmacion: '' }))
            }
            if (errorMsg) setErrorMsg(null)
          }}
          onBlur={() => setTouched((prev) => ({ ...prev, confirm: true }))}
          placeholder="Repetí tu contraseña"
          autoComplete="new-password"
          enterKeyHint="done"
          maxLength={128}
          error={confirmError}
          disabled={isSubmitting}
          rightSlot={
            <IconButton
              variant="ghost"
              size="sm"
              onClick={() => setShowPasswordConfirm((v) => !v)}
              aria-label={showPasswordConfirm ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              aria-pressed={showPasswordConfirm}
              disabled={isSubmitting}
            >
              {showPasswordConfirm ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </IconButton>
          }
        />

        {errorMsg && (
          <p className={styles.error} role="alert">
            {errorMsg}
          </p>
        )}

        <Button
          type="submit"
          size="md"
          shape="pill"
          loading={isSubmitting}
          fullWidth
          style={{ marginTop: 'var(--space-sm)' }}
        >
          Guardar contraseña
        </Button>
      </form>

      <div className={styles.logoutWrap}>
        <Button
          variant="ghost"
          size="sm"
          shape="pill"
          leftIcon={<LogOut size={14} />}
          onClick={() => logout()}
          disabled={isSubmitting}
        >
          Cerrar sesión
        </Button>
      </div>
    </>
  )

  return (
    <AuthLayout
      title="Creá tu contraseña"
      mobileTitle="Creá tu contraseña"
      mobileSubtitle="Un último paso antes de entrar a tu cuenta."
    >
      {formBlock}
      <p className={styles.footer}>
        Podés cambiarla en cualquier momento desde tu perfil.
      </p>
    </AuthLayout>
  )
}
