import { useLayoutEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AtmosphericBackground, AtmosphericMoonIcon, ThemeToggle } from '@/components/ui'
import { ArrowLeft } from '@/components/ui/icons'
import { useViewport } from '@/hooks/useViewport'
import { registerSystemBarSurface } from '@/utils/systemTheme'
import { MobileAuthHeroArt, MobileAuthBrandStage } from './MobileAuthHeroArt'
import styles from './AuthLayout.module.css'

interface FormContentProps {
  title: string
  children: ReactNode
  compact?: boolean
}

function FormContent({ title, children, compact }: FormContentProps) {
  const logoCls = [styles.logo, compact ? styles.logoCompact : '']
    .filter(Boolean)
    .join(' ')
  const logoTextCls = [styles.logoText, compact ? styles.logoTextCompact : '']
    .filter(Boolean)
    .join(' ')
  const titleCls = [styles.title, compact ? styles.titleCompact : '']
    .filter(Boolean)
    .join(' ')

  return (
    <>
      <div className={logoCls}>
        <AtmosphericMoonIcon size={compact ? 36 : 56} />
        <span className={logoTextCls}>Argentum</span>
      </div>
      <h1 className={titleCls}>{title}</h1>
      {children}
    </>
  )
}

export interface AuthLayoutProps {
  title: string
  /** Título opcional más breve para la hoja móvil (si se omite, usa `title`) */
  mobileTitle?: string
  /** Subtítulo opcional breve en la hoja móvil debajo del título */
  mobileSubtitle?: string
  /** Ruta opcional para el botón volver en la barra superior móvil */
  mobileBackTo?: string
  /** Acción alternativa de volver (cuando no navega por enlace) */
  onMobileBack?: () => void
  /** Etiqueta accesible para el botón volver móvil */
  mobileBackLabel?: string
  children: ReactNode
  leftPanel?: ReactNode
  cardMaxWidth?: number | string
  cardPadding?: string
  compact?: boolean
}

export default function AuthLayout({
  title,
  mobileTitle,
  mobileSubtitle,
  mobileBackTo,
  onMobileBack,
  mobileBackLabel = 'Volver',
  children,
  leftPanel,
  cardMaxWidth,
  cardPadding,
  compact,
}: AuthLayoutProps) {
  const { esCelular } = useViewport()
  const themeBtn = <ThemeToggle variant="floating" />

  // En móvil la cabecera superior sangra edge-to-edge bajo notch / Dynamic Island:
  // sincronizamos theme-color y barras del sistema con el tono exacto del borde superior.
  useLayoutEffect(() => {
    if (!esCelular) return
    return registerSystemBarSurface('authHero')
  }, [esCelular])

  if (esCelular) {
    const sheetTitle = mobileTitle || title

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
                <button
                  type="button"
                  onClick={onMobileBack}
                  className={styles.mobileBackBtn}
                  aria-label={mobileBackLabel}
                >
                  <ArrowLeft size={18} />
                </button>
              ) : (
                <span className={styles.mobileTopSpacer} aria-hidden="true" />
              )}

              <ThemeToggle variant="inline" className={styles.mobileThemeToggle} />
            </div>

            <MobileAuthBrandStage />
          </div>
        </header>

        <main className={styles.mobileSheet}>
          <div className={styles.mobileSheetInner}>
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

  if (leftPanel) {
    // D-FC1a: se monta una única rama según el viewport para no duplicar children ni ThemeToggle en el DOM
    return (
      <div className={styles.desktop}>
        {themeBtn}
        <div className={styles.leftPanel}>{leftPanel}</div>
        <div className={styles.rightPanel}>
          <div className={styles.formWrap}>
            <FormContent title={title} compact>{children}</FormContent>
          </div>
        </div>
      </div>
    )
  }

  return (
    <AtmosphericBackground
      fullScreen={false}
      centered
      compensateBottomNav={false}
      className={styles.standalone}
    >
      {themeBtn}
      <div
        className={styles.standaloneCard}
        style={
          cardMaxWidth || cardPadding
            ? ({
                ...(cardMaxWidth
                  ? {
                      '--card-max-width':
                        typeof cardMaxWidth === 'number' ? `${cardMaxWidth}px` : cardMaxWidth,
                    }
                  : {}),
                ...(cardPadding ? { '--card-padding': cardPadding } : {}),
              } as React.CSSProperties)
            : undefined
        }
      >
        <FormContent title={title} compact={compact}>{children}</FormContent>
      </div>
    </AtmosphericBackground>
  )
}
