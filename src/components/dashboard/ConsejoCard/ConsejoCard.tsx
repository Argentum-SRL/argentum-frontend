import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useModal } from '@/hooks/useModal'
import { sileo } from 'sileo'
import { Lightbulb } from '@/components/ui/icons'
import { ThumbsUp, ThumbsDown, BellOff } from 'lucide-react'
import { Button, Collapsible, IconButton } from '@/components/ui'
import type { Consejo, RespuestaConsejo } from '@/types'
import consejosService from '@/services/consejos.service'
import billeteraService from '@/services/billetera.service'
import categoriaService from '@/services/categoria.service'
import tarjetaService from '@/services/tarjeta.service'
import { getErrorMessage } from '@/utils/errorMessages'
import styles from './ConsejoCard.module.css'

export const ConsejoCard: React.FC = () => {
  const [consejo, setConsejo] = useState<Consejo | null>(null)
  const navigate = useNavigate()
  const { open } = useModal()

  useEffect(() => {
    let active = true
    const controller = new AbortController()

    consejosService
      .getActual(controller.signal)
      .then((res) => {
        if (active && res?.consejo) {
          setConsejo(res.consejo)
        }
      })
      .catch(() => {
        // En caso de fallo o aborto se ignora y no se muestra tarjeta
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [])

  const handleResponder = useCallback(
    async (respuesta: RespuestaConsejo) => {
      if (!consejo) return
      try {
        await consejosService.responder(consejo.id, respuesta)
        setConsejo(null)
      } catch {
        sileo.error({ title: 'No se pudo guardar tu respuesta. Probá de nuevo.' })
      }
    },
    [consejo],
  )

  const refrescarConsejo = useCallback(() => {
    consejosService
      .getActual()
      .then((res) => {
        setConsejo(res?.consejo ?? null)
      })
      .catch(() => {})
  }, [])

  const handleAccion = useCallback(async () => {
    if (!consejo?.accion) return

    const accionStr = String(consejo.accion)
    if (accionStr === 'aportar_meta' || accionStr === 'poner_fecha_meta') {
      navigate('/app/metas')
    } else if (consejo.accion === 'crear_meta') {
      const sugerencia = consejo.accion_datos
        ? {
            nombre: String(consejo.accion_datos.nombre || ''),
            monto_objetivo: Number(consejo.accion_datos.monto || 0),
            moneda: (consejo.accion_datos.moneda as 'ARS' | 'USD') || 'ARS',
          }
        : null

      open('goal', {
        data: {
          goal: null,
          sugerencia,
          onSuccess: refrescarConsejo,
        },
      })
    } else if (consejo.accion === 'ver_presupuestos') {
      navigate('/app/presupuestos')
    } else if (consejo.accion === 'armar_presupuesto') {
      const accion_datos = (consejo.accion_datos || {}) as Record<string, unknown>
      open('presupuesto', {
        data: {
          presupuesto: null,
          categorias: [],
          sugerencia: {
            nombre: String(accion_datos.nombre || ''),
            categoria_id: String(accion_datos.categoria_id || ''),
            monto: Number(accion_datos.monto || 0),
            moneda: (accion_datos.moneda as 'ARS' | 'USD') || 'ARS',
          },
          onSuccess: refrescarConsejo,
        },
      })
    } else if (consejo.accion === 'ver_movimientos') {
      navigate('/app/transacciones')
    } else if (consejo.accion === 'cargar_ingreso') {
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
            tipoInicial: 'ingreso',
            onSuccess: refrescarConsejo,
          },
        })
      } catch (err: unknown) {
        sileo.error({
          title: getErrorMessage(err, 'No se pudo abrir el formulario. Probá de nuevo.'),
        })
      }
    }
  }, [consejo, open, navigate, refrescarConsejo])

  const accionTexto = consejo?.accion_texto

  return (
    <Collapsible open={Boolean(consejo)}>
      {consejo && (
        <article className={styles.card}>
          <header className={styles.header}>
            <div className={styles.titleGroup}>
              <Lightbulb size={18} className={styles.headerIcon} />
              <h2 className={styles.title}>Un dato para vos</h2>
            </div>
            <div className={styles.feedbackActions}>
              <IconButton
                variant="ghost"
                size="sm"
                onClick={() => void handleResponder('sirvio')}
                title="Me sirvió"
                aria-label="Me sirvió"
              >
                <ThumbsUp size={15} aria-hidden="true" />
              </IconButton>
              <IconButton
                variant="ghost"
                size="sm"
                onClick={() => void handleResponder('no_sirve')}
                title="No me sirve"
                aria-label="No me sirve"
              >
                <ThumbsDown size={15} aria-hidden="true" />
              </IconButton>
              <IconButton
                variant="ghost"
                size="sm"
                onClick={() => void handleResponder('no_avisar')}
                title="No me avises más de esto"
                aria-label="No me avises más de esto"
              >
                <BellOff size={15} aria-hidden="true" />
              </IconButton>
            </div>
          </header>

          <div className={styles.content}>
            <p className={styles.texto}>{consejo.texto}</p>
            {consejo.accion && accionTexto && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void handleAccion()}
              >
                {accionTexto}
              </Button>
            )}
          </div>
        </article>
      )}
    </Collapsible>
  )
}

export default ConsejoCard

