import { useEffect, useLayoutEffect, useRef, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { getEstadoOnboarding } from '@/services/onboarding.service'
import type { EstadoOnboarding } from '@/types/index'
import StepIndicator from '@/components/onboarding/StepIndicator'
import StepDatosPersonales from '@/components/onboarding/StepDatosPersonales'
import StepCicloFinanciero from '@/components/onboarding/StepCicloFinanciero'
import StepMoneda from '@/components/onboarding/StepMoneda'
import StepWhatsApp from '@/components/onboarding/StepWhatsApp'
import { useAuth } from '@/hooks/useAuth'
import { useViewport } from '@/hooks/useViewport'
import { useScrollFade } from '@/hooks/useScrollFade'
import { registerSystemBarSurface } from '@/utils/systemTheme'
import { Check } from '@/components/ui/icons'
import { AtmosphericBackground, AtmosphericMoonIcon, ThemeToggle, Button, OnboardingSkeleton, StepTransition } from '@/components/ui'
import { DesktopStarfield, DesktopLiveMoon } from '@/components/auth/AuthLayout/DesktopAuthStage'
import styles from './OnboardingPage.module.css'
import { useTituloPagina } from '@/hooks/useTituloPagina'

const PASO_NUMERO: Record<string, number> = {
  datos_personales:  1,
  ciclo_financiero:  2,
  moneda:            3,
  whatsapp:          4,
}

const ONBOARDING_PASOS_INFO = [
  {
    numero: 1,
    etiqueta: 'Tus datos',
    titular: 'Empecemos por\ntu perfil.',
    bajada: 'Con un par de datos adaptamos Argentum a tu forma de usarla.',
    faseLunar: 0.16,
  },
  {
    numero: 2,
    etiqueta: 'Ciclo financiero',
    titular: 'Tu mes,\na tu ritmo.',
    bajada: 'Definí cuándo arranca tu ciclo para medir tu plata de cobro a cobro.',
    faseLunar: 0.29,
  },
  {
    numero: 3,
    etiqueta: 'Pesos y Dólares',
    titular: 'Tu moneda,\nsin vueltas.',
    bajada: 'Elegí cómo querés ver tu balance principal y si operás en ambas monedas.',
    faseLunar: 0.41,
  },
  {
    numero: 4,
    etiqueta: 'WhatsApp',
    titular: 'Anotá gastos\ndesde el chat.',
    bajada: 'Vinculá tu número y registrá movimientos con un audio o un mensaje.',
    faseLunar: 0.50,
  },
] as const

function mapEstadoAPaso(estado: EstadoOnboarding): number {
  if (estado.pasos_pendientes.length === 0) return 1
  return PASO_NUMERO[estado.pasos_pendientes[0]] ?? 1
}


export default function OnboardingPage() {
  useTituloPagina('Bienvenida')
  const navigate = useNavigate()
  const [estado, setEstado] = useState<EstadoOnboarding | null>(null)
  const [pasoActual, setPasoActual] = useState(1)
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState(false)
  const [cargandoReintento, setCargandoReintento] = useState(false)
  const { usuario, refreshUser } = useAuth()
  const { esCelular } = useViewport()
  const desktopSurfaceBodyRef = useRef<HTMLDivElement>(null)
  const totalPasos = usuario?.telefono_verificado ? 3 : 4

  useScrollFade(desktopSurfaceBodyRef, 'y', 'sm', !esCelular && !cargando)

  useLayoutEffect(() => {
    if (esCelular) return
    return registerSystemBarSurface('authHero')
  }, [esCelular])

  const cargarEstado = useCallback(async () => {
    const controller = new AbortController()
    let timedOut = false
    const timeoutId = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, 10000)

    try {
      const res = await getEstadoOnboarding(controller.signal)
      clearTimeout(timeoutId)
      if (res.onboarding_completo) {
        try {
          await refreshUser()
          navigate('/app/dashboard', { replace: true })
        } catch (err) {
          console.error('Error al refrescar usuario tras onboarding:', err)
          setErrorCarga(true)
        }
        return
      }
      setEstado(res)
      setPasoActual(mapEstadoAPaso(res))
    } catch (err) {
      clearTimeout(timeoutId)
      if (timedOut) {
        console.error('Tiempo de espera agotado al obtener estado de onboarding (>10s)')
      } else {
        console.error('Error al obtener estado de onboarding:', err)
      }
      setErrorCarga(true)
    } finally {
      clearTimeout(timeoutId)
      setCargando(false)
    }
  }, [navigate, refreshUser])

  useEffect(() => {
    let isMounted = true

    const load = async () => {
      await Promise.resolve()
      if (!isMounted) return
      void cargarEstado()
    }

    void load()

    return () => {
      isMounted = false
    }
  }, [cargarEstado])

  async function handleRefreshAndNavigate() {
    setCargandoReintento(true)
    setErrorCarga(false)
    try {
      await refreshUser()
      navigate('/app/dashboard', { replace: true })
    } catch (error) {
      console.error('Error al refrescar usuario tras onboarding:', error)
      setErrorCarga(true)
    } finally {
      setCargandoReintento(false)
    }
  }

  const handleReintentar = () => {
    if (!estado) {
      setCargando(true)
      setErrorCarga(false)
      cargarEstado()
    } else {
      handleRefreshAndNavigate()
    }
  }


  function avanzar(siguientePaso: string | null) {
    if (pasoActual === 3) {
      if (!usuario?.telefono_verificado) {
        setPasoActual(4)
        return
      } else {
        void handleRefreshAndNavigate()
        return
      }
    }
    if (pasoActual >= 4 || !siguientePaso) {
      void handleRefreshAndNavigate()
      return
    }
    const next = PASO_NUMERO[siguientePaso]
    if (next) {
      setPasoActual(next)
    } else {
      navigate('/app/dashboard', { replace: true })
    }
  }

  const datos = estado?.datos_actuales
  const isStepWide = pasoActual === 4

  const stepContent = errorCarga ? (
    <div className={styles.loadErrorWrap}>
      <p className={styles.loadErrorText}>
        Hubo un problema al cargar tu cuenta. Probá de nuevo.
      </p>
      <Button
        variant="primary"
        size="md"
        shape="pill"
        fullWidth
        loading={cargandoReintento || cargando}
        onClick={handleReintentar}
      >
        Reintentar
      </Button>
    </div>
  ) : (
    <>
      {pasoActual === 1 && (
        <StepDatosPersonales
          datosIniciales={{ 
            nombre: datos?.nombre ?? null, 
            apellido: datos?.apellido ?? null,
            fecha_nacimiento: datos?.fecha_nacimiento ?? null,
            sexo: datos?.sexo ?? null
          }}
          onNext={avanzar}
        />
      )}
      {pasoActual === 2 && (
        <StepCicloFinanciero
          datosIniciales={{
            ciclo_tipo: datos?.ciclo_tipo ?? null,
            ciclo_valor: datos?.ciclo_valor ?? null,
            ciclo_ajuste_direccion: datos?.ciclo_ajuste_direccion ?? null
          }}
          onNext={avanzar}
        />
      )}
      {pasoActual === 3 && (
        <StepMoneda
          datosIniciales={{
            moneda_principal: datos?.moneda_principal ?? null,
            moneda_secundaria_activa: datos?.moneda_secundaria_activa ?? false,
            tipo_dolar: datos?.tipo_dolar ?? 'blue',
          }}
          onNext={avanzar}
        />
      )}
      {pasoActual === 4 && (
        <StepWhatsApp onNext={avanzar} />
      )}
    </>
  )

  if (cargando) {
    if (!esCelular) {
      return (
        <div className={styles.desktopRoot}>
          <section className={styles.desktopSky} aria-hidden="true">
            <DesktopStarfield />
            <div className={styles.desktopHeader}>
              <DesktopLiveMoon size={30} progress={0.16} />
              <span className={styles.desktopWordmark}>Argentum</span>
            </div>
          </section>
          <main className={styles.desktopSurface}>
            <div className={styles.desktopSurfaceTop}>
              <span aria-hidden="true" />
              <ThemeToggle variant="inline" className={styles.desktopThemeToggle} />
            </div>
            <div className={styles.desktopSurfaceBody}>
              <div className={styles.desktopFormWrap}>
                <OnboardingSkeleton desktopPlain />
              </div>
            </div>
          </main>
        </div>
      )
    }

    return (
      <AtmosphericBackground fullScreen={false} centered={false} compensateBottomNav={false} className={styles.page}>
        <ThemeToggle />
        <div className={styles.inner}>
          <OnboardingSkeleton />
        </div>
      </AtmosphericBackground>
    )
  }

  // ── Desktop & Tablet (>= 768px): Dos planos puros con luna sincronizada al paso ──
  if (!esCelular) {
    const pasosVisibles = ONBOARDING_PASOS_INFO.slice(0, totalPasos)
    const pasoInfo = pasosVisibles[Math.min(pasoActual, totalPasos) - 1] ?? pasosVisibles[0]
    const faseActual = totalPasos === 3 && pasoActual === 3 ? 0.50 : pasoInfo.faseLunar

    return (
      <div className={styles.desktopRoot}>
        <section className={styles.desktopSky} aria-label="Progreso de bienvenida">
          <DesktopStarfield />

          <header className={styles.desktopHeader}>
            <DesktopLiveMoon size={30} progress={faseActual} />
            <span className={styles.desktopWordmark}>Argentum</span>
          </header>

          <div className={styles.desktopSkyCenter}>
            <DesktopLiveMoon size={104} progress={faseActual} />
            <h2 className={styles.desktopSkyTitle}>{pasoInfo.titular}</h2>
            <p className={styles.desktopSkySub}>{pasoInfo.bajada}</p>
          </div>

          <ol className={styles.desktopStepList}>
            {pasosVisibles.map((p) => {
              const completed = p.numero < pasoActual
              const active = p.numero === pasoActual
              return (
                <li
                  key={p.numero}
                  className={[
                    styles.desktopStepItem,
                    active ? styles.desktopStepItemActive : '',
                    completed ? styles.desktopStepItemDone : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <span
                    className={[
                      styles.desktopStepDot,
                      completed ? styles.desktopStepDotDone : '',
                      active ? styles.desktopStepDotActive : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    aria-hidden="true"
                  >
                    {completed ? <Check size={11} strokeWidth={2.5} /> : p.numero}
                  </span>
                  <span className={styles.desktopStepLabel}>{p.etiqueta}</span>
                </li>
              )
            })}
          </ol>
        </section>

        <main className={styles.desktopSurface}>
          <div className={styles.desktopSurfaceTop}>
            <span className={styles.desktopStepCounter}>
              Paso {pasoActual} de {totalPasos}
            </span>
            <ThemeToggle variant="inline" className={styles.desktopThemeToggle} />
          </div>

          <div ref={desktopSurfaceBodyRef} className={styles.desktopSurfaceBody}>
            <div
              className={[
                styles.desktopFormWrap,
                styles.contentIn,
                isStepWide ? styles.desktopFormWrapWide : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <StepTransition stepKey={pasoActual} direction="forward">
                {stepContent}
              </StepTransition>
            </div>
          </div>

          <p className={styles.desktopBottomNote}>
            Podés cambiar todo esto desde tu perfil en cualquier momento.
          </p>
        </main>
      </div>
    )
  }

  return (
    <AtmosphericBackground fullScreen={false} centered={false} compensateBottomNav={false} className={styles.page}>
      <ThemeToggle />
      <div className={[styles.inner, isStepWide ? styles.innerWide : ''].filter(Boolean).join(' ')}>
        <div className={styles.header}>
          <AtmosphericMoonIcon size={32} />
          <span className={styles.logoText}>Argentum</span>
        </div>

        <StepIndicator total={totalPasos} current={pasoActual} />

        <div className={`${styles.card} ${styles.contentIn}`}>
          <StepTransition stepKey={pasoActual} direction="forward">
            {stepContent}
          </StepTransition>
        </div>

        <p className={styles.footer}>
          Podés cambiar todo esto desde tu perfil en cualquier momento.
        </p>
      </div>
    </AtmosphericBackground>
  )
}
