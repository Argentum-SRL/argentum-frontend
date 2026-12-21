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
      height="10"
      viewBox="0 0 16 10"
      fill="none"
      overflow="visible"
      className={styles.readTicks}
      aria-hidden="true"
    >
      <path
        d="M1.1 5.4L3.9 8.2L9.8 1.8"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5.5 5.4L8.3 8.2L14.2 1.8"
        stroke="currentColor"
        strokeWidth="1.45"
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
      viewBox="0 0 18 18"
      fill="none"
      overflow="visible"
      className={styles.verifiedBadge}
      aria-hidden="true"
    >
      <path
        d="M9 1.3L11.05 2.85L13.6 2.65L14.4 5.1L16.55 6.55L15.85 9L16.55 11.45L14.4 12.9L13.6 15.35L11.05 15.15L9 16.7L6.95 15.15L4.4 15.35L3.6 12.9L1.45 11.45L2.15 9L1.45 6.55L3.6 5.1L4.4 2.65L6.95 2.85L9 1.3Z"
        fill="currentColor"
      />
      <path
        d="M6.1 9.15L8.05 11.1L12.1 7.05"
        stroke="#FFFFFF"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function BackChevronIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" overflow="visible" className={styles.svgIcon} aria-hidden="true">
      <path d="M15 18l-6-6 6-6" />
    </svg>
  )
}

function VideoCallIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" overflow="visible" className={styles.svgIcon} aria-hidden="true">
      <rect x="2.5" y="6" width="13.5" height="12" rx="3" />
      <path d="M16 10.2l4.8-2.8a.8.8 0 0 1 1.2.7v7.8a.8.8 0 0 1-1.2.7L16 13.8" />
    </svg>
  )
}

function VoiceCallIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" overflow="visible" className={styles.svgIcon} aria-hidden="true">
      <path d="M21 16.4v2.8a1.9 1.9 0 0 1-2.1 1.9 18.8 18.8 0 0 1-8.2-2.9 18.5 18.5 0 0 1-5.7-5.7A18.8 18.8 0 0 1 2.1 4.2 1.9 1.9 0 0 1 4 2.1h2.8a1.9 1.9 0 0 1 1.9 1.6c.1.9.3 1.8.6 2.6a1.9 1.9 0 0 1-.4 2l-1.2 1.2a15.2 15.2 0 0 0 5.7 5.7l1.2-1.2a1.9 1.9 0 0 1 2-.4c.8.3 1.7.5 2.6.6a1.9 1.9 0 0 1 1.8 2.2z" />
    </svg>
  )
}

function PlusIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" overflow="visible" className={styles.svgIcon} aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

function StickerIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" overflow="visible" className={styles.svgIcon} aria-hidden="true">
      <path d="M15.5 3H8.5C5.5 3 3 5.5 3 8.5v7C3 18.5 5.5 21 8.5 21h4.6a2.4 2.4 0 0 0 1.7-.7l5.5-5.5a2.4 2.4 0 0 0 .7-1.7V8.5C21 5.5 18.5 3 15.5 3z" />
      <path d="M14 20.8v-4.3A2.5 2.5 0 0 1 16.5 14h4.3" />
    </svg>
  )
}

function CameraIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" overflow="visible" className={styles.svgIcon} aria-hidden="true">
      <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.6l1.3-1.8a1.5 1.5 0 0 1 1.2-.6h2.8a1.5 1.5 0 0 1 1.2.6L15.9 6h1.6A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5v-8z" />
      <circle cx="12" cy="12.5" r="3.2" />
    </svg>
  )
}

function MicIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" overflow="visible" className={styles.svgIcon} aria-hidden="true">
      <rect x="9" y="2.5" width="6" height="11.5" rx="3" fill="currentColor" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M12 17.5v3.2M9.2 20.7h5.6" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  )
}

function BubbleTail({ side }: { side: 'user' | 'bot' }) {
  return (
    <svg
      width="11"
      height="15"
      viewBox="0 0 12 15"
      fill="none"
      overflow="visible"
      className={side === 'user' ? styles.tailUser : styles.tailBot}
      aria-hidden="true"
    >
      <path
        d="M0 0H3C3 7.6 5.5 11.9 11.6 14.3C7.2 14.7 3.1 13.7 0 11.6V0Z"
        fill="currentColor"
      />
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
        <BubbleTail side="bot" />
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
              <svg width="116" height="20" viewBox="0 0 116 20" overflow="visible" className={styles.audioBars} aria-hidden="true">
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
          <BubbleTail side="user" />
        </div>
      ) : (
        <div className={`${styles.bubbleText} ${isUser ? styles.bubbleTextUser : ''}`}>
          <span className={styles.textMain}>{msg.text}</span>
          <span className={`${styles.metaStamp} ${styles.textStamp}`}>
            <span>{msg.time}</span>
            {isUser && <DoubleCheckIcon />}
          </span>
          <BubbleTail side={isUser ? 'user' : 'bot'} />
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
            {/* Cabecera flotante estilo WhatsApp actual (Liquid Glass) */}
            <div className={styles.waHeader}>
              <span className={styles.waBackBtn} aria-hidden="true">
                <BackChevronIcon />
              </span>

              <div className={styles.waContact}>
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

              <div className={styles.waCallPill} aria-hidden="true">
                <VideoCallIcon />
                <VoiceCallIcon />
              </div>
            </div>

            {/* Lienzo de conversación con fondo WhatsApp a sangre */}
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

            {/* Barra inferior flotante estilo WhatsApp actual (Liquid Glass) */}
            <div className={styles.waComposer} aria-hidden="true">
              <span className={styles.waGlassCircle}>
                <PlusIcon />
              </span>
              <div className={styles.waComposerInput}>
                <span className={styles.waComposerPlaceholder}>Mensaje</span>
                <span className={styles.waStickerIcon}>
                  <StickerIcon />
                </span>
              </div>
              <span className={styles.waGlassCircle}>
                <CameraIcon />
              </span>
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
