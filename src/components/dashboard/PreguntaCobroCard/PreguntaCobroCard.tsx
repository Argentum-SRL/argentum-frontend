import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Calendar } from '@/components/ui/icons'
import { Button, Checkbox, Collapsible, IconButton } from '@/components/ui'
import { sileo } from 'sileo'
import { useModal } from '@/hooks/useModal'
import cobrosService from '@/services/cobros.service'
import billeteraService from '@/services/billetera.service'
import categoriaService from '@/services/categoria.service'
import tarjetaService from '@/services/tarjeta.service'
import { invalidateDashboardCache } from '@/services/dashboard.service'
import { getErrorMessage } from '@/utils/errorMessages'
import { crearGuardaUnica } from '@/components/ciclo/cobrosForma'
import type { PreguntaCobro } from '@/types/cobros'
import {
  alternarMarcado,
  armarRespuestaPregunta,
  esErrorPreguntaCerrada,
  puedeEnviarRespuesta,
} from './preguntaCobro'
import styles from './PreguntaCobroCard.module.css'

export interface PreguntaCobroCardProps {
  onActualizado: () => void
}

export const PreguntaCobroCard: React.FC<PreguntaCobroCardProps> = ({ onActualizado }) => {
  const [pregunta, setPregunta] = useState<PreguntaCobro | null>(null)
  const [cerrada, setCerrada] = useState(false)
  const [marcados, setMarcados] = useState<string[]>([])
  const [enviando, setEnviando] = useState<string | null>(null)
  const guardaRef = useRef(crearGuardaUnica())
  const { open } = useModal()

  // Si falla no se muestra nada, igual que ConsejoCard
  useEffect(() => {
    const controller = new AbortController()
    cobrosService
      .getPregunta(controller.signal)
      .then(setPregunta)
      .catch(() => {})
    return () => controller.abort()
  }, [])

  const cargarPregunta = useCallback(async () => {
    try {
      const res = await cobrosService.getPregunta()
      setPregunta(res)
      setMarcados([])
      setCerrada(false)
    } catch {
      setPregunta(null)
    }
  }, [])

  const deshacerTerminado = useCallback(
    async (cobroId: string) => {
      try {
        await cobrosService.editarCobro(cobroId, { estado: 'activo' })
        invalidateDashboardCache()
        onActualizado()
        await cargarPregunta()
        sileo.success({ title: 'Cobro reactivado.' })
      } catch (err) {
        sileo.error({
          title: getErrorMessage(err, 'No se pudo deshacer el cambio. Probá de nuevo.'),
        })
      }
    },
    [onActualizado, cargarPregunta],
  )

  const handleResponder = useCallback(
    async (botonValor: string) => {
      if (!pregunta) return
      if (!puedeEnviarRespuesta(pregunta, botonValor, marcados)) return

      await guardaRef.current.correr(async () => {
        setEnviando(botonValor)
        try {
          const payload = armarRespuestaPregunta(pregunta, botonValor, marcados)
          const res = await cobrosService.responderPregunta(pregunta.id, payload)

          if (res.alta) {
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
                  ingresoInicial: res.alta,
                  onSuccess: () => {
                    invalidateDashboardCache()
                    onActualizado()
                    void cargarPregunta()
                  },
                },
              })
            } catch (err) {
              sileo.error({
                title: getErrorMessage(err, 'No se pudo abrir el formulario. Probá de nuevo.'),
              })
            }
            return
          }

          if (res.terminado) {
            const terminadoId = res.terminado
            sileo.action({
              title: 'Ya no se espera ese cobro.',
              button: {
                title: 'Deshacer',
                onClick: () => {
                  void deshacerTerminado(terminadoId)
                },
              },
              duration: 10000,
            })
          }

          invalidateDashboardCache()
          onActualizado()
          await cargarPregunta()
        } catch (err) {
          if (esErrorPreguntaCerrada(err)) {
            setPregunta(null)
            await cargarPregunta()
            return
          }
          sileo.error({
            title: getErrorMessage(err, 'No se pudo guardar tu respuesta. Probá de nuevo.'),
          })
        } finally {
          setEnviando(null)
        }
      })
    },
    [pregunta, marcados, open, onActualizado, cargarPregunta, deshacerTerminado],
  )

  const visible = Boolean(pregunta && !cerrada)

  return (
    <Collapsible open={visible}>
      {pregunta && !cerrada && (
        <article className={styles.card} aria-label="Pregunta sobre tus cobros">
          <header className={styles.header}>
            <div className={styles.titleGroup}>
              <Calendar size={18} className={styles.headerIcon} aria-hidden="true" />
              <h2 className={styles.title}>{pregunta.texto}</h2>
            </div>
            <IconButton
              variant="close"
              size="sm"
              onClick={() => setCerrada(true)}
              title="Cerrar"
              aria-label="Cerrar pregunta"
            />
          </header>

          {pregunta.detalle && (
            <p className={styles.detalle}>{pregunta.detalle}</p>
          )}

          {pregunta.varias && pregunta.opciones.length > 0 && (
            <div className={styles.opcionesLista}>
              {pregunta.opciones.map((op) => (
                <div key={op.valor} className={styles.opcionFila}>
                  <Checkbox
                    checked={marcados.includes(op.valor)}
                    disabled={Boolean(enviando)}
                    onChange={() => setMarcados((prev) => alternarMarcado(prev, op.valor))}
                    label={op.texto}
                  />
                </div>
              ))}
            </div>
          )}

          <div className={styles.actions}>
            {pregunta.botones.map((btn, idx) => {
              const habilitado = puedeEnviarRespuesta(pregunta, btn.valor, marcados)
              return (
                <Button
                  key={btn.valor}
                  variant={idx === 0 ? 'primary' : 'secondary'}
                  size="sm"
                  shape="pill"
                  disabled={!habilitado || Boolean(enviando && enviando !== btn.valor)}
                  loading={enviando === btn.valor}
                  onClick={() => void handleResponder(btn.valor)}
                >
                  {btn.texto}
                </Button>
              )
            })}
          </div>
        </article>
      )}
    </Collapsible>
  )
}

export default PreguntaCobroCard
