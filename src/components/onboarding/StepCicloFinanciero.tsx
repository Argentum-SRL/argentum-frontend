import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Check, ChevronRight, Plus } from '@/components/ui/icons'
import { guardarCicloFinanciero } from '@/services/onboarding.service'
import cobrosService from '@/services/cobros.service'
import { invalidateDashboardCache } from '@/services/dashboard.service'
import {
  Button,
  ErrorState,
  Skeleton,
  StepTransition,
  WheelPicker,
  type StepTransitionDirection,
} from '@/components/ui'
import { useViewport } from '@/hooks/useViewport'
import { sileo } from 'sileo'
import { getErrorMessage, isRequestCanceled } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import {
  CicloFinancieroSelector,
  type CicloValue,
} from '@/components/ciclo/CicloFinancieroSelector'
import FormaCobroPreguntas from '@/components/ciclo/FormaCobroPreguntas'
import VistaPreviaMes from '@/components/ciclo/VistaPreviaMes'
import {
  armarPedidoAlta,
  armarPedidoVistaPrevia,
  cambiarFormaBorrador,
  clasificarErrorCargaCobros,
  crearBorradorVacio,
  crearGuardaUnica,
  DIAS_MES_OPCIONES,
  formaPuedeArrancar,
  MAX_COBROS_VARIOS,
  OPCIONES_COBROS_DEFECTO,
  OPCIONES_INICIO_ALTA,
  resumenCortoBorrador,
  validarBorrador,
  type BorradorCobro,
  type EleccionInicioMesVarios,
  type EstadoAltaCobros,
  type OpcionAltaCobro,
} from '@/components/ciclo/cobrosForma'
import type { FormaCobro, OpcionesCobros } from '@/types/cobros'
import styles from './StepCicloFinanciero.module.css'

interface Props {
  datosIniciales: {
    ciclo_tipo: string | null
    ciclo_valor: string | null
    ciclo_ajuste_direccion?: string | null
  }
  onNext: (siguientePaso: string | null) => void
}

type Pantalla = 'inicio' | 'detalle' | 'varios_agregar' | 'varios_lista' | 'mes'

// Respaldo para backend viejo (404 en GET /cobros): mantiene exactamente el selector anterior.
function PasoCicloViejo({ datosIniciales, onNext }: Props) {
  const initialTipo = (datosIniciales.ciclo_tipo as 'dia_fijo' | 'regla') || 'dia_fijo'
  const initialValor =
    datosIniciales.ciclo_valor || (initialTipo === 'dia_fijo' ? '1' : 'dia_habil_4')
  const initialDir =
    initialTipo === 'regla'
      ? null
      : ((datosIniciales.ciclo_ajuste_direccion as 'anterior' | 'posterior' | null) ?? 'anterior')

  const [ciclo, setCiclo] = useState<CicloValue>({
    tipo: initialTipo,
    valor: initialValor,
    direccion: initialDir,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const formRef = useRef<HTMLFormElement>(null)
  const guardaRef = useRef(crearGuardaUnica())

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (loading) return
    setError(null)
    setFieldErrors({})

    if (ciclo.tipo === 'dia_fijo') {
      const diaNum = Number.parseInt(ciclo.valor, 10)
      if (Number.isNaN(diaNum) || diaNum < 1 || diaNum > 31) {
        setFieldErrors({ ciclo_valor: 'Elegí un día del 1 al 31.' })
        enfocarPrimerError(formRef.current, ['ciclo_valor', 'ciclo-campo'])
        return
      }
    } else if (ciclo.tipo === 'regla' && !ciclo.valor) {
      setFieldErrors({ ciclo_valor: 'Elegí un día hábil.' })
      enfocarPrimerError(formRef.current, ['ciclo_valor', 'ciclo-campo'])
      return
    }

    await guardaRef.current.correr(async () => {
      setLoading(true)
      try {
        const res = await guardarCicloFinanciero({
          ciclo_tipo: ciclo.tipo,
          ciclo_valor: ciclo.valor,
          ciclo_ajuste_direccion: ciclo.tipo === 'regla' ? null : ciclo.direccion,
        })
        invalidateDashboardCache()
        onNext(res.siguiente_paso)
      } catch (err: unknown) {
        const campos = erroresPorCampo(err)
        if (Object.keys(campos).length > 0) {
          setFieldErrors(campos)
          enfocarPrimerError(formRef.current, [...Object.keys(campos), 'ciclo-campo'])
        } else {
          const msg = getErrorMessage(
            err,
            'No se pudieron guardar tus preferencias. Probá de nuevo.',
          )
          setError(msg)
          sileo.error({
            title: getErrorMessage(
              err,
              'No se pudieron guardar tus preferencias. Probá de nuevo.',
            ),
          })
        }
      } finally {
        setLoading(false)
      }
    })
  }

  const cicloError = fieldErrors.ciclo_valor || fieldErrors.ciclo_tipo || null

  return (
    <div>
      <h2 className={styles.title}>¿Cómo cobrás?</h2>
      <p className={styles.subtitle}>
        Así tu mes va de cobro a cobro. No hace falta decir cuánto.
      </p>

      <form ref={formRef} onSubmit={handleSubmit} noValidate>
        <div
          id="ciclo-campo"
          data-field="ciclo_valor"
          aria-invalid={cicloError ? true : undefined}
          aria-describedby={cicloError ? 'ciclo-campo-error' : undefined}
        >
          <CicloFinancieroSelector
            value={ciclo}
            onChange={(next) => {
              setCiclo(next)
              if (cicloError) setFieldErrors({})
            }}
            disabled={loading}
          />
          {cicloError && (
            <p id="ciclo-campo-error" className={`${styles.error} ${styles.fieldError}`}>
              {cicloError}
            </p>
          )}
        </div>

        {error && <p className={`${styles.error} ${styles.formError}`}>{error}</p>}

        <div className={styles.submitWrap}>
          <Button type="submit" loading={loading} fullWidth>
            Continuar
          </Button>
        </div>
      </form>
    </div>
  )
}

export default function StepCicloFinanciero({ datosIniciales, onNext }: Props) {
  const { esCelular } = useViewport()
  const guardaRef = useRef(crearGuardaUnica())
  const formRef = useRef<HTMLFormElement>(null)

  const [cargandoOpciones, setCargandoOpciones] = useState(true)
  const [backendViejo, setBackendViejo] = useState(false)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [opciones, setOpciones] = useState<OpcionesCobros>(OPCIONES_COBROS_DEFECTO)

  const [pantalla, setPantalla] = useState<Pantalla>('inicio')
  const [direccion, setDireccion] = useState<StepTransitionDirection>('forward')
  const [opcion, setOpcion] = useState<OpcionAltaCobro>('mes')
  const [borrador, setBorrador] = useState<BorradorCobro>(() => crearBorradorVacio('mes'))
  const [cobrosVarios, setCobrosVarios] = useState<BorradorCobro[]>([])
  const [borradorItem, setBorradorItem] = useState<BorradorCobro>(() => crearBorradorVacio('mes'))
  const [mesSimple, setMesSimple] = useState<'cuando_cobro' | 'siempre'>('cuando_cobro')
  const [inicioVarios, setInicioVarios] = useState<EleccionInicioMesVarios>({
    tipo: 'el_que_mas_paga',
  })
  // Lo que eligió se conserva al volver; si cambia la lista se vuelve a proponer
  const [inicioElegido, setInicioElegido] = useState(false)
  const [mesDia, setMesDia] = useState<number>(1)
  const [mostrarOtroDia, setMostrarOtroDia] = useState(false)

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [errorGuardar, setErrorGuardar] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [salteando, setSalteando] = useState(false)

  const [intento, setIntento] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    cobrosService
      .getCobros(controller.signal)
      .then((res) => {
        if (res?.opciones) setOpciones(res.opciones)
        setErrorCarga(null)
        setCargandoOpciones(false)
      })
      .catch((err: unknown) => {
        if (isRequestCanceled(err, controller.signal)) return
        if (clasificarErrorCargaCobros(err) === 'viejo') {
          setBackendViejo(true)
        } else {
          setErrorCarga(
            getErrorMessage(err, 'No se pudieron cargar las opciones. Probá de nuevo.'),
          )
        }
        setCargandoOpciones(false)
      })
    return () => controller.abort()
  }, [intento])

  const reintentar = () => {
    setCargandoOpciones(true)
    setIntento((n) => n + 1)
  }

  const irA = (destino: Pantalla, dir: StepTransitionDirection) => {
    setFieldErrors({})
    setErrorGuardar(null)
    setDireccion(dir)
    setPantalla(destino)
  }

  const enviarAlta = useCallback(
    async (estadoParaEnviar: EstadoAltaCobros, esSaltear = false) => {
      await guardaRef.current.correr(async () => {
        setLoading(true)
        if (esSaltear) setSalteando(true)
        setErrorGuardar(null)
        setFieldErrors({})
        try {
          const payload = armarPedidoAlta(estadoParaEnviar, opciones)
          const res = await guardarCicloFinanciero(payload)
          invalidateDashboardCache()
          onNext(res.siguiente_paso)
        } catch (err: unknown) {
          // Se guarda desde la última pantalla, sin campos a la vista: el error va arriba del botón
          const msg =
            Object.values(erroresPorCampo(err))[0] ??
            getErrorMessage(err, 'No se pudieron guardar tus preferencias. Probá de nuevo.')
          setErrorGuardar(msg)
          sileo.error({
            title: getErrorMessage(
              err,
              'No se pudieron guardar tus preferencias. Probá de nuevo.',
            ),
          })
        } finally {
          setLoading(false)
          setSalteando(false)
        }
      })
    },
    [opciones, onNext],
  )

  const estadoActual = useMemo<EstadoAltaCobros>(
    () => ({
      opcion,
      borrador,
      cobros: cobrosVarios,
      mesSimple,
      inicioVarios,
      mesDia,
    }),
    [opcion, borrador, cobrosVarios, mesSimple, inicioVarios, mesDia],
  )

  const pedidoVistaPrevia = useMemo(() => {
    if (pantalla !== 'mes') return null
    return armarPedidoVistaPrevia(estadoActual, opciones)
  }, [pantalla, estadoActual, opciones])

  const handleElegirInicio = (elegida: OpcionAltaCobro) => {
    if (loading) return

    if (elegida === 'ahora_no') {
      void enviarAlta({ ...estadoActual, opcion: 'ahora_no' }, true)
      return
    }

    if (elegida !== opcion) {
      setMesSimple('cuando_cobro')
      setMesDia(1)
    }
    setOpcion(elegida)
    setMostrarOtroDia(false)

    if (elegida === 'varios') {
      if (cobrosVarios.length === 0) {
        setBorradorItem(crearBorradorVacio('mes'))
        irA('varios_agregar', 'forward')
      } else {
        irA('varios_lista', 'forward')
      }
      return
    }

    const nuevaForma = elegida as FormaCobro
    if (borrador.forma !== nuevaForma) {
      setBorrador(cambiarFormaBorrador(borrador, nuevaForma))
    }

    if (elegida === 'mes' || elegida === 'quincena' || elegida === 'semana') {
      irA('detalle', 'forward')
    } else {
      irA('mes', 'forward')
    }
  }

  const handleAvanzarDesdeDetalle = (e: React.FormEvent) => {
    e.preventDefault()
    if (loading) return
    const errs = validarBorrador(borrador)
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs)
      enfocarPrimerError(formRef.current, Object.keys(errs))
      return
    }
    setMostrarOtroDia(false)
    irA('mes', 'forward')
  }

  const handleAgregarItemVarios = (e: React.FormEvent) => {
    e.preventDefault()
    if (loading) return
    const errs = validarBorrador(borradorItem)
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs)
      enfocarPrimerError(formRef.current, Object.keys(errs))
      return
    }
    setCobrosVarios((prev) => [...prev, borradorItem])
    setInicioElegido(false)
    setBorradorItem(crearBorradorVacio('mes'))
    irA('varios_lista', 'forward')
  }

  const handleAvanzarDesdeVarios = () => {
    if (cobrosVarios.length === 0) return
    setMostrarOtroDia(false)

    if (cobrosVarios.length === 1) {
      irA('mes', 'forward')
      return
    }

    if (!inicioElegido) {
      const primerArrancable = cobrosVarios.findIndex((c) => formaPuedeArrancar(c.forma, opciones))
      setInicioVarios(
        primerArrancable >= 0 ? { tipo: 'cobro', indice: primerArrancable } : { tipo: 'siempre' },
      )
    }
    irA('mes', 'forward')
  }

  const elegirInicio = (eleccion: EleccionInicioMesVarios) => {
    setInicioVarios(eleccion)
    setInicioElegido(true)
  }

  const handleVolverDesdeMes = () => {
    if (opcion === 'varios') {
      irA('varios_lista', 'backward')
      return
    }
    if (opcion === 'mes' || opcion === 'quincena' || opcion === 'semana') {
      irA('detalle', 'backward')
      return
    }
    irA('inicio', 'backward')
  }

  if (backendViejo) {
    return <PasoCicloViejo datosIniciales={datosIniciales} onNext={onNext} />
  }

  if (cargandoOpciones && !errorCarga) {
    return (
      <div>
        <h2 className={styles.title}>¿Cómo cobrás?</h2>
        <p className={styles.subtitle}>
          Así tu mes va de cobro a cobro. No hace falta decir cuánto.
        </p>
        <div className={styles.opcionesLista} aria-hidden="true">
          {[1, 2, 3, 4, 5].map((n) => (
            <Skeleton key={n} variant="rounded" width="100%" height={48} borderRadius={12} />
          ))}
        </div>
      </div>
    )
  }

  if (errorCarga) {
    return (
      <div>
        <h2 className={styles.title}>¿Cómo cobrás?</h2>
        <p className={styles.subtitle}>
          Así tu mes va de cobro a cobro. No hace falta decir cuánto.
        </p>
        <ErrorState
          variant="compact"
          title="No se pudieron cargar las opciones."
          description={errorCarga}
          onRetry={reintentar}
          retrying={cargandoOpciones}
        />
      </div>
    )
  }

  const esVariosMultiple = opcion === 'varios' && cobrosVarios.length >= 2
  const formaEfectivaUnica: FormaCobro =
    opcion === 'varios' && cobrosVarios.length === 1
      ? cobrosVarios[0].forma
      : opcion === 'ahora_no' || opcion === 'varios'
        ? 'sin_fecha'
        : opcion
  const puedeArrancarSimple = formaPuedeArrancar(formaEfectivaUnica, opciones)

  return (
    <StepTransition stepKey={pantalla} direction={direccion}>
      {pantalla === 'inicio' && (
        <div>
          <h2 className={styles.title}>¿Cómo cobrás?</h2>
          <p className={styles.subtitle}>
            Así tu mes va de cobro a cobro. No hace falta decir cuánto.
          </p>

          <div className={styles.opcionesLista} role="group" aria-label="Cómo cobrás">
            {OPCIONES_INICIO_ALTA.map((item) => {
              const esAhoraNo = item.valor === 'ahora_no'
              return (
                <button
                  key={item.valor}
                  type="button"
                  disabled={loading}
                  className={[
                    styles.opcionFila,
                    esAhoraNo ? styles.opcionSecundaria : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => handleElegirInicio(item.valor)}
                >
                  <span className={styles.opcionTexto}>
                    {esAhoraNo && salteando ? 'Guardando...' : item.texto}
                  </span>
                  {!esAhoraNo && (
                    <ChevronRight size={16} className={styles.opcionChevron} aria-hidden="true" />
                  )}
                </button>
              )
            })}
          </div>

          {errorGuardar && <p className={`${styles.error} ${styles.formError}`}>{errorGuardar}</p>}
        </div>
      )}

      {pantalla === 'detalle' && (
        <div>
          <div className={styles.pasoNav}>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<ArrowLeft size={15} />}
              disabled={loading}
              onClick={() => irA('inicio', 'backward')}
            >
              Atrás
            </Button>
          </div>

          <h2 className={styles.title}>
            {opcion === 'mes'
              ? 'Una vez por mes'
              : opcion === 'quincena'
                ? 'Por quincena'
                : 'Por semana'}
          </h2>

          <form ref={formRef} onSubmit={handleAvanzarDesdeDetalle} noValidate>
            <FormaCobroPreguntas
              borrador={borrador}
              onChange={(next) => {
                setBorrador(next)
                if (Object.keys(fieldErrors).length > 0) setFieldErrors({})
              }}
              opciones={opciones}
              errores={fieldErrors}
              disabled={loading}
              onSeleccionRapida={(next) => {
                setBorrador(next)
                setMostrarOtroDia(false)
                irA('mes', 'forward')
              }}
            />

            {opcion !== 'semana' && (
              <div className={styles.submitWrap}>
                <Button type="submit" fullWidth disabled={loading}>
                  Continuar
                </Button>
              </div>
            )}
          </form>
        </div>
      )}

      {pantalla === 'varios_agregar' && (
        <div>
          <div className={styles.pasoNav}>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<ArrowLeft size={15} />}
              disabled={loading}
              onClick={() =>
                irA(cobrosVarios.length > 0 ? 'varios_lista' : 'inicio', 'backward')
              }
            >
              Atrás
            </Button>
          </div>

          <h2 className={styles.title}>
            {cobrosVarios.length === 0 ? 'Sumá tu primer cobro' : 'Agregar otro cobro'}
          </h2>

          <form ref={formRef} onSubmit={handleAgregarItemVarios} noValidate>
            <FormaCobroPreguntas
              borrador={borradorItem}
              onChange={(next) => {
                setBorradorItem(next)
                if (Object.keys(fieldErrors).length > 0) setFieldErrors({})
              }}
              opciones={opciones}
              errores={fieldErrors}
              mostrarNombre
              autoFocusNombre
              mostrarForma
              disabled={loading}
            />

            <div className={styles.submitWrap}>
              <Button type="submit" fullWidth disabled={loading}>
                Agregar
              </Button>
            </div>
          </form>
        </div>
      )}

      {pantalla === 'varios_lista' && (
        <div>
          <div className={styles.pasoNav}>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<ArrowLeft size={15} />}
              disabled={loading}
              onClick={() => irA('inicio', 'backward')}
            >
              Atrás
            </Button>
          </div>

          <h2 className={styles.title}>Tus cobros</h2>
          <p className={styles.subtitle}>
            Sumá los lugares donde cobrás. Después elegís cuándo arranca tu mes.
          </p>

          <div className={styles.variosLista}>
            {cobrosVarios.map((item, idx) => (
              <div key={idx} className={styles.variosFila}>
                <div className={styles.variosInfo}>
                  <span className={styles.variosNombre}>
                    {item.nombre.trim() || `Cobro ${idx + 1}`}
                  </span>
                  <span className={styles.variosDetalle}>
                    {resumenCortoBorrador(item, opciones)}
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={loading}
                  onClick={() => {
                    const restantes = cobrosVarios.filter((_, i) => i !== idx)
                    setCobrosVarios(restantes)
                    setInicioElegido(false)
                    if (restantes.length === 0) {
                      setBorradorItem(crearBorradorVacio('mes'))
                      irA('varios_agregar', 'backward')
                    }
                  }}
                >
                  Quitar
                </Button>
              </div>
            ))}
          </div>

          <div className={styles.variosAcciones}>
            {cobrosVarios.length < MAX_COBROS_VARIOS && (
              <Button
                variant={cobrosVarios.length >= 2 ? 'secondary' : 'primary'}
                fullWidth
                leftIcon={<Plus size={15} />}
                disabled={loading}
                onClick={() => {
                  setBorradorItem(crearBorradorVacio('mes'))
                  irA('varios_agregar', 'forward')
                }}
              >
                Agregar otro
              </Button>
            )}

            {cobrosVarios.length >= 2 ? (
              <Button
                variant="primary"
                fullWidth
                disabled={loading}
                onClick={handleAvanzarDesdeVarios}
              >
                Continuar
              </Button>
            ) : cobrosVarios.length === 1 ? (
              <Button
                variant="ghost"
                fullWidth
                disabled={loading}
                onClick={handleAvanzarDesdeVarios}
              >
                Seguir solo con este
              </Button>
            ) : null}
          </div>
        </div>
      )}

      {pantalla === 'mes' && (
        <div>
          <div className={styles.pasoNav}>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<ArrowLeft size={15} />}
              disabled={loading}
              onClick={handleVolverDesdeMes}
            >
              Atrás
            </Button>
          </div>

          {esVariosMultiple ? (
            <>
              <h2 className={styles.title}>¿Con cuál arranca tu mes?</h2>
              <div className={styles.opcionesLista} role="radiogroup" aria-label="Con cuál arranca tu mes">
                {cobrosVarios.map((item, idx) => {
                  if (!formaPuedeArrancar(item.forma, opciones)) return null
                  const activa =
                    inicioVarios.tipo === 'cobro' && inicioVarios.indice === idx
                  return (
                    <button
                      key={idx}
                      type="button"
                      role="radio"
                      aria-checked={activa}
                      disabled={loading}
                      className={[
                        styles.opcionFila,
                        activa ? styles.opcionFilaActiva : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onClick={() => elegirInicio({ tipo: 'cobro', indice: idx })}
                    >
                      <span className={styles.radioCirculo} aria-hidden="true">
                        {activa && <Check size={13} />}
                      </span>
                      <span className={styles.opcionColumna}>
                        <span className={styles.opcionTexto}>
                          {item.nombre.trim() || `Cobro ${idx + 1}`}
                        </span>
                        <span className={styles.opcionSubtexto}>
                          {resumenCortoBorrador(item, opciones)}
                        </span>
                      </span>
                    </button>
                  )
                })}

                <button
                  type="button"
                  role="radio"
                  aria-checked={inicioVarios.tipo === 'el_que_mas_paga'}
                  disabled={loading}
                  className={[
                    styles.opcionFila,
                    inicioVarios.tipo === 'el_que_mas_paga' ? styles.opcionFilaActiva : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => elegirInicio({ tipo: 'el_que_mas_paga' })}
                >
                  <span className={styles.radioCirculo} aria-hidden="true">
                    {inicioVarios.tipo === 'el_que_mas_paga' && <Check size={13} />}
                  </span>
                  <span className={styles.opcionTexto}>Con el que más me paga</span>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={inicioVarios.tipo === 'siempre'}
                  disabled={loading}
                  className={[
                    styles.opcionFila,
                    inicioVarios.tipo === 'siempre' ? styles.opcionFilaActiva : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => elegirInicio({ tipo: 'siempre' })}
                >
                  <span className={styles.radioCirculo} aria-hidden="true">
                    {inicioVarios.tipo === 'siempre' && <Check size={13} />}
                  </span>
                  <span className={styles.opcionTexto}>Siempre el mismo día</span>
                </button>
              </div>

              {inicioVarios.tipo === 'siempre' && (
                <div className={styles.ruedaWrap}>
                  <WheelPicker
                    options={DIAS_MES_OPCIONES}
                    value={mesDia}
                    onChange={setMesDia}
                    visibleRows={esCelular ? 3 : 5}
                    disabled={loading}
                    ariaLabel="Día del mes en que arranca tu mes"
                    className={styles.rueda}
                  />
                </div>
              )}
            </>
          ) : puedeArrancarSimple ? (
            <>
              <h2 className={styles.title}>¿Cuándo arranca tu mes?</h2>
              <div className={styles.opcionesLista} role="radiogroup" aria-label="Cuándo arranca tu mes">
                <button
                  type="button"
                  role="radio"
                  aria-checked={mesSimple === 'cuando_cobro'}
                  disabled={loading}
                  className={[
                    styles.opcionFila,
                    mesSimple === 'cuando_cobro' ? styles.opcionFilaActiva : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => setMesSimple('cuando_cobro')}
                >
                  <span className={styles.radioCirculo} aria-hidden="true">
                    {mesSimple === 'cuando_cobro' && <Check size={13} />}
                  </span>
                  <span className={styles.opcionTexto}>Cuando cobro</span>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={mesSimple === 'siempre'}
                  disabled={loading}
                  className={[
                    styles.opcionFila,
                    mesSimple === 'siempre' ? styles.opcionFilaActiva : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => setMesSimple('siempre')}
                >
                  <span className={styles.radioCirculo} aria-hidden="true">
                    {mesSimple === 'siempre' && <Check size={13} />}
                  </span>
                  <span className={styles.opcionTexto}>Siempre el mismo día</span>
                </button>
              </div>

              {mesSimple === 'siempre' && (
                <div className={styles.ruedaWrap}>
                  <WheelPicker
                    options={DIAS_MES_OPCIONES}
                    value={mesDia}
                    onChange={setMesDia}
                    visibleRows={esCelular ? 3 : 5}
                    disabled={loading}
                    ariaLabel="Día del mes en que arranca tu mes"
                    className={styles.rueda}
                  />
                </div>
              )}
            </>
          ) : (
            <>
              <h2 className={styles.title}>
                {mesDia === 1 ? 'Tu mes arranca el 1' : `Tu mes arranca el día ${mesDia}`}
              </h2>
              <p className={styles.subtitle}>
                Podés cambiarlo cuando quieras desde tu perfil.
              </p>

              {mostrarOtroDia && (
                <div className={styles.ruedaWrap}>
                  <WheelPicker
                    options={DIAS_MES_OPCIONES}
                    value={mesDia}
                    onChange={setMesDia}
                    visibleRows={esCelular ? 3 : 5}
                    disabled={loading}
                    ariaLabel="Elegí qué día arranca tu mes"
                    className={styles.rueda}
                  />
                </div>
              )}
            </>
          )}

          <div className={styles.vistaPreviaWrap}>
            <VistaPreviaMes pedido={pedidoVistaPrevia} />
          </div>

          {errorGuardar && <p className={`${styles.error} ${styles.formError}`}>{errorGuardar}</p>}

          <div className={styles.submitWrap}>
            <Button
              type="button"
              loading={loading}
              fullWidth
              onClick={() => void enviarAlta(estadoActual)}
            >
              Continuar
            </Button>

            {!esVariosMultiple && !puedeArrancarSimple && !mostrarOtroDia && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                fullWidth
                disabled={loading}
                onClick={() => setMostrarOtroDia(true)}
              >
                Prefiero otro día
              </Button>
            )}
          </div>
        </div>
      )}
    </StepTransition>
  )
}
