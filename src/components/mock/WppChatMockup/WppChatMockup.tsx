import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Play } from '@/components/ui/icons'
import styles from './WppChatMockup.module.css'

// ─── Types ────────────────────────────────────────────────────────────────────
type Msg =
  | { side: 'user' | 'bot'; kind: 'text'; text: ReactNode; time: string }
  | { side: 'user'; kind: 'audio'; duration: string; time: string }

interface Scenario {
  id: string
  dateLabel: string
  messages: [Msg, Msg, Msg, Msg]
}

// ─── Data (3 conversaciones reales de Argentum en ciclo) ──────────────────────
const WAVEFORM_BARS = [
  4, 9, 14, 10, 17, 13, 7, 15, 18, 11, 6, 13, 16, 9, 12, 15, 8, 11, 6, 5,
]

const SCENARIOS: readonly Scenario[] = [
  {
    id: 'audio-balance',
    dateLabel: 'Hoy',
    messages: [
      { side: 'user', kind: 'audio', duration: '0:04', time: '14:32' },
      {
        side: 'bot',
        kind: 'text',
        time: '14:32',
        text: (
          <>
            Anoté <strong>$12.480</strong> en <strong>Supermercado</strong>.
            <br />
            Llevás <strong>$84.200</strong> gastados este ciclo.
          </>
        ),
      },
      { side: 'user', kind: 'text', time: '14:33', text: 'balance?' },
      {
        side: 'bot',
        kind: 'text',
        time: '14:33',
        text: (
          <>
            Tu balance actual:
            <br />
            <strong>$1.247.350,80</strong> en pesos
            <br />
            <strong>US$ 2.100</strong> en dólares
          </>
        ),
      },
    ],
  },
  {
    id: 'tarjeta-presupuesto',
    dateLabel: 'Hoy',
    messages: [
      { side: 'user', kind: 'text', time: '19:14', text: 'cargué nafta 48500 con galicia' },
      {
        side: 'bot',
        kind: 'text',
        time: '19:14',
        text: (
          <>
            Listo, anoté <strong>$48.500</strong> en <strong>Transporte</strong> (Galicia).
          </>
        ),
      },
      { side: 'user', kind: 'text', time: '19:15', text: 'cuánto me queda en salidas?' },
      {
        side: 'bot',
        kind: 'text',
        time: '19:15',
        text: (
          <>
            Te quedan <strong>$36.000</strong> disponibles en <strong>Salidas</strong> (64% usado este ciclo).
          </>
        ),
      },
    ],
  },
  {
    id: 'dolares-meta',
    dateLabel: 'Hoy',
    messages: [
      { side: 'user', kind: 'text', time: '11:05', text: 'cobré 1200 dólares en payoneer' },
      {
        side: 'bot',
        kind: 'text',
        time: '11:05',
        text: (
          <>
            Registré <strong>+ US$ 1.200</strong> en <strong>Ingresos</strong> (Payoneer).
          </>
        ),
      },
      { side: 'user', kind: 'text', time: '11:06', text: 'sumá 300 a la meta viaje' },
      {
        side: 'bot',
        kind: 'text',
        time: '11:06',
        text: (
          <>
            Sumé <strong>US$ 300</strong> a <strong>Viaje</strong>. Ya alcanzaste el <strong>75%</strong> de tu meta.
          </>
        ),
      },
    ],
  },
]

const reducedMotion =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

// ─── Subcomponents ────────────────────────────────────────────────────────────
function DoubleCheckIcon() {
  return (
    <svg
      width="16"
      height="11"
      viewBox="0 0 16 11"
      fill="none"
      className={styles.readTicks}
      aria-hidden="true"
    >
      <path
        d="M1.2 5.9L4.1 8.8L10.3 2.1"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5.6 5.9L8.5 8.8L14.7 2.1"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function VerifiedBadge() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      className={styles.verifiedBadge}
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="7" fill="currentColor" />
      <path
        d="M5 8.2L7 10.2L11.2 6"
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function MicIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="2" width="6" height="11" rx="3" />
      <path d="M5 10a7 7 0 0 0 14 0" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </svg>
  )
}

function TypingIndicator() {
  return (
    <div className={styles.typingWrap}>
      <div className={styles.typing}>
        {[0, 160, 320].map((delay) => (
          <span
            key={delay}
            className={styles.typingDot}
            style={{ '--delay': `${delay}ms` } as React.CSSProperties}
          />
        ))}
      </div>
    </div>
  )
}

function ChatBubble({ msg }: { msg: Msg }) {
  const [visible, setVisible] = useState(reducedMotion)

  useEffect(() => {
    if (reducedMotion) return
    const raf = requestAnimationFrame(() => setVisible(true))
    return () => cancelAnimationFrame(raf)
  }, [])

  const isUser = msg.side === 'user'

  return (
    <div
      className={`${styles.bubbleWrap} ${isUser ? styles.bubbleWrapUser : styles.bubbleWrapBot}`}
      style={{
        '--opacity': visible ? 1 : 0,
        '--translateY': visible ? '0' : '6px',
      } as React.CSSProperties}
    >
      {msg.kind === 'audio' ? (
        <div className={styles.bubbleAudio}>
          <div className={styles.audioMainRow}>
            <span className={styles.playIconWrap} aria-hidden="true">
              <Play size={14} fill="currentColor" />
            </span>
            <div className={styles.waveformWrap} aria-hidden="true">
              <span className={styles.scrubberDot} />
              <svg width="116" height="20" viewBox="0 0 116 20" className={styles.audioBars}>
                {WAVEFORM_BARS.map((h, i) => (
                  <rect
                    key={i}
                    x={i * 6}
                    y={(20 - h) / 2}
                    width={2.6}
                    height={h}
                    rx={1.3}
                    className={i < 7 ? styles.barPlayed : styles.barUnplayed}
                  />
                ))}
              </svg>
            </div>
          </div>
          <div className={styles.audioFooterRow}>
            <span className={styles.audioDuration}>{msg.duration}</span>
            <span className={styles.metaStamp}>
              <span>{msg.time}</span>
              <DoubleCheckIcon />
            </span>
          </div>
        </div>
      ) : (
        <div className={`${styles.bubbleText} ${isUser ? styles.bubbleTextUser : ''}`}>
          <p className={styles.textMain}>{msg.text}</p>
          <span className={`${styles.metaStamp} ${styles.textStamp}`}>
            <span>{msg.time}</span>
            {isUser && <DoubleCheckIcon />}
          </span>
        </div>
      )}
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function WppChatMockup() {
  const [scenarioIdx, setScenarioIdx] = useState(0)
  const [visibleMsgs, setVisibleMsgs] = useState(reducedMotion ? 4 : 0)
  const [typingState, setTypingState] = useState<'none' | 'bot1' | 'bot2'>('none')
  const [chatFading, setChatFading] = useState(false)
  const messagesListRef = useRef<HTMLDivElement>(null)

  const scenario = SCENARIOS[scenarioIdx]
  const isTyping = typingState !== 'none'

  useEffect(() => {
    const timer = setTimeout(() => {
      const container = messagesListRef.current
      if (container) {
        container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' })
      }
    }, 50)
    return () => clearTimeout(timer)
  }, [visibleMsgs, typingState, scenarioIdx])

  useEffect(() => {
    if (reducedMotion) return

    let active = true
    const T: ReturnType<typeof setTimeout>[] = []
    const s = (fn: () => void, ms: number) => T.push(setTimeout(() => { if (active) fn() }, ms))

    function run(idx: number) {
      setScenarioIdx(idx)
      setVisibleMsgs(0)
      setTypingState('none')
      setChatFading(false)

      s(() => setVisibleMsgs(1), 160)                                  // msg 1 (usuario)
      s(() => setTypingState('bot1'), 620)                             // escribiendo...
      s(() => { setTypingState('none'); setVisibleMsgs(2) }, 1450)     // respuesta bot 1
      s(() => setVisibleMsgs(3), 3050)                                 // msg 2 (usuario)
      s(() => setTypingState('bot2'), 3450)                            // escribiendo...
      s(() => { setTypingState('none'); setVisibleMsgs(4) }, 4350)     // respuesta bot 2
      s(() => setChatFading(true), 8800)                               // pausa para leer + fade out
      s(() => run((idx + 1) % SCENARIOS.length), 9200)                 // siguiente escenario
    }

    run(0)
    return () => { active = false; T.forEach(clearTimeout) }
  }, [])

  return (
    <div className={styles.root}>
      <div className={styles.chatArea}>
        <div className={styles.chatFrame}>
          <div className={styles.chatCard}>
            {/* Cabecera WhatsApp real */}
            <div className={styles.waHeader}>
              <div className={styles.waAvatarWrap}>
                <img
                  src="/argentum-app-icon.svg"
                  alt=""
                  aria-hidden="true"
                  className={styles.waAvatarImg}
                />
              </div>
              <div className={styles.waIdentity}>
                <div className={styles.waNameRow}>
                  <p className={styles.waName}>Argentum</p>
                  <VerifiedBadge />
                </div>
                <p className={styles.waStatus}>
                  {isTyping ? 'escribiendo…' : 'en línea'}
                </p>
              </div>
            </div>

            {/* Lienzo de conversación con fondo WhatsApp (claro y oscuro reales) */}
            <div className={styles.chatBody}>
              <div
                ref={messagesListRef}
                className={`${styles.messages} scrollbar-none`}
                style={{ '--chat-opacity': chatFading ? 0 : 1 } as React.CSSProperties}
              >
                <div className={styles.datePillWrap}>
                  <span className={styles.datePill}>{scenario.dateLabel}</span>
                </div>

                {visibleMsgs >= 1 && (
                  <ChatBubble key={`${scenario.id}-0`} msg={scenario.messages[0]} />
                )}
                {typingState === 'bot1' && <TypingIndicator key={`${scenario.id}-t1`} />}
                {visibleMsgs >= 2 && (
                  <ChatBubble key={`${scenario.id}-1`} msg={scenario.messages[1]} />
                )}
                {visibleMsgs >= 3 && (
                  <ChatBubble key={`${scenario.id}-2`} msg={scenario.messages[2]} />
                )}
                {typingState === 'bot2' && <TypingIndicator key={`${scenario.id}-t2`} />}
                {visibleMsgs >= 4 && (
                  <ChatBubble key={`${scenario.id}-3`} msg={scenario.messages[3]} />
                )}
              </div>
            </div>

            {/* Barra inferior de mensaje de WhatsApp */}
            <div className={styles.waComposer} aria-hidden="true">
              <div className={styles.waComposerInput}>
                <span>Mensaje</span>
              </div>
              <span className={styles.waMicBtn}>
                <MicIcon />
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
