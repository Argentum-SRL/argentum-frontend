import { useState, useEffect, useRef, useCallback } from 'react'
import {
  MessageCircle,
  Copy,
  Check,
  Clock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from '@/components/ui/icons'
import { Button, ButtonLink, LunarLoader, Skeleton, StepTransition } from '@/components/ui'
import {
  solicitarCodigoVinculacion,
  type CodigoVinculacionResponse,
} from '@/services/auth.service'
import usuarioService from '@/services/usuario.service'
import { useAuth } from '@/hooks/useAuth'
import { sileo } from 'sileo'
import { useNotificaciones } from '@/hooks/useNotificaciones'
import { getErrorMessage } from '@/utils/errorMessages'
import { formatearTelefonoVisual } from '@/utils/telefono.utils'
import QRCode from 'qrcode'
import styles from './VinculacionWhatsAppCard.module.css'

export interface VinculacionWhatsAppCardProps {
  onSuccess?: () => void
  onSkip?: () => void
  skipLabel?: string
  showSkipButton?: boolean
  subtitle?: string
}

export default function VinculacionWhatsAppCard({
  onSuccess,
  onSkip,
  skipLabel = 'Vincular más tarde e ir al panel',
  showSkipButton = true,
  subtitle,
}: VinculacionWhatsAppCardProps) {
  const { usuario, updateUsuario, refreshUser } = useAuth()
  const { lastDataUpdate } = useNotificaciones()

  const [codigoData, setCodigoData] = useState<CodigoVinculacionResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState<string | null>(null)
  const [countdown, setCountdown] = useState(0)
  const [copied, setCopied] = useState(false)
  const [vinculado, setVinculado] = useState(false)
  const [qrDataUrl, setQrDataUrl] = useState<string>('')

  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const startTimeRef = useRef<number>(0)
  const hasLoadedRef = useRef(false)
  const cargandoRef = useRef(false)
  const telefonoVerificadoInicialRef = useRef<boolean>(Boolean(usuario?.telefono_verificado))
  const telefonoInicialRef = useRef<string | null>(usuario?.telefono || null)

  const cargarCodigo = useCallback(async () => {
    if (cargandoRef.current) return
    cargandoRef.current = true
    setLoading(true)
    setApiError(null)
    setQrDataUrl('')
    try {
      const data = await solicitarCodigoVinculacion()
      setCodigoData(data)
      setCountdown(data.expira_en_segundos || 15 * 60)
      startTimeRef.current = Date.now()

      if (data.link_whatsapp) {
        try {
          const url = await QRCode.toDataURL(data.link_whatsapp, {
            width: 180,
            margin: 1,
            errorCorrectionLevel: 'M',
            color: {
              dark: '#000000',
              light: '#ffffff',
            },
          })
          setQrDataUrl(url)
        } catch (qrErr: unknown) {
          console.error('Error generando QR local:', qrErr)
        }
      }
    } catch (err: unknown) {
      const msg = getErrorMessage(
        err,
        'No se pudo generar el código para vincular. Probá de nuevo.'
      )
      setApiError(msg)
      sileo.error({ title: msg })
    } finally {
      cargandoRef.current = false
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!hasLoadedRef.current) {
      hasLoadedRef.current = true
      void cargarCodigo()
    }
  }, [cargarCodigo])

  useEffect(() => {
    if (countdown <= 0 || vinculado) return
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [countdown, vinculado])

  const verificarEstadoVinculacion = useCallback(async () => {
    if (vinculado) return
    try {
      const me = await usuarioService.getMe()
      const esPrimeraVinculacion = !telefonoVerificadoInicialRef.current
      const telefonoCambio = Boolean(me?.telefono && me.telefono !== telefonoInicialRef.current)

      if (me?.telefono_verificado && (esPrimeraVinculacion || telefonoCambio)) {
        setVinculado(true)
        sileo.success({ title: 'WhatsApp vinculado.' })

        setTimeout(async () => {
          updateUsuario(me)
          try {
            await refreshUser()
          } catch {
            // Ignorar errores de refresh
          }
          if (onSuccess) {
            onSuccess()
          }
        }, 1500)
      }
    } catch {
      // Ignorar errores transitorios durante polling
    }
  }, [vinculado, updateUsuario, refreshUser, onSuccess])

  useEffect(() => {
    if (lastDataUpdate?.entidad === 'usuario') {
      const timeoutId = setTimeout(() => {
        void verificarEstadoVinculacion()
      }, 0)
      return () => clearTimeout(timeoutId)
    }
  }, [lastDataUpdate?.timestamp, lastDataUpdate?.entidad, verificarEstadoVinculacion])

  useEffect(() => {
    if (vinculado) return

    pollingRef.current = setInterval(() => {
      const transcurrido = (Date.now() - startTimeRef.current) / 1000
      if (transcurrido > 15 * 60) {
        if (pollingRef.current) clearInterval(pollingRef.current)
        return
      }
      void verificarEstadoVinculacion()
    }, 3000)

    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current)
    }
  }, [vinculado, verificarEstadoVinculacion])

  const handleCopiarEnlace = async () => {
    if (!codigoData?.link_whatsapp) return
    try {
      await navigator.clipboard.writeText(codigoData.link_whatsapp)
      setCopied(true)
      sileo.success({ title: 'Enlace copiado.' })
      setTimeout(() => setCopied(false), 2500)
    } catch {
      sileo.error({ title: 'No se pudo copiar el enlace. Copialo a mano.' })
    }
  }

  const formatCountdown = (segundos: number) => {
    const mins = Math.floor(segundos / 60)
    const secs = segundos % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const estadoVista = vinculado
    ? 'vinculado'
    : loading
      ? 'cargando'
      : apiError && !codigoData
        ? 'error'
        : codigoData
          ? `codigo-${codigoData.codigo}`
          : 'vacio'

  return (
    <StepTransition stepKey={estadoVista}>
      {vinculado ? (
        <div className={styles.successCard}>
          <CheckCircle2 size={64} className={styles.successIcon} />
          <h2 className={styles.successTitle}>¡Vinculación completada!</h2>
          <p className={styles.successDesc}>
            Tu número de WhatsApp quedó verificado y asociado a tu cuenta. Ya podés interactuar con
            Argentum desde tu chat.
          </p>
          <div className={styles.waitingIndicator}>
            <LunarLoader size={16} />
            <span>Redirigiendo a tu cuenta...</span>
          </div>
        </div>
      ) : (
        <div className={styles.contentWrap}>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}

          {usuario?.telefono && !usuario?.telefono_verificado && (
            <div className={styles.refPhoneNotice}>
              <span className={styles.refPhoneLabel}>Número registrado actualmente</span>
              <span className={styles.refPhoneValue}>{formatearTelefonoVisual(usuario.telefono)}</span>
              <p className={styles.refPhoneSub}>
                Se vinculará el número de WhatsApp desde el cual envíes el mensaje. Si es diferente, se actualizará automáticamente.
              </p>
            </div>
          )}

          {usuario?.telefono && usuario?.telefono_verificado && (
            <div className={styles.refPhoneNotice}>
              <span className={styles.refPhoneLabel}>Número actualmente vinculado</span>
              <span className={styles.refPhoneValue}>{formatearTelefonoVisual(usuario.telefono)}</span>
              <p className={styles.refPhoneSub}>
                Para cambiarlo, enviá el mensaje desde tu nueva cuenta de WhatsApp. Se actualizará automáticamente.
              </p>
            </div>
          )}

          {loading ? (
            <div className={styles.twoColGrid} aria-hidden="true" style={{ opacity: 0.85 }}>
              <div className={styles.qrCol}>
                <div className={styles.qrContainer}>
                  <Skeleton variant="rounded" width="100%" height={200} borderRadius={16} style={{ maxWidth: 200, aspectRatio: '1/1' }} />
                  <div style={{ marginTop: 12, width: '100%', display: 'flex', justifyContent: 'center' }}>
                    <Skeleton variant="text" width="85%" height={12} style={{ maxWidth: 220 }} />
                  </div>
                </div>
              </div>
              <div className={styles.detailsCol}>
                <div className={styles.codeCard}>
                  <Skeleton variant="text" width="70%" height={13} style={{ maxWidth: 160 }} />
                  <div style={{ margin: '10px 0' }}>
                    <Skeleton variant="text" width="60%" height={32} style={{ maxWidth: 140 }} />
                  </div>
                  <Skeleton variant="text" width="90%" height={12} />
                </div>
                <Skeleton variant="rounded" width="100%" height={44} borderRadius={12} />
              </div>
            </div>
          ) : apiError && !codigoData ? (
            <div className={styles.errorBox}>
              <p>{apiError}</p>
              <Button
                variant="secondary"
                size="sm"
                loading={loading}
                leftIcon={<RefreshCw size={15} />}
                onClick={cargarCodigo}
                style={{ marginTop: 12 }}
              >
                Reintentar
              </Button>
              {showSkipButton && onSkip && (
                <div className={styles.skipWrap}>
                  <Button variant="ghost" size="sm" onClick={onSkip}>
                    {skipLabel}
                  </Button>
                </div>
              )}
            </div>
          ) : codigoData ? (
            <div className={styles.twoColGrid}>
              {/* Columna Izquierda: QR */}
              <div className={styles.qrCol}>
                <div className={styles.qrContainer}>
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt="Código QR para vincular WhatsApp"
                      className={styles.qrImage}
                      loading="eager"
                    />
                  ) : (
                    <div
                      className={styles.qrImage}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: 'var(--surface-alt)',
                      }}
                    >
                      <LunarLoader size={24} color="var(--primary)" />
                    </div>
                  )}
                  <span className={styles.qrHint}>
                    Escaneá el código QR con la cámara de tu celular para abrir WhatsApp
                  </span>
                </div>
              </div>

              {/* Columna Derecha: Código, temporizador, acciones */}
              <div className={styles.detailsCol}>
                <div className={styles.codeCard}>
                  <div className={styles.codeLabel}>Código de vinculación único</div>
                  <div className={styles.codeValue}>{codigoData.codigo}</div>
                  <p className={styles.codeExplanation}>
                    Al abrir el enlace, el mensaje ya incluirá este código. Solo tenés que presionar enviar.
                  </p>
                </div>

                {countdown > 0 ? (
                  <div className={styles.timerBadge}>
                    <Clock size={14} />
                    <span>Expira en {formatCountdown(countdown)}</span>
                  </div>
                ) : (
                  <div className={`${styles.timerBadge} ${styles.timerExpired}`}>
                    <AlertCircle size={14} />
                    <span>El código expiró. Pedí uno nuevo para continuar.</span>
                  </div>
                )}

                <div className={styles.actionsWrap}>
                  {countdown > 0 ? (
                    <>
                      <ButtonLink
                        href={codigoData.link_whatsapp}
                        target="_blank"
                        rel="noopener noreferrer"
                        variant="primary"
                        size="md"
                        fullWidth
                        leftIcon={<MessageCircle size={18} />}
                        className={styles.whatsappBrand}
                      >
                        Abrir en WhatsApp
                      </ButtonLink>

                      <Button
                        variant="secondary"
                        size="sm"
                        fullWidth
                        leftIcon={
                          <span key={copied ? 'copied' : 'copy'} className={styles.copyIconSwap}>
                            {copied ? <Check size={16} color="var(--success)" /> : <Copy size={16} />}
                          </span>
                        }
                        onClick={handleCopiarEnlace}
                      >
                        {copied ? '¡Enlace copiado!' : 'Copiar enlace directo'}
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="primary"
                      size="md"
                      fullWidth
                      loading={loading}
                      leftIcon={<RefreshCw size={16} />}
                      onClick={cargarCodigo}
                    >
                      Generar nuevo código
                    </Button>
                  )}
                </div>

                {countdown > 0 && (
                  <div className={styles.waitingIndicator}>
                    <LunarLoader size={14} />
                    <span>Esperando que envíes el mensaje en WhatsApp...</span>
                  </div>
                )}

                {showSkipButton && onSkip && (
                  <div className={styles.skipWrap}>
                    <Button variant="ghost" size="sm" onClick={onSkip}>
                      {skipLabel}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      )}
    </StepTransition>
  )
}
