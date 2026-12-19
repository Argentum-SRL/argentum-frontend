import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { sileo } from 'sileo'
import { ArrowLeft, ArrowUpRight, Copy, Check } from '@/components/ui/icons'
import { ArgentumCrescent, Button, SegmentedControl, ThemeToggle } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useTituloPagina } from '@/hooks/useTituloPagina'
import { useViewport } from '@/hooks/useViewport'
import { useScrollFade } from '@/hooks/useScrollFade'
import { registerSystemBarSurface } from '@/utils/systemTheme'
import styles from './TermsPage.module.css'

type ChapterId = 'todo' | 'datos' | 'proveedores-ia' | 'derechos-seguridad' | 'condiciones'

interface SectionMeta {
  id: string
  shortTitle: string
  chapter: Exclude<ChapterId, 'todo'>
}

interface ProviderRow {
  name: string
  purpose: string
  data: string
  location: string
}

interface RetentionRow {
  item: string
  duration: string
}

interface ProviderRetentionRow {
  provider: string
  detail: string
}

const CONTACT_EMAIL = 'srlargentum@gmail.com'
const AAIP_URL = 'https://www.argentina.gob.ar/aaip'

const CHAPTER_OPTIONS: Array<{ value: ChapterId; label: string }> = [
  { value: 'todo', label: 'Todo' },
  { value: 'datos', label: 'Tus datos' },
  { value: 'proveedores-ia', label: 'Proveedores e IA' },
  { value: 'derechos-seguridad', label: 'Derechos y seguridad' },
  { value: 'condiciones', label: 'Condiciones' },
]

const SECTIONS: SectionMeta[] = [
  { id: 'seccion-1', shortTitle: '1. Quién está detrás', chapter: 'datos' },
  { id: 'seccion-2', shortTitle: '2. Aceptación', chapter: 'datos' },
  { id: 'seccion-3', shortTitle: '3. Qué datos pedimos', chapter: 'datos' },
  { id: 'seccion-4', shortTitle: '4. Para qué los usamos', chapter: 'datos' },
  { id: 'seccion-5', shortTitle: '5. Proveedores', chapter: 'proveedores-ia' },
  { id: 'seccion-6', shortTitle: '6. Inteligencia Artificial', chapter: 'proveedores-ia' },
  { id: 'seccion-7', shortTitle: '7. WhatsApp', chapter: 'proveedores-ia' },
  { id: 'seccion-8', shortTitle: '8. Resúmenes en PDF', chapter: 'proveedores-ia' },
  { id: 'seccion-9', shortTitle: '9. Tus derechos (ARCO)', chapter: 'derechos-seguridad' },
  { id: 'seccion-10', shortTitle: '10. Seguridad', chapter: 'derechos-seguridad' },
  { id: 'seccion-11', shortTitle: '11. Retención de datos', chapter: 'derechos-seguridad' },
  { id: 'seccion-12', shortTitle: '12. Cookies y storage', chapter: 'derechos-seguridad' },
  { id: 'seccion-13', shortTitle: '13. Menores de edad', chapter: 'condiciones' },
  { id: 'seccion-14', shortTitle: '14. Cambios al documento', chapter: 'condiciones' },
  { id: 'seccion-15', shortTitle: '15. Contacto', chapter: 'condiciones' },
]

const PROVIDERS: ProviderRow[] = [
  {
    name: 'Railway',
    purpose: 'Alojar el backend y la base de datos de la app',
    data: 'Todos tus datos de cuenta y financieros',
    location: 'Estados Unidos',
  },
  {
    name: 'Supabase',
    purpose: 'Guardar tu foto de perfil',
    data: 'Tu foto de perfil',
    location: 'Brasil (San Pablo)',
  },
  {
    name: 'OpenAI',
    purpose:
      'Interpretar tus mensajes de WhatsApp, transcribir audios, leer fotos de comprobantes y facturas, y ayudar a leer resúmenes de tarjeta importados',
    data: 'Mensajes de texto, notas de voz, fotos de comprobantes (con tu nombre reducido, ej. "Juan P."), el texto de las facturas que nos mandes, un resumen de tu situación financiera, y el texto de resúmenes de tarjeta ya sin CUIT, DNI, cuenta ni domicilio',
    location: 'Estados Unidos',
  },
  {
    name: 'Meta (WhatsApp Cloud API)',
    purpose: 'Mandar y recibir tus mensajes de WhatsApp',
    data: 'Tu teléfono y el contenido de esos mensajes',
    location: 'Estados Unidos',
  },
  {
    name: 'Google',
    purpose: 'Iniciar sesión con tu cuenta de Google y cargar la tipografía de la app (Google Fonts)',
    data: 'Email, nombre, apellido y foto de tu cuenta de Google; para la tipografía, solo la IP y datos técnicos de la conexión',
    location: 'Estados Unidos',
  },
  {
    name: 'Resend',
    purpose: 'Mandar los emails (verificación, recupero de contraseña y alertas de seguridad)',
    data: 'Tu email, tu nombre y, en las alertas de seguridad, la fecha y la hora',
    location: 'Estados Unidos',
  },
  {
    name: 'Cloudflare',
    purpose: 'Entregar la aplicación web y el control antirobots del registro (Turnstile)',
    data: 'IP y datos técnicos de tu conexión',
    location: 'Red global de Cloudflare, con mecanismos para transferir a Estados Unidos',
  },
  {
    name: 'GitHub',
    purpose: 'Guardar las copias de seguridad diarias de la base de datos',
    data: 'Una copia cifrada de toda la base (no se puede leer sin la clave, que solo tiene Argentum)',
    location: 'Estados Unidos',
  },
]

const PROVIDER_RETENTION: ProviderRetentionRow[] = [
  {
    provider: 'Meta',
    detail:
      'guarda los mensajes de WhatsApp un máximo de 30 días en sus sistemas, y no los usa para decidir qué publicidad te muestra.',
  },
  {
    provider: 'OpenAI',
    detail:
      'por defecto guarda lo que le mandamos hasta 30 días para control de abuso, y no lo usa para entrenar sus modelos.',
  },
  {
    provider: 'Resend',
    detail:
      'mientras la cuenta de Argentum esté activa en Resend, guarda los datos de envío hasta 30 días; si en algún momento dejamos de usar el servicio, borra el resto dentro de los 90 días siguientes.',
  },
  {
    provider: 'Railway',
    detail: 'mientras tu cuenta esté activa, porque ahí está la base de datos de la app.',
  },
  {
    provider: 'Supabase',
    detail: 'tu foto de perfil, hasta que la cambies o borres tu cuenta.',
  },
  {
    provider: 'GitHub',
    detail: 'las copias de seguridad cifradas se borran solas a los 3 días.',
  },
]

const RETENTION_TIMELINE: RetentionRow[] = [
  { item: 'Cuenta y datos financieros', duration: 'Mientras tu cuenta esté activa' },
  { item: 'Conversaciones de WhatsApp', duration: '90 días' },
  { item: 'Registros de intentos de ingreso (con tu IP)', duration: 'Como mucho unas horas' },
  { item: 'Copias de seguridad', duration: '3 días' },
  { item: 'Códigos de verificación', duration: 'Minutos; se descartan solos' },
  { item: 'Sesiones vencidas', duration: 'Se limpian cada 6 horas' },
]

const COOKIES_SPEC = [
  {
    name: 'access_token',
    duration: '15 minutos',
    detail: 'Tu sesión activa. No se puede leer desde el navegador.',
  },
  {
    name: 'refresh_token',
    duration: '30 días',
    detail: 'Renueva tu sesión sin que tengas que volver a entrar. No se puede leer desde el navegador.',
  },
  {
    name: 'argentum_has_session',
    duration: 'Sesión',
    detail: 'Solo indica que hay una sesión abierta.',
  },
]

export default function TermsPage() {
  useTituloPagina('Términos y condiciones')
  const { isAuthenticated, isLoading } = useAuth()
  const { esCelular, esEscritorio } = useViewport()
  const navigate = useNavigate()

  const [activeChapter, setActiveChapter] = useState<ChapterId>('todo')
  const [activeSectionId, setActiveSectionId] = useState<string>('seccion-1')
  const [copiedEmail, setCopiedEmail] = useState(false)

  const controlsRowRef = useRef<HTMLDivElement>(null)
  const railRef = useRef<HTMLElement>(null)
  const tableWrapRef = useRef<HTMLDivElement>(null)
  const copyTimerRef = useRef<number | null>(null)

  useScrollFade(controlsRowRef, 'x', 'sm')
  useScrollFade(railRef, 'y', 'sm', esEscritorio)

  useLayoutEffect(() => {
    return registerSystemBarSurface('surface')
  }, [])

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
    }
  }, [])

  // Auto-scroll horizontal del SegmentedControl en celular (mismo patrón que PerfilPage y ToolsPage)
  useEffect(() => {
    const container = controlsRowRef.current
    if (!container) return
    const activePill = container.querySelector('[aria-checked="true"]') as HTMLElement | null
    if (activePill) {
      const containerRect = container.getBoundingClientRect()
      const pillRect = activePill.getBoundingClientRect()
      if (pillRect.left < containerRect.left || pillRect.right > containerRect.right) {
        const scrollOffset = activePill.offsetLeft - 16
        container.scrollTo({ left: Math.max(0, scrollOffset), behavior: 'smooth' })
      }
    }
  }, [activeChapter])

  const visibleSections = useMemo(
    () =>
      activeChapter === 'todo'
        ? SECTIONS
        : SECTIONS.filter((sec) => sec.chapter === activeChapter),
    [activeChapter],
  )

  const visibleSectionSet = useMemo(
    () => new Set(visibleSections.map((sec) => sec.id)),
    [visibleSections],
  )

  useScrollFade(tableWrapRef, 'x', 'sm', !esCelular && visibleSectionSet.has('seccion-8'))

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const els = visibleSections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => el !== null)
    if (els.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible.length > 0) {
          setActiveSectionId(visible[0].target.id)
        }
      },
      {
        rootMargin: '-12% 0px -72% 0px',
        threshold: 0,
      },
    )

    els.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [visibleSections])

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1)
    } else {
      navigate(!isLoading && isAuthenticated ? '/app/dashboard' : '/register')
    }
  }

  const handleChapterChange = (next: ChapterId) => {
    setActiveChapter(next)
    const first =
      next === 'todo' ? SECTIONS[0] : SECTIONS.find((s) => s.chapter === next) ?? SECTIONS[0]
    setActiveSectionId(first.id)
  }

  const jumpToSection = useCallback(
    (sectionId: string) => {
      if (!visibleSectionSet.has(sectionId)) {
        setActiveChapter('todo')
      }
      setActiveSectionId(sectionId)
      window.requestAnimationFrame(() => {
        const target = document.getElementById(sectionId)
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' })
          if (window.history.replaceState) {
            window.history.replaceState(null, '', `#${sectionId}`)
          }
        }
      })
    },
    [visibleSectionSet],
  )

  const handleCopyEmail = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL)
      setCopiedEmail(true)
      sileo.success({ title: 'Correo copiado.' })
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = window.setTimeout(() => setCopiedEmail(false), 2000)
    } catch {
      sileo.error({ title: 'No se pudo copiar el correo.' })
    }
  }, [])

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const isShown = (id: string) => visibleSectionSet.has(id)

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <div className={styles.headerLeft}>
            <button
              type="button"
              onClick={handleBack}
              className={styles.backBtn}
              aria-label="Volver"
            >
              <ArrowLeft size={17} aria-hidden="true" />
              <span>Volver</span>
            </button>
            <span className={styles.headerSep} aria-hidden="true" />
            <div className={styles.brandMark}>
              <ArgentumCrescent size={20} className={styles.brandCrescent} />
              <span className={styles.brandWordmark}>ARGENTUM</span>
            </div>
          </div>

          <ThemeToggle variant="inline" size={18} />
        </div>
      </header>

      <main className={styles.mainContent}>
        {/* Encabezado de módulo idéntico a ToolsPage / PerfilPage: título a la izquierda, cápsula oficial a la derecha */}
        <div className={styles.pageHeader}>
          <div className={styles.titleGroup}>
            <h1>Términos y privacidad</h1>
            <p className={styles.subtitle}>
              Última actualización: 13/10/2026 · Ley 25.326 (Argentina)
            </p>
          </div>

          <div ref={controlsRowRef} className={styles.controlsRow}>
            <SegmentedControl
              className={styles.navTrack}
              options={CHAPTER_OPTIONS}
              value={activeChapter}
              onChange={(val) => handleChapterChange(val as ChapterId)}
              ariaLabel="Filtrar secciones legales"
              layout="inline"
              size="md"
            />
          </div>
        </div>

        {/* Grilla principal a ancho completo de Argentum (--content-max-w) */}
        <div className={styles.workspaceGrid}>
          {esEscritorio && (
            <aside className={styles.rail} aria-label="Índice del documento">
              <div className={styles.railTitle}>Índice</div>
              <nav ref={railRef} className={styles.railNav}>
                {visibleSections.map((sec) => {
                  const isActive = activeSectionId === sec.id
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => jumpToSection(sec.id)}
                      className={`${styles.railLink} ${isActive ? styles.railLinkActive : ''}`}
                      aria-current={isActive ? 'location' : undefined}
                    >
                      {sec.shortTitle}
                    </button>
                  )
                })}
              </nav>
            </aside>
          )}

          <article className={styles.documentSurface}>
            {/* Franja superior compacta de contexto + contacto (aprovecha 100% del ancho sin cajas) */}
            <div className={styles.summaryStrip}>
              <p className={styles.summaryText}>
                Operamos Argentum de forma independiente en Argentina. Nunca vendemos tus datos ni los usamos para publicidad, procesamos mensajes con OpenAI por API sin entrenar modelos y podés pedir una copia o borrar tu cuenta completa gratis cuando quieras.
              </p>
              <div className={styles.summaryContact}>
                <span className={styles.summaryContactLabel}>Consultas sobre datos</span>
                <a href={`mailto:${CONTACT_EMAIL}`} className={styles.summaryEmail}>
                  {CONTACT_EMAIL}
                </a>
              </div>
            </div>

            {isShown('seccion-1') && (
              <section id="seccion-1" className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2>1. Quién está detrás de Argentum</h2>
                </div>
                <div className={styles.sectionBody}>
                  <p>
                    Argentum es una app de gestión de finanzas personales pensada para Argentina. Hoy la operamos de forma independiente, sin una sociedad constituida.
                  </p>
                  <p>
                    Cualquier consulta sobre este documento o sobre tus datos personales:{' '}
                    <a href={`mailto:${CONTACT_EMAIL}`} className={styles.inlineLink}>
                      {CONTACT_EMAIL}
                    </a>
                  </p>
                </div>
              </section>
            )}

            {isShown('seccion-2') && (
              <section id="seccion-2" className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2>2. Aceptación</h2>
                  <p className={styles.sectionAside}>Mayores de 18 años</p>
                </div>
                <div className={styles.sectionBody}>
                  <p>
                    Al crear tu cuenta tildás una casilla aceptando este documento. Es obligatorio: no podés registrarte sin aceptarlo. Si no estás de acuerdo con algo, no uses Argentum.
                  </p>
                  <div className={styles.noteBlock}>
                    <p>
                      <strong>Edad mínima:</strong> Argentum es para mayores de 18 años. Validamos tu fecha de nacimiento al registrarte, y si sos menor, no te dejamos crear la cuenta. Si de alguna forma un menor accedió poniendo datos falsos, escribinos a{' '}
                      <a href={`mailto:${CONTACT_EMAIL}`} className={styles.inlineLink}>
                        {CONTACT_EMAIL}
                      </a>{' '}
                      para borrar esa cuenta ya mismo.
                    </p>
                  </div>
                </div>
              </section>
            )}

            {isShown('seccion-3') && (
              <section id="seccion-3" className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2>3. Qué datos pedimos</h2>
                  <p className={styles.sectionAside}>Datos de cuenta, IA y registros técnicos</p>
                </div>
                <div className={styles.sectionBody}>
                  <h3>3.1 Los que nos das vos</h3>
                  <ul>
                    <li>Nombre y apellido</li>
                    <li>
                      Email y contraseña (la contraseña se guarda como hash con bcrypt, nunca en texto plano) — o, si te registrás con Google, tomamos el email, nombre, apellido y foto de esa cuenta
                    </li>
                    <li>Teléfono, si vinculás WhatsApp</li>
                    <li>Fecha de nacimiento</li>
                    <li>Sexo (opcional — podés elegir &quot;prefiero no decirlo&quot;)</li>
                    <li>
                      Tus datos financieros: billeteras, saldos, transacciones, tarjetas de crédito (guardamos solo los últimos 4 dígitos, nunca el número completo), metas de ahorro, presupuestos, suscripciones
                    </li>
                    <li>Foto de perfil</li>
                    <li>
                      Lo que nos mandes por WhatsApp: texto, notas de voz, fotos de comprobantes y facturas de servicios (foto o PDF)
                    </li>
                    <li>
                      Resúmenes de tarjeta en PDF, si usás la función de importación — hoy solo está disponible para cuentas administradoras, en etapa de prueba
                    </li>
                  </ul>

                  <h3>3.2 Los que generamos nosotros</h3>
                  <ul>
                    <li>
                      Un perfil financiero calculado automáticamente: patrones de gasto, categorías donde más gastás, tasa de ahorro estimada, nivel de riesgo orientativo. Se recalcula solo, cada tanto.
                    </li>
                    <li>Transcripciones de tus notas de voz de WhatsApp, hechas con IA.</li>
                    <li>Datos que extraemos de tus fotos de comprobantes, con IA (monto, fecha, etc.).</li>
                    <li>
                      Datos que extraemos de resúmenes de tarjeta importados: antes de mandarle el texto a la IA, borramos automáticamente tu CUIT, DNI, número de cuenta y domicilio. Es un proceso automático — no podemos garantizar que funcione perfecto en todos los formatos de resumen que existen. El nombre del titular sí se conserva, porque lo necesitamos para separar bien los gastos cuando la tarjeta tiene más de un usuario.
                    </li>
                  </ul>

                  <h3>3.3 Datos técnicos</h3>
                  <p>
                    Para frenar abusos (por ejemplo, demasiados intentos de ingreso seguidos) guardamos tu dirección IP junto a un contador de intentos. Se borra sola cuando vence el límite, como mucho a las pocas horas. También quedan registros técnicos del servidor (qué ruta se pidió, cuánto tardó y si hubo errores) por unos días, para poder diagnosticar problemas. Esos registros pueden incluir la dirección IP desde la que se hizo el pedido, pero no incluyen tu email, nombre ni teléfono.
                  </p>
                </div>
              </section>
            )}

            {isShown('seccion-4') && (
              <section id="seccion-4" className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2>4. Para qué usamos tus datos</h2>
                </div>
                <div className={styles.sectionBody}>
                  <ul>
                    <li>Crear y manejar tu cuenta</li>
                    <li>
                      Que la app funcione: transacciones, presupuestos, metas, alertas de vencimientos de cuotas y suscripciones
                    </li>
                    <li>
                      Mandarte notificaciones: por la campana dentro de la app en tiempo real, por WhatsApp, o por email cuando es algo de la seguridad de tu cuenta (verificación, recupero o cambio de contraseña, cambio de email e intentos fallidos de ingreso)
                    </li>
                    <li>Procesar tus mensajes de WhatsApp con IA para ayudarte a registrar transacciones</li>
                    <li>Calcular tu perfil financiero y darte información orientativa sobre tus hábitos</li>
                    <li>Mejorar y corregir la app</li>
                    <li>Cumplir obligaciones legales</li>
                  </ul>
                  <p className={styles.emphasisParagraph}>
                    No usamos tus datos financieros para venderte nada de terceros, ni los compartimos con fines publicitarios.
                  </p>
                </div>
              </section>
            )}

            {isShown('seccion-5') && (
              <section id="seccion-5" className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2>5. Con quién compartimos tus datos</h2>
                  <p className={styles.sectionAside}>8 proveedores · Estados Unidos y Brasil</p>
                </div>
                <div className={styles.sectionBody}>
                  <p>Para poder darte el servicio, parte de tus datos pasa por estos proveedores:</p>

                  {esCelular ? (
                    <div className={styles.providerListMobile}>
                      {PROVIDERS.map((prov) => (
                        <div key={prov.name} className={styles.providerRowMobile}>
                          <div className={styles.providerRowHead}>
                            <span className={styles.providerName}>{prov.name}</span>
                            <span className={styles.providerLocation}>{prov.location}</span>
                          </div>
                          <dl className={styles.providerDetailsMobile}>
                            <div>
                              <dt>Para qué lo usamos</dt>
                              <dd>{prov.purpose}</dd>
                            </div>
                            <div>
                              <dt>Qué le llega</dt>
                              <dd>{prov.data}</dd>
                            </div>
                          </dl>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div ref={tableWrapRef} className={styles.tableWrap}>
                      <table className={styles.providersTable}>
                        <thead>
                          <tr>
                            <th>Proveedor</th>
                            <th>Para qué lo usamos</th>
                            <th>Qué le llega</th>
                            <th>Dónde procesa</th>
                          </tr>
                        </thead>
                        <tbody>
                          {PROVIDERS.map((prov) => (
                            <tr key={prov.name}>
                              <td className={styles.providerName}>{prov.name}</td>
                              <td>{prov.purpose}</td>
                              <td>{prov.data}</td>
                              <td className={styles.providerLocationCell}>{prov.location}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <div className={styles.noteBlock}>
                    <p>
                      <strong>Sobre la transferencia internacional:</strong> al aceptar este documento, autorizás que estos datos salgan de Argentina hacia Estados Unidos y Brasil, según el proveedor. Es necesario para que funcionen el alojamiento de la app, la IA, la mensajería y los emails.
                    </p>
                  </div>

                  <h3>Cuánto tiempo retienen tus datos estos proveedores</h3>
                  <p className={styles.caption}>
                    Según sus políticas oficiales a la fecha de este documento; pueden cambiar:
                  </p>
                  <dl className={styles.definitionList}>
                    {PROVIDER_RETENTION.map((row) => (
                      <div key={row.provider} className={styles.definitionItem}>
                        <dt>{row.provider}</dt>
                        <dd>{row.detail}</dd>
                      </div>
                    ))}
                  </dl>

                  <p className={styles.emphasisParagraph}>
                    Nunca vendemos tus datos a terceros, ni los compartimos con fines de publicidad ajena a Argentum.
                  </p>
                </div>
              </section>
            )}

            {isShown('seccion-6') && (
              <section id="seccion-6" className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2>6. Cómo usamos la Inteligencia Artificial</h2>
                  <p className={styles.sectionAside}>OpenAI por API · sin entrenamiento</p>
                </div>
                <div className={styles.sectionBody}>
                  <p>Usamos modelos de OpenAI para:</p>
                  <ul>
                    <li>Interpretar tus mensajes de WhatsApp y ayudarte a registrar transacciones conversando</li>
                    <li>Transcribir tus notas de voz</li>
                    <li>Leer fotos de comprobantes y transferencias para sacar montos y otros datos</li>
                    <li>
                      Leer facturas de servicios que nos mandes en foto o PDF, para sacar el monto y el vencimiento
                    </li>
                    <li>Ayudar a procesar resúmenes de tarjeta importados (función en prueba, solo para administradores)</li>
                  </ul>

                  <div className={styles.noteBlock}>
                    <p>
                      <strong>Minimización:</strong> cuando analizamos una foto de un comprobante, le mandamos a la IA tu nombre reducido (nombre + inicial del apellido) en vez del nombre completo. Cuando procesamos un resumen de tarjeta, antes le sacamos el CUIT, DNI, número de cuenta y domicilio.
                    </p>
                    <p>
                      Como usamos OpenAI por API (distinto de usar ChatGPT gratis directamente), no usan tus datos para entrenar sus modelos.
                    </p>
                  </div>
                </div>
              </section>
            )}

            {isShown('seccion-7') && (
              <section id="seccion-7" className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2>7. Función de WhatsApp</h2>
                  <p className={styles.sectionAside}>Retención de 90 días</p>
                </div>
                <div className={styles.sectionBody}>
                  <p>
                    Tus mensajes de texto y las transcripciones de tus notas de voz se guardan en nuestra base para que la conversación tenga contexto (por ejemplo, para acordarnos de qué veníamos hablando hace unos minutos). Se borran solos a los 90 días, o antes si eliminás tu cuenta.
                  </p>
                  <p>Podés desvincular tu WhatsApp cuando quieras desde tu perfil.</p>
                  <p>
                    <strong>Lectura de mensajes para mejorar el asistente:</strong> solo si lo activás (en el onboarding o en Perfil &gt; Seguridad), el equipo de Argentum puede leer tus mensajes con el asistente de WhatsApp y sus respuestas, con el único fin de mejorar cómo los entiende. Está apagado salvo que lo actives y podés desactivarlo cuando quieras; al hacerlo, dejamos de ver también los mensajes anteriores.
                  </p>
                </div>
              </section>
            )}

            {isShown('seccion-8') && (
              <section id="seccion-8" className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2>8. Importación de resúmenes de tarjeta (PDF)</h2>
                  <p className={styles.sectionAside}>En etapa de prueba</p>
                </div>
                <div className={styles.sectionBody}>
                  <p>Esta función hoy es solo para cuentas administradoras, en etapa de prueba.</p>
                  <ul>
                    <li>
                      El PDF se procesa en el momento y no se guarda en ningún lado — ni el archivo original ni una copia.
                    </li>
                    <li>
                      Las transacciones que salen de ahí sí quedan guardadas, como cualquier otra transacción tuya.
                    </li>
                    <li>
                      Antes de mandarle el texto a la IA, sacamos automáticamente tu CUIT, DNI, número de cuenta y domicilio. Es automático y basado en patrones de texto, así que no podemos asegurar que funcione perfecto en todos los formatos de resumen bancario que existen.
                    </li>
                    <li>
                      Si el resumen incluye tarjetas adicionales de otro titular, podés elegir de quién importar los gastos antes de confirmar.
                    </li>
                  </ul>
                </div>
              </section>
            )}

            {isShown('seccion-9') && (
              <section id="seccion-9" className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2>9. Tus derechos sobre tus datos (Derechos ARCO)</h2>
                  <p className={styles.sectionAside}>Ley 25.326 · 10 días acceso, 5 días borrado</p>
                </div>
                <div className={styles.sectionBody}>
                  <p>Bajo la Ley 25.326, en cualquier momento y gratis tenés derecho a:</p>

                  <dl className={styles.definitionList}>
                    <div className={styles.definitionItem}>
                      <dt>Acceso</dt>
                      <dd>Pedirnos una copia de los datos que tenemos sobre vos.</dd>
                    </div>
                    <div className={styles.definitionItem}>
                      <dt>Rectificación</dt>
                      <dd>
                        Corregir datos mal cargados o desactualizados. La mayoría los podés cambiar vos mismo desde tu perfil en la app.
                      </dd>
                    </div>
                    <div className={styles.definitionItem}>
                      <dt>Cancelación (borrar todo)</dt>
                      <dd>
                        Pedir que eliminemos tu cuenta y tus datos. Lo podés hacer vos mismo desde tu perfil (te pedimos tu contraseña, o que elijas tu cuenta de Google, para confirmar que sos vos), o escribiéndonos a{' '}
                        <a href={`mailto:${CONTACT_EMAIL}`} className={styles.inlineLink}>
                          {CONTACT_EMAIL}
                        </a>
                        . Al borrar tu cuenta se borra todo de una, sin vuelta atrás: transacciones, billeteras, tarjetas, cuotas, metas, presupuestos, suscripciones, conversaciones de WhatsApp, resúmenes importados, notificaciones, foto de perfil y el resto de tu información.
                      </dd>
                    </div>
                    <div className={styles.definitionItem}>
                      <dt>Oposición</dt>
                      <dd>Oponerte a que usemos tus datos para algo puntual, cuando corresponda.</dd>
                    </div>
                  </dl>

                  <p>
                    Para ejercer cualquiera de estos derechos, escribinos a{' '}
                    <a href={`mailto:${CONTACT_EMAIL}`} className={styles.inlineLink}>
                      {CONTACT_EMAIL}
                    </a>
                    . Respondemos dentro de los plazos que marca la ley (10 días corridos para acceso y 5 días hábiles para rectificación o borrado).
                  </p>

                  <div className={styles.noteBlock}>
                    <p>
                      Si sentís que no te respondimos bien, podés hacer una denuncia ante la AAIP (Agencia de Acceso a la Información Pública), el organismo que controla esto en Argentina:{' '}
                      <a
                        href={AAIP_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.externalLink}
                      >
                        <span>www.argentina.gob.ar/aaip</span>
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </a>
                    </p>
                  </div>
                </div>
              </section>
            )}

            {isShown('seccion-10') && (
              <section id="seccion-10" className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2>10. Seguridad</h2>
                  <p className={styles.sectionAside}>bcrypt, HTTPS y copias cifradas</p>
                </div>
                <div className={styles.sectionBody}>
                  <ul>
                    <li>Tu contraseña se guarda como hash con bcrypt, nunca en texto plano.</li>
                    <li>Todo viaja cifrado entre tu dispositivo y nuestros servidores (HTTPS).</li>
                    <li>
                      Las sesiones se manejan con tokens que vencen solos y se pueden revocar en cualquier momento.
                    </li>
                    <li>
                      Los códigos que te mandamos por email no se guardan tal cual: guardamos solo una huella que no se puede revertir.
                    </li>
                    <li>Después de 10 contraseñas incorrectas seguidas, la cuenta se bloquea una hora.</li>
                    <li>Hacemos una copia de seguridad cifrada de la base todos los días.</li>
                  </ul>
                  <p>
                    Ningún sistema es 100% infalible. Si detectamos un incidente de seguridad que te afecte, te lo vamos a avisar.
                  </p>
                </div>
              </section>
            )}

            {isShown('seccion-11') && (
              <section id="seccion-11" className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2>11. Cuánto tiempo guardamos tus datos</h2>
                </div>
                <div className={styles.sectionBody}>
                  <dl className={styles.keyValueList}>
                    {RETENTION_TIMELINE.map((row) => (
                      <div key={row.item} className={styles.keyValueRow}>
                        <dt>{row.item}</dt>
                        <dd>{row.duration}</dd>
                      </div>
                    ))}
                  </dl>
                  <p>
                    Los registros de costo de la inteligencia artificial (sin el texto de tus mensajes) se guardan 400 días.
                  </p>
                </div>
              </section>
            )}

            {isShown('seccion-12') && (
              <section id="seccion-12" className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2>12. Cookies y almacenamiento local</h2>
                  <p className={styles.sectionAside}>Sin rastreo ni datos offline</p>
                </div>
                <div className={styles.sectionBody}>
                  <p>
                    Usamos tres cookies propias, necesarias para que puedas iniciar sesión: access_token (tu sesión, dura 15 minutos), refresh_token (renueva tu sesión sin que tengas que volver a entrar, dura 30 días) y argentum_has_session (solo indica que hay una sesión abierta). Las dos primeras no se pueden leer desde el navegador. No usamos cookies de publicidad ni de rastreo.
                  </p>

                  <dl className={styles.cookieList}>
                    {COOKIES_SPEC.map((cookie) => (
                      <div key={cookie.name} className={styles.cookieRow}>
                        <dt>
                          <code className={styles.cookieCode}>{cookie.name}</code>
                          <span className={styles.cookieDuration}>{cookie.duration}</span>
                        </dt>
                        <dd>{cookie.detail}</dd>
                      </div>
                    ))}
                  </dl>

                  <p>
                    En el almacenamiento de tu navegador guardamos solo preferencias: el tema claro u oscuro, qué billeteras y qué moneda ver en el dashboard y si elegiste ocultar los saldos. Nunca tus saldos, movimientos ni ningún dato financiero: esos se piden siempre en el momento a nuestros servidores.
                  </p>
                  <p>
                    Argentum tiene funciones técnicas de app instalable (PWA), pero verificamos específicamente que ningún dato personal ni financiero se guarda en tu dispositivo para uso offline.
                  </p>
                </div>
              </section>
            )}

            {isShown('seccion-13') && (
              <section id="seccion-13" className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2>13. Menores de edad</h2>
                </div>
                <div className={styles.sectionBody}>
                  <p>
                    Argentum no es para menores de 18. Lo validamos al registrarte. Si nos enteramos de que un menor entró con datos falsos, le borramos la cuenta.
                  </p>
                </div>
              </section>
            )}

            {isShown('seccion-14') && (
              <section id="seccion-14" className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2>14. Cambios a este documento</h2>
                </div>
                <div className={styles.sectionBody}>
                  <p>
                    Podemos actualizarlo. Si el cambio es importante, te avisamos por email o dentro de la app antes de que entre en vigencia.
                  </p>
                </div>
              </section>
            )}

            {isShown('seccion-15') && (
              <section id="seccion-15" className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2>15. Contacto</h2>
                </div>
                <div className={styles.sectionBody}>
                  <div className={styles.contactRow}>
                    <a href={`mailto:${CONTACT_EMAIL}`} className={styles.contactEmail}>
                      {CONTACT_EMAIL}
                    </a>
                    <Button
                      variant="ghost"
                      size="sm"
                      shape="pill"
                      leftIcon={
                        <span key={copiedEmail ? 'ok' : 'copy'} className={styles.copyIconSwap}>
                          {copiedEmail ? <Check size={14} color="var(--success)" /> : <Copy size={14} />}
                        </span>
                      }
                      onClick={() => void handleCopyEmail()}
                    >
                      {copiedEmail ? 'Copiado' : 'Copiar correo'}
                    </Button>
                  </div>
                </div>
              </section>
            )}
          </article>
        </div>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerContent}>
          <p className={styles.footerCopy}>© 2026 Argentum. Todos los derechos reservados.</p>
          <Button variant="ghost" size="sm" shape="pill" onClick={scrollToTop}>
            Volver arriba
          </Button>
        </div>
      </footer>

      <div className={styles.mobileBottomBlend} aria-hidden="true" />
    </div>
  )
}
