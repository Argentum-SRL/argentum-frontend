import React, { useRef, useState } from 'react'
import { AlertCircle, Eye, EyeOff } from '@/components/ui/icons'
import type { Usuario } from '@/types'
import usuarioService from '@/services/usuario.service'
import { sileo } from 'sileo'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import { validarFechaNacimiento } from '@/utils/fechaNacimiento'
import {
  Modal,
  Field,
  DateInput,
  SelectInput,
  Button,
  IconButton,
  ModalFooter,
  type SelectOption,
} from '@/components/ui'
import modalStyles from '@/components/ui/Modal/Modal.module.css'
import styles from '../PerfilPage.module.css'

const OPCIONES_SEXO: SelectOption[] = [
  { value: '', label: 'Seleccionar...' },
  { value: 'masculino', label: 'Masculino' },
  { value: 'femenino', label: 'Femenino' },
  { value: 'no_binario', label: 'No binario' },
  { value: 'prefiero_no_decir', label: 'Prefiero no decirlo' },
]

interface EditModalsProps {
  activeModal: 'datos' | 'email' | null
  onClose: () => void
  usuario: Usuario | null
  updateUsuario: (u: Usuario) => void
}

// ── 1. Formulario de Datos Personales (Diseño TransaccionModal) ──────────────────────────
const DatosPersonalesForm: React.FC<{
  usuario: Usuario | null
  onClose: () => void
  updateUsuario: (u: Usuario) => void
}> = ({ usuario, onClose, updateUsuario }) => {
  const [isSaving, setIsSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const [touched, setTouched] = useState<{ nombre?: boolean; apellido?: boolean }>({})
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({})
  const formRef = useRef<HTMLFormElement>(null)

  const [formDatos, setFormDatos] = useState({
    nombre: usuario?.nombre || '',
    apellido: usuario?.apellido || '',
    fecha_nacimiento: usuario?.fecha_nacimiento || '',
    sexo: usuario?.sexo || '',
  })
  const [fechaTexto, setFechaTexto] = useState(usuario?.fecha_nacimiento || '')

  const validarNombre = (val: string): string | null => {
    const limpio = val.trim()
    if (!limpio || limpio.length < 2) return 'El nombre debe tener al menos 2 caracteres.'
    return null
  }

  const validarApellido = (val: string): string | null => {
    const limpio = val.trim()
    if (!limpio || limpio.length < 2) return 'El apellido debe tener al menos 2 caracteres.'
    return null
  }

  const entradaFechaActual = fechaTexto.trim() || formDatos.fecha_nacimiento
  const nombreError =
    serverErrors.nombre || (hasSubmitted || touched.nombre ? validarNombre(formDatos.nombre) : null)
  const apellidoError =
    serverErrors.apellido ||
    (hasSubmitted || touched.apellido ? validarApellido(formDatos.apellido) : null)
  const fechaError =
    serverErrors.fecha_nacimiento ||
    (hasSubmitted && entradaFechaActual ? validarFechaNacimiento(entradaFechaActual) : null)
  const sexoError = serverErrors.sexo || null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSaving) return
    setHasSubmitted(true)
    setErrorMsg(null)
    setServerErrors({})

    const nombreLimpio = formDatos.nombre.trim()
    const apellidoLimpio = formDatos.apellido.trim()
    const errNombre = validarNombre(formDatos.nombre)
    const errApellido = validarApellido(formDatos.apellido)
    const entradaFecha = fechaTexto.trim() || formDatos.fecha_nacimiento
    const errFecha = entradaFecha ? validarFechaNacimiento(entradaFecha) : null

    if (errNombre || errApellido || errFecha) {
      const invalidos = [
        errNombre ? 'nombre' : '',
        errApellido ? 'apellido' : '',
        errFecha ? 'modal-nacimiento' : '',
      ].filter(Boolean)
      enfocarPrimerError(formRef.current, invalidos)
      return
    }

    setIsSaving(true)
    try {
      const updated = await usuarioService.actualizarDatosPersonales({
        nombre: nombreLimpio,
        apellido: apellidoLimpio,
        fecha_nacimiento: formDatos.fecha_nacimiento || null,
        sexo: formDatos.sexo || null,
      })
      updateUsuario(updated)
      sileo.success({ title: 'Datos personales actualizados.' })
      onClose()
    } catch (err: unknown) {
      const porCampo = erroresPorCampo(err)
      if (Object.keys(porCampo).length > 0) {
        setServerErrors(porCampo)
        const ids = [
          porCampo.nombre ? 'nombre' : '',
          porCampo.apellido ? 'apellido' : '',
          porCampo.fecha_nacimiento ? 'modal-nacimiento' : '',
          porCampo.sexo ? 'modal-sexo' : '',
          ...Object.keys(porCampo),
        ].filter(Boolean)
        enfocarPrimerError(formRef.current, ids)
        return
      }
      const msg = getErrorMessage(
        err,
        'No se pudieron actualizar los datos personales. Probá de nuevo.'
      )
      setErrorMsg(msg)
      sileo.error({ title: msg })
    } finally {
      setIsSaving(false)
    }
  }

  const maxBirthDate = (() => {
    const d = new Date()
    d.setFullYear(d.getFullYear() - 18)
    return d.toISOString().split('T')[0]
  })()

  const minBirthDate = (() => {
    const d = new Date()
    d.setFullYear(d.getFullYear() - 120)
    return d.toISOString().split('T')[0]
  })()

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className={styles.formContainer}
      data-modal-frame
    >
      <div className={`${styles.formBody} ${styles.formBodyWithHeader}`}>
        <div className={styles.formHeader}>
          <div className={styles.headerLeft}>
            <h2 className={styles.headerTitle}>Editar datos personales</h2>
          </div>
          <div className={styles.headerRightActions}>
            <IconButton
              variant="close"
              size="md"
              onClick={onClose}
              title="Cerrar"
              aria-label="Cerrar"
            />
          </div>
        </div>

        {errorMsg && (
          <div className={styles.modalAlertError} role="alert">
            <AlertCircle size={15} aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className={styles.formFields} data-modal-stack>
          <div data-modal-block className={styles.modalStackBlock}>
            <div className={styles.formRowDual}>
              <Field
                id="modal-nombre"
                name="nombre"
                label="Nombre"
                type="text"
                autoComplete="given-name"
                autoCapitalize="words"
                enterKeyHint="next"
                maxLength={100}
                value={formDatos.nombre}
                onChange={(val) => {
                  setFormDatos((prev) => ({ ...prev, nombre: val }))
                  if (serverErrors.nombre) setServerErrors((prev) => ({ ...prev, nombre: '' }))
                  if (errorMsg) setErrorMsg(null)
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, nombre: true }))}
                error={nombreError}
                placeholder="Ej: Tester"
                className={styles.modalField}
              />
              <Field
                id="modal-apellido"
                name="apellido"
                label="Apellido"
                type="text"
                autoComplete="family-name"
                autoCapitalize="words"
                enterKeyHint="next"
                maxLength={100}
                value={formDatos.apellido}
                onChange={(val) => {
                  setFormDatos((prev) => ({ ...prev, apellido: val }))
                  if (serverErrors.apellido) setServerErrors((prev) => ({ ...prev, apellido: '' }))
                  if (errorMsg) setErrorMsg(null)
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, apellido: true }))}
                error={apellidoError}
                placeholder="Ej: Argentum"
                className={styles.modalField}
              />
            </div>

            <div className={styles.formField}>
              <label htmlFor="modal-nacimiento" className={styles.fieldLabel}>
                Fecha de nacimiento
              </label>
              <DateInput
                id="modal-nacimiento"
                value={formDatos.fecha_nacimiento}
                min={minBirthDate}
                max={maxBirthDate}
                pedirAnio
                onChange={(val) => {
                  setFormDatos((prev) => ({ ...prev, fecha_nacimiento: val }))
                  if (serverErrors.fecha_nacimiento) {
                    setServerErrors((prev) => ({ ...prev, fecha_nacimiento: '' }))
                  }
                }}
                onTextChange={(txt) => setFechaTexto(txt)}
                error={fechaError || undefined}
              />
            </div>

            <div className={styles.formField}>
              <label htmlFor="modal-sexo" className={styles.fieldLabel}>
                Sexo / Género
              </label>
              <SelectInput
                id="modal-sexo"
                value={formDatos.sexo}
                onChange={(val) => {
                  setFormDatos((prev) => ({ ...prev, sexo: val }))
                  if (serverErrors.sexo) setServerErrors((prev) => ({ ...prev, sexo: '' }))
                }}
                options={OPCIONES_SEXO}
                placeholder="Seleccionar..."
                error={sexoError || undefined}
              />
            </div>
          </div>
        </div>
      </div>

      <div className={modalStyles.footer}>
        <ModalFooter
          secondary={
            <Button
              type="button"
              variant="secondary"
              fullWidth
              onClick={onClose}
              disabled={isSaving}
            >
              Cancelar
            </Button>
          }
          primary={
            <Button type="submit" variant="primary" fullWidth loading={isSaving}>
              Guardar cambios
            </Button>
          }
        />
      </div>
    </form>
  )
}

// ── 2. Formulario de Email (Diseño TransaccionModal) ──────────────────────────
const EmailForm: React.FC<{
  usuario: Usuario | null
  onClose: () => void
}> = ({ usuario, onClose }) => {
  const [isSaving, setIsSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const [touched, setTouched] = useState<{ email?: boolean; password?: boolean }>({})
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({})
  const formRef = useRef<HTMLFormElement>(null)

  const [emailNuevo, setEmailNuevo] = useState(usuario?.email || '')
  const [passwordActual, setPasswordActual] = useState('')

  const hasPassword = !!(usuario?.password_configurada && usuario?.auth_provider !== 'google')

  const validarEmailNuevo = (val: string): string | null => {
    const emailLimpio = val.trim().toLowerCase()
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(emailLimpio)) {
      return 'Ingresá un correo electrónico válido (ej: nombre@dominio.com).'
    }
    if (usuario?.email && emailLimpio === usuario.email.toLowerCase()) {
      return 'El correo ingresado es idéntico a tu correo actual.'
    }
    return null
  }

  const validarPasswordActual = (val: string): string | null => {
    if (hasPassword && !val.trim()) {
      return 'Ingresá tu contraseña actual para confirmar la modificación de tu email.'
    }
    return null
  }

  const emailError =
    serverErrors.email_nuevo ||
    serverErrors.email ||
    (hasSubmitted || touched.email ? validarEmailNuevo(emailNuevo) : null)
  const passwordError =
    serverErrors.password_actual ||
    (hasSubmitted || touched.password ? validarPasswordActual(passwordActual) : null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSaving) return
    setHasSubmitted(true)
    setErrorMsg(null)
    setServerErrors({})

    const emailLimpio = emailNuevo.trim().toLowerCase()
    const errEmail = validarEmailNuevo(emailNuevo)
    const errPassword = validarPasswordActual(passwordActual)

    if (errEmail || errPassword) {
      const invalidos = [
        errEmail ? 'email_nuevo' : '',
        errPassword ? 'password_actual' : '',
      ].filter(Boolean)
      enfocarPrimerError(formRef.current, invalidos)
      return
    }

    setIsSaving(true)
    try {
      await usuarioService.actualizarEmail({
        email_nuevo: emailLimpio,
        password_actual: hasPassword ? passwordActual : undefined,
      })
      sileo.success({
        title: `Se mandó un mail a ${emailLimpio}. Tocá el link para terminar el cambio.`,
      })
      onClose()
    } catch (err: unknown) {
      const porCampo = erroresPorCampo(err)
      if (Object.keys(porCampo).length > 0) {
        setServerErrors(porCampo)
        const ids = Object.keys(porCampo).map((c) => (c === 'email' ? 'email_nuevo' : c))
        enfocarPrimerError(formRef.current, ids)
        return
      }
      const msg = getErrorMessage(
        err,
        'No se pudo actualizar el email. Revisá los datos y probá de nuevo.'
      )
      setErrorMsg(msg)
      sileo.error({ title: msg })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className={styles.formContainer}
      data-modal-frame
    >
      <div className={`${styles.formBody} ${styles.formBodyWithHeader}`}>
        <div className={styles.formHeader}>
          <div className={styles.headerLeft}>
            <h2 className={styles.headerTitle}>Actualizar correo electrónico</h2>
          </div>
          <div className={styles.headerRightActions}>
            <IconButton
              variant="close"
              size="md"
              onClick={onClose}
              title="Cerrar"
              aria-label="Cerrar"
            />
          </div>
        </div>

        {errorMsg && (
          <div className={styles.modalAlertError} role="alert">
            <AlertCircle size={15} aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className={styles.formFields} data-modal-stack>
          <div data-modal-block className={styles.modalStackBlock}>
            <Field
              id="modal-email-nuevo"
              name="email_nuevo"
              label="Nuevo correo electrónico"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="next"
              value={emailNuevo}
              onChange={(val) => {
                setEmailNuevo(val)
                if (serverErrors.email_nuevo || serverErrors.email) {
                  setServerErrors((prev) => ({ ...prev, email_nuevo: '', email: '' }))
                }
                if (errorMsg) setErrorMsg(null)
              }}
              onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
              error={emailError}
              placeholder="nombre@ejemplo.com"
              hint="Enviaremos un código de seguridad de 6 dígitos a esta nueva casilla."
              className={styles.modalField}
            />

            {hasPassword && (
              <Field
                id="modal-email-pw"
                name="password_actual"
                label="Contraseña actual"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                enterKeyHint="done"
                value={passwordActual}
                onChange={(val) => {
                  setPasswordActual(val)
                  if (serverErrors.password_actual) {
                    setServerErrors((prev) => ({ ...prev, password_actual: '' }))
                  }
                  if (errorMsg) setErrorMsg(null)
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                error={passwordError}
                placeholder="Ingresá tu contraseña"
                className={styles.modalField}
                rightSlot={
                  <IconButton
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                  </IconButton>
                }
              />
            )}
          </div>
        </div>
      </div>

      <div className={modalStyles.footer}>
        <ModalFooter
          secondary={
            <Button
              type="button"
              variant="secondary"
              fullWidth
              onClick={onClose}
              disabled={isSaving}
            >
              Cancelar
            </Button>
          }
          primary={
            <Button type="submit" variant="primary" fullWidth loading={isSaving}>
              Actualizar y verificar
            </Button>
          }
        />
      </div>
    </form>
  )
}

// ── Modal Maestro ─────────────────────────────────────────────────────────────
export const EditModals: React.FC<EditModalsProps> = ({
  activeModal,
  onClose,
  usuario,
  updateUsuario,
}) => {
  return (
    <Modal
      isOpen={!!activeModal}
      onClose={onClose}
      showHeader={false}
      noPadding
      autoHeight
      size="md"
      ariaLabel={
        activeModal === 'datos'
          ? 'Editar datos personales'
          : activeModal === 'email'
          ? 'Actualizar correo electrónico'
          : 'Editar perfil'
      }
    >
      <div className={styles.modalRoot}>
        {activeModal === 'datos' && (
          <DatosPersonalesForm
            usuario={usuario}
            onClose={onClose}
            updateUsuario={updateUsuario}
          />
        )}

        {activeModal === 'email' && (
          <EmailForm
            usuario={usuario}
            onClose={onClose}
          />
        )}
      </div>
    </Modal>
  )
}
