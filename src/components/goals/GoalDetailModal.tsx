import { useState, useEffect } from 'react'
import { 
  Calendar, 
  Plus, 
  Minus,
  Trash2, 
  Target,
  Trophy,
  Pencil,
  Pause,
  Play,
  CheckCircle2,
  FileText,
  Activity,
  ChevronDown,
  ChevronUp
} from '@/components/ui/icons'
import Modal from '@/components/ui/Modal/Modal'
import { Button, IconButton, ModalFooter, MontoFit } from '@/components/ui'
import goalsService from '@/services/goals.service'
import type { Goal, GoalMovement } from '@/types/goals'
import { EstadoMeta } from '@/types/goals'
import type { Billetera } from '@/types'
import { formatMonto, formatMontoCorto, formatFecha, formatFechaCorta } from '@/utils/format'
import { sileo } from 'sileo'
import { useModal } from '@/hooks/useModal'
import { useTheme } from '@/hooks/useTheme'
import { colorMetaSeguro } from '@/styles/contraste'
import { getErrorMessage } from '@/utils/errorMessages'
import styles from './GoalDetailModal.module.css'
import { nombreCuenta } from '@/lib/utils/cuentas.utils'
import { ahorradoDeMeta, cuentasDeMeta, textoMetaConPlata } from '@/lib/utils/metas.utils'
import MetaCuentasBloque from './MetaCuentasBloque'
import MovimientosDeCuentas from './MovimientosDeCuentas'

interface GoalDetailModalProps {
  open: boolean
  onClose: () => void
  goal: Goal | null
  billeteras: Billetera[]
  onSuccess?: () => void
}

export default function GoalDetailModal({
  open,
  onClose,
  goal: initialGoal,
  billeteras,
  onSuccess
}: GoalDetailModalProps) {
  const { open: openModal, confirm } = useModal()
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const [freshGoal, setFreshGoal] = useState<Goal | null>(null)
  const [showAllMovements, setShowAllMovements] = useState(false)
  const [togglingStatus, setTogglingStatus] = useState(false)

  const goalId = initialGoal?.id

  const refreshGoal = async () => {
    if (!goalId) return
    try {
      const data = await goalsService.getGoal(goalId)
      setFreshGoal(data)
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    if (!open || !goalId) return
    const controller = new AbortController()

    const load = async () => {
      try {
        const data = await goalsService.getGoal(goalId, controller.signal)
        if (!controller.signal.aborted) {
          setFreshGoal(data)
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
  }, [open, goalId])

  const goal = freshGoal || initialGoal

  const objetivo = Number(goal?.monto_objetivo || 1)
  const actual = goal ? ahorradoDeMeta(goal) : 0
  const porcentaje = objetivo > 0 ? (actual / objetivo) * 100 : 0
  const restante = Number(goal?.restante ?? 0)
  const excedente = Number(goal?.excedente ?? 0)
  const isCompleted = porcentaje >= 100 || goal?.estado === EstadoMeta.COMPLETADA
  const isPaused = goal?.estado === EstadoMeta.PAUSADA
  const goalColor = colorMetaSeguro(goal?.color, isDark)
  const esHexSeguro = goalColor.startsWith('#')

  // Sort movements newest first
  const sortedMovements = goal?.movimientos && goal.movimientos.length > 0
    ? [...goal.movimientos].sort((a, b) => {
        const dateA = new Date(a.fecha || a.fecha_creacion).getTime()
        const dateB = new Date(b.fecha || b.fecha_creacion).getTime()
        return dateB - dateA
      })
    : []

  const visibleMovements = showAllMovements ? sortedMovements : sortedMovements.slice(0, 5)
  const remainingMovementsCount = Math.max(0, sortedMovements.length - 5)

  // ── Actions ───────────────────────────────────────────────────────────────
  const handleContribute = () => {
    if (!goal) return
    onClose()
    openModal('goalContribution', {
      data: {
        goal,
        billeteras,
        onSuccess: async () => {
          onSuccess?.()
        }
      }
    })
  }

  const handleEdit = () => {
    if (!goal) return
    onClose()
    openModal('goal', {
      data: {
        goal,
        onSuccess: async () => {
          onSuccess?.()
        }
      }
    })
  }

  const handleToggleStatus = async () => {
    if (!goal || togglingStatus) return
    const nuevoEstado = goal.estado === EstadoMeta.ACTIVA ? EstadoMeta.PAUSADA : EstadoMeta.ACTIVA
    setTogglingStatus(true)
    try {
      await goalsService.updateGoal(goal.id, { estado: nuevoEstado })
            sileo.success({
        title:
          nuevoEstado === EstadoMeta.PAUSADA
            ? 'Meta pausada.'
            : 'Meta reanudada.',
      })
      void refreshGoal()
      onSuccess?.()
    } catch (err: unknown) {
            sileo.error({
        title: getErrorMessage(err, 'No se pudo cambiar el estado de la meta. Probá de nuevo.'),
      })
    } finally {
      setTogglingStatus(false)
    }
  }

  const handleDeleteMovement = (movementId: string) => {
    if (!goal) return

    confirm({
      title: '¿Eliminás este movimiento?',
      description: 'El saldo de la billetera y el acumulado de la meta se van a ajustar automáticamente.',
      variant: 'danger',
      confirmLabel: 'Eliminar',
      cancelLabel: 'Cancelar',
      onConfirm: async () => {
        try {
          await goalsService.deleteMovement(goal.id, movementId)
          sileo.success({ title: 'Movimiento eliminado.' })
          void refreshGoal()
          onSuccess?.()
        } catch (err: unknown) {
                    sileo.error({
            title: getErrorMessage(err, 'No se pudo eliminar el movimiento. Probá de nuevo.'),
          })
        }
      }
    })
  }

  const handleDeleteGoal = () => {
    if (!goal) return
    
    const conPlata = textoMetaConPlata(goal)
    if (conPlata) {
      confirm({
        title: 'Meta con fondos acumulados',
        description: conPlata,
        variant: 'warning',
        confirmLabel: 'Retirar fondos',
        cancelLabel: 'Cerrar',
        onConfirm: () => {
          handleContribute()
        }
      })
      return
    }

    confirm({
      title: `¿Eliminar "${goal.nombre}"?`,
      description: 'Se va a borrar la meta junto con su historial de aportes y retiros. Los movimientos de tus billeteras no cambian.',
      variant: 'danger',
      confirmLabel: 'Eliminar meta',
      cancelLabel: 'Cancelar',
      onConfirm: async () => {
        try {
          await goalsService.deleteGoal(goal.id)
          sileo.success({ title: 'Meta eliminada.' })
          onClose()
          onSuccess?.()
        } catch (err: unknown) {
                    sileo.error({
            title: getErrorMessage(err, 'No se pudo eliminar la meta. Probá de nuevo.'),
          })
        }
      }
    })
  }

  if (!goal) return null

  const cuentas = cuentasDeMeta(goal)
  const conCuentas = cuentas.length > 0
  // Con cuentas, la lista de aportes y retiros solo aparece si hubo alguno
  const verAportes = !conCuentas || sortedMovements.length > 0

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      closeOnOverlayClick={!togglingStatus}
      closeOnEscape={!togglingStatus}
      showHeader={false}
      noPadding
      autoHeight
      ariaLabel={`Detalle de ${goal.nombre}`}
      className={styles.modalDialog}
      footer={
        <ModalFooter
          secondary={
            <Button
              type="button"
              variant="secondary"
              fullWidth
              leftIcon={<Pencil size={14} />}
              onClick={handleEdit}
            >
              Editar
            </Button>
          }
          primary={
            <Button
              type="button"
              variant="primary"
              fullWidth
              leftIcon={
                isCompleted ? <Trophy size={15} /> : <Plus size={15} strokeWidth={2.5} />
              }
              onClick={handleContribute}
            >
              {isCompleted ? 'Poner o sacar plata' : 'Aportar dinero'}
            </Button>
          }
        />
      }
    >
      <div 
        className={styles.modalContainer}
        data-modal-frame
      >
        {/* Header integrado */}
        <div className={styles.formHeader}>
          <div className={styles.headerLeft}>
            <h2 className={styles.headerTitle}>Detalle de meta</h2>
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

        {/* ── Modal Body (Scrollable Content) ─────────────────────────── */}
        <div className={styles.body} data-modal-stack>
          {/* Tarjeta de Identidad de la Meta */}
          <div className={styles.identityCard}>
            <div 
              className={styles.goalAvatar}
              style={{
                backgroundColor: isCompleted 
                  ? 'rgba(var(--success-rgb), 0.12)' 
                  : (esHexSeguro ? `color-mix(in srgb, ${goalColor} 12%, transparent)` : 'var(--primary-subtle)'),
                color: isCompleted ? 'var(--success)' : goalColor,
                borderColor: isCompleted 
                  ? 'rgba(var(--success-rgb), 0.25)' 
                  : (esHexSeguro ? `color-mix(in srgb, ${goalColor} 25%, transparent)` : 'var(--primary-border)')
              }}
            >
              {isCompleted ? (
                <Trophy size={20} strokeWidth={2.2} />
              ) : (
                <Target size={20} strokeWidth={2.2} />
              )}
            </div>

            <div className={styles.identityInfo}>
              <div className={styles.titleRow}>
                <h3 className={styles.goalName} title={goal.nombre}>
                  {goal.nombre}
                </h3>
              </div>

              <div className={styles.metaRow}>
                <span className={styles.currencyPill}>
                  {goal.moneda === 'USD' ? 'Dólares' : 'Pesos'}
                </span>

                {isPaused && (
                  <span className={styles.statusPillPaused}>
                    <Pause size={10} strokeWidth={2.5} />
                    Pausada
                  </span>
                )}

                {isCompleted && (
                  <span className={styles.statusPillCompleted}>
                    <CheckCircle2 size={11} strokeWidth={2.5} />
                    Completada
                  </span>
                )}

                <span className={styles.dateMeta}>
                  <Calendar size={12} className={styles.dateIcon} />
                  <span>
                    {goal.fecha_limite ? `Vence ${formatFechaCorta(goal.fecha_limite)}` : 'Sin límite'}
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* Hero de Progreso */}
          <div className={styles.heroCard}>
            <div className={styles.heroAmounts}>
              <div className={styles.amountBlock}>
                <span className={styles.amountLabel}>Ahorrado</span>
                <div className={styles.currentAmount}>
                  <MontoFit
                    completo={formatMonto(actual, goal.moneda as 'ARS' | 'USD')}
                    corto={formatMontoCorto(actual, goal.moneda as 'ARS' | 'USD')}
                  />
                </div>
              </div>

              <div className={`${styles.amountBlock} ${styles.targetBlock}`}>
                <span className={styles.amountLabel}>Objetivo</span>
                <div className={styles.targetAmount}>
                  <MontoFit
                    completo={formatMonto(objetivo, goal.moneda as 'ARS' | 'USD')}
                    corto={formatMontoCorto(objetivo, goal.moneda as 'ARS' | 'USD')}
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
                  backgroundColor: isCompleted ? 'var(--success)' : goalColor
                }}
              />
            </div>

            {/* Resumen inferior del Hero */}
            <div className={styles.heroFooter}>
              <div className={styles.percentDisplay}>
                <span className={styles.percentNumber}>{porcentaje.toFixed(1)}%</span>
                <span className={styles.percentText}>completado</span>
              </div>

              <div className={styles.deltaDisplay}>
                {isCompleted ? (
                  <span className={styles.successNote}>
                    <CheckCircle2 size={12} strokeWidth={2.5} />
                    ¡Objetivo alcanzado!
                  </span>
                ) : actual > objetivo ? (
                  <span className={styles.excessNote}>
                    Excedente: +{formatMonto(excedente, goal.moneda as 'ARS' | 'USD')}
                  </span>
                ) : (
                  <span className={styles.remainingNote}>
                    Faltan <strong className={styles.remainingStrong}>{formatMonto(restante, goal.moneda as 'ARS' | 'USD')}</strong>
                  </span>
                )}
              </div>
            </div>

            {/* Nota de la meta */}
            {goal.nota && (
              <div className={styles.noteBox}>
                <FileText size={13} className={styles.noteIcon} />
                <p className={styles.noteText}>{goal.nota}</p>
              </div>
            )}
          </div>

          <MetaCuentasBloque
            goal={goal}
            onCambiar={actualizada => {
              setFreshGoal(actualizada)
              onSuccess?.()
            }}
          />

          {conCuentas && <MovimientosDeCuentas cuentas={cuentas} />}

          {/* Historial de Movimientos */}
          {verAportes && (
          <div className={styles.movementsSection}>
            <div className={styles.sectionHeader}>
              <div className={styles.titleWithBadge}>
                <h3 className={styles.sectionTitle}>
                  {conCuentas ? 'Aportes y retiros' : 'Movimientos'}
                </h3>
                <span className={styles.countBadge}>{sortedMovements.length}</span>
              </div>
            </div>

            {sortedMovements.length > 0 ? (
              <>
                <div className={styles.movementsList}>
                  {visibleMovements.map((m: GoalMovement) => {
                    const isAporte = m.tipo === 'aporte'
                    return (
                      <div key={m.id} className={styles.movementItem}>
                        <div className={`${styles.movIconWrap} ${isAporte ? styles.movIconAporte : styles.movIconRetiro}`}>
                          {isAporte ? <Plus size={13} strokeWidth={2.5} /> : <Minus size={13} strokeWidth={2.5} />}
                        </div>

                        <div className={styles.movDetails}>
                          <span
                            className={styles.movTitle}
                            title={isAporte ? 'Aporte a la meta' : 'Retiro de fondos'}
                          >
                            {isAporte ? 'Aporte a la meta' : 'Retiro de fondos'}
                          </span>
                          <span
                            className={styles.movMeta}
                            title={`${m.billetera ? `${nombreCuenta(m.billetera)} · ` : ''}${
                              formatFecha(m.fecha || m.fecha_creacion)
                            }`}
                          >
                            {m.billetera ? `${nombreCuenta(m.billetera)} · ` : ''}
                            {formatFechaCorta(m.fecha || m.fecha_creacion)}
                          </span>
                        </div>

                        <div className={styles.movAmountGroup}>
                          <span className={`${styles.movAmount} ${isAporte ? styles.amountPositive : styles.amountNegative}`}>
                            <MontoFit
                              completo={`${isAporte ? '+' : '-'}${formatMonto(m.monto, (m.moneda_movimiento || goal.moneda) as 'ARS' | 'USD')}`}
                              corto={`${isAporte ? '+' : '-'}${formatMontoCorto(m.monto, (m.moneda_movimiento || goal.moneda) as 'ARS' | 'USD')}`}
                            />
                          </span>
                          <IconButton
                            variant="danger-ghost"
                            size="sm"
                            onClick={() => handleDeleteMovement(m.id)}
                            title="Eliminar movimiento"
                            aria-label="Eliminar movimiento"
                          >
                            <Trash2 size={13} aria-hidden="true" />
                          </IconButton>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {sortedMovements.length > 5 && (
                  <Button
                    variant="secondary"
                    size="sm"
                    fullWidth
                    leftIcon={showAllMovements ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    onClick={() => setShowAllMovements(prev => !prev)}
                  >
                    {showAllMovements
                      ? 'Mostrar menos'
                      : `Mostrar ${remainingMovementsCount} ${remainingMovementsCount === 1 ? 'movimiento más' : 'movimientos más'}`}
                  </Button>
                )}
              </>
            ) : (
              <div className={styles.emptyMovementsState}>
                <div className={styles.emptyIconCircle}>
                  <Activity size={18} />
                </div>
                <p className={styles.emptyMovTitle}>No hay movimientos registrados</p>
                <p className={styles.emptyMovSubtitle}>
                  Comenzá aportando saldo desde una de tus billeteras.
                </p>
              </div>
            )}
          </div>
          )}

          <div className={styles.bodyActionsBlock} data-modal-options>
            {!isCompleted && (
              <button
                type="button"
                className={styles.bodyActionBtn}
                onClick={handleToggleStatus}
                disabled={togglingStatus}
                aria-busy={togglingStatus}
              >
                {isPaused ? <Play size={15} /> : <Pause size={15} />}
                <span>{isPaused ? 'Reanudar meta' : 'Pausar meta'}</span>
              </button>
            )}

            <button
              type="button"
              className={`${styles.bodyActionBtn} ${styles.bodyDeleteBtn}`}
              onClick={handleDeleteGoal}
              data-modal-delete
            >
              <Trash2 size={15} />
              <span>Eliminar meta</span>
            </button>
          </div>

        </div>
      </div>
    </Modal>
  )
}
