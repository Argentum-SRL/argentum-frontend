import React, { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Shield,
  Key,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Save,
  Check,
  Edit3,
  MessageSquare,
  Unlink,
  LogOut,
  Download,
  Lock,
  Trash2,
} from '@/components/ui/icons'
import type { Usuario, MetodosLogin } from '@/types'
import { formatearTelefonoVisual } from '@/utils/telefono.utils'
import usuarioService from '@/services/usuario.service'
import authService from '@/services/auth.service'
import { nombreArchivoMisDatos } from '@/utils/misDatos'
import { useAuth } from '@/hooks/useAuth'
import { useViewport } from '@/hooks/useViewport'
import { sileo } from 'sileo'
import { useModal } from '@/hooks/useModal'
import { getErrorMessage } from '@/utils/errorMessages'
import { leerErrorDescarga } from '@/utils/errorDescarga'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import { getPasswordRequirements, validatePassword, validatePasswordConfirmation } from '@/utils/password.utils'
import { EliminarCuentaModal } from './EliminarCuentaModal'
import perfilStyles from '../PerfilPage.module.css'
import localStyles from './TabSeguridad.module.css'
import { Button, Collapsible, Field, IconButton, Switch, PerfilSeguridadSkeleton } from '@/components/ui'

interface TabSeguridadProps {
  usuario: Usuario | null
  metodosLogin?: MetodosLogin | null
  loadingMetodos?: boolean
  updateUsuario: (u: Usuario) => void
  onEditEmail: () => void
  onVerificarEmail: () => void
}

export const TabSeguridad: React.FC<TabSeguridadProps> = ({
  usuario,
  metodosLogin,
  loadingMetodos = false,
  updateUsuario,
  onEditEmail,
  onVerificarEmail,
}) => {
  const navigate = useNavigate()
  const { logout } = useAuth()
  const { confirm } = useModal()
  const { esCelular } = useViewport()

  // ── Password Editing & State ─────────────────────────────────────────────
  const [isEditingPassword, setIsEditingPassword] = useState(false)
  const [passwordActual, setPasswordActual] = useState('')
  const [passwordNueva, setPasswordNueva] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [showPwActual, setShowPwActual] = useState(false)
  const [showPwNueva, setShowPwNueva] = useState(false)
  const [showPwConfirm, setShowPwConfirm] = useState(false)
  const [touchedPw, setTouchedPw] = useState<{ actual?: boolean; nueva?: boolean; confirm?: boolean }>({})
  const [isSavingPw, setIsSavingPw] = useState(false)
  const [pwError, setPwError] = useState<string | null>(null)

  // Password validations
  const reqs = getPasswordRequirements(passwordNueva, passwordConfirm)
  const isPwValid = reqs.length && reqs.maxBytes && reqs.maxLength && reqs.upper && reqs.lower && reqs.number && reqs.match

  const handleCancelPassword = () => {
    setIsEditingPassword(false)
    setPasswordActual('')
    setPasswordNueva('')
    setPasswordConfirm('')
    setShowPwActual(false)
    setShowPwNueva(false)
    setShowPwConfirm(false)
    setTouchedPw({})
    setPwError(null)
    setFieldErrors({})
  }

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const pwFormRef = useRef<HTMLFormElement>(null)

  const validarPwActual = (val: string): string | null =>
    usuario?.password_configurada && !val.trim()
      ? 'Ingresá tu contraseña actual para confirmar el cambio.'
      : null

  const validarPwNueva = (val: string): string | null => {
    if (usuario?.password_configurada && passwordActual && passwordActual === val) {
      return 'La nueva contraseña no puede ser idéntica a tu contraseña actual.'
    }
    return validatePassword(val)
  }

  const validarPwConfirm = (val: string): string | null =>
    validatePasswordConfirmation(passwordNueva, val)

  const pwActualError =
    fieldErrors.password_actual || (touchedPw.actual ? validarPwActual(passwordActual) : null)
  const pwNuevaError =
    fieldErrors.password_nueva || (touchedPw.nueva ? validarPwNueva(passwordNueva) : null)
  const pwConfirmError =
    fieldErrors.password_nueva_confirmacion ||
    (touchedPw.confirm ? validarPwConfirm(passwordConfirm) : null)

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSavingPw) return
    setPwError(null)
    setFieldErrors({})

    const nuevos: Record<string, string> = {}
    if (usuario?.password_configurada && !passwordActual.trim()) {
      nuevos.password_actual =
        'Ingresá tu contraseña actual para confirmar el cambio.'
    } else if (usuario?.password_configurada && passwordActual === passwordNueva) {
      nuevos.password_nueva =
        'La nueva contraseña no puede ser idéntica a tu contraseña actual.'
    }

    const pErr = validatePassword(passwordNueva)
    if (pErr && !nuevos.password_nueva) {
      nuevos.password_nueva = pErr
    }

    const cpErr = validatePasswordConfirmation(passwordNueva, passwordConfirm)
    if (cpErr) {
      nuevos.password_nueva_confirmacion = cpErr
    }

    if (Object.keys(nuevos).length > 0) {
      setFieldErrors(nuevos)
      const ids = [
        nuevos.password_actual ? 'pw-actual-input' : '',
        nuevos.password_nueva ? 'pw-nueva-input' : '',
        nuevos.password_nueva_confirmacion ? 'pw-confirm-input' : '',
      ].filter(Boolean)
      enfocarPrimerError(pwFormRef.current, ids)
      return
    }

    setIsSavingPw(true)
    try {
      await usuarioService.actualizarPassword({
        password_actual: passwordActual || undefined,
        password_nueva: passwordNueva,
        password_nueva_confirmacion: passwordConfirm,
      })
      sileo.success({ title: 'Contraseña actualizada.' })
      handleCancelPassword()
      if (usuario) {
        updateUsuario({ ...usuario, password_configurada: true })
      }
    } catch (err: unknown) {
      const campos = erroresPorCampo(err)
      if (Object.keys(campos).length > 0) {
        setFieldErrors(campos)
        const ids = [
          campos.password_actual ? 'pw-actual-input' : '',
          campos.password_nueva ? 'pw-nueva-input' : '',
          campos.password_nueva_confirmacion ? 'pw-confirm-input' : '',
          ...Object.keys(campos),
        ].filter(Boolean)
        enfocarPrimerError(pwFormRef.current, ids)
      } else {
        const msg = getErrorMessage(
          err,
          'No se pudo cambiar la contraseña. Revisá la contraseña actual.'
        )
        setPwError(msg)
        sileo.error({ title: msg })
      }
    } finally {
      setIsSavingPw(false)
    }
  }

  // ── WhatsApp Actions & Privacidad ───────────────────────────────────────
  const [isDesvinculando, setIsDesvinculando] = useState(false)
  const serverPermiso = Boolean(usuario?.permiso_lectura_mensajes_en)
  const [prevServerPermiso, setPrevServerPermiso] = useState(serverPermiso)
  const [permisoMensajes, setPermisoMensajes] = useState<boolean>(serverPermiso)
  const [isSavingSecurity, setIsSavingSecurity] = useState(false)
  const [isEliminarModalOpen, setIsEliminarModalOpen] = useState(false)

  if (serverPermiso !== prevServerPermiso) {
    setPrevServerPermiso(serverPermiso)
    setPermisoMensajes(serverPermiso)
  }

  const isDirty = permisoMensajes !== serverPermiso

  const handleDesvincular = () => {
    confirm({
      title: '¿Desvincular WhatsApp?',
      description:
        'Dejarás de recibir notificaciones y no podrás registrar gastos ni consultar tus finanzas desde tu chat de WhatsApp hasta volver a vincular un número.',
      variant: 'danger',
      confirmLabel: 'Desvincular WhatsApp',
      onConfirm: async () => {
        setIsDesvinculando(true)
        try {
          const usuarioActualizado = await usuarioService.desvincularTelefono()
          updateUsuario(usuarioActualizado)
          sileo.success({ title: 'WhatsApp desvinculado.' })
        } catch (err: unknown) {
                    sileo.error({
            title: getErrorMessage(err, 'No se pudo desvincular tu WhatsApp. Probá de nuevo.'),
          })
        } finally {
          setIsDesvinculando(false)
        }
      },
    })
  }

  const handleTogglePermisoMensajes = (checked: boolean) => {
    setPermisoMensajes(checked)
  }

  const handleSaveAll = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!isDirty || isSavingSecurity) return

    setIsSavingSecurity(true)
    try {
      if (permisoMensajes !== Boolean(usuario?.permiso_lectura_mensajes_en)) {
        const usuarioActualizado = await usuarioService.actualizarPermisoMensajes(permisoMensajes)
        updateUsuario(usuarioActualizado)
      }
      sileo.success({ title: 'Preferencias de seguridad guardadas.' })
    } catch (err: unknown) {
            sileo.error({
        title: getErrorMessage(err, 'No se pudieron guardar las preferencias. Probá de nuevo.'),
      })
    } finally {
      setIsSavingSecurity(false)
    }
  }

  // ── Sesiones y Descarga de Datos ─────────────────────────────────────────
  const [isDownloading, setIsDownloading] = useState(false)

  const handleCerrarSesiones = () => {
    confirm({
      title: '¿Cerrar sesión en todos los dispositivos?',
      description: 'Vas a tener que volver a iniciar sesión en todos los navegadores y teléfonos, incluido este.',
      variant: 'danger',
      confirmLabel: 'Cerrar sesiones',
      onConfirm: async () => {
        try {
          await authService.cerrarSesionEnTodos()
          await logout()
        } catch (err: unknown) {
          sileo.error({
            title: getErrorMessage(err, 'No se pudieron cerrar las sesiones. Probá de nuevo.'),
          })
        }
      },
    })
  }

  const handleDescargarMisDatos = async () => {
    setIsDownloading(true)
    try {
      const blob = await usuarioService.descargarMisDatos()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = nombreArchivoMisDatos(new Date())
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      sileo.success({ title: 'Datos descargados.' })
    } catch (err: unknown) {
      const titulo = await leerErrorDescarga(
        err,
        'No se pudo armar el archivo. Probá de nuevo en unos minutos.',
      )
      sileo.error({ title: titulo })
    } finally {
      setIsDownloading(false)
    }
  }

  // Mostrar skeleton mientras cargan los métodos de acceso por primera vez
  if (loadingMetodos && !metodosLogin) {
    return <PerfilSeguridadSkeleton />
  }

  // Orden DOM alineado al orden visual en móvil (primario arriba) y escritorio (primario a la derecha)
  const btnCancelarPassword = (
    <Button
      variant="secondary"
      size="sm"
      onClick={handleCancelPassword}
      disabled={isSavingPw}
    >
      Cancelar
    </Button>
  )
  const btnGuardarPassword = (
    <Button
      type="submit"
      variant="primary"
      size="sm"
      disabled={!isPwValid}
      loading={isSavingPw}
      leftIcon={<Save size={14} />}
    >
      {usuario?.password_configurada
        ? 'Actualizar contraseña'
        : 'Crear contraseña'}
    </Button>
  )

  return (
    <div className={localStyles.tabContainer}>
      <div className={localStyles.tabForm}>
        {/* ── Grid Principal Superior (2 Columnas en Desktop) ──────────────── */}
        <div className={`${localStyles.mainGrid} ${isEditingPassword ? localStyles.mainGridEditing : ''}`}>
          {/* Card 1: Acceso y Autenticación */}
          <section className={perfilStyles.sectionCard}>
            <div className={perfilStyles.sectionHeader}>
              <div className={perfilStyles.sectionIconWrap} style={{ color: 'var(--info)' }}>
                <Shield size={18} />
              </div>
              <div className={perfilStyles.sectionHeaderText}>
                <h3>Acceso y credenciales</h3>
              </div>
            </div>

            <div className={localStyles.cardStack}>
              {/* Row: Correo Electrónico */}
              <div className={localStyles.securityRow}>
                <div className={localStyles.rowInfo}>
                  <div className={localStyles.rowLabelGroup}>
                    <span className={localStyles.rowLabel}>Correo electrónico</span>
                    {usuario?.email_verificado ? (
                      <span className={localStyles.badgeVerified}>
                        <CheckCircle2 size={11} /> Verificado
                      </span>
                    ) : (
                      <span className={localStyles.badgePending}>
                        <AlertCircle size={11} /> Pendiente
                      </span>
                    )}
                  </div>
                  <span className={localStyles.rowSubtitle}>
                    {usuario?.email || 'Sin correo asignado'}
                  </span>
                </div>

                <div className={localStyles.rowActions}>
                  {!usuario?.email_verificado && usuario?.email && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={onVerificarEmail}
                    >
                      Reenviar código
                    </Button>
                  )}
                  {usuario?.auth_provider !== 'google' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<Edit3 size={14} />}
                      onClick={onEditEmail}
                      title="Cambiar correo electrónico"
                    >
                      Cambiar
                    </Button>
                  )}
                </div>
              </div>

              {/* Row: Contraseña de Acceso */}
              <div className={`${localStyles.securityRow} ${isEditingPassword ? localStyles.securityRowExpandable : ''}`}>
                <div className={localStyles.securityRowHeader}>
                  <div className={localStyles.rowInfo}>
                    <div className={localStyles.rowLabelGroup}>
                      <span className={localStyles.rowLabel}>Contraseña de la cuenta</span>
                      {usuario?.password_configurada ? (
                        <span className={localStyles.badgeVerified}>
                          <CheckCircle2 size={11} /> Configurada
                        </span>
                      ) : (
                        <span className={localStyles.badgePending}>
                          <AlertCircle size={11} /> Sin configurar
                        </span>
                      )}
                    </div>
                    <span className={localStyles.rowSubtitle}>
                      {usuario?.password_configurada
                        ? '•••••••• • Protegida con cifrado seguro'
                        : 'Acceso directo mediante Google OAuth'}
                    </span>
                  </div>

                  {!isEditingPassword && (
                    <div className={localStyles.rowActions}>
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<Key size={14} />}
                        onClick={() => setIsEditingPassword(true)}
                      >
                        {usuario?.password_configurada ? 'Cambiar contraseña' : 'Crear contraseña'}
                      </Button>
                    </div>
                  )}
                </div>

                {/* Formulario Expandible de Contraseña */}
                <Collapsible open={isEditingPassword}>
                  <form
                    ref={pwFormRef}
                    onSubmit={handleSavePassword}
                    noValidate
                    className={localStyles.passwordExpandPanel}
                  >
                    {pwError && (
                      <div className={localStyles.alertError} role="alert">
                        <AlertCircle size={14} aria-hidden="true" />
                        <span>{pwError}</span>
                      </div>
                    )}

                    {usuario?.password_configurada && (
                      <Field
                        id="pw-actual-input"
                        name="password_actual"
                        label="Contraseña actual"
                        type={showPwActual ? 'text' : 'password'}
                        autoComplete="current-password"
                        enterKeyHint="next"
                        value={passwordActual}
                        onChange={(val) => {
                          setPasswordActual(val)
                          if (fieldErrors.password_actual) {
                            setFieldErrors((p) => ({ ...p, password_actual: '' }))
                          }
                          if (pwError) setPwError(null)
                        }}
                        onBlur={() => setTouchedPw((prev) => ({ ...prev, actual: true }))}
                        error={pwActualError}
                        placeholder="Ingresá tu contraseña actual"
                        className={localStyles.pwField}
                        rightSlot={
                          <IconButton
                            variant="ghost"
                            size="sm"
                            onClick={() => setShowPwActual((v) => !v)}
                            aria-label={showPwActual ? 'Ocultar contraseña actual' : 'Mostrar contraseña actual'}
                            aria-pressed={showPwActual}
                          >
                            {showPwActual ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                          </IconButton>
                        }
                      />
                    )}

                    <Field
                      id="pw-nueva-input"
                      name="password_nueva"
                      label="Nueva contraseña"
                      type={showPwNueva ? 'text' : 'password'}
                      autoComplete="new-password"
                      enterKeyHint="next"
                      value={passwordNueva}
                      onChange={(val) => {
                        setPasswordNueva(val)
                        if (fieldErrors.password_nueva) {
                          setFieldErrors((p) => ({ ...p, password_nueva: '' }))
                        }
                        if (pwError) setPwError(null)
                      }}
                      onBlur={() => setTouchedPw((prev) => ({ ...prev, nueva: true }))}
                      error={pwNuevaError}
                      placeholder="Ingresá tu nueva contraseña"
                      className={localStyles.pwField}
                      rightSlot={
                        <IconButton
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowPwNueva((v) => !v)}
                          aria-label={showPwNueva ? 'Ocultar nueva contraseña' : 'Mostrar nueva contraseña'}
                          aria-pressed={showPwNueva}
                        >
                          {showPwNueva ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                        </IconButton>
                      }
                    />

                    <Field
                      id="pw-confirm-input"
                      name="password_nueva_confirmacion"
                      label="Confirmar nueva contraseña"
                      type={showPwConfirm ? 'text' : 'password'}
                      autoComplete="new-password"
                      enterKeyHint="done"
                      value={passwordConfirm}
                      onChange={(val) => {
                        setPasswordConfirm(val)
                        if (fieldErrors.password_nueva_confirmacion) {
                          setFieldErrors((p) => ({
                            ...p,
                            password_nueva_confirmacion: '',
                          }))
                        }
                        if (pwError) setPwError(null)
                      }}
                      onBlur={() => setTouchedPw((prev) => ({ ...prev, confirm: true }))}
                      error={pwConfirmError}
                      placeholder="Repetí la nueva contraseña"
                      className={localStyles.pwField}
                      rightSlot={
                        <IconButton
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowPwConfirm((v) => !v)}
                          aria-label={
                            showPwConfirm
                              ? 'Ocultar confirmación de contraseña'
                              : 'Mostrar confirmación de contraseña'
                          }
                          aria-pressed={showPwConfirm}
                        >
                          {showPwConfirm ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                        </IconButton>
                      }
                    />

                    {/* Requisitos de seguridad */}
                    {(passwordNueva.length > 0 || passwordConfirm.length > 0) && !isPwValid && (
                      <div className={localStyles.reqChecklist}>
                        <span className={localStyles.reqTitle}>Requisitos de seguridad:</span>
                        <div className={localStyles.reqGrid}>
                          <div className={`${localStyles.reqItem} ${reqs.length ? localStyles.reqPassed : ''}`}>
                            {reqs.length ? <Check size={12} /> : <span className={localStyles.reqDot} />}
                            <span>Mínimo 8 caracteres</span>
                          </div>
                          <div className={`${localStyles.reqItem} ${reqs.upper ? localStyles.reqPassed : ''}`}>
                            {reqs.upper ? <Check size={12} /> : <span className={localStyles.reqDot} />}
                            <span>Al menos una mayúscula</span>
                          </div>
                          <div className={`${localStyles.reqItem} ${reqs.lower ? localStyles.reqPassed : ''}`}>
                            {reqs.lower ? <Check size={12} /> : <span className={localStyles.reqDot} />}
                            <span>Al menos una minúscula</span>
                          </div>
                          <div className={`${localStyles.reqItem} ${reqs.number ? localStyles.reqPassed : ''}`}>
                            {reqs.number ? <Check size={12} /> : <span className={localStyles.reqDot} />}
                            <span>Al menos un número</span>
                          </div>
                          <div className={`${localStyles.reqItem} ${reqs.match ? localStyles.reqPassed : ''}`}>
                            {reqs.match ? <Check size={12} /> : <span className={localStyles.reqDot} />}
                            <span>Las contraseñas coinciden</span>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className={localStyles.formActions}>
                      {esCelular ? (
                        <>
                          {btnGuardarPassword}
                          {btnCancelarPassword}
                        </>
                      ) : (
                        <>
                          {btnCancelarPassword}
                          {btnGuardarPassword}
                        </>
                      )}
                    </div>
                  </form>
                </Collapsible>
              </div>

              {/* Row: Cuenta vinculada de Google */}
              {usuario?.auth_provider === 'google' && (
                <div className={localStyles.securityRow}>
                  <div className={localStyles.rowInfo}>
                    <div className={localStyles.rowLabelGroup}>
                      <span className={localStyles.rowLabel}>Google OAuth</span>
                      <span className={localStyles.badgeVerified}>
                        <CheckCircle2 size={11} /> Vinculado
                      </span>
                    </div>
                    <span className={localStyles.rowSubtitle}>
                      {`Conectado como ${usuario.email}`}
                    </span>
                  </div>

                  <div className={localStyles.rowActions}>
                    <span className={localStyles.badgeNeutral} title="Cuenta protegida con Google">
                      <Lock size={11} /> Acceso seguro
                    </span>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Card 2: Asistente de WhatsApp y Privacidad */}
          <section className={perfilStyles.sectionCard}>
            <div className={perfilStyles.sectionHeader}>
              <div className={perfilStyles.sectionIconWrap} style={{ color: 'var(--success)' }}>
                <MessageSquare size={18} />
              </div>
              <div className={perfilStyles.sectionHeaderText}>
                <h3>Asistente de WhatsApp</h3>
              </div>
            </div>

            <div className={localStyles.cardStack}>
              {/* Row: Vinculación de WhatsApp */}
              <div className={localStyles.securityRow}>
                <div className={localStyles.rowInfo}>
                  <div className={localStyles.rowLabelGroup}>
                    <span className={localStyles.rowLabel}>Asistente por WhatsApp</span>
                    {usuario?.telefono_verificado ? (
                      <span className={localStyles.badgeVerified}>
                        <CheckCircle2 size={11} /> Vinculado
                      </span>
                    ) : (
                      <span className={localStyles.badgePending}>
                        <AlertCircle size={11} /> No vinculado
                      </span>
                    )}
                  </div>
                  <span className={localStyles.rowSubtitle}>
                    {usuario?.telefono
                      ? usuario?.telefono_verificado
                        ? formatearTelefonoVisual(usuario.telefono)
                        : `${formatearTelefonoVisual(usuario.telefono)} (Sin verificar)`
                      : 'Sin número de teléfono asignado'}
                  </span>
                </div>

                <div className={localStyles.rowActions}>
                  {!usuario?.telefono_verificado ? (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => navigate('/auth/verificar-telefono', { state: { from: '/app/perfil?tab=seguridad' } })}
                    >
                      Vincular WhatsApp
                    </Button>
                  ) : (
                    <>
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<Edit3 size={14} />}
                        onClick={() => navigate('/auth/verificar-telefono', { state: { from: '/app/perfil?tab=seguridad' } })}
                        title="Cambiar número de teléfono"
                      >
                        Cambiar
                      </Button>
                      <Button
                        variant="danger-ghost"
                        size="sm"
                        leftIcon={<Unlink size={14} />}
                        onClick={handleDesvincular}
                        loading={isDesvinculando}
                        title="Desvincular WhatsApp"
                      >
                        Desvincular
                      </Button>
                    </>
                  )}
                </div>
              </div>

              {/* Row: Privacidad del Asistente */}
              <div className={`${localStyles.securityRow} ${localStyles.securityRowToggle}`}>
                <div className={localStyles.rowInfo}>
                  <div className={localStyles.rowLabelGroup}>
                    <span className={localStyles.rowLabel}>Mejora del asistente financiero</span>
                  </div>
                  <span className={localStyles.rowSubtitle}>
                    Auditoría de conversaciones para optimizar las respuestas del asistente.
                  </span>
                </div>

                <div className={localStyles.rowActions}>
                  <Switch
                    checked={permisoMensajes}
                    onChange={handleTogglePermisoMensajes}
                    aria-label="Permitir que el equipo de Argentum lea mis mensajes con el asistente para mejorarlo"
                  />
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* ── Card 3: Dispositivos y Cuenta (Ancho Completo Inferior) ───────── */}
        <section className={`${perfilStyles.sectionCard} ${localStyles.bottomSection}`}>
          <div className={perfilStyles.sectionHeader}>
            <div className={perfilStyles.sectionIconWrap} style={{ color: 'var(--purple)' }}>
              <Lock size={18} />
            </div>
            <div className={perfilStyles.sectionHeaderText}>
              <h3>Dispositivos y cuenta</h3>
            </div>
          </div>

          <div className={localStyles.cardStack}>
            {/* Row: Cerrar Sesiones */}
            <div className={localStyles.securityRow}>
              <div className={localStyles.rowInfo}>
                <div className={localStyles.rowLabelGroup}>
                  <span className={localStyles.rowLabel}>Cerrar sesiones activas</span>
                </div>
                <span className={localStyles.rowSubtitle}>
                  Desconecta de inmediato tus sesiones en otros navegadores y teléfonos.
                </span>
              </div>

              <div className={localStyles.rowActions}>
                <Button
                  variant="danger-ghost"
                  size="sm"
                  leftIcon={<LogOut size={14} />}
                  onClick={handleCerrarSesiones}
                >
                  Cerrar sesiones
                </Button>
              </div>
            </div>

            {/* Row: Descargar Datos */}
            <div className={localStyles.securityRow}>
              <div className={localStyles.rowInfo}>
                <div className={localStyles.rowLabelGroup}>
                  <span className={localStyles.rowLabel}>Descargar copia de mis datos</span>
                </div>
                <span className={localStyles.rowSubtitle}>
                  Exportá un archivo con todos tus movimientos y registros contables.
                </span>
              </div>

              <div className={localStyles.rowActions}>
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<Download size={14} />}
                  loading={isDownloading}
                  onClick={handleDescargarMisDatos}
                >
                  Descargar datos
                </Button>
              </div>
            </div>

            {/* Row: Eliminar Cuenta Definitivamente */}
            <div className={localStyles.securityRow}>
              <div className={localStyles.rowInfo}>
                <div className={localStyles.rowLabelGroup}>
                  <span className={localStyles.rowLabel}>Eliminar cuenta definitivamente</span>
                </div>
                <span className={localStyles.rowSubtitle}>
                  Borra todos tus registros, balances y cuentas para siempre de forma irreversible.
                </span>
              </div>

              <div className={localStyles.rowActions}>
                <Button
                  variant="danger-ghost"
                  size="sm"
                  leftIcon={<Trash2 size={14} />}
                  onClick={() => setIsEliminarModalOpen(true)}
                >
                  Eliminar mi cuenta
                </Button>
              </div>
            </div>
          </div>
        </section>

        <EliminarCuentaModal
          isOpen={isEliminarModalOpen}
          onClose={() => setIsEliminarModalOpen(false)}
        />

        {/* ── BARRA UNIFICADA DE GUARDADO ─────────────────────────────────── */}
        <div className={localStyles.unifiedActionBar}>
          <div className={localStyles.dirtyStatusText}>
            {isDirty ? (
              <>
                <span className={localStyles.dirtyDotAmber} />
                <span>Cambios pendientes</span>
              </>
            ) : (
              <span>Preferencias al día</span>
            )}
          </div>

          <Button
            variant={isDirty ? 'primary' : 'secondary'}
            size="sm"
            shape="pill"
            onClick={() => handleSaveAll()}
            disabled={!isDirty}
            loading={isSavingSecurity}
            leftIcon={<Save size={15} />}
          >
            Guardar cambios
          </Button>
        </div>
      </div>
    </div>
  )
}
