import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { sileo } from 'sileo'
import {
  Calendar,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Landmark,
  Send,
  User,
  type LucideIcon,
} from '@/components/ui/icons'
import {
  Button,
  Collapsible,
  DateInput,
  Field,
  ModalFooter,
  MontoInput,
  StepTransition,
} from '@/components/ui'
import Modal from '@/components/ui/Modal/Modal'
import modalStyles from '@/components/ui/Modal/Modal.module.css'
import deudasService from '@/services/deudas.service'
import { nuevaClaveOperacion } from '@/services/api'
import { useBorrador } from '@/hooks/useBorrador'
import type { Billetera } from '@/types'
import type { ClaseAlta } from '@/types/deudas'
import { enfocarPrimerError } from '@/utils/erroresCampo'
import { getErrorMessage, isRequestCanceled } from '@/utils/errorMessages'
import { esPunteroFino } from '@/utils/foco'
import { formatMonto, toISODateString } from '@/utils/format'
import CuentaCampo from './CuentaCampo'
import { numeroDe } from './deudaVista'
import {
  TEXTOS_ALTA,
  ayudaFechaPactada,
  cantidadDeCuotas,
  cuentaElegida,
  cuentasDeDeuda,
  erroresAlta,
  payloadAlta,
  valoresIniciales,
  type ErroresAlta,
  type ValoresAlta,
} from './formDeuda'
import styles from './deudas.module.css'

const OPCIONES: Array<{ clase: ClaseAlta; Icon: LucideIcon }> = [
  { clase: 'prestamo', Icon: Landmark },
  { clase: 'persona', Icon: User },
  { clase: 'adelanto', Icon: Calendar },
  { clase: 'prestado', Icon: Send },
]

const FORM_ID = 'nueva-deuda-form'
const CLASES: ClaseAlta[] = ['persona', 'prestamo', 'adelanto', 'prestado']

interface NuevaDeudaModalProps {
  /** Con una clase ya sabida (Te deben), va directo al formulario. */
  claseInicial?: ClaseAlta | null
  billeteras: Billetera[]
  onClose: () => void
  onSuccess: () => void
}

export default function NuevaDeudaModal({
  claseInicial = null,
  billeteras,
  onClose,
  onSuccess,
}: NuevaDeudaModalProps) {
  const hoy = toISODateString(new Date())
  const [clase, setClase] = useState<ClaseAlta | null>(claseInicial)
  const [valores, setValores] = useState<ValoresAlta>(() => valoresIniciales(hoy))
  const [errores, setErrores] = useState<ErroresAlta>({})
  const [masDatos, setMasDatos] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [estimada, setEstimada] = useState<{ clave: string; monto: number } | null>(null)
  const claveRef = useRef(nuevaClaveOperacion())
  const formRef = useRef<HTMLFormElement>(null)
  const fechaId = useId()
  const pactadaId = useId()
  const masDatosId = useId()

  const { recuperado, descartar, limpiar } = useBorrador(
    `deuda-nueva:${claseInicial ?? 'todas'}`,
    { ...valores, clase },
    ({ clase: claseGuardada, ...resto }) => {
      if (claseGuardada && CLASES.includes(claseGuardada)) setClase(claseGuardada)
      setValores((actual) => ({ ...actual, ...resto }))
    },
    {
      activo: true,
      alDescartar: () => {
        setValores(valoresIniciales(hoy))
        setClase(claseInicial)
        setErrores({})
      },
    }
  )

  const cambiar = <K extends keyof ValoresAlta>(campo: K, valor: ValoresAlta[K]) => {
    setValores((v) => ({ ...v, [campo]: valor }))
    setErrores((e) => (e[campo] ? { ...e, [campo]: undefined } : e))
  }

  const textos = clase ? TEXTOS_ALTA[clase] : null
  const moneda = clase === 'adelanto' ? 'ARS' : valores.moneda
  const cuentas = useMemo(() => cuentasDeDeuda(billeteras, moneda), [billeteras, moneda])
  const cuentaId = cuentaElegida(cuentas, valores.billeteraId)
  const conCuenta = valores.conCuenta && cuentas.length > 0

  // Cuota estimada en vivo: la calcula el servidor con la tasa promedio (P2)
  const cuotas = cantidadDeCuotas(valores.cuotas)
  const pideEstimada = clase === 'prestamo' && moneda === 'ARS' && !!valores.monto && !!cuotas
    && !valores.cuotaReal
  const claveEstimada = pideEstimada ? `${valores.monto}-${cuotas}` : ''
  useEffect(() => {
    if (!claveEstimada) return
    const controller = new AbortController()
    const [monto, cantidad] = claveEstimada.split('-').map(Number)
    const espera = window.setTimeout(async () => {
      try {
        const r = await deudasService.getCuotaEstimada(monto, cantidad, controller.signal)
        if (!controller.signal.aborted && r.hay_dato) {
          setEstimada({ clave: claveEstimada, monto: numeroDe(r.cuota) })
        }
      } catch (err) {
        // Es una ayuda: sin estimación, el préstamo se guarda igual
        if (!isRequestCanceled(err, controller.signal)) console.error(err)
      }
    }, 400)
    return () => {
      window.clearTimeout(espera)
      controller.abort()
    }
  }, [claveEstimada])

  const cerrar = () => {
    if (enviando) return
    limpiar()
    onClose()
  }

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (enviando || !clase || !textos) return
    const listos: ValoresAlta = { ...valores, conCuenta, billeteraId: cuentaId }
    const faltan = erroresAlta(clase, listos, hoy)
    if (Object.keys(faltan).length > 0) {
      setErrores(faltan)
      if (faltan.cuotaReal || faltan.fecha || faltan.fechaPactada) setMasDatos(true)
      enfocarPrimerError(formRef.current, Object.keys(faltan))
      return
    }
    setEnviando(true)
    try {
      await deudasService.crear(clase, payloadAlta(clase, listos), claveRef.current)
      claveRef.current = nuevaClaveOperacion()
      sileo.success({
        title: clase === 'persona'
          ? 'Deuda guardada.'
          : clase === 'adelanto' ? 'Adelanto guardado.' : 'Préstamo guardado.',
      })
      limpiar()
      onSuccess()
      onClose()
    } catch (err: unknown) {
      sileo.error({ title: getErrorMessage(err, 'No se pudo guardar la deuda. Probá de nuevo.') })
    } finally {
      setEnviando(false)
    }
  }

  const campoPactada = clase && textos && (
    <div data-modal-field>
      <label htmlFor={pactadaId} className={styles.campoEtiqueta}>{textos.fechaPactada}</label>
      <DateInput
        id={pactadaId}
        name="fechaPactada"
        value={valores.fechaPactada}
        min={valores.fecha || undefined}
        onChange={(v) => cambiar('fechaPactada', v)}
        error={errores.fechaPactada ?? null}
      />
      {!errores.fechaPactada && (
        <p className={styles.ayudaTexto}>{ayudaFechaPactada(clase)}</p>
      )}
    </div>
  )

  const campoFecha = textos && (
    <div data-modal-field>
      <label htmlFor={fechaId} className={styles.campoEtiqueta}>{textos.fecha}</label>
      <DateInput
        id={fechaId}
        name="fecha"
        value={valores.fecha}
        max={hoy}
        onChange={(v) => cambiar('fecha', v)}
        error={errores.fecha ?? null}
      />
    </div>
  )

  const conPersona = clase === 'persona' || clase === 'prestado'

  return (
    <Modal
      isOpen
      onClose={cerrar}
      closeOnOverlayClick={!enviando}
      closeOnEscape={!enviando}
      title={textos ? textos.titulo : '¿Qué querés anotar?'}
      ariaLabel={textos ? textos.titulo : '¿Qué querés anotar?'}
      stepDots={claseInicial ? undefined : { total: 2, current: clase ? 1 : 0 }}
      footer={clase ? (
        <ModalFooter
          secondary={
            <Button
              type="button"
              variant="secondary"
              fullWidth
              disabled={enviando}
              onClick={claseInicial ? cerrar : () => { setClase(null); setErrores({}) }}
            >
              {claseInicial ? 'Cancelar' : 'Volver'}
            </Button>
          }
          primary={
            <Button type="submit" form={FORM_ID} variant="primary" fullWidth loading={enviando}>
              Guardar
            </Button>
          }
        />
      ) : undefined}
    >
      {!clase || !textos ? (
        <StepTransition stepKey="elegir" direction="backward" data-modal-options>
          {OPCIONES.map(({ clase: opcion, Icon }) => (
            <button
              key={opcion}
              type="button"
              className={styles.opcion}
              onClick={() => setClase(opcion)}
            >
              <span className={styles.icono} aria-hidden="true"><Icon size={18} /></span>
              <span className={styles.opcionTexto}>
                <span className={styles.opcionTitulo}>{TEXTOS_ALTA[opcion].opcion}</span>
                <span className={styles.opcionDetalle}>{TEXTOS_ALTA[opcion].detalle}</span>
              </span>
              <ChevronRight size={16} className={styles.opcionFlecha} aria-hidden="true" />
            </button>
          ))}
        </StepTransition>
      ) : (
        <StepTransition stepKey={clase} direction="forward">
          <form id={FORM_ID} ref={formRef} onSubmit={guardar} noValidate data-modal-stack>
            {recuperado && (
              <div className={modalStyles.borradorBanner} role="status">
                <span className={modalStyles.borradorText}>Se recuperó lo que estabas cargando.</span>
                <Button type="button" variant="ghost" size="sm" onClick={descartar}>Descartar</Button>
              </div>
            )}

            <div data-modal-block>
              <MontoInput
                name="monto"
                label={textos.monto}
                value={valores.monto}
                onChange={(v) => cambiar('monto', v)}
                moneda={moneda}
                onMonedaChange={clase === 'adelanto' ? undefined : (m) => cambiar('moneda', m)}
                allowDecimals
                max={9999999999999}
                error={errores.monto ?? null}
                autoFocus={esPunteroFino()}
              />
              <Field
                name="nombre"
                label={textos.nombre}
                value={valores.nombre}
                onChange={(v) => cambiar('nombre', v)}
                placeholder={textos.ejemplo}
                maxLength={120}
                autoComplete="off"
                error={errores.nombre ?? null}
              />
              {clase === 'prestamo' && (
                <Field
                  name="cuotas"
                  label="¿En cuántas cuotas?"
                  value={valores.cuotas}
                  onChange={(v) => cambiar('cuotas', v.replace(/\D/g, '').slice(0, 3))}
                  inputMode="numeric"
                  placeholder="12"
                  autoComplete="off"
                  error={errores.cuotas ?? null}
                  hint={estimada && estimada.clave === claveEstimada
                    ? `Serían unos ${formatMonto(estimada.monto, 'ARS')} por mes (estimado).`
                    : undefined}
                />
              )}
            </div>

            {conPersona ? <div data-modal-block>{campoPactada}</div> : (
              <div data-modal-block>{campoFecha}</div>
            )}

            <CuentaCampo
              pregunta={textos.cuenta}
              textoSinCuenta={textos.sinCuenta}
              etiqueta={clase === 'prestado'
                ? '¿De qué cuenta salió?'
                : clase === 'persona' ? '¿A qué cuenta?' : '¿A qué cuenta? De ahí se descuenta después.'}
              cuentas={cuentas}
              conCuenta={conCuenta}
              onConCuenta={(v) => cambiar('conCuenta', v)}
              elegida={cuentaId}
              onElegir={(id) => cambiar('billeteraId', id)}
              error={errores.billeteraId}
            />

            <div data-modal-block>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                fullWidth
                rightIcon={masDatos ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                aria-expanded={masDatos}
                aria-controls={masDatosId}
                onClick={() => setMasDatos((v) => !v)}
              >
                {masDatos ? 'Menos datos' : 'Más datos (opcional)'}
              </Button>
              <Collapsible open={masDatos} id={masDatosId}>
                <div data-modal-block>
                  {conPersona ? campoFecha : campoPactada}
                  {clase === 'prestamo' && (
                    <div data-modal-field>
                      <MontoInput
                        name="cuotaReal"
                        variant="outlined"
                        label="¿Cuánto es la cuota?"
                        value={valores.cuotaReal}
                        onChange={(v) => cambiar('cuotaReal', v)}
                        moneda={moneda}
                        allowDecimals
                        max={9999999999999}
                        error={errores.cuotaReal ?? null}
                      />
                      <p className={styles.ayudaTexto}>
                        Si no la sabés, dejala vacía: se estima y la cambiás cuando te la cobren.
                      </p>
                    </div>
                  )}
                  <Field
                    name="nota"
                    label="Nota"
                    value={valores.nota}
                    onChange={(v) => cambiar('nota', v)}
                    maxLength={300}
                    autoComplete="off"
                  />
                </div>
              </Collapsible>
            </div>
          </form>
        </StepTransition>
      )}
    </Modal>
  )
}
