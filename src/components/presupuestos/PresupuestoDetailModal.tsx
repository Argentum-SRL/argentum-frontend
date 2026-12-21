import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  Calendar,
  Trash2,
  PieChart,
  Pencil,
  Pause,
  Play,
  AlertCircle,
  ArrowLeftRight,
  Receipt,
  History,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  TrendingUp,
  Bell,
} from '@/components/ui/icons'
import { Button, IconButton, ModalFooter, MontoFit, StepTransition, type StepTransitionDirection } from '@/components/ui'
import Modal from '@/components/ui/Modal/Modal'
import modalStyles from '@/components/ui/Modal/Modal.module.css'
import presupuestoService from '@/services/presupuesto.service'
import transaccionService from '@/services/transaccion.service'
import type { Presupuesto, PeriodoPresupuesto, Categoria, Billetera, Transaccion } from '@/types'
import { formatMonto, formatMontoCorto, formatFecha, formatFechaCorta } from '@/utils/format'
import { sileo } from 'sileo'
import { useModal } from '@/hooks/useModal'
import { getErrorMessage } from '@/utils/errorMessages'
import { SubcategoriaIcon } from '@/components/ui/SubcategoriaIcon'
import { EmptyState, Skeleton } from '@/components/ui'
import { etiquetaPeriodoPresupuesto } from '@/lib/utils/presupuesto.utils'
import SegmentedControl from '@/components/ui/SegmentedControl'
import MovimientoAvatar from '@/components/ui/MovimientoAvatar'
import { textoAvisos } from './alertasPresupuesto'
import styles from './PresupuestoDetailModal.module.css'
import { nombreCuenta } from '@/lib/utils/cuentas.utils'

interface PresupuestoDetailModalProps {
  open: boolean
  onClose: () => void
  presupuesto: Presupuesto | null
  categorias?: Categoria[]
  billeteras?: Billetera[]
  onSuccess?: () => void
}

export default function PresupuestoDetailModal({
  open,
  onClose,
  presupuesto: initialPresupuesto,
  categorias = [],
  billeteras = [],
  onSuccess
}: PresupuestoDetailModalProps) {
  const { open: openModal, confirm } = useModal()
  const [freshPresupuesto, setFreshPresupuesto] = useState<Presupuesto | null>(null)
  const [step, setStep] = useState<1 | 2>(1)
  const [stepDirection, setStepDirection] = useState<StepTransitionDirection>('forward')
  const [activeTab, setActiveTab] = useState<'gastos' | 'historial'>('gastos')
  const [transacciones, setTransacciones] = useState<Transaccion[]>([])
  const [loadingTx, setLoadingTx] = useState(false)
  const [historial, setHistorial] = useState<PeriodoPresupuesto[]>([])
  const [loadingHistorial, setLoadingHistorial] = useState(false)
  const [isRenewing, setIsRenewing] = useState(false)
  const [subiendoLimite, setSubiendoLimite] = useState(false)
  const [togglingStatus, setTogglingStatus] = useState(false)

  const presupuestoId = initialPresupuesto?.id

  // Resetear a paso 1 al abrir o cambiar presupuesto (patrón canónico React sin efecto)
  const [prevOpenState, setPrevOpenState] = useState<{ open: boolean; id?: string }>({
    open,
    id: presupuestoId
  })

  if (prevOpenState.open !== open || prevOpenState.id !== presupuestoId) {
    setPrevOpenState({ open, id: presupuestoId })
    if (step !== 1) {
      setStep(1)
    }
    if (stepDirection !== 'forward') {
      setStepDirection('forward')
    }
  }

  const handleGoStep = (targetStep: 1 | 2) => {
    if (targetStep === step) return
    setStepDirection(targetStep > step ? 'forward' : 'backward')
    setStep(targetStep)
  }

  // ── 1. Cargar presupuesto fresco ───────────────────────────────────────────
  const refreshPresupuesto = useCallback(async () => {
    if (!presupuestoId) return
    try {
      const data = await presupuestoService.getPresupuesto(presupuestoId)
      setFreshPresupuesto(data)
    } catch {
      // Ignorar error de refresh
    }
  }, [presupuestoId])

  useEffect(() => {
    if (!open || !presupuestoId) return
    const controller = new AbortController()

    const load = async () => {
      try {
        const data = await presupuestoService.getPresupuesto(presupuestoId, controller.signal)
        if (!controller.signal.aborted) {
          setFreshPresupuesto(data)
        }
      } catch (err) {
        if (err instanceof Error && (err.name === 'AbortError' || err.name === 'CanceledError')) return
        console.error(err)
      }
    }

    void load()
    return () => {
      controller.abort()
    }
  }, [open, presupuestoId])

  const presupuesto = freshPresupuesto || initialPresupuesto
  const p = presupuesto?.periodo_actual

  const limite = Number(p?.monto_limite || presupuesto?.monto || 1)
  const gastado = Number(p?.monto_usado || 0)
  const porcentaje = p && Number.isFinite(p.porcentaje_usado) ? p.porcentaje_usado : (limite > 0 ? (gastado / limite) * 100 : 0)
  const disponible = Number(p?.restante ?? presupuesto?.monto ?? 0)
  const excedido = Number(p?.excedido ?? 0)
  const isSuperado = porcentaje >= 100
  const isAlerta = porcentaje >= 80 && porcentaje < 100
  const isPaused = presupuesto?.estado === 'pausado'
  const moneda = (presupuesto?.moneda || 'ARS') as 'ARS' | 'USD'

  // ── 2. Cargar Transacciones del Ciclo Actual ────────────────────────────────
  useEffect(() => {
    if (!open || !presupuesto) return
    const controller = new AbortController()

    const loadTransacciones = async () => {
      setLoadingTx(true)
      try {
        const catIds = Array.from(
          new Set(
            (presupuesto.categorias || [])
              .map(c => c.categoria_id)
              .filter((id): id is string => Boolean(id))
          )
        )

        // Si NO hay periodo activo (p es undefined o no tiene fechas delimitadas),
        // este presupuesto no tiene gastos en un ciclo vigente
        if (!p?.fecha_inicio || !p?.fecha_fin) {
          setTransacciones([])
          setLoadingTx(false)
          return
        }

        const txList = await transaccionService.getTransacciones({
          categoria_ids: catIds.length > 0 ? catIds : undefined,
          fecha_desde: p.fecha_inicio,
          fecha_hasta: p.fecha_fin,
          tipo: 'egreso'
        }, controller.signal)

        if (!controller.signal.aborted) {
          // Filtrar adicionalmente si hay subcategorías específicas en el presupuesto
          const subcatIds = new Set(
            (presupuesto.categorias || [])
              .filter(c => c.es_subcategoria && c.subcategoria_id)
              .map(c => c.subcategoria_id)
          )

          let filtered = txList
          if (subcatIds.size > 0) {
            filtered = txList.filter(t => {
              // Si la transacción coincide con la subcategoría o si la categoría principal no exige subcat
              if (t.subcategoria_id && subcatIds.has(t.subcategoria_id)) return true
              return (presupuesto.categorias || []).some(c => !c.es_subcategoria && c.categoria_id === t.categoria_id)
            })
          }

          setTransacciones(filtered.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()))
        }
      } catch (err) {
        if (err instanceof Error && (err.name === 'AbortError' || err.name === 'CanceledError')) return
        console.error(err)
      } finally {
        if (!controller.signal.aborted) {
          setLoadingTx(false)
        }
      }
    }

    void loadTransacciones()
    return () => {
      controller.abort()
    }
  }, [open, presupuesto, p?.fecha_inicio, p?.fecha_fin])

  // ── 3. Cargar Historial de Ciclos ───────────────────────────────────────────
  useEffect(() => {
    if (!open || !presupuestoId) return
    const controller = new AbortController()

    const loadHistorial = async () => {
      setLoadingHistorial(true)
      try {
        const data = await presupuestoService.getHistorial(presupuestoId, controller.signal)
        if (!controller.signal.aborted) {
          setHistorial(data)
        }
      } catch (err) {
        if (err instanceof Error && (err.name === 'AbortError' || err.name === 'CanceledError')) return
        console.error(err)
      } finally {
        if (!controller.signal.aborted) {
          setLoadingHistorial(false)
        }
      }
    }

    void loadHistorial()
    return () => {
      controller.abort()
    }
  }, [open, presupuestoId])

  const handleSubirLimite = async () => {
    if (!presupuesto || !presupuesto.sugerencia_limite || subiendoLimite) return
    setSubiendoLimite(true)
    try {
      const updated = await presupuestoService.subirLimite(presupuesto.id, presupuesto.sugerencia_limite.monto)
      setFreshPresupuesto(updated)
      sileo.success({ title: 'Límite actualizado.' })
      onSuccess?.()
    } catch (err: unknown) {
            sileo.error({
        title: getErrorMessage(err, 'No se pudo cambiar el límite. Probá de nuevo.'),
      })
    } finally {
      setSubiendoLimite(false)
    }
  }

  // Estilo semántico para avatar y barra
  const progressFillColor = useMemo(() => {
    if (isSuperado) return 'var(--error)'
    if (isAlerta) return 'var(--warning)'
    return 'var(--success)'
  }, [isSuperado, isAlerta])

  const avatarStyle = useMemo(() => {
    if (isSuperado) {
      return {
        backgroundColor: 'rgba(var(--error-rgb), 0.12)',
        color: 'var(--error)',
        borderColor: 'rgba(var(--error-rgb), 0.25)'
      }
    }
    if (isAlerta) {
      return {
        backgroundColor: 'rgba(var(--warning-rgb), 0.12)',
        color: 'var(--warning-text)',
        borderColor: 'rgba(var(--warning-rgb), 0.25)'
      }
    }
    if (isPaused) {
      return {
        backgroundColor: 'var(--surface-alt)',
        color: 'var(--text-3)',
        borderColor: 'var(--border)'
      }
    }
    return {
      backgroundColor: 'rgba(var(--primary-rgb), 0.08)',
      color: 'var(--primary)',
      borderColor: 'rgba(var(--primary-rgb), 0.18)'
    }
  }, [isSuperado, isAlerta, isPaused])

  // Categoría primaria para icono
  const primaryCat = presupuesto?.categorias && presupuesto.categorias.length > 0
    ? presupuesto.categorias[0]
    : null

  // ── Acciones ───────────────────────────────────────────────────────────────
  const handleToggleStatus = async () => {
    if (!presupuesto || togglingStatus) return
    const isActivo = presupuesto.estado === 'activo'
    setTogglingStatus(true)
    try {
      if (isActivo) {
        await presupuestoService.pausarPresupuesto(presupuesto.id)
        sileo.success({ title: 'Presupuesto pausado.' })
      } else {
        await presupuestoService.reanudarPresupuesto(presupuesto.id)
        sileo.success({ title: 'Presupuesto reanudado.' })
      }
      void refreshPresupuesto()
      onSuccess?.()
    } catch (err: unknown) {
            sileo.error({
        title: getErrorMessage(
          err,
          'No se pudo cambiar el estado del presupuesto. Probá de nuevo.'
        ),
      })
    } finally {
      setTogglingStatus(false)
    }
  }

  const handleEdit = () => {
    if (!presupuesto) return
    onClose()
    openModal('presupuesto', {
      data: {
        presupuesto,
        categorias,
        onSuccess: () => {
          onSuccess?.()
        }
      }
    })
  }

  const handleRenovar = async () => {
    if (!presupuesto || isRenewing) return
    setIsRenewing(true)
    try {
      const updated = await presupuestoService.renovarPresupuesto(presupuesto.id)
      setFreshPresupuesto(updated)
      sileo.success({ title: 'Nuevo ciclo del presupuesto iniciado.' })
      onSuccess?.()
    } catch (err: unknown) {
            sileo.error({
        title: getErrorMessage(err, 'No se pudo iniciar el nuevo ciclo. Probá de nuevo.'),
      })
    } finally {
      setIsRenewing(false)
    }
  }

  const handleDelete = () => {
    if (!presupuesto) return
    confirm({
      title: '¿Eliminás este presupuesto?',
      description: 'Se borra con su historial de ciclos. Tus gastos no cambian.',
      variant: 'danger',
      confirmLabel: 'Eliminar presupuesto',
      cancelLabel: 'Cancelar',
      onConfirm: async () => {
        try {
          await presupuestoService.eliminarPresupuesto(presupuesto.id)
          onClose()
          onSuccess?.()
          sileo.success({ title: 'Presupuesto eliminado.' })
        } catch (err: unknown) {
          sileo.error({
            title: getErrorMessage(err, 'No se pudo eliminar el presupuesto. Probá de nuevo.'),
          })
        }
      },
    })
  }

  if (!presupuesto) return null

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      showHeader={false}
      noPadding
      autoHeight
      closeOnOverlayClick={!(isRenewing || subiendoLimite || togglingStatus)}
      closeOnEscape={!(isRenewing || subiendoLimite || togglingStatus)}
      stepDots={{ total: 2, current: step - 1 }}
      ariaLabel={`Detalle de ${presupuesto.nombre}`}
      className={styles.modalDialog}
    >
      <div 
        className={styles.slidesContainer}
      >
        {/* ──── SOLAPA 1: Resumen y métricas del presupuesto ──── */}
        {step === 1 && (
          <StepTransition stepKey={1} direction={stepDirection} className={styles.slide} data-modal-frame>
            {/* Header integrado */}
            <div className={styles.formHeader}>
              <div className={styles.headerLeft}>
                <h2 className={styles.headerTitle}>Detalle de presupuesto</h2>
              </div>
              <div className={styles.headerRightActions}>
                <IconButton
                  variant="subtle"
                  size="md"
                  onClick={() => handleGoStep(2)}
                  aria-label="Ver gastos e historial"
                  title="Ver gastos e historial"
                >
                  <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
                </IconButton>
                <IconButton
                  variant="close"
                  size="md"
                  onClick={onClose}
                  aria-label="Cerrar"
                  title="Cerrar"
                />
              </div>
            </div>

            {/* Modal Body (Scrollable Content) */}
            <div className={styles.body} data-modal-stack>
              <div data-modal-block>
                {/* Tarjeta de Identidad */}
                <div className={styles.identityCard}>
                  <div className={styles.budgetAvatar} style={avatarStyle}>
                    {primaryCat ? (
                      <SubcategoriaIcon 
                        nombre={primaryCat.es_subcategoria ? primaryCat.nombre : null} 
                        parentCategory={primaryCat.es_subcategoria ? null : primaryCat.nombre} 
                        size={20} 
                      />
                    ) : (
                      <PieChart size={20} strokeWidth={2.2} />
                    )}
                  </div>

                  <div className={styles.identityInfo}>
                    <div className={styles.titleRow}>
                      <h3 className={styles.budgetName} title={presupuesto.nombre}>
                        {presupuesto.nombre}
                      </h3>
                    </div>

                    <div className={styles.metaRow}>
                      <span className={styles.currencyPill}>{presupuesto.moneda === 'USD' ? 'Dólares' : 'Pesos'}</span>
                      <span className={styles.periodPill}>{etiquetaPeriodoPresupuesto(presupuesto.periodo)}</span>

                      {isPaused && (
                        <span className={styles.statusPillPaused}>
                          <Pause size={10} strokeWidth={2.5} />
                          Pausado
                        </span>
                      )}
                      {isSuperado && (
                        <span className={styles.statusPillSuperado}>
                          Superado
                        </span>
                      )}
                      {isAlerta && (
                        <span className={styles.statusPillAlerta}>
                          En alerta
                        </span>
                      )}

                      <span className={styles.dateMeta}>
                        <Calendar size={12} className={styles.dateIcon} />
                        <span>{p ? `Vence el ${formatFechaCorta(p.fecha_fin)}` : 'Sin periodo'}</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Categorías Asociadas */}
                {presupuesto.categorias && presupuesto.categorias.length > 0 && (
                  <div className={styles.categorySection} data-modal-field>
                    <span className={styles.sectionMiniLabel}>Categorías controladas</span>
                    <div className={styles.categoryChipsList}>
                      {presupuesto.categorias.map((c, i) => (
                        <span key={i} className={styles.catChip} title={c.nombre}>
                          <SubcategoriaIcon 
                            nombre={c.es_subcategoria ? c.nombre : null} 
                            parentCategory={c.es_subcategoria ? null : c.nombre} 
                            size={13} 
                          />
                          <span>{c.nombre}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Banner de aviso cuando no hay ciclo activo */}
              {!p && !isPaused && presupuesto.estado === 'activo' && (
                <div className={styles.noPeriodBanner}>
                  <div className={styles.noPeriodText}>
                    <span className={styles.noPeriodTitle}>Sin ciclo activo</span>
                    <p className={styles.noPeriodDesc}>El período anterior finalizó. Iniciá un nuevo ciclo para comenzar a medir gastos.</p>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<RefreshCw size={13} className={isRenewing ? styles.spinIcon : ''} />}
                    onClick={handleRenovar}
                    loading={isRenewing}
                  >
                    Iniciar ciclo
                  </Button>
                </div>
              )}

              {/* Hero de Progreso Financiero */}
              <div className={styles.heroCard}>
                <div className={styles.heroAmounts}>
                  <div className={styles.amountBlock}>
                    <span className={styles.amountLabel}>Gastado este ciclo</span>
                    <div className={styles.spentAmount}>
                      <MontoFit
                        completo={formatMonto(gastado, moneda)}
                        corto={formatMontoCorto(gastado, moneda)}
                      />
                    </div>
                  </div>

                  <div className={`${styles.amountBlock} ${styles.limitBlock}`}>
                    <span className={styles.amountLabel}>Límite asignado</span>
                    <div className={styles.limitAmount}>
                      <MontoFit
                        completo={formatMonto(limite, moneda)}
                        corto={formatMontoCorto(limite, moneda)}
                      />
                    </div>
                  </div>
                </div>

                {/* Barra de progreso */}
                <div className={styles.progressTrackContainer}>
                  <div 
                    className={styles.progressFill}
                    style={{
                      transform: `translateX(calc(-100% + ${Math.max(0, Math.min(porcentaje, 100))}%))`,
                      backgroundColor: progressFillColor
                    }}
                  />
                </div>

                {/* Resumen inferior del Hero */}
                <div className={styles.heroFooter}>
                  <div className={styles.percentDisplay}>
                    <span className={styles.percentNumber}>{porcentaje.toFixed(1)}%</span>
                    <span className={styles.percentText}>utilizado</span>
                  </div>

                  <div className={styles.deltaDisplay}>
                    {isSuperado ? (
                      <span className={styles.excessNote}>
                        Excedido por +{formatMonto(excedido, moneda)}
                      </span>
                    ) : (
                      <span className={styles.remainingNote}>
                        Te quedan <strong className={styles.remainingStrong}>{formatMonto(disponible, moneda)}</strong>
                      </span>
                    )}
                  </div>
                </div>

                {/* Aviso de conversión bimonetaria si corresponde */}
                {p && (p.monto_convertido ?? 0) > 0 && (
                  <div className={styles.noticeBox}>
                    <ArrowLeftRight size={13} className={styles.noticeIcon} />
                    <span>Incluye {formatMonto(p.monto_convertido!, moneda)} convertidos de gastos en otra moneda</span>
                  </div>
                )}

                {presupuesto?.ritmo_texto && (
                  <div className={styles.noticeBox}>
                    <TrendingUp size={13} className={styles.noticeIcon} />
                    <span>{presupuesto.ritmo_texto}</span>
                  </div>
                )}

                {p && (p.monto_sin_cotizacion ?? 0) > 0 && (
                  <div className={styles.noticeBox}>
                    <AlertCircle size={13} className={styles.noticeIcon} />
                    <span>Quedaron gastos sin cotización para esas fechas</span>
                  </div>
                )}

                {presupuesto.alertas_porcentajes && presupuesto.alertas_porcentajes.length > 0 && (
                  <div className={styles.noticeBox}>
                    <Bell size={13} className={styles.noticeIcon} />
                    <span>{textoAvisos(presupuesto.alertas_porcentajes)}</span>
                  </div>
                )}
              </div>

              {/* Tarjeta de acceso a gastos e historial */}
              <button
                type="button"
                className={styles.movimientosNavCard}
                onClick={() => handleGoStep(2)}
                title="Ver gastos del ciclo e historial"
              >
                <div className={styles.movimientosNavLeft}>
                  <div className={styles.movimientosNavIconBox}>
                    <Receipt size={16} />
                  </div>
                  <div className={styles.movimientosNavInfo}>
                    <span className={styles.movimientosNavTitle}>Gastos e historial de ciclos</span>
                    <span className={styles.movimientosNavSub}>
                      {transacciones.length} {transacciones.length === 1 ? 'gasto registrado' : 'gastos registrados'} · {historial.length} {historial.length === 1 ? 'ciclo anterior' : 'ciclos anteriores'}
                    </span>
                  </div>
                </div>
                <ChevronRight size={18} className={styles.movimientosNavArrow} strokeWidth={2} />
              </button>

              <div className={styles.bodyActionsBlock} data-modal-options>
                <button
                  type="button"
                  className={styles.bodyActionBtn}
                  onClick={handleToggleStatus}
                  disabled={togglingStatus}
                  aria-busy={togglingStatus}
                >
                  {isPaused ? <Play size={15} /> : <Pause size={15} />}
                  <span>{isPaused ? 'Reanudar presupuesto' : 'Pausar presupuesto'}</span>
                </button>

                <button
                  type="button"
                  className={`${styles.bodyActionBtn} ${styles.bodyDeleteBtn}`}
                  onClick={handleDelete}
                  data-modal-delete
                >
                  <Trash2 size={15} />
                  <span>Eliminar presupuesto</span>
                </button>
              </div>
            </div>

            {/* Modal Footer Step 1 */}
            <div className={modalStyles.footer}>
              <ModalFooter
                primary={
                  <Button
                    type="button"
                    variant="primary"
                    fullWidth
                    leftIcon={<Pencil size={14} />}
                    onClick={handleEdit}
                  >
                    Editar presupuesto
                  </Button>
                }
              />
            </div>
          </StepTransition>
        )}

        {/* ──── SOLAPA 2: Movimientos de Gastos e Historial de Ciclos ──── */}
        {step === 2 && (
          <StepTransition stepKey={2} direction={stepDirection} className={styles.slide} data-modal-frame>
            {/* Header integrado con botón volver y cerrar */}
            <div className={styles.formHeader}>
              <div className={styles.headerLeft}>
                <IconButton
                  variant="subtle"
                  size="md"
                  onClick={() => handleGoStep(1)}
                  aria-label="Volver al resumen"
                  title="Volver"
                >
                  <ChevronLeft size={18} strokeWidth={2.2} aria-hidden="true" />
                </IconButton>
                <h2 className={styles.headerTitle}>Gastos e historial</h2>
              </div>
              <div className={styles.headerRightActions}>
                <IconButton
                  variant="close"
                  size="md"
                  onClick={onClose}
                  aria-label="Cerrar"
                  title="Cerrar"
                />
              </div>
            </div>

            <div className={styles.body} data-modal-stack>
              <SegmentedControl<'gastos' | 'historial'>
                options={[
                  {
                    value: 'gastos',
                    label: 'Gastos del ciclo',
                    icon: <Receipt size={15} strokeWidth={2} />,
                    badge: transacciones.length,
                  },
                  {
                    value: 'historial',
                    label: 'Historial de ciclos',
                    icon: <History size={15} strokeWidth={2} />,
                    badge: historial.length,
                  },
                ]}
                value={activeTab}
                onChange={setActiveTab}
                fullWidth
                size="lg"
                ariaLabel="Vista de gastos e historial"
              />

              {/* Contenido de la pestaña activa */}
              <div className={styles.contentSection} data-modal-block>
                {activeTab === 'gastos' ? (
                  loadingTx ? (
                    <div className={styles.txList} aria-hidden="true">
                      {[1, 2, 3].map(i => (
                        <div key={i} className={styles.txItem}>
                          <div className={styles.txLeft}>
                            <Skeleton variant="rounded" width={28} height={28} borderRadius={8} />
                            <div className={styles.txDetails}>
                              <Skeleton variant="text" width="60%" height={14} />
                              <Skeleton variant="text" width="35%" height={11} />
                            </div>
                          </div>
                          <Skeleton variant="text" width="25%" height={14} />
                        </div>
                      ))}
                    </div>
                  ) : !p ? (
                    <div className={styles.emptyStateWrap}>
                      <EmptyState
                        variant="compact"
                        icon={Receipt}
                        title="Sin período activo"
                        description="Este presupuesto no tiene un ciclo vigente actualmente. Podés iniciar un nuevo ciclo para comenzar a medir gastos."
                        actionLabel={!isPaused && presupuesto.estado === 'activo' ? (isRenewing ? 'Iniciando...' : 'Iniciar nuevo ciclo') : undefined}
                        onActionClick={!isPaused && presupuesto.estado === 'activo' ? handleRenovar : undefined}
                      />
                    </div>
                  ) : transacciones.length === 0 ? (
                    <div className={styles.emptyStateWrap}>
                      <EmptyState
                        variant="compact"
                        icon={Receipt}
                        title="Sin gastos este ciclo"
                        description="No hay consumos registrados en las categorías de este presupuesto."
                      />
                    </div>
                  ) : (
                    <div key="tx-loaded" className={styles.txList}>
                      {transacciones.map(t => {
                        const catName = categorias.find(c => c.id === t.categoria_id)?.nombre || t.subcategoria?.nombre || 'Gasto'
                        const billeteraName = billeteras
                          .filter(b => b.id === t.billetera_id)
                          .map(nombreCuenta)[0]
                        return (
                          <div key={t.id} className={styles.txItem}>
                            <div className={styles.txLeft}>
                              <div className={styles.txIconWrap}>
                                <MovimientoAvatar
                                  movimiento={{
                                    descripcion: t.descripcion,
                                    suscripcion_id: t.suscripcion_id,
                                    subcategoria: t.subcategoria,
                                    categoria_nombre: catName,
                                    tipo: t.tipo || 'egreso',
                                  }}
                                  size={24}
                                />
                              </div>
                              <div className={styles.txDetails}>
                                <span className={styles.txTitle} title={t.descripcion || catName}>
                                  {t.descripcion || catName}
                                </span>
                                <span
                                  className={styles.txMeta}
                                  title={`${billeteraName ? `${billeteraName} · ` : ''}${formatFecha(t.fecha)}`}
                                >
                                  {billeteraName ? `${billeteraName} · ` : ''}
                                  {formatFechaCorta(t.fecha)}
                                </span>
                              </div>
                            </div>
                            <span className={styles.txAmount}>
                              <MontoFit
                                completo={`-${formatMonto(Number(t.monto), t.moneda as 'ARS' | 'USD')}`}
                                corto={`-${formatMontoCorto(Number(t.monto), t.moneda as 'ARS' | 'USD')}`}
                              />
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  )
                ) : (
                  loadingHistorial ? (
                    <div className={styles.historyList} aria-hidden="true">
                      {[1, 2, 3].map(i => (
                        <div key={i} className={styles.historySkeletonCard}>
                          <div className={styles.historySkeletonHeader}>
                            <Skeleton variant="text" width="55%" height={14} />
                            <Skeleton variant="text" width="35%" height={14} />
                          </div>
                          <Skeleton variant="rounded" height={6} borderRadius={4} />
                        </div>
                      ))}
                    </div>
                  ) : historial.length === 0 ? (
                    <div className={styles.emptyStateWrap}>
                      <EmptyState
                        variant="compact"
                        icon={History}
                        title="Sin periodos anteriores"
                        description="Aún no hay ciclos cerrados para este presupuesto."
                      />
                    </div>
                  ) : (
                    <div key="history-loaded" className={styles.historyList}>
                      {presupuesto?.sugerencia_limite && (
                        <div className={styles.suggestionBanner}>
                          <AlertCircle size={20} className={styles.suggestionIcon} />
                          <div className={styles.suggestionContent}>
                            <p className={styles.suggestionTitle}>Sugerencia de ajuste</p>
                            <p className={styles.suggestionDesc}>
                              {presupuesto.sugerencia_limite.texto}
                            </p>
                            <Button variant="secondary" onClick={handleSubirLimite} loading={subiendoLimite}>
                              {presupuesto.sugerencia_limite.boton}
                            </Button>
                          </div>
                        </div>
                      )}

                      {historial.map(h => {
                        const isOver = h.porcentaje_usado >= 100
                        const barColor = isOver ? 'var(--error)' : 'var(--success)'
                        return (
                          <div key={h.id} className={styles.historyItem}>
                            <div className={styles.historyHeader}>
                              <span className={styles.historyDates}>
                                {formatFechaCorta(h.fecha_inicio)} – {formatFechaCorta(h.fecha_fin)}
                              </span>
                              <span className={`${styles.historyStatusBadge} ${isOver ? styles.historyStatusSuperado : styles.historyStatusCumplido}`}>
                                {isOver ? 'Superado' : 'Cumplido'}
                              </span>
                            </div>

                            <div className={styles.historyProgress}>
                              <div 
                                className={styles.historyBar} 
                                style={{ 
                                  transform: `translateX(calc(-100% + ${Math.max(0, Math.min(h.porcentaje_usado, 100))}%))`, 
                                  backgroundColor: barColor 
                                }} 
                              />
                            </div>

                            <div className={styles.historyStats}>
                              <span>
                                <strong className={styles.historyUsed}>{formatMonto(h.monto_usado, moneda)}</strong> de {formatMonto(h.monto_limite, moneda)}
                              </span>
                              <span className={styles.historyPercent}>
                                {h.porcentaje_usado.toFixed(0)}%
                              </span>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )
                )}
              </div>
            </div>

            {/* Modal Footer Step 2 */}
            <div className={modalStyles.footer}>
              <ModalFooter
                primary={
                  <Button
                    type="button"
                    variant="secondary"
                    fullWidth
                    leftIcon={<ChevronLeft size={15} strokeWidth={2.2} />}
                    onClick={() => handleGoStep(1)}
                  >
                    Volver al resumen
                  </Button>
                }
              />
            </div>
          </StepTransition>
        )}
      </div>
    </Modal>
  )
}
