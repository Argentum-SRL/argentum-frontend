import { useEffect, useState } from 'react'
import { useTheme } from '@/hooks/useTheme'
import { LunarPhase } from '@/components/ui/AtmosphericBackground/LunarPhase'
import styles from './AuthLayout.module.css'

const DESKTOP_PHRASES = [
  'Cada ciclo cuenta.',
  'Tu plata en orden, tu mes en equilibrio.',
  'Nuevo ciclo, nuevo balance.',
  'Control hoy, tranquilidad todo el mes.',
] as const

const PHRASE_ROTATION_MS = 35000
const PHRASE_FADE_MS = 380

interface DesktopStar {
  x: number
  y: number
  r: number
  opacity: number
  fill: string
  halo?: boolean
  twinkle?: { dur: string; delay: string }
}

/**
 * Cielo estrellado disperso para la mitad nocturna en desktop y tablet (viewBox 900×900):
 * misma noche serena del hero móvil, sin constelaciones ni órbitas.
 */
const DESKTOP_NIGHT_STARS: readonly DesktopStar[] = [
  { x: 54, y: 68, r: 1.1, opacity: 0.55, fill: '#F8FAFC', twinkle: { dur: '6.2s', delay: '-1.4s' } },
  { x: 148, y: 118, r: 0.85, opacity: 0.34, fill: '#CBD5E1' },
  { x: 262, y: 56, r: 1.35, opacity: 0.7, fill: '#F8FAFC', halo: true, twinkle: { dur: '7.1s', delay: '-2.9s' } },
  { x: 392, y: 94, r: 0.9, opacity: 0.4, fill: '#E2E8F0' },
  { x: 528, y: 52, r: 1.05, opacity: 0.5, fill: '#BFDBFE', twinkle: { dur: '5.8s', delay: '-0.8s' } },
  { x: 678, y: 88, r: 0.85, opacity: 0.36, fill: '#CBD5E1' },
  { x: 816, y: 62, r: 1.25, opacity: 0.64, fill: '#F8FAFC', halo: true, twinkle: { dur: '6.9s', delay: '-3.6s' } },

  { x: 42, y: 242, r: 0.9, opacity: 0.42, fill: '#E2E8F0' },
  { x: 118, y: 364, r: 1.2, opacity: 0.58, fill: '#F8FAFC', twinkle: { dur: '5.9s', delay: '-2.1s' } },
  { x: 64, y: 518, r: 0.85, opacity: 0.34, fill: '#CBD5E1' },
  { x: 132, y: 678, r: 1.3, opacity: 0.64, fill: '#F8FAFC', halo: true, twinkle: { dur: '7.5s', delay: '-0.5s' } },
  { x: 58, y: 818, r: 0.95, opacity: 0.46, fill: '#BFDBFE', twinkle: { dur: '6.4s', delay: '-3.1s' } },

  { x: 326, y: 218, r: 0.85, opacity: 0.3, fill: '#CBD5E1' },
  { x: 588, y: 204, r: 1.1, opacity: 0.48, fill: '#F8FAFC', twinkle: { dur: '7.3s', delay: '-2.6s' } },
  { x: 762, y: 248, r: 0.9, opacity: 0.38, fill: '#E2E8F0' },
  { x: 842, y: 396, r: 1.15, opacity: 0.52, fill: '#F8FAFC', twinkle: { dur: '6.6s', delay: '-1.7s' } },
  { x: 794, y: 572, r: 0.85, opacity: 0.36, fill: '#CBD5E1' },
  { x: 838, y: 742, r: 1.2, opacity: 0.56, fill: '#BFDBFE', twinkle: { dur: '7.8s', delay: '-2.8s' } },

  { x: 248, y: 792, r: 0.9, opacity: 0.4, fill: '#E2E8F0' },
  { x: 438, y: 836, r: 1.15, opacity: 0.54, fill: '#F8FAFC', twinkle: { dur: '6.3s', delay: '-4.2s' } },
  { x: 634, y: 814, r: 0.95, opacity: 0.42, fill: '#E2E8F0' },
  { x: 748, y: 856, r: 0.8, opacity: 0.32, fill: '#CBD5E1' },
]

export function DesktopStarfield() {
  return (
    <div className={styles.desktopSkyArt} aria-hidden="true">
      <svg
        className={styles.desktopStarfield}
        viewBox="0 0 900 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {DESKTOP_NIGHT_STARS.map((star, idx) => (
          <g
            key={idx}
            className={star.twinkle ? styles.desktopStarTwinkle : undefined}
            style={
              star.twinkle
                ? {
                    animationDuration: star.twinkle.dur,
                    animationDelay: star.twinkle.delay,
                  }
                : undefined
            }
          >
            {star.halo && (
              <circle
                cx={star.x}
                cy={star.y}
                r={star.r * 3.1}
                fill={star.fill}
                opacity={0.12}
              />
            )}
            <circle
              cx={star.x}
              cy={star.y}
              r={star.r}
              fill={star.fill}
              opacity={star.opacity}
            />
          </g>
        ))}
      </svg>
    </div>
  )
}

export function DesktopLiveMoon({
  size = 34,
  progress,
}: {
  size?: number
  progress: number
}) {
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  const distFromFull = Math.abs(progress - 0.5)
  const eclipseWindow = 0.18
  const eclipseFactor =
    distFromFull < eclipseWindow
      ? Math.cos((distFromFull / eclipseWindow) * Math.PI * 0.5)
      : 0

  const moonColor = isDark
    ? eclipseFactor > 0.25
      ? '#93C5FD'
      : '#E2E8F0'
    : eclipseFactor > 0.35
      ? '#E2E8F0'
      : '#F8FAFC'

  const backdropColor = isDark ? '#0B1730' : '#112752'
  const coronaBg = isDark
    ? `radial-gradient(circle, rgba(148, 163, 184, ${0.18 + eclipseFactor * 0.16}) 0%, rgba(96, 165, 250, ${0.08 + eclipseFactor * 0.08}) 48%, transparent 72%)`
    : `radial-gradient(circle, rgba(226, 232, 240, ${0.22 + eclipseFactor * 0.15}) 0%, rgba(201, 162, 39, ${0.06 + eclipseFactor * 0.08}) 48%, transparent 72%)`

  return (
    <div
      className={styles.desktopMoonStage}
      style={{ width: size + 8, height: size + 8 }}
      aria-hidden="true"
    >
      <div
        className={styles.desktopMoonCorona}
        style={{
          background: coronaBg,
          transform: `scale(${0.94 + eclipseFactor * 0.14})`,
        }}
      />
      <div className={styles.desktopMoonCore}>
        <LunarPhase
          progress={progress}
          size={size}
          color={moonColor}
          shadowColor="rgba(6, 11, 20, 0.80)"
          shadowOpacity={0.34}
          rimColor="#CBD5E1"
          rimOpacity={0.42}
          eclipseIntensity={eclipseFactor}
          eclipseColor={isDark ? '#93C5FD' : '#E2E8F0'}
          backdropColor={backdropColor}
        />
      </div>
    </div>
  )
}

export function DesktopCyclePhrase() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })
  const [phraseIdx, setPhraseIdx] = useState(0)
  const [isFading, setIsFading] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (prefersReducedMotion) return
    let fadeTimer: ReturnType<typeof setTimeout> | null = null
    const interval = setInterval(() => {
      setIsFading(true)
      fadeTimer = setTimeout(() => {
        setPhraseIdx((prev) => (prev + 1) % DESKTOP_PHRASES.length)
        setIsFading(false)
      }, PHRASE_FADE_MS)
    }, PHRASE_ROTATION_MS)

    return () => {
      clearInterval(interval)
      if (fadeTimer) clearTimeout(fadeTimer)
    }
  }, [prefersReducedMotion])

  return (
    <p
      className={[
        styles.desktopPhrase,
        isFading ? styles.desktopPhraseFading : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {DESKTOP_PHRASES[phraseIdx]}
    </p>
  )
}

/**
 * Escena lunar limpia y monumental (sin cards ni cajas) para pantallas de verificación
 * o seguridad que no muestran maqueta de chat ni dashboard.
 */
export function DesktopLunarCenterpiece({
  headline,
  subline,
  progress,
}: {
  headline: string
  subline: string
  progress: number
}) {
  return (
    <div className={styles.lunarCenterpiece}>
      <DesktopLiveMoon size={124} progress={progress} />
      <h2 className={styles.editorialHeadline}>{headline}</h2>
      <p className={styles.editorialSubline}>{subline}</p>
    </div>
  )
}
