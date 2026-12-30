import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Calendar, Check, ChevronRight, Plus } from '@/components/ui/icons'
import {
  Button,
  Checkbox,
  EmptyState,
  ErrorState,
  Modal,
  ModalFooter,
  Skeleton,
  TextoConAyuda,
  WheelPicker,
} from '@/components/ui'
import { ConfirmModal } from '@/components/ui/ConfirmModal/ConfirmModal'
import { sileo } from 'sileo'
import cobrosService from '@/services/cobros.service'
import usuarioService from '@/services/usuario.service'
import { invalidateDashboardCache } from '@/services/dashboard.service'
import { useAuth } from '@/hooks/useAuth'
import { useViewport } from '@/hooks/useViewport'
import { getErrorMessage, isRequestCanceled } from '@/utils/errorMessages'
import { erroresPorCampo } from '@/utils/erroresCampo'
import { AYUDAS } from '@/data/ayudas'
import type { Cobro, CobrosResponse, Usuario, VistaPreviaCobrosRequest } from '@/types'
import perfilStyles from '@/pages/app/perfil/PerfilPage.module.css'
import CicloDeSiempreCard from './CicloDeSiempreCard'
import FormaCobroPreguntas from './FormaCobroPreguntas'
import VistaPreviaMes from './VistaPreviaMes'
import {
  armarCobro,
  armarPatchCambioCobro,
  borradorDesdeCobro,
  clasificarErrorCargaCobros,
  crearBorradorVacio,
  crearGuardaUnica,
  DIAS_MES_OPCIONES,
  formaPuedeArrancar,
  OPCIONES_COBROS_DEFECTO,
  validarBorrador,
  type BorradorCobro,
} from './cobrosForma'
import styles from './CobrosCard.module.css'

export interface CobrosCardProps {
  usuario: Usuario | null
  updateUsuario: (u: Usuario) => void
}

type VistaModalCobro = 'acciones' | 'cambiar' | 'juntar'

export const CobrosCard: React.FC<CobrosCardProps> = ({
  usuario,
  updateUsuario,
}) => {
  const { refreshUser } = useAuth()
  const { esCelular } = useViewport()
  const guardaRef = useRef(crearGuardaUnica())

  const [data, setData] = useState<CobrosResponse | null>(null)
  const [cargando, setCargando] = useState(true)
  const [backendViejo, setBackendViejo] = useState(false)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  // Modal de un cobro existente
  const [cobroActivo, setCobroActivo] = useState<Cobro | null>(null)
  const [vistaCobro, setVistaCobro] = useState<VistaModalCobro>('acciones')
  const [borradorEdit, setBorradorEdit] = useState<BorradorCobro>(() => crearBorradorVacio())
  const [erroresEdit, setErroresEdit] = useState<Record<string, string>>({})
  const [juntarIds, setJuntarIds] = useState<string[]>([])

  // Confirmación para sacar un cobro
  const [confirmEstado, setConfirmEstado] = useState<{
    cobro: Cobro
    estado: 'no_es_fijo' | 'terminado'
  } | null>(null)

  // Modal de agregar otro cobro
  const [modalAgregar, setModalAgregar] = useState(false)
  const [borradorNuevo, setBorradorNuevo] = useState<BorradorCobro>(() => crearBorradorVacio())
  const [erroresNuevo, setErroresNuevo] = useState<Record<string, string>>({})

  // Modal de cuándo arranca tu mes
  const [modalMes, setModalMes] = useState(false)
  const [eleccionMes, setEleccionMes] = useState<string>('siempre')
  const [mesDia, setMesDia] = useState<number>(1)

  const [intento, setIntento] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    cobrosService
      .getCobros(controller.signal)
      .then((res) => {
        setData(res)
        setErrorCarga(null)
        setCargando(false)
      })
      .catch((err: unknown) => {
        if (isRequestCanceled(err, controller.signal)) return
        if (clasificarErrorCargaCobros(err) === 'viejo') {
          setBackendViejo(true)
        } else {
          setErrorCarga(getErrorMessage(err, 'No se pudieron cargar tus cobros. Probá de nuevo.'))
        }
        setCargando(false)
      })
    return () => controller.abort()
  }, [intento])

  const reintentar = () => {
    setCargando(true)
    setIntento((n) => n + 1)
  }

  const sincronizarTrasCambio = useCallback(
    async (respuesta?: CobrosResponse) => {
      if (respuesta) setData(respuesta)
      invalidateDashboardCache()
      try {
        await refreshUser()
      } catch {
        // Si falla el refresco del usuario en segundo plano, mantenemos los cobros actualizados
      }
    },
    [refreshUser],
  )

  const opciones = data?.opciones ?? OPCIONES_COBROS_DEFECTO
  const cobros = useMemo(() => data?.cobros ?? [], [data?.cobros])

  const mostrarSelectorMoneda = Boolean(
    usuario?.moneda_secundaria_activa || usuario?.moneda_principal === 'USD',
  )

  const monedaPorDefecto = usuario?.moneda_principal === 'USD' ? 'USD' : 'ARS'

  const abrirCobro = (cobro: Cobro) => {
    setCobroActivo(cobro)
    setVistaCobro('acciones')
    setBorradorEdit(borradorDesdeCobro(cobro, opciones))
    setErroresEdit({})
    setJuntarIds([])
  }

  const cerrarModalCobro = () => {
    if (isSaving) return
    setCobroActivo(null)
    setVistaCobro('acciones')
    setErroresEdit({})
    setJuntarIds([])
  }

  const abrirAgregar = () => {
    setBorradorNuevo(crearBorradorVacio('mes', monedaPorDefecto))
    setErroresNuevo({})
    setModalAgregar(true)
  }

  const abrirModalMes = () => {
    const actualArranca = cobros.find((c) => c.arranca_mes && c.puede_arrancar)
    if (data?.mes_modo === 'cobro' && actualArranca) {
      setEleccionMes(actualArranca.id)
    } else {
      setEleccionMes('siempre')
    }
    const diaUsuario =
      usuario?.ciclo_tipo === 'dia_fijo'
        ? Number.parseInt(usuario.ciclo_valor ?? '1', 10)
        : 1
    setMesDia(Number.isInteger(diaUsuario) && diaUsuario >= 1 && diaUsuario <= 31 ? diaUsuario : 1)
    setModalMes(true)
  }

  const deshacerEstado = useCallback(
    async (cobroId: string) => {
      await guardaRef.current.correr(async () => {
        setIsSaving(true)
        try {
          const res = await cobrosService.editarCobro(cobroId, { estado: 'activo' })
          await sincronizarTrasCambio(res)
          sileo.success({ title: 'Cobro reactivado.' })
        } catch (err) {
          sileo.error({
            title: getErrorMessage(err, 'No se pudo deshacer el cambio. Probá de nuevo.'),
          })
        } finally {
          setIsSaving(false)
        }
      })
    },
    [sincronizarTrasCambio],
  )

  const handleMarcarArrancaMes = async () => {
    if (!cobroActivo || isSaving) return
    await guardaRef.current.correr(async () => {
      setIsSaving(true)
      try {
        const res = await cobrosService.editarCobro(cobroActivo.id, { arranca_mes: true })
        await sincronizarTrasCambio(res)
        setCobroActivo(null)
        sileo.success({ title: 'Inicio de tu mes actualizado.' })
      } catch (err) {
        sileo.error({
          title: getErrorMessage(err, 'No se pudo cambiar el cobro. Probá de nuevo.'),
        })
      } finally {
        setIsSaving(false)
      }
    })
  }

  const handleGuardarEdicion = async (e: React.FormEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!cobroActivo || isSaving) return
    const errs = validarBorrador(borradorEdit)
    if (Object.keys(errs).length > 0) {
      setErroresEdit(errs)
      return
    }
    setErroresEdit({})
    await guardaRef.current.correr(async () => {
      setIsSaving(true)
      try {
        const patch = armarPatchCambioCobro(cobroActivo, borradorEdit, opciones)
        const res = await cobrosService.editarCobro(cobroActivo.id, patch)
        await sincronizarTrasCambio(res)
        setCobroActivo(null)
        sileo.success({ title: 'Cobro actualizado.' })
      } catch (err) {
        const campos = erroresPorCampo(err)
        if (Object.keys(campos).length > 0) {
          setErroresEdit(campos)
        } else {
          sileo.error({
            title: getErrorMessage(err, 'No se pudo cambiar el cobro. Probá de nuevo.'),
          })
        }
      } finally {
        setIsSaving(false)
      }
    })
  }

  const handleJuntar = async () => {
    if (!cobroActivo || juntarIds.length === 0 || isSaving) return
    await guardaRef.current.correr(async () => {
      setIsSaving(true)
      try {
        const res = await cobrosService.juntarCobros([cobroActivo.id, ...juntarIds])
        await sincronizarTrasCambio(res)
        setCobroActivo(null)
        setJuntarIds([])
        sileo.success({ title: 'Cobros juntados.' })
      } catch (err) {
        sileo.error({
          title: getErrorMessage(err, 'No se pudieron juntar los cobros. Probá de nuevo.'),
        })
      } finally {
        setIsSaving(false)
      }
    })
  }

  const handleSeparar = async () => {
    if (!cobroActivo || isSaving) return
    await guardaRef.current.correr(async () => {
      setIsSaving(true)
      try {
        const res = await cobrosService.separarCobro(cobroActivo.id)
        await sincronizarTrasCambio(res)
        setCobroActivo(null)
        sileo.success({ title: 'Cobros separados.' })
      } catch (err) {
        sileo.error({
          title: getErrorMessage(err, 'No se pudieron separar los cobros. Probá de nuevo.'),
        })
      } finally {
        setIsSaving(false)
      }
    })
  }

  const handleConfirmarSacar = async () => {
    if (!confirmEstado || isSaving) return
    const { cobro, estado } = confirmEstado
    await guardaRef.current.correr(async () => {
      setIsSaving(true)
      try {
        const res = await cobrosService.editarCobro(cobro.id, { estado })
        await sincronizarTrasCambio(res)
        setConfirmEstado(null)
        setCobroActivo(null)
        sileo.action({
          title:
            estado === 'no_es_fijo'
              ? 'Dejó de contar como cobro fijo.'
              : 'Ya no se espera este cobro.',
          button: {
            title: 'Deshacer',
            onClick: () => {
              void deshacerEstado(cobro.id)
            },
          },
          duration: 10000,
        })
      } catch (err) {
        sileo.error({
          title: getErrorMessage(err, 'No se pudo cambiar el cobro. Probá de nuevo.'),
        })
      } finally {
        setIsSaving(false)
      }
    })
  }

  const handleAgregarCobro = async (e: React.FormEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (isSaving) return
    const errs = validarBorrador(borradorNuevo)
    if (Object.keys(errs).length > 0) {
      setErroresNuevo(errs)
      return
    }
    setErroresNuevo({})
    await guardaRef.current.correr(async () => {
      setIsSaving(true)
      try {
        const payload = armarCobro(borradorNuevo, { incluirMoneda: true })
        const res = await cobrosService.agregarCobro(payload)
        await sincronizarTrasCambio(res)
        setModalAgregar(false)
        sileo.success({ title: 'Cobro agregado.' })
      } catch (err) {
        const campos = erroresPorCampo(err)
        if (Object.keys(campos).length > 0) {
          setErroresNuevo(campos)
        } else {
          sileo.error({
            title: getErrorMessage(err, 'No se pudo guardar el cobro. Probá de nuevo.'),
          })
        }
      } finally {
        setIsSaving(false)
      }
    })
  }

  const handleGuardarMes = async () => {
    if (isSaving) return
    await guardaRef.current.correr(async () => {
      setIsSaving(true)
      try {
        if (eleccionMes === 'siempre') {
          await usuarioService.actualizarCicloFinanciero({
            mes: 'siempre',
            ciclo_tipo: 'dia_fijo',
            ciclo_valor: String(mesDia),
            ciclo_ajuste_direccion: null,
          })
          const res = await cobrosService.getCobros()
          await sincronizarTrasCambio(res)
        } else {
          const res = await cobrosService.editarCobro(eleccionMes, { arranca_mes: true })
          await sincronizarTrasCambio(res)
        }
        setModalMes(false)
        sileo.success({ title: 'Inicio de tu mes actualizado.' })
      } catch (err) {
        sileo.error({
          title: getErrorMessage(err, 'No se pudo cambiar el inicio de tu mes. Probá de nuevo.'),
        })
      } finally {
        setIsSaving(false)
      }
    })
  }

  const pedidoVistaPreviaMes = useMemo<VistaPreviaCobrosRequest | null>(() => {
    if (!modalMes) return null
    const cobrosDichos = cobros.map((c) => {
      const borrador = borradorDesdeCobro(c, opciones)
      return armarCobro(borrador, {
        arrancaMes: eleccionMes !== 'siempre' && c.id === eleccionMes,
        incluirMoneda: true,
      })
    })
    if (eleccionMes === 'siempre') {
      return {
        cobros: cobrosDichos,
        mes: 'siempre',
        ciclo_tipo: 'dia_fijo',
        ciclo_valor: String(mesDia),
        ciclo_ajuste_direccion: null,
      }
    }
    return {
      cobros: cobrosDichos,
      mes: 'cuando_cobro',
    }
  }, [modalMes, cobros, opciones, eleccionMes, mesDia])

  if (backendViejo) {
    return (
      <CicloDeSiempreCard
        usuario={usuario}
        updateUsuario={updateUsuario}
      />
    )
  }

  const otrosMismaMoneda = cobroActivo
    ? cobros.filter((c) => c.id !== cobroActivo.id && c.moneda === cobroActivo.moneda)
    : []

  const cobrosQueArrancan = cobros.filter((c) => c.puede_arrancar)

  const avisoDejaDeArrancar =
    cobroActivo &&
    cobroActivo.arranca_mes &&
    !formaPuedeArrancar(borradorEdit.forma, opciones)
      ? data?.aviso_deja_de_arrancar || 'Este cobro va a dejar de arrancar tu mes y tu mes va a arrancar el 1.'
      : null

  return (
    <section className={perfilStyles.sectionCard}>
      <div className={perfilStyles.sectionHeader}>
        <div className={perfilStyles.sectionIconWrap} style={{ color: 'var(--success)' }}>
          <Calendar size={18} />
        </div>
        <div className={perfilStyles.sectionHeaderText}>
          <h3>
            <TextoConAyuda texto="Cómo cobrás" ayuda={AYUDAS.ciclo} />
          </h3>
        </div>
      </div>

      {cargando && !data && !errorCarga ? (
        <div className={styles.skeletonStack} aria-hidden="true">
          <Skeleton variant="rounded" width="100%" height={56} borderRadius={12} />
          <Skeleton variant="rounded" width="100%" height={44} borderRadius={12} />
        </div>
      ) : errorCarga && !data ? (
        <ErrorState
          variant="compact"
          title="No se pudieron cargar tus cobros."
          description={errorCarga}
          onRetry={reintentar}
          retrying={cargando}
        />
      ) : cobros.length === 0 ? (
        <div className={styles.stack}>
          <EmptyState
            variant="compact"
            icon={Calendar}
            title="Contanos cómo cobrás"
            actionLabel="Agregar un cobro"
            onActionClick={abrirAgregar}
          />
          {data?.mes_texto && (
            <div className={styles.pieMes}>
              <span className={styles.mesTexto}>{data.mes_texto}</span>
              <Button variant="ghost" size="sm" onClick={abrirModalMes}>
                Cambiar
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className={styles.stack}>
          <div className={styles.listaCobros}>
            {cobros.map((cobro) => (
              <button
                key={cobro.id}
                type="button"
                className={styles.cobroFila}
                onClick={() => abrirCobro(cobro)}
              >
                <div className={styles.cobroInfo}>
                  <div className={styles.cobroTituloFila}>
                    <span className={styles.cobroNombre}>{cobro.nombre}</span>
                    {cobro.arranca_mes && (
                      <span className={styles.marcaArranca}>Arranca tu mes</span>
                    )}
                  </div>

                  <span className={styles.cobroTexto}>
                    {cobro.monto_texto ? `${cobro.texto} · ${cobro.monto_texto}` : cobro.texto}
                  </span>

                  {cobro.detalle && (
                    <span className={styles.cobroDetalle}>{cobro.detalle}</span>
                  )}

                  {cobro.partes.length > 0 && (
                    <div className={styles.partesLista}>
                      {cobro.partes.map((parte) => (
                        <span key={parte.id} className={styles.parteItem}>
                          {parte.nombre} · {parte.texto}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <ChevronRight size={16} className={styles.filaChevron} aria-hidden="true" />
              </button>
            ))}
          </div>

          {data?.mes_texto && (
            <div className={styles.pieMes}>
              <span className={styles.mesTexto}>{data.mes_texto}</span>
              <Button variant="ghost" size="sm" onClick={abrirModalMes}>
                Cambiar
              </Button>
            </div>
          )}

          <div className={styles.pieAgregar}>
            <Button
              variant="secondary"
              size="sm"
              fullWidth
              leftIcon={<Plus size={15} />}
              onClick={abrirAgregar}
            >
              Agregar otro cobro
            </Button>
          </div>
        </div>
      )}

      {/* ── Modal de cobro seleccionado (acciones / cambiar / juntar) ── */}
      <Modal
        isOpen={Boolean(cobroActivo)}
        onClose={cerrarModalCobro}
        variant={esCelular ? 'sheet' : 'dialog'}
        size="sm"
        title={
          vistaCobro === 'cambiar'
            ? `Cambiar ${cobroActivo?.nombre ?? 'cobro'}`
            : vistaCobro === 'juntar'
              ? 'Juntar con otro'
              : (cobroActivo?.nombre ?? 'Cobro')
        }
        closeOnOverlayClick={!isSaving}
        closeOnEscape={!isSaving}
        footer={
          vistaCobro === 'cambiar' ? (
            <ModalFooter
              secondary={
                <Button
                  variant="secondary"
                  fullWidth
                  disabled={isSaving}
                  onClick={() => setVistaCobro('acciones')}
                >
                  Atrás
                </Button>
              }
              primary={
                <Button
                  type="submit"
                  form="form-editar-cobro"
                  variant="primary"
                  fullWidth
                  loading={isSaving}
                >
                  Guardar
                </Button>
              }
            />
          ) : vistaCobro === 'juntar' ? (
            <ModalFooter
              secondary={
                <Button
                  variant="secondary"
                  fullWidth
                  disabled={isSaving}
                  onClick={() => setVistaCobro('acciones')}
                >
                  Atrás
                </Button>
              }
              primary={
                <Button
                  variant="primary"
                  fullWidth
                  disabled={juntarIds.length === 0}
                  loading={isSaving}
                  onClick={() => void handleJuntar()}
                >
                  Juntar
                </Button>
              }
            />
          ) : undefined
        }
      >
        {cobroActivo && vistaCobro === 'acciones' && (
          <div data-modal-stack>
            <div className={styles.accionesLista} data-modal-options>
              <button
                type="button"
                className={styles.accionFila}
                disabled={isSaving}
                onClick={() => {
                  setBorradorEdit(borradorDesdeCobro(cobroActivo, opciones))
                  setErroresEdit({})
                  setVistaCobro('cambiar')
                }}
              >
                <span>Cambiar</span>
                <ChevronRight size={16} className={styles.filaChevron} aria-hidden="true" />
              </button>

              {cobroActivo.puede_arrancar && !cobroActivo.arranca_mes && (
                <button
                  type="button"
                  className={styles.accionFila}
                  disabled={isSaving}
                  onClick={() => void handleMarcarArrancaMes()}
                >
                  <span>Es el que arranca mi mes</span>
                </button>
              )}

              {otrosMismaMoneda.length > 0 && (
                <button
                  type="button"
                  className={styles.accionFila}
                  disabled={isSaving}
                  onClick={() => {
                    setJuntarIds([])
                    setVistaCobro('juntar')
                  }}
                >
                  <span>Juntar con otro</span>
                  <ChevronRight size={16} className={styles.filaChevron} aria-hidden="true" />
                </button>
              )}

              {cobroActivo.partes.length > 0 && (
                <button
                  type="button"
                  className={styles.accionFila}
                  disabled={isSaving}
                  onClick={() => void handleSeparar()}
                >
                  <span>Separar</span>
                </button>
              )}

              <button
                type="button"
                className={styles.accionFila}
                disabled={isSaving}
                onClick={() => setConfirmEstado({ cobro: cobroActivo, estado: 'no_es_fijo' })}
              >
                <span>No es un cobro fijo</span>
              </button>

              <button
                type="button"
                className={`${styles.accionFila} ${styles.accionPeligro}`}
                disabled={isSaving}
                onClick={() => setConfirmEstado({ cobro: cobroActivo, estado: 'terminado' })}
              >
                <span>Ya no lo cobro</span>
              </button>
            </div>
          </div>
        )}

        {cobroActivo && vistaCobro === 'cambiar' && (
          <form
            id="form-editar-cobro"
            onSubmit={handleGuardarEdicion}
            noValidate
            data-modal-stack
          >
            <FormaCobroPreguntas
              borrador={borradorEdit}
              onChange={(next) => {
                setBorradorEdit(next)
                if (Object.keys(erroresEdit).length > 0) setErroresEdit({})
              }}
              opciones={opciones}
              errores={erroresEdit}
              mostrarNombre
              mostrarForma
              disabled={isSaving}
              avisoExtra={avisoDejaDeArrancar}
            />
          </form>
        )}

        {cobroActivo && vistaCobro === 'juntar' && (
          <div data-modal-stack>
            <div data-modal-block>
              <p className={styles.modalSubtitulo}>
                Elegí con cuál querés juntar {cobroActivo.nombre}.
              </p>
              <div className={styles.juntarLista} data-modal-options>
                {otrosMismaMoneda.map((otro) => {
                  const marcado = juntarIds.includes(otro.id)
                  return (
                    <div key={otro.id} className={styles.juntarFila}>
                      <Checkbox
                        checked={marcado}
                        disabled={isSaving}
                        onChange={(checked) => {
                          setJuntarIds((prev) =>
                            checked
                              ? [...prev, otro.id]
                              : prev.filter((id) => id !== otro.id),
                          )
                        }}
                        label={
                          <span className={styles.juntarLabel}>
                            <span className={styles.cobroNombre}>{otro.nombre}</span>
                            <span className={styles.cobroTexto}>{otro.texto}</span>
                          </span>
                        }
                      />
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* ── Confirmación para sacar un cobro ── */}
      <ConfirmModal
        isOpen={Boolean(confirmEstado)}
        onClose={() => {
          if (!isSaving) setConfirmEstado(null)
        }}
        onConfirm={handleConfirmarSacar}
        title={
          confirmEstado?.estado === 'no_es_fijo'
            ? `¿${confirmEstado.cobro.nombre} no es un cobro fijo?`
            : `¿Ya no cobrás ${confirmEstado?.cobro.nombre ?? ''}?`
        }
        description="Deja de contar en tu mes. Tus movimientos quedan igual."
        confirmLabel={
          confirmEstado?.estado === 'no_es_fijo'
            ? 'No es fijo'
            : 'Ya no lo cobro'
        }
        variant="warning"
        isLoading={isSaving}
      />

      {/* ── Modal Agregar otro cobro ── */}
      <Modal
        isOpen={modalAgregar}
        onClose={() => {
          if (!isSaving) setModalAgregar(false)
        }}
        variant={esCelular ? 'sheet' : 'dialog'}
        size="sm"
        title={cobros.length === 0 ? 'Agregar un cobro' : 'Agregar otro cobro'}
        closeOnOverlayClick={!isSaving}
        closeOnEscape={!isSaving}
        footer={
          <ModalFooter
            secondary={
              <Button
                variant="secondary"
                fullWidth
                disabled={isSaving}
                onClick={() => setModalAgregar(false)}
              >
                Cancelar
              </Button>
            }
            primary={
              <Button
                type="submit"
                form="form-agregar-cobro"
                variant="primary"
                fullWidth
                loading={isSaving}
              >
                Guardar
              </Button>
            }
          />
        }
      >
        <form
          id="form-agregar-cobro"
          onSubmit={handleAgregarCobro}
          noValidate
          data-modal-stack
        >
          <FormaCobroPreguntas
            borrador={borradorNuevo}
            onChange={(next) => {
              setBorradorNuevo(next)
              if (Object.keys(erroresNuevo).length > 0) setErroresNuevo({})
            }}
            opciones={opciones}
            errores={erroresNuevo}
            mostrarNombre
            autoFocusNombre
            mostrarForma
            mostrarMoneda={mostrarSelectorMoneda}
            disabled={isSaving}
          />
        </form>
      </Modal>

      {/* ── Modal Cuándo arranca tu mes ── */}
      <Modal
        isOpen={modalMes}
        onClose={() => {
          if (!isSaving) setModalMes(false)
        }}
        variant={esCelular ? 'sheet' : 'dialog'}
        size="sm"
        title="Cuándo arranca tu mes"
        closeOnOverlayClick={!isSaving}
        closeOnEscape={!isSaving}
        footer={
          <ModalFooter
            secondary={
              <Button
                variant="secondary"
                fullWidth
                disabled={isSaving}
                onClick={() => setModalMes(false)}
              >
                Cancelar
              </Button>
            }
            primary={
              <Button
                variant="primary"
                fullWidth
                loading={isSaving}
                onClick={() => void handleGuardarMes()}
              >
                Guardar
              </Button>
            }
          />
        }
      >
        <div data-modal-stack>
          <div data-modal-block>
            <div className={styles.mesOpciones} data-modal-options role="radiogroup" aria-label="Cuándo arranca tu mes">
              {cobrosQueArrancan.map((c) => {
                const activa = eleccionMes === c.id
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={activa}
                    disabled={isSaving}
                    className={[styles.mesOpcionFila, activa ? styles.mesOpcionActiva : ''].filter(Boolean).join(' ')}
                    onClick={() => setEleccionMes(c.id)}
                  >
                    <span className={styles.radioCirculo} aria-hidden="true">
                      {activa && <Check size={13} />}
                    </span>
                    <span className={styles.mesOpcionTextos}>
                      <span className={styles.cobroNombre}>Cuando cobro {c.nombre}</span>
                      <span className={styles.cobroTexto}>{c.texto}</span>
                    </span>
                  </button>
                )
              })}

              <button
                type="button"
                role="radio"
                aria-checked={eleccionMes === 'siempre'}
                disabled={isSaving}
                className={[styles.mesOpcionFila, eleccionMes === 'siempre' ? styles.mesOpcionActiva : ''].filter(Boolean).join(' ')}
                onClick={() => setEleccionMes('siempre')}
              >
                <span className={styles.radioCirculo} aria-hidden="true">
                  {eleccionMes === 'siempre' && <Check size={13} />}
                </span>
                <span className={styles.mesOpcionTextos}>
                  <span className={styles.cobroNombre}>Siempre el mismo día</span>
                </span>
              </button>
            </div>

            {eleccionMes === 'siempre' && (
              <div className={styles.ruedaWrap}>
                <WheelPicker
                  options={DIAS_MES_OPCIONES}
                  value={mesDia}
                  onChange={setMesDia}
                  visibleRows={esCelular ? 3 : 5}
                  disabled={isSaving}
                  ariaLabel="Día del mes en que arranca tu mes"
                  className={styles.rueda}
                />
              </div>
            )}
          </div>

          <VistaPreviaMes pedido={pedidoVistaPreviaMes} />
        </div>
      </Modal>
    </section>
  )
}

export default CobrosCard
