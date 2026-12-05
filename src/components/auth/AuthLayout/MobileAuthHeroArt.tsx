import { useEffect, useRef, useState } from 'react'
import { useTheme } from '@/hooks/useTheme'
import { LunarPhase } from '@/components/ui/AtmosphericBackground/LunarPhase'
import styles from './AuthLayout.module.css'

/**
 * Frases breves tomadas del catálogo oficial de Argentum (`DEFAULT_LUNAR_PHRASES`),
 * seleccionadas para mantenerse en una sola línea limpia en pantallas móviles (320px+).
 */
const AUTH_HERO_PHRASES = [
  'Cada ciclo cuenta.',
  'Tu plata en orden, tu mes en equilibrio.',
  'Nuevo ciclo, nuevo balance.',
  'Control hoy, tranquilidad todo el mes.',
] as const

/**
 * Ciclo contemplativo de 14 segundos (más sereno que el loader de 6s):
 * evoca la alquimia de Argentum (plata · luna · ciclos financieros) sin distraer del formulario.
 */
const HERO_LUNAR_CYCLE_MS = 14000
const INITIAL_CRESCENT_PROGRESS = 0.16
const PHRASE_ROTATION_MS = 35000
const PHRASE_FADE_MS = 380

interface NightStar {
  x: number
  y: number
  r: number
  opacity: number
  fill: string
  halo?: boolean
  twinkle?: { dur: string; delay: string }
}

/**
 * Estrellas dispersas orgánicamente en todo el lienzo del cielo nocturno (viewBox 400×280):
 * distribución natural sin líneas de constelación ni cúmulos alrededor de la luna.
 */
const NIGHT_SKY_STARS: readonly NightStar[] = [
  // Cuadrante superior izquierdo
  { x: 26, y: 38, r: 0.9, opacity: 0.56, fill: '#F8FAFC', twinkle: { dur: '5.8s', delay: '-1.2s' } },
  { x: 58, y: 24, r: 0.65, opacity: 0.34, fill: '#CBD5E1' },
  { x: 84, y: 54, r: 1.2, opacity: 0.72, fill: '#F8FAFC', halo: true, twinkle: { dur: '6.4s', delay: '-2.8s' } },
  { x: 42, y: 82, r: 0.7, opacity: 0.42, fill: '#E2E8F0' },
  { x: 118, y: 36, r: 0.8, opacity: 0.48, fill: '#E2E8F0', twinkle: { dur: '7.1s', delay: '-0.6s' } },
  { x: 152, y: 26, r: 0.6, opacity: 0.32, fill: '#CBD5E1' },

  // Franja media izquierda
  { x: 22, y: 126, r: 0.75, opacity: 0.44, fill: '#CBD5E1' },
  { x: 64, y: 114, r: 0.6, opacity: 0.3, fill: '#E2E8F0' },
  { x: 102, y: 138, r: 0.95, opacity: 0.58, fill: '#BFDBFE', twinkle: { dur: '5.2s', delay: '-3.4s' } },
  { x: 38, y: 168, r: 1.15, opacity: 0.68, fill: '#F8FAFC', halo: true, twinkle: { dur: '6.9s', delay: '-1.9s' } },
  { x: 88, y: 184, r: 0.65, opacity: 0.36, fill: '#CBD5E1' },

  // Franja inferior izquierda
  { x: 28, y: 222, r: 0.8, opacity: 0.46, fill: '#E2E8F0' },
  { x: 74, y: 244, r: 0.9, opacity: 0.52, fill: '#F8FAFC', twinkle: { dur: '7.6s', delay: '-4.1s' } },
  { x: 126, y: 232, r: 0.6, opacity: 0.32, fill: '#CBD5E1' },
  { x: 168, y: 256, r: 0.7, opacity: 0.34, fill: '#E2E8F0' },

  // Cénit sutil (despejado del centro lunar)
  { x: 214, y: 28, r: 0.85, opacity: 0.48, fill: '#F8FAFC', twinkle: { dur: '6.2s', delay: '-2.1s' } },
  { x: 258, y: 42, r: 0.65, opacity: 0.36, fill: '#CBD5E1' },
  { x: 294, y: 24, r: 0.95, opacity: 0.54, fill: '#E2E8F0' },

  // Cuadrante superior derecho (respetando el botón de tema)
  { x: 326, y: 66, r: 0.65, opacity: 0.34, fill: '#CBD5E1' },
  { x: 374, y: 92, r: 0.9, opacity: 0.54, fill: '#F8FAFC', twinkle: { dur: '5.5s', delay: '-0.9s' } },
  { x: 292, y: 88, r: 1.25, opacity: 0.74, fill: '#F8FAFC', halo: true, twinkle: { dur: '7.4s', delay: '-3.7s' } },

  // Franja media derecha
  { x: 344, y: 122, r: 0.7, opacity: 0.4, fill: '#E2E8F0' },
  { x: 312, y: 152, r: 0.85, opacity: 0.5, fill: '#BFDBFE', twinkle: { dur: '6.1s', delay: '-4.5s' } },
  { x: 378, y: 158, r: 0.6, opacity: 0.32, fill: '#CBD5E1' },
  { x: 356, y: 194, r: 1.1, opacity: 0.64, fill: '#F8FAFC', halo: true, twinkle: { dur: '6.8s', delay: '-2.3s' } },
  { x: 296, y: 204, r: 0.65, opacity: 0.36, fill: '#E2E8F0' },

  // Franja inferior derecha
  { x: 330, y: 238, r: 0.85, opacity: 0.48, fill: '#F8FAFC' },
  { x: 376, y: 232, r: 0.65, opacity: 0.34, fill: '#CBD5E1' },
  { x: 254, y: 248, r: 0.75, opacity: 0.38, fill: '#E2E8F0', twinkle: { dur: '8.0s', delay: '-1.5s' } },
  { x: 212, y: 258, r: 0.55, opacity: 0.28, fill: '#CBD5E1' },
]

/**
 * Cielo nocturno estrellado disperso para el hero móvil de autenticación,
 * junto con un velo superior continuo calibrado para el notch / Dynamic Island.
 */
export function MobileAuthHeroArt() {
  return (
    <div className={styles.mobileHeroArt} aria-hidden="true">
      <svg
        className={styles.mobileStarfield}
        viewBox="0 0 400 280"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {NIGHT_SKY_STARS.map((star, idx) => (
          <g
            key={idx}
            className={star.twinkle ? styles.mobileStarTwinkle : undefined}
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

/**
 * Escenario central de identidad Argentum:
 * - Luna viva (`LunarPhase`) en ciclo continuo con halo plateado suave (sin órbitas ni puntos alrededor)
 * - Firma editorial espaciada `ARGENTUM` (misma lengua tipográfica de `LunarLoading`)
 * - Frase rotativa pausada sobre ciclos y control financiero
 */
export function MobileAuthBrandStage() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })
  const [progress, setProgress] = useState(INITIAL_CRESCENT_PROGRESS)
  const [phraseIdx, setPhraseIdx] = useState(0)
  const [isFading, setIsFading] = useState(false)

  const rafRef = useRef<number | null>(null)
  const startRef = useRef<number | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // Transformación continua y pausada de fases lunares (se pausa si la pestaña no está visible)
  useEffect(() => {
    if (prefersReducedMotion) return

    let visible = !document.hidden
    const onVis = () => {
      visible = !document.hidden
      if (!visible) startRef.current = null
    }
    document.addEventListener('visibilitychange', onVis)

    const initialOffsetMs = INITIAL_CRESCENT_PROGRESS * HERO_LUNAR_CYCLE_MS
    const step = (timestamp: number) => {
      if (visible) {
        if (startRef.current === null) {
          startRef.current = timestamp - initialOffsetMs
        }
        const elapsed = timestamp - startRef.current
        setProgress((elapsed / HERO_LUNAR_CYCLE_MS) % 1)
      }
      rafRef.current = requestAnimationFrame(step)
    }

    rafRef.current = requestAnimationFrame(step)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [prefersReducedMotion])

  // Rotación serena de frases oficiales del ciclo financiero
  useEffect(() => {
    if (prefersReducedMotion) return
    let fadeTimer: ReturnType<typeof setTimeout> | null = null
    const interval = setInterval(() => {
      setIsFading(true)
      fadeTimer = setTimeout(() => {
        setPhraseIdx((prev) => (prev + 1) % AUTH_HERO_PHRASES.length)
        setIsFading(false)
      }, PHRASE_FADE_MS)
    }, PHRASE_ROTATION_MS)

    return () => {
      clearInterval(interval)
      if (fadeTimer) clearTimeout(fadeTimer)
    }
  }, [prefersReducedMotion])

  const activeProgress = prefersReducedMotion ? INITIAL_CRESCENT_PROGRESS : progress
  const distFromFull = Math.abs(activeProgress - 0.5)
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

  const backdropColor = isDark ? '#0D1B37' : '#112752'
  const coronaBg = isDark
    ? `radial-gradient(circle, rgba(148, 163, 184, ${0.18 + eclipseFactor * 0.18}) 0%, rgba(96, 165, 250, ${0.07 + eclipseFactor * 0.09}) 48%, transparent 72%)`
    : `radial-gradient(circle, rgba(226, 232, 240, ${0.22 + eclipseFactor * 0.16}) 0%, rgba(201, 162, 39, ${0.06 + eclipseFactor * 0.08}) 48%, transparent 72%)`

  return (
    <div className={styles.mobileBrandCenter}>
      {/* Luna viva de Argentum con halo ambiental suave */}
      <div className={styles.mobileMoonStage} aria-hidden="true">
        <div
          className={styles.mobileMoonCorona}
          style={{
            background: coronaBg,
            transform: `scale(${0.94 + eclipseFactor * 0.14})`,
          }}
        />

        <div className={styles.mobileMoonCore}>
          <LunarPhase
            progress={activeProgress}
            size={52}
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

      {/* Firma tipográfica editorial oficial de Argentum */}
      <span className={styles.mobileBrandText}>Argentum</span>
      <p
        className={[
          styles.mobileBrandTagline,
          isFading ? styles.mobileBrandTaglineFading : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {AUTH_HERO_PHRASES[phraseIdx]}
      </p>
    </div>
  )
}
