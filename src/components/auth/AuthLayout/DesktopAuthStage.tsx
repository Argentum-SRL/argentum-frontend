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

const STAR_BRIGHT = 'var(--on-dark-text)'
const STAR_SILVER = 'var(--on-dark-muted)'
const STAR_BLUE = 'var(--primary-light)'

/**
 * Cielo estrellado disperso para la mitad nocturna en desktop y tablet (viewBox 900×900):
 * misma noche serena del hero móvil, sin constelaciones ni órbitas.
 */
const DESKTOP_NIGHT_STARS: readonly DesktopStar[] = [
  // Franja superior (visible también en pantallas altas/tablet)
  { x: 54, y: 68, r: 1.1, opacity: 0.55, fill: STAR_BRIGHT, twinkle: { dur: '6.2s', delay: '-1.4s' } },
  { x: 148, y: 118, r: 0.85, opacity: 0.38, fill: STAR_SILVER },
  { x: 262, y: 56, r: 1.35, opacity: 0.72, fill: STAR_BRIGHT, halo: true, twinkle: { dur: '7.1s', delay: '-2.9s' } },
  { x: 392, y: 94, r: 0.9, opacity: 0.44, fill: STAR_SILVER },
  { x: 528, y: 52, r: 1.05, opacity: 0.52, fill: STAR_BLUE, twinkle: { dur: '5.8s', delay: '-0.8s' } },
  { x: 678, y: 88, r: 0.85, opacity: 0.38, fill: STAR_SILVER },
  { x: 816, y: 62, r: 1.25, opacity: 0.66, fill: STAR_BRIGHT, halo: true, twinkle: { dur: '6.9s', delay: '-3.6s' } },

  // Banda alta interior (y: 130–270)
  { x: 82, y: 168, r: 0.95, opacity: 0.48, fill: STAR_SILVER, twinkle: { dur: '6.8s', delay: '-1.1s' } },
  { x: 214, y: 152, r: 1.15, opacity: 0.6, fill: STAR_BRIGHT, twinkle: { dur: '5.9s', delay: '-3.2s' } },
  { x: 326, y: 218, r: 0.85, opacity: 0.36, fill: STAR_SILVER },
  { x: 432, y: 162, r: 1.3, opacity: 0.7, fill: STAR_BRIGHT, halo: true, twinkle: { dur: '7.4s', delay: '-2.2s' } },
  { x: 508, y: 236, r: 0.8, opacity: 0.36, fill: STAR_SILVER },
  { x: 588, y: 196, r: 1.1, opacity: 0.54, fill: STAR_BRIGHT, twinkle: { dur: '7.3s', delay: '-2.6s' } },
  { x: 696, y: 146, r: 1.0, opacity: 0.5, fill: STAR_BLUE, twinkle: { dur: '6.1s', delay: '-0.4s' } },
  { x: 762, y: 238, r: 0.9, opacity: 0.42, fill: STAR_SILVER },
  { x: 856, y: 184, r: 1.15, opacity: 0.58, fill: STAR_BRIGHT, twinkle: { dur: '6.5s', delay: '-4.0s' } },

  // Banda media-alta (y: 270–430)
  { x: 42, y: 272, r: 0.9, opacity: 0.44, fill: STAR_SILVER },
  { x: 168, y: 294, r: 0.8, opacity: 0.34, fill: STAR_SILVER },
  { x: 276, y: 318, r: 1.25, opacity: 0.66, fill: STAR_BRIGHT, halo: true, twinkle: { dur: '6.7s', delay: '-1.8s' } },
  { x: 384, y: 286, r: 0.95, opacity: 0.46, fill: STAR_BLUE },
  { x: 472, y: 348, r: 0.8, opacity: 0.34, fill: STAR_SILVER },
  { x: 618, y: 312, r: 1.05, opacity: 0.52, fill: STAR_SILVER, twinkle: { dur: '5.6s', delay: '-2.5s' } },
  { x: 724, y: 356, r: 1.35, opacity: 0.74, fill: STAR_BRIGHT, halo: true, twinkle: { dur: '7.6s', delay: '-0.9s' } },
  { x: 842, y: 334, r: 0.9, opacity: 0.42, fill: STAR_SILVER },
  { x: 118, y: 386, r: 1.2, opacity: 0.6, fill: STAR_BRIGHT, twinkle: { dur: '5.9s', delay: '-2.1s' } },
  { x: 228, y: 416, r: 0.75, opacity: 0.34, fill: STAR_SILVER },
  { x: 814, y: 422, r: 1.1, opacity: 0.54, fill: STAR_BLUE, twinkle: { dur: '6.4s', delay: '-3.3s' } },

  // Banda media-baja (y: 430–610)
  { x: 64, y: 508, r: 0.85, opacity: 0.38, fill: STAR_SILVER },
  { x: 184, y: 486, r: 1.05, opacity: 0.52, fill: STAR_SILVER, twinkle: { dur: '6.9s', delay: '-1.5s' } },
  { x: 304, y: 468, r: 0.8, opacity: 0.34, fill: STAR_SILVER },
  { x: 418, y: 516, r: 1.15, opacity: 0.56, fill: STAR_BRIGHT, twinkle: { dur: '6.2s', delay: '-3.8s' } },
  { x: 564, y: 478, r: 0.9, opacity: 0.42, fill: STAR_SILVER },
  { x: 678, y: 518, r: 1.1, opacity: 0.54, fill: STAR_BRIGHT, twinkle: { dur: '5.7s', delay: '-2.0s' } },
  { x: 794, y: 562, r: 0.9, opacity: 0.42, fill: STAR_SILVER },
  { x: 862, y: 492, r: 1.25, opacity: 0.66, fill: STAR_BRIGHT, halo: true, twinkle: { dur: '7.2s', delay: '-1.2s' } },
  { x: 146, y: 576, r: 0.8, opacity: 0.36, fill: STAR_BLUE },
  { x: 268, y: 594, r: 1.15, opacity: 0.58, fill: STAR_BRIGHT, twinkle: { dur: '6.6s', delay: '-4.4s' } },
  { x: 626, y: 598, r: 0.85, opacity: 0.38, fill: STAR_SILVER },

  // Banda baja interior (y: 610–770)
  { x: 52, y: 642, r: 1.0, opacity: 0.48, fill: STAR_SILVER, twinkle: { dur: '6.3s', delay: '-2.7s' } },
  { x: 132, y: 694, r: 1.3, opacity: 0.68, fill: STAR_BRIGHT, halo: true, twinkle: { dur: '7.5s', delay: '-0.5s' } },
  { x: 224, y: 718, r: 0.85, opacity: 0.38, fill: STAR_SILVER },
  { x: 342, y: 668, r: 0.95, opacity: 0.46, fill: STAR_SILVER },
  { x: 452, y: 724, r: 1.2, opacity: 0.6, fill: STAR_BRIGHT, twinkle: { dur: '6.0s', delay: '-3.5s' } },
  { x: 548, y: 676, r: 0.8, opacity: 0.34, fill: STAR_SILVER },
  { x: 682, y: 658, r: 1.25, opacity: 0.66, fill: STAR_BRIGHT, halo: true, twinkle: { dur: '7.0s', delay: '-1.9s' } },
  { x: 756, y: 714, r: 0.95, opacity: 0.46, fill: STAR_BLUE },
  { x: 838, y: 742, r: 1.2, opacity: 0.58, fill: STAR_BLUE, twinkle: { dur: '7.8s', delay: '-2.8s' } },
  { x: 874, y: 646, r: 0.8, opacity: 0.36, fill: STAR_SILVER },

  // Franja inferior
  { x: 58, y: 818, r: 0.95, opacity: 0.46, fill: STAR_BLUE, twinkle: { dur: '6.4s', delay: '-3.1s' } },
  { x: 248, y: 792, r: 0.9, opacity: 0.42, fill: STAR_SILVER },
  { x: 438, y: 836, r: 1.15, opacity: 0.54, fill: STAR_BRIGHT, twinkle: { dur: '6.3s', delay: '-4.2s' } },
  { x: 634, y: 814, r: 0.95, opacity: 0.44, fill: STAR_SILVER },
  { x: 748, y: 856, r: 0.8, opacity: 0.34, fill: STAR_SILVER },
]

export function DesktopStarfield() {
  return (
    <div className={styles.desktopSkyArt} aria-hidden="true">
      <svg
        className={styles.desktopStarfield}
        viewBox="0 0 900 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        overflow="visible"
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
      ? 'var(--primary-light)'
      : 'var(--on-dark-text)'
    : eclipseFactor > 0.35
      ? 'var(--on-dark-muted)'
      : 'var(--on-dark-text)'

  const backdropColor = 'var(--auth-hero-bg)'
  const coronaBg = isDark
    ? `radial-gradient(circle, rgba(var(--white-rgb), ${0.14 + eclipseFactor * 0.14}) 0%, rgba(var(--primary-rgb), ${0.12 + eclipseFactor * 0.1}) 48%, transparent 72%)`
    : `radial-gradient(circle, rgba(var(--white-rgb), ${0.2 + eclipseFactor * 0.14}) 0%, rgba(var(--warning-rgb), ${0.08 + eclipseFactor * 0.08}) 48%, transparent 72%)`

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
          shadowColor="rgba(var(--auth-hero-rgb), 0.82)"
          shadowOpacity={0.34}
          rimColor="var(--on-dark-muted)"
          rimOpacity={0.42}
          eclipseIntensity={eclipseFactor}
          eclipseColor={isDark ? 'var(--primary-light)' : 'var(--on-dark-text)'}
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
