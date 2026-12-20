import { useEffect, useReducer, useState, useCallback, useRef, useId } from 'react'
import { esPunteroFino } from '@/utils/foco'
import {
  ChevronLeft,
  AlertCircle
} from '@/components/ui/icons'
import SegmentedControl from '@/components/ui/SegmentedControl'
import Modal from '@/components/ui/Modal/Modal'
import type { Goal } from '@/types/goals'
import { EstadoMeta } from '@/types/goals'
import goalsService from '@/services/goals.service'
import styles from './GoalModal.module.css'
import MontoInput from '@/components/ui/MontoInput/MontoInput'
import { sileo } from 'sileo'
import { DateInput, ColorPicker, Button, IconButton, ModalFooter, Textarea, StepTransition, type StepTransitionDirection } from '@/components/ui'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import { useAuth } from '@/hooks/useAuth'
import { useBorrador } from '@/hooks/useBorrador'
import { useTheme } from '@/hooks/useTheme'
import { tieneContrasteMetaSuficiente } from '@/styles/contraste'
import modalStyles from '@/components/ui/Modal/Modal.module.css'
import fieldStyles from '@/components/ui/Field/Field.module.css'

interface GoalModalProps {
  open: boolean
  onClose: () => void
  goal?: Goal | null
  sugerencia?: { nombre: string; monto_objetivo: number; moneda: 'ARS' | 'USD' } | null
  onSuccess: () => void
}

interface FormState {
  step: 1 | 2
  slideDirection: 'forward' | 'back'
  nombre: string
  monto_objetivo: number | null
  moneda: 'ARS' | 'USD'
  fecha_limite: string
  color: string
  nota: string
  estado: EstadoMeta
  localError: string | null
  isSubmitting: boolean
}

type FormAction =
  | { type: 'RESET'; goal: Goal | null; defaultMoneda: 'ARS' | 'USD'; sugerencia?: { nombre: string; monto_objetivo: number; moneda: 'ARS' | 'USD' } | null }
  | { type: 'SET_STEP'; step: 1 | 2; direction: 'forward' | 'back' }
  | { type: 'SET_FIELD'; field: keyof FormState; value: FormState[keyof FormState] }

const initialState: FormState = {
  step: 1,
  slideDirection: 'forward',
  nombre: '',
  monto_objetivo: null,
  moneda: 'ARS',
  fecha_limite: '',
  color: '#3B82F6',
  nota: '',
  estado: 'activa',
  localError: null,
  isSubmitting: false,
}

function formReducer(state: FormState, action: FormAction): FormState {
  switch (action.type) {
    case 'RESET':
      if (action.goal) {
        return {
          ...initialState,
          nombre: action.goal.nombre,
          monto_objetivo: action.goal.monto_objetivo,
          moneda: action.goal.moneda as 'ARS' | 'USD',
          fecha_limite: action.goal.fecha_limite ? action.goal.fecha_limite.split('T')[0] : '',
          color: action.goal.color || '#3B82F6',
          nota: action.goal.nota || '',
          estado: action.goal.estado
        }
      }
      if (action.sugerencia) {
        return {
          ...initialState,
          nombre: action.sugerencia.nombre,
          monto_objetivo: action.sugerencia.monto_objetivo,
          moneda: action.sugerencia.moneda,
        }
      }
      return {
        ...initialState,
        moneda: action.defaultMoneda,
      }
    case 'SET_STEP':
      return { ...state, step: action.step, slideDirection: action.direction }
    case 'SET_FIELD':
      return { ...state, [action.field]: action.value }
    default:
      return state
  }
}

export default function GoalModal({
  open, onClose, goal, sugerencia, onSuccess
}: GoalModalProps) {
  const { usuario } = useAuth()
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const isEdit = !!goal
  const [state, dispatch] = useReducer(formReducer, initialState)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const slidesRef = useRef<HTMLDivElement>(null)
  const uid = useId()
  const fechaLimiteId = `${uid}-fecha-limite`
  const colorId = `${uid}-color`
  const estadoLabelId = `${uid}-estado-label`

  const {
    step, slideDirection, nombre, monto_objetivo, moneda, fecha_limite, color, nota, estado, localError, isSubmitting
  } = state
  const stepDirection: StepTransitionDirection = slideDirection === 'back' ? 'backward' : 'forward'

  const setField = useCallback(<K extends keyof FormState>(field: K, value: FormState[K]) => {
    dispatch({ type: 'SET_FIELD', field, value } as FormAction)
    if (localError) dispatch({ type: 'SET_FIELD', field: 'localError', value: null } as FormAction)
  }, [localError])

  useEffect(() => {
    if (open) {
      const defaultMoneda = (usuario?.moneda_principal as 'ARS' | 'USD') || 'ARS'
      const timer = setTimeout(() => {
        setFieldErrors({})
        dispatch({ type: 'RESET', goal: goal || null, defaultMoneda, sugerencia })
      }, 0)
      return () => clearTimeout(timer)
    }
  }, [open, goal, sugerencia, usuario?.moneda_principal])

  const { recuperado, descartar, limpiar } = useBorrador(
    goal ? `meta:${goal.id}` : 'meta:nueva',
    { nombre, monto_objetivo, moneda, fecha_limite, color, nota, estado },
    (b) => {
      if (typeof b.nombre === 'string') setField('nombre', b.nombre)
      if (typeof b.monto_objetivo === 'number') {
        setField('monto_objetivo', b.monto_objetivo)
      }
      if (b.moneda === 'ARS' || b.moneda === 'USD') setField('moneda', b.moneda)
      if (typeof b.fecha_limite === 'string') setField('fecha_limite', b.fecha_limite)
      if (typeof b.color === 'string') setField('color', b.color)
      if (typeof b.nota === 'string') setField('nota', b.nota)
    },
    {
      activo: open,
      alDescartar: () => {
        const defaultMoneda = (usuario?.moneda_principal as 'ARS' | 'USD') || 'ARS'
        dispatch({ type: 'RESET', goal: goal || null, defaultMoneda, sugerencia })
      },
    }
  )

  const handleClose = () => {
    limpiar()
    onClose()
  }

  const goNext = () => {
    const trimmedNombre = nombre.trim()
    if (!trimmedNombre) {
      dispatch({ type: 'SET_FIELD', field: 'localError', value: 'Escribí un nombre para la meta' })
      return
    }
    if (trimmedNombre.length > 100) {
      dispatch({ type: 'SET_FIELD', field: 'localError', value: 'El nombre no puede superar los 100 caracteres' })
      return
    }
    if (!monto_objetivo || monto_objetivo <= 0) {
      dispatch({ type: 'SET_FIELD', field: 'localError', value: 'Ingresá un monto objetivo mayor a 0' })
      return
    }
    if (monto_objetivo > 9999999999999.99) {
      dispatch({ type: 'SET_FIELD', field: 'localError', value: 'El monto objetivo es demasiado alto' })
      return
    }
    dispatch({ type: 'SET_FIELD', field: 'localError', value: null })
    dispatch({ type: 'SET_STEP', step: 2, direction: 'forward' })
  }

  const goBack = () => {
    dispatch({ type: 'SET_STEP', step: 1, direction: 'back' })
  }

  const handleSubmit = async () => {
    if (isSubmitting) return
    setFieldErrors({})
    const trimmedNombre = nombre.trim()
    if (!trimmedNombre) {
      dispatch({ type: 'SET_FIELD', field: 'localError', value: 'Escribí un nombre para la meta' })
      return
    }
    if (trimmedNombre.length > 100) {
      dispatch({ type: 'SET_FIELD', field: 'localError', value: 'El nombre no puede superar los 100 caracteres' })
      return
    }
    if (!monto_objetivo || monto_objetivo <= 0) {
      dispatch({ type: 'SET_FIELD', field: 'localError', value: 'Ingresá un monto objetivo mayor a 0' })
      return
    }
    if (monto_objetivo > 9999999999999.99) {
      dispatch({ type: 'SET_FIELD', field: 'localError', value: 'El monto objetivo es demasiado alto' })
      return
    }
    const hoyStr = new Date().toLocaleDateString('en-CA')
    if (fecha_limite && fecha_limite < hoyStr) {
      dispatch({ type: 'SET_FIELD', field: 'localError', value: 'La fecha límite no puede ser anterior a hoy' })
      return
    }

    dispatch({ type: 'SET_FIELD', field: 'isSubmitting', value: true })
    try {
      const payload: Partial<Goal> = {
        nombre: trimmedNombre,
        monto_objetivo: monto_objetivo,
        moneda,
        fecha_limite: fecha_limite || null,
        color,
        nota: nota.trim() || null,
        estado
      }

      if (isEdit) {
        await goalsService.updateGoal(goal!.id, payload)
        sileo.success({ title: 'Meta actualizada.' })
      } else {
        await goalsService.createGoal(payload)
        sileo.success({ title: 'Meta creada.' })
      }
      limpiar()
      onSuccess()
      onClose()
    } catch (err: unknown) {
      const porCampo = erroresPorCampo(err)
      if (Object.keys(porCampo).length > 0) {
        setFieldErrors(porCampo)
        if (porCampo.nombre || porCampo.monto_objetivo) {
          dispatch({ type: 'SET_STEP', step: 1, direction: 'back' })
        }
        requestAnimationFrame(() => {
          enfocarPrimerError(slidesRef.current, Object.keys(porCampo))
        })
      }
      const msg = getErrorMessage(err, 'No se pudo guardar la meta. Probá de nuevo.')
      dispatch({ type: 'SET_FIELD', field: 'localError', value: msg })
    } finally {
      dispatch({ type: 'SET_FIELD', field: 'isSubmitting', value: false })
    }
  }

  return (
    <Modal
      isOpen={open}
      onClose={handleClose}
      closeOnOverlayClick={!isSubmitting}
      closeOnEscape={!isSubmitting}
      showHeader={false}
      noPadding
      autoHeight
      className={styles.modalGoal}
      ariaLabel="Editar meta"
      stepDots={{ total: 2, current: step - 1 }}
    >
      <div
        ref={slidesRef}
        className={styles.slidesContainer}
      >
        {/* ──── STEP 1: Nombre y Monto Objetivo ──── */}
        {step === 1 && (
          <StepTransition stepKey={1} direction={stepDirection} className={styles.slide} data-modal-frame>
            <form
              className={styles.formContainer}
              noValidate
              onSubmit={(e) => {
                e.preventDefault()
                goNext()
              }}
            >
              <div className={styles.formHeader}>
                <div className={styles.headerLeft}>
                  <h2 className={styles.headerTitle}>{isEdit ? 'Editar meta' : 'Nueva meta'}</h2>
                </div>
                <div className={styles.headerRightActions}>
                  <IconButton variant="close" size="md" onClick={onClose} title="Cerrar" aria-label="Cerrar" />
                </div>
              </div>

              <div className={`${styles.formBody} ${styles.formBodyStep1}`} data-modal-stack>
                {recuperado && (
                  <div className={modalStyles.borradorBanner} role="status">
                    <span className={modalStyles.borradorText}>
                      Se recuperó lo que estabas cargando.
                    </span>
                    <button
                      type="button"
                      className={modalStyles.borradorBtn}
                      onClick={descartar}
                    >
                      Descartar
                    </button>
                  </div>
                )}
                {localError && (
                  <div className={styles.localErrorAlert}>
                    <AlertCircle size={16} />
                    <span>{localError}</span>
                  </div>
                )}

                {/* Bloque 1: Nombre de la meta */}
                <div data-modal-block>
                  <div className={styles.formField} data-modal-field>
                    <label htmlFor="goal-nombre" className={styles.fieldLabel}>
                      Nombre de la meta
                    </label>
                    <input
                      id="goal-nombre"
                      name="nombre"
                      type="text"
                      enterKeyHint="next"
                      autoCapitalize="sentences"
                      className={styles.fieldInput}
                      value={nombre}
                      onChange={e => {
                        setField('nombre', e.target.value)
                        if (fieldErrors.nombre) setFieldErrors((prev) => ({ ...prev, nombre: '' }))
                      }}
                      placeholder="Ej: Nueva Notebook, Fondo de Emergencia..."
                      maxLength={100}
                      autoFocus={esPunteroFino()}
                      aria-invalid={fieldErrors.nombre ? true : undefined}
                      aria-describedby={fieldErrors.nombre ? 'goal-nombre-error' : undefined}
                    />
                    {fieldErrors.nombre && (
                      <p id="goal-nombre-error" role="alert" className={fieldStyles.error}>
                        <AlertCircle size={14} aria-hidden="true" className={fieldStyles.errorIcon} />
                        <span>{fieldErrors.nombre}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Bloque 2: Monto objetivo */}
                <div data-modal-block>
                  <div className={styles.formField} data-modal-field>
                    <MontoInput
                      name="monto_objetivo"
                      value={monto_objetivo}
                      onChange={v => {
                        setField('monto_objetivo', v)
                        if (fieldErrors.monto_objetivo) setFieldErrors((prev) => ({ ...prev, monto_objetivo: '' }))
                      }}
                      moneda={moneda}
                      onMonedaChange={m => setField('moneda', m)}
                      disabled={isEdit && (goal?.movimientos?.length ?? 0) > 0}
                      allowDecimals={true}
                      max={9999999999999.99}
                      label="¿Cuánto necesitás?"
                      error={fieldErrors.monto_objetivo}
                    />
                    {isEdit && (goal?.movimientos?.length ?? 0) > 0 && (
                      <p className={`${styles.fieldHint} ${styles.warning}`}>
                        No podés cambiar la moneda porque ya hay movimientos registrados.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className={modalStyles.footer}>
                <ModalFooter
                  secondary={
                    <Button type="button" variant="secondary" fullWidth onClick={onClose}>
                      Cancelar
                    </Button>
                  }
                  primary={
                    <Button type="submit" variant="primary" fullWidth>
                      Continuar
                    </Button>
                  }
                />
              </div>
            </form>
          </StepTransition>
        )}

        {/* ──── STEP 2: Detalles Finales ──── */}
        {step === 2 && (
          <StepTransition stepKey={2} direction={stepDirection} className={styles.slide} data-modal-frame>
            <form
              className={styles.formContainer}
              noValidate
              onSubmit={(e) => {
                e.preventDefault()
                handleSubmit()
              }}
            >
              <div className={styles.formHeader}>
                <div className={styles.headerLeft}>
                  <IconButton variant="subtle" size="md" onClick={goBack} disabled={isSubmitting} title="Atrás" aria-label="Atrás">
                    <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" />
                  </IconButton>
                  <h2 className={styles.headerTitle}>Detalles finales</h2>
                </div>
                <div className={styles.headerRightActions}>
                  <IconButton variant="close" size="md" onClick={handleClose} disabled={isSubmitting} title="Cerrar" aria-label="Cerrar" />
                </div>
              </div>

              <div className={`${styles.formBody} ${styles.formBodyStep2}`} data-modal-stack>
                {localError && (
                  <div className={styles.localErrorAlert}>
                    <AlertCircle size={16} />
                    <span>{localError}</span>
                  </div>
                )}

                {/* Bloque 1: Datos principales (Fecha límite y color) */}
                <div data-modal-block>
                  <div className={styles.row}>
                    <div className={styles.formField} data-modal-field>
                      <label htmlFor={fechaLimiteId} className={styles.fieldLabel}>Fecha límite</label>
                      <DateInput
                        id={fechaLimiteId}
                        name="fecha_limite"
                        value={fecha_limite}
                        onChange={val => {
                          setField('fecha_limite', val)
                          if (fieldErrors.fecha_limite) setFieldErrors((prev) => ({ ...prev, fecha_limite: '' }))
                        }}
                        error={fieldErrors.fecha_limite}
                      />
                    </div>
                    <div className={styles.formField} data-modal-field>
                      <label htmlFor={colorId} className={styles.fieldLabel}>Color distintivo</label>
                      <ColorPicker
                        id={colorId}
                        value={color}
                        onChange={val => setField('color', val)}
                      />
                      {!tieneContrasteMetaSuficiente(color, isDark) && (
                        <p className={styles.fieldHint}>
                          Ese color se ve poco en este tema; vamos a usar un tono legible al mostrar la meta.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bloque 2: Notas o motivación */}
                <div data-modal-block>
                  <div className={styles.formField} data-modal-field>
                    <Textarea
                      id="goal-nota"
                      name="nota"
                      label="Notas o motivación"
                      value={nota}
                      onChange={e => {
                        setField('nota', e.target.value)
                        if (fieldErrors.nota) setFieldErrors((prev) => ({ ...prev, nota: '' }))
                      }}
                      placeholder="¿Por qué es importante esta meta? ¿Algún detalle extra?"
                      maxLength={1000}
                      rows={2}
                      error={fieldErrors.nota}
                    />
                  </div>
                </div>

                {/* Bloque 3: Estado de la meta */}
                {isEdit && (
                  <div data-modal-block>
                    <div className={styles.formField} data-modal-field role="group" aria-labelledby={estadoLabelId}>
                      <span id={estadoLabelId} className={styles.fieldLabel}>Estado de la meta</span>
                      <SegmentedControl<EstadoMeta>
                        options={[
                          { value: EstadoMeta.ACTIVA, label: 'Activa', disabled: estado === EstadoMeta.COMPLETADA },
                          { value: EstadoMeta.PAUSADA, label: 'Pausada', disabled: estado === EstadoMeta.COMPLETADA },
                        ]}
                        value={estado}
                        onChange={s => setField('estado', s)}
                        fullWidth
                        size="lg"
                        ariaLabel="Estado de la meta"
                      />
                      {estado === EstadoMeta.COMPLETADA && (
                        <p className={styles.fieldHint}>Esta meta ya fue completada y no puede pausarse.</p>
                      )}
                      <p className={styles.fieldHint}>
                        El estado "Completada" se asigna automáticamente cuando alcances tu objetivo.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className={modalStyles.footer}>
                <ModalFooter
                  secondary={
                    <Button
                      type="button"
                      variant="secondary"
                      fullWidth
                      onClick={goBack}
                      disabled={isSubmitting}
                    >
                      Atrás
                    </Button>
                  }
                  primary={
                    <Button
                      type="submit"
                      variant="primary"
                      fullWidth
                      loading={isSubmitting}
                    >
                      {isEdit ? 'Guardar cambios' : 'Crear meta'}
                    </Button>
                  }
                />
              </div>
            </form>
          </StepTransition>
        )}
      </div>
    </Modal>
  )
}
