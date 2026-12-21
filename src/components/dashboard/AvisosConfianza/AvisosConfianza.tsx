import { useState, useEffect, useCallback } from 'react'
import type { Billetera, Frescura } from '@/types'
import {
  esBilleteraElegiblePreguntaSaldo,
  textoDatosViejos,
  textoPreguntaSaldo,
} from '@/utils/confianza'
import { getErrorMessage } from '@/utils/errorMessages'
import { useModal } from '@/hooks/useModal'
import { sileo } from 'sileo'
import ActualizarSaldoModal from '@/components/billeteras/ActualizarSaldoModal'
import billeteraService from '@/services/billetera.service'
import categoriaService from '@/services/categoria.service'
import tarjetaService from '@/services/tarjeta.service'
import { AlertCircle, ChevronRight, Wallet } from '@/components/ui/icons'
import { Collapsible, IconButton } from '@/components/ui'
import styles from './AvisosConfianza.module.css'
import { nombreCuenta } from '@/lib/utils/cuentas.utils'

interface AvisosConfianzaProps {
  frescura: Frescura | null
  onActualizado: () => void
  variant?: 'default' | 'hero'
}

export default function AvisosConfianza({ frescura, onActualizado, variant = 'default' }: AvisosConfianzaProps) {
  const isHero = variant === 'hero'
  const { open } = useModal()
  const [billeteraPregunta, setBilleteraPregunta] = useState<Billetera | null>(null)
  const [cargandoForm, setCargandoForm] = useState(false)
  const [oculta, setOculta] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)

  const abrirModalMovimiento = useCallback(async (tipoInicial?: 'egreso' | 'ingreso', billeteraInicialId?: string) => {
    setCargandoForm(true)
    try {
      const [billeteras, categorias, tarjetas] = await Promise.all([
        billeteraService.list(),
        categoriaService.getCategorias(),
        tarjetaService.getTarjetas(),
      ])
      open('transaccion', {
        data: {
          transaccion: null,
          billeteras,
          categorias,
          tarjetas,
          billeteraInicialId,
          tipoInicial,
          onSuccess: onActualizado,
        },
      })
    } catch (err: unknown) {
      sileo.error({
        title: getErrorMessage(err, 'No se pudo abrir el formulario. Probá de nuevo.'),
      })
    } finally {
      setCargandoForm(false)
    }
  }, [open, onActualizado])

  // Pedir pregunta de saldo solo si no hay datos viejos
  useEffect(() => {
    if (frescura?.datos_viejos) {
      return
    }

    let active = true
    const controller = new AbortController()

    billeteraService.getPreguntaSaldo(controller.signal)
      .then((res) => {
        if (active && res?.billetera && esBilleteraElegiblePreguntaSaldo(res.billetera)) {
          setBilleteraPregunta(res.billetera)
        }
      })
      .catch(() => {
        // Error de red o falla puntual al consultar la pregunta de saldo se ignora en silencio
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [frescura?.datos_viejos])

  const handleSaltear = useCallback(async () => {
    if (!billeteraPregunta) return
    try {
      await billeteraService.saltearPreguntaSaldo(billeteraPregunta.id)
      setOculta(true)
    } catch (err: unknown) {
      sileo.error({
        title: getErrorMessage(err, 'No se pudo saltear la pregunta. Probá de nuevo.'),
      })
    }
  }, [billeteraPregunta])

  // 1. Caso: Datos viejos
  if (frescura?.datos_viejos) {
    return (
      <Collapsible open={!oculta}>
        <div className={`${styles.container} ${isHero ? styles.containerHero : ''}`}>
          <button
            type="button"
            className={styles.mainAction}
            onClick={() => void abrirModalMovimiento()}
            disabled={cargandoForm}
          >
            <div className={`${styles.iconBox} ${isHero ? styles.iconBoxHero : ''}`}>
              <AlertCircle size={isHero ? 14 : 16} />
            </div>
            <div className={styles.textGroup}>
              <p className={`${styles.datosViejosText} ${isHero ? styles.datosViejosTextHero : ''}`}>
                {textoDatosViejos(frescura.dias_sin_cargar ?? 0)}
              </p>
            </div>
            {isHero && <ChevronRight size={14} className={styles.heroChevron} aria-hidden="true" />}
          </button>
          <IconButton
            variant="close"
            size="sm"
            className={isHero ? styles.heroDismiss : styles.bannerDismiss}
            onClick={() => setOculta(true)}
            aria-label="Cerrar aviso"
            title="Cerrar aviso"
          />
        </div>
      </Collapsible>
    )
  }

  // 2. Caso: Pregunta de saldo (nunca se muestra para billeteras de efectivo)
  if (billeteraPregunta && esBilleteraElegiblePreguntaSaldo(billeteraPregunta)) {
    return (
      <>
        <Collapsible open={!oculta}>
          <div className={`${styles.container} ${isHero ? styles.containerHero : ''}`}>
            <button
              type="button"
              className={styles.mainAction}
              onClick={() => setModalOpen(true)}
            >
              <div className={`${styles.iconBox} ${isHero ? styles.iconBoxHero : ''}`}>
                <Wallet size={isHero ? 14 : 16} />
              </div>
              <div className={styles.textGroup}>
                <h4 className={`${styles.title} ${isHero ? styles.titleHero : ''}`}>
                  {textoPreguntaSaldo(nombreCuenta(billeteraPregunta))}
                </h4>
                <p className={`${styles.subtitle} ${isHero ? styles.subtitleHero : ''}`}>
                  Así tus números quedan al día.
                </p>
              </div>
              {isHero && <ChevronRight size={14} className={styles.heroChevron} aria-hidden="true" />}
            </button>
            <IconButton
              variant="close"
              size="sm"
              className={isHero ? styles.heroDismiss : styles.bannerDismiss}
              onClick={() => void handleSaltear()}
              aria-label="Cerrar aviso"
              title="Cerrar aviso"
            />
          </div>
        </Collapsible>

        {modalOpen && (
          <ActualizarSaldoModal
            billetera={billeteraPregunta}
            isOpen={modalOpen}
            onClose={() => setModalOpen(false)}
            onActualizado={() => {
              setOculta(true)
              setModalOpen(false)
              onActualizado()
            }}
            onCargarMovimiento={(tipo) => {
              setModalOpen(false)
              void abrirModalMovimiento(tipo, billeteraPregunta.id)
            }}
          />
        )}
      </>
    )
  }

  return null
}
