import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { Link, useInRouterContext } from 'react-router-dom'
import { Button, ButtonLink, IconButton, ThemeToggle } from '@/components/ui'
import { ArrowLeft } from '@/components/ui/icons'
import { useViewport } from '@/hooks/useViewport'
import { useScrollFade } from '@/hooks/useScrollFade'
import { registerSystemBarSurface } from '@/utils/systemTheme'
import {
  usePrefetchAuthRoutes,
  useRouteDirection,
  type RouteDirection,
} from '@/utils/routeTransition'
import { MobileAuthHeroArt, MobileAuthBrandStage } from './MobileAuthHeroArt'
import {
  DesktopStarfield,
  DesktopLiveMoon,
  DesktopCyclePhrase,
  DesktopLunarCenterpiece,
} from './DesktopAuthStage'
import { useDesktopLunarCycle } from './useDesktopLunarCycle'
import styles from './AuthLayout.module.css'

export interface AuthLayoutProps {
  title: string
  /** Título opcional más breve para la hoja móvil (si se omite, usa `title`) */
  mobileTitle?: string
  /** Subtítulo opcional breve debajo del título */
  mobileSubtitle?: string
  /** Ruta opcional para el botón volver */
  mobileBackTo?: string
  /** Acción alternativa de volver (cuando no navega por enlace) */
  onMobileBack?: () => void
  /** Etiqueta accesible para el botón volver */
  mobileBackLabel?: string
  children: ReactNode
  leftPanel?: ReactNode
  cardMaxWidth?: number | string
  cardPadding?: string
  compact?: boolean
}

function getEditorialCopy(title: string) {
  const lower = title.toLowerCase()
  if (lower.includes('crear cuenta') || lower.includes('registr')) {
    return {
      headline: 'Tu plata en orden,\nciclo a ciclo.',
      subline: 'Pesos, dólares y movimientos diarios en una sola vista clara.',
    }
  }
  if (
    lower.includes('iniciar') ||
    lower.includes('ingres') ||
    lower.includes('bienvenida') ||
    lower.includes('teléfono')
  ) {
    return {
      headline: 'Anotá por WhatsApp.\nSeguí todo en vivo.',
      subline: 'Mandás un audio o un mensaje y tu balance se actualiza solo.',
    }
  }
  if (lower.includes('contraseña') || lower.includes('recuperar') || lower.includes('restablecer') || lower.includes('link')) {
    return {
      headline: 'Tu cuenta, siempre\nbajo tu control.',
      subline: 'Restablecé tu acceso en segundos para volver a tu ciclo.',
    }
  }
  return {
    headline: 'Un último paso\nantes de empezar.',
    subline: 'Confirmá tus datos para mantener tus billeteras protegidas.',
  }
}

interface AuthLayoutViewProps extends AuthLayoutProps {
  direction: RouteDirection
  inRouter: boolean
}

function AuthLayoutView({
  title,
  mobileTitle,
  mobileSubtitle,
  mobileBackTo,
  onMobileBack,
  mobileBackLabel = 'Volver',
  children,
  leftPanel,
  compact,
  direction,
  inRouter,
}: AuthLayoutViewProps) {
  const { esCelular } = useViewport()
  const moonProgress = useDesktopLunarCycle()
  const rightPanelRef = useRef<HTMLElement>(null)

  useScrollFade(rightPanelRef, 'y', 'sm', !esCelular)

  // Precarga silenciosa de las rutas hermanas de auth para transiciones sin corte de Suspense
  usePrefetchAuthRoutes()

  // Sincronizamos barras del sistema y fondo raíz con el cielo nocturno de Argentum
  useLayoutEffect(() => {
    return registerSystemBarSurface('authHero')
  }, [])

  if (esCelular) {
    const sheetTitle = mobileTitle || title
    const sheetCls = [
      styles.mobileSheet,
      direction === 'none' ? styles.mobileSheetInitial : '',
    ]
      .filter(Boolean)
      .join(' ')
    const innerMotionCls = [
      styles.mobileSheetInner,
      direction === 'forward' ? styles.slideInForward : '',
      direction === 'back' ? styles.slideInBack : '',
    ]
      .filter(Boolean)
      .join(' ')

    return (
      <div className={styles.mobile}>
        <div className={styles.mobileHeroTopBlend} aria-hidden="true" />

        <header className={styles.mobileHero}>
          <MobileAuthHeroArt />

          <div className={styles.mobileHeroContent}>
            <div className={styles.mobileHeroTopBar}>
              {mobileBackTo ? (
                <Link
                  to={mobileBackTo}
                  className={styles.mobileBackBtn}
                  aria-label={mobileBackLabel}
                >
                  <ArrowLeft size={18} />
                </Link>
              ) : onMobileBack ? (
                <IconButton
                  variant="ghost"
                  size="lg"
                  onClick={onMobileBack}
                  className={styles.mobileBackBtn}
                  aria-label={mobileBackLabel}
                >
                  <ArrowLeft size={18} aria-hidden="true" />
                </IconButton>
              ) : (
                <span className={styles.mobileTopSpacer} aria-hidden="true" />
              )}

              <ThemeToggle variant="inline" className={styles.mobileThemeToggle} />
            </div>

            <MobileAuthBrandStage />
          </div>
        </header>

        <main className={sheetCls}>
          <div className={innerMotionCls}>
            <div className={styles.mobileSheetHeader}>
              <h1 className={styles.mobileTitle}>{sheetTitle}</h1>
              {mobileSubtitle && (
                <p className={styles.mobileSubtitle}>{mobileSubtitle}</p>
              )}
            </div>

            <div className={styles.mobileSheetBody}>{children}</div>
          </div>
        </main>

        <div className={styles.mobileSheetBottomBlend} aria-hidden="true" />
      </div>
    )
  }

  // ── Desktop & Tablet (>= 768px): Dos planos puros sin cards anidadas ─────────
  // Plano izquierdo: cielo estrellado abierto + luna viva + pieza focal directa (WppChat / Dashboard / Luna)
  // Plano derecho: hoja --surface con curva 32px a sangre contra el borde (gemela horizontal del móvil)
  const editorial = getEditorialCopy(title)
  const skyMotionCls = [
    styles.skyCenter,
    direction === 'forward' ? styles.skyGlideForward : '',
    direction === 'back' ? styles.skyGlideBack : '',
  ]
    .filter(Boolean)
    .join(' ')
  const formMotionCls = [
    styles.surfaceFormWrap,
    direction === 'forward' ? styles.slideInForward : '',
    direction === 'back' ? styles.slideInBack : '',
    direction === 'none' ? styles.slideInSubtle : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={styles.root}>
      {/* Plano izquierdo: cielo nocturno abierto sin marcos ni cajas */}
      <section className={styles.skyStage} aria-label="Argentum">
        <DesktopStarfield />

        <header className={styles.skyHeader}>
          <DesktopLiveMoon size={32} progress={moonProgress} />
          <span className={styles.skyWordmark}>Argentum</span>
        </header>

        <div className={skyMotionCls}>
          {leftPanel ? (
            <div className={styles.skyShowcaseWrap}>
              <div className={styles.skyHeadlineBlock}>
                <h2 className={styles.editorialHeadline}>{editorial.headline}</h2>
                <p className={styles.editorialSubline}>{editorial.subline}</p>
              </div>
              <div className={styles.skyMockupSlot}>{leftPanel}</div>
            </div>
          ) : (
            <DesktopLunarCenterpiece
              headline={editorial.headline}
              subline={editorial.subline}
              progress={moonProgress}
            />
          )}
        </div>

        <div className={styles.skyBottomLine}>
          <DesktopCyclePhrase />
        </div>
      </section>

      {/* Plano derecho: superficie --surface continua a sangre con curva orgánica */}
      <main ref={rightPanelRef} className={[styles.rightPanel, compact ? styles.rightPanelCompact : ''].filter(Boolean).join(' ')}>
        <div className={styles.surfaceTopRow}>
          {inRouter && mobileBackTo ? (
            <ButtonLink
              to={mobileBackTo}
              variant="ghost"
              size="sm"
              leftIcon={<ArrowLeft size={16} />}
            >
              {mobileBackLabel}
            </ButtonLink>
          ) : onMobileBack ? (
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<ArrowLeft size={16} />}
              onClick={onMobileBack}
            >
              {mobileBackLabel}
            </Button>
          ) : (
            <span aria-hidden="true" />
          )}

          <ThemeToggle variant="inline" className={styles.surfaceThemeToggle} />
        </div>

        <div className={styles.surfaceBody}>
          <div className={formMotionCls}>
            <div className={styles.surfaceHeading}>
              <h1 className={styles.surfaceTitle}>{title}</h1>
              {mobileSubtitle && (
                <p className={styles.surfaceSubtitle}>{mobileSubtitle}</p>
              )}
            </div>

            <div className={styles.surfaceFormContent}>{children}</div>
          </div>
        </div>

        <div className={styles.surfaceBottomLine}>
          <span>Argentum · Finanzas personales</span>
          {inRouter && (
            <Link to="/terminos" className={styles.surfaceLegalLink}>
              Términos y privacidad
            </Link>
          )}
        </div>
      </main>
    </div>
  )
}

function AuthLayoutRouted(props: AuthLayoutProps) {
  const { direction } = useRouteDirection()
  return <AuthLayoutView {...props} direction={direction} inRouter={true} />
}

export default function AuthLayout(props: AuthLayoutProps) {
  const inRouter = useInRouterContext()
  if (inRouter) {
    return <AuthLayoutRouted {...props} />
  }
  return <AuthLayoutView {...props} direction="none" inRouter={false} />
}
