import { useEffect, useId, useReducer, useRef, useState, useMemo } from 'react'
import { Pencil, Star, Landmark, ChevronRight, SlidersHorizontal, AlertTriangle } from '@/components/ui/icons'
import type { Billetera, EntidadTasa } from '@/types'
import { getBankById, findBankByNombre, getBankLogoUrl, getInitials } from '@/lib/utils/billeteras.utils'
import type { BankDefinition } from '@/lib/constants/banks'
import styles from './EditBilleteraModal.module.css'
import Modal from '@/components/ui/Modal/Modal'
import { TextoConAyuda, Field, SelectInput, Button, IconButton, ModalFooter, Switch, type SelectOption } from '@/components/ui'
import { AYUDAS } from '@/data/ayudas'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import billeteraService from '@/services/billetera.service'

export interface EditPayload {
  nombre: string
  es_principal: boolean
  es_inversion?: boolean
  tna?: number | null
  bank_id?: string | null
  nivel_tasa?: string | null
}

interface EditBilleteraModalProps {
  isOpen: boolean
  onClose: () => void
  onEditar: (id: string, payload: EditPayload) => Promise<void>
  billetera: Billetera | null
  billeteraPrincipalActual: Billetera | undefined
}

function EditLogo({
  bank,
  customNombre,
  esEfectivo,
}: {
  bank?: BankDefinition
  customNombre?: string
  esEfectivo?: boolean
}) {
  const [hasError, setHasError] = useState(false)
  const url = bank ? getBankLogoUrl(bank.logoPath) : ''
  const id = bank ? bank.id : esEfectivo ? 'efectivo' : 'custom'

  if (url && !hasError) {
    return (
      <div 
        className={styles.bankPreviewLogo} 
        data-bank={id}
      >
        <img 
          src={url} 
          alt={bank?.nombre || customNombre || 'Billetera'} 
          className={styles.bankPreviewLogoImg} 
          onError={() => setHasError(true)}
        />
      </div>
    )
  }

  const init = getInitials(bank ? bank.nombre : (customNombre || 'Mi'))
  return (
    <div 
      className={styles.bankPreviewLogo} 
      data-bank={id}
    >
      <span className={styles.bankPreviewLogoInitials}>{init}</span>
    </div>
  )
}

interface EditState {
  nombre: string
  esPrincipal: boolean
  esInversion: boolean
  tna: string
  tnaTouched: boolean
  bankId: string | null
  nivelTasa: string | null
  nivelTasaTouched: boolean
  opcionesAvanzadasOpen: boolean
  isSubmitting: boolean
  isEditingName: boolean
  fieldErrors: Record<string, string>
}

type EditAction = 
  | { type: 'INITIALIZE'; billetera: Billetera }
  | { [K in keyof EditState]: { type: 'SET_FIELD'; field: K; value: EditState[K] } }[keyof EditState]

function editReducer(state: EditState, action: EditAction): EditState {
  switch (action.type) {
    case 'INITIALIZE': {
      const initialBankId = action.billetera.bank_id || action.billetera.entidad_efectiva || null
      return {
        nombre: action.billetera.nombre,
        esPrincipal: action.billetera.es_principal,
        esInversion: Boolean(action.billetera.es_inversion),
        tna: action.billetera.tna != null ? String(action.billetera.tna) : '',
        tnaTouched: false,
        bankId: initialBankId,
        nivelTasa: action.billetera.nivel_tasa || null,
        nivelTasaTouched: false,
        opcionesAvanzadasOpen: false,
        isSubmitting: false,
        isEditingName: false,
        fieldErrors: {},
      }
    }
    case 'SET_FIELD':
      return { ...state, [action.field]: action.value }
    default:
      return state
  }
}

export default function EditBilleteraModal({
  isOpen,
  onClose,
  onEditar,
  billetera,
  billeteraPrincipalActual,
}: EditBilleteraModalProps) {
  const [state, dispatch] = useReducer(editReducer, {
    nombre: '',
    esPrincipal: false,
    esInversion: false,
    tna: '',
    tnaTouched: false,
    bankId: null,
    nivelTasa: null,
    nivelTasaTouched: false,
    opcionesAvanzadasOpen: false,
    isSubmitting: false,
    isEditingName: false,
    fieldErrors: {},
  })

  const [entidades, setEntidades] = useState<EntidadTasa[]>([])
  const formRef = useRef<HTMLFormElement>(null)
  const uid = useId()
  const principalSwitchId = `${uid}-principal`
  const inversionSwitchId = `${uid}-inversion`

  const {
    nombre,
    esPrincipal,
    esInversion,
    tna,
    tnaTouched,
    bankId,
    nivelTasa,
    nivelTasaTouched,
    opcionesAvanzadasOpen,
    isSubmitting,
    isEditingName,
    fieldErrors,
  } = state

  const nameInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isOpen && billetera) {
      dispatch({ type: 'INITIALIZE', billetera })
    }
  }, [isOpen, billetera])

  useEffect(() => {
    if (isOpen) {
      billeteraService.getEntidades().then(setEntidades).catch(console.error)
    }
  }, [isOpen])

  useEffect(() => {
    if (isEditingName && nameInputRef.current) {
      nameInputRef.current.focus()
      const len = nameInputRef.current.value.length
      nameInputRef.current.setSelectionRange(len, len)
    }
  }, [isEditingName])

  const bank = bankId
    ? getBankById(bankId)
    : !billetera?.es_efectivo && billetera?.nombre
      ? findBankByNombre(billetera.nombre)
      : undefined

  const entidadSeleccionada = useMemo(() => {
    if (!bankId || bankId === 'custom') return null
    return entidades.find((e) => e.id === bankId) || null
  }, [entidades, bankId])

  const tieneNiveles = Boolean(
    entidadSeleccionada &&
    entidadSeleccionada.opciones.length > 0 &&
    (entidadSeleccionada.opciones.length > 1 || entidadSeleccionada.clave_base === null)
  )

  const nivelOpciones = entidadSeleccionada ? entidadSeleccionada.opciones : []
  const opcionSeleccionada = nivelOpciones.find((o) => o.clave === nivelTasa)

  const selectOptions = useMemo<SelectOption[]>(() => {
    if (!entidadSeleccionada) return []
    const opts: SelectOption[] = []
    opts.push({
      value: '',
      label: entidadSeleccionada.clave_base ? 'Tasa base' : 'Ninguna de estas',
    })
    entidadSeleccionada.opciones
      .filter((opt) => opt.clave !== entidadSeleccionada.clave_base)
      .forEach((opt) => {
        const tnaTexto = opt.tna != null ? `${opt.tna}% por año` : 'sin dato'
        opts.push({
          value: opt.clave,
          label: `${opt.etiqueta || opt.clave} · ${tnaTexto}`,
        })
      })
    return opts
  }, [entidadSeleccionada])

  const tasaAutoHoy = useMemo(() => {
    if (!entidadSeleccionada) return null
    if (nivelTasa) {
      const opt = entidadSeleccionada.opciones.find((o) => o.clave === nivelTasa)
      return opt?.tna ?? null
    }
    if (entidadSeleccionada.clave_base) {
      const opt = entidadSeleccionada.opciones.find((o) => o.clave === entidadSeleccionada.clave_base)
      return opt?.tna ?? null
    }
    return null
  }, [entidadSeleccionada, nivelTasa])

  const muestraAdvertencia = esPrincipal && !billetera?.es_principal && billeteraPrincipalActual

  if (!isOpen || !billetera) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return
    dispatch({ type: 'SET_FIELD', field: 'fieldErrors', value: {} })
    const trimmedNombre = nombre.trim() || billetera.nombre
    if (!trimmedNombre) return
    dispatch({ type: 'SET_FIELD', field: 'isSubmitting', value: true })
    try {
      const payload: EditPayload = {
        nombre: trimmedNombre,
        es_principal: esPrincipal,
        es_inversion: esInversion,
      }

      if (!billetera.es_efectivo) {
        const currentNivel = billetera.nivel_tasa || null
        if (nivelTasaTouched && nivelTasa !== currentNivel) {
          payload.nivel_tasa = nivelTasa
        }

        if (tnaTouched) {
          const trimmed = tna.trim()
          if (trimmed !== '') {
            const parsed = parseFloat(trimmed)
            if (!isNaN(parsed) && parsed >= 0) {
              if (parsed !== billetera.tna) {
                payload.tna = parsed
              }
            }
          } else {
            if (billetera.tna != null) {
              payload.tna = null
            }
          }
        }
      }

      await onEditar(billetera.id, payload)
      onClose()
    } catch (err) {
      const porCampo = erroresPorCampo(err)
      if (Object.keys(porCampo).length > 0) {
        dispatch({ type: 'SET_FIELD', field: 'fieldErrors', value: porCampo })
        if (porCampo.tna || porCampo.nivel_tasa) {
          dispatch({ type: 'SET_FIELD', field: 'opcionesAvanzadasOpen', value: true })
        }
        if (porCampo.nombre) {
          dispatch({ type: 'SET_FIELD', field: 'isEditingName', value: true })
        }
        requestAnimationFrame(() => {
          enfocarPrimerError(formRef.current, [
            porCampo.tna ? 'edit-tna-propia' : '',
            porCampo.nivel_tasa ? 'edit-nivel' : '',
            ...Object.keys(porCampo),
          ].filter(Boolean))
        })
        return
      }
      throw err
    } finally {
      dispatch({ type: 'SET_FIELD', field: 'isSubmitting', value: false })
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      showHeader={false}
      noPadding
      autoHeight
      ariaLabel="Editar billetera"
      footer={
        <ModalFooter
          secondary={
            <Button
              type="button"
              variant="secondary"
              fullWidth
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
          }
          primary={
            <Button
              type="submit"
              form="edit-billetera-form"
              variant="primary"
              fullWidth
              loading={isSubmitting}
              disabled={!nombre.trim()}
            >
              Guardar cambios
            </Button>
          }
        />
      }
    >
      <form
        ref={formRef}
        id="edit-billetera-form"
        onSubmit={handleSubmit}
        noValidate
        className={styles.formContainer}
        data-modal-frame
      >
        {/* Cuerpo scrolleable que incluye el header */}
        <div
          className={`${styles.formBody} ${styles.formBodyWithHeader}`}
        >
          {/* Header del form */}
          <div className={styles.formHeader}>
            <div className={styles.bankPreview}>
              <EditLogo
                bank={bank}
                customNombre={billetera.nombre}
                esEfectivo={billetera.es_efectivo}
              />
              <div className={styles.bankPreviewInfo}>
                <div className={styles.bankPreviewNombreRow}>
                  {isEditingName ? (
                    <div className={styles.bankPreviewInputWrapper}>
                      <input
                        ref={nameInputRef}
                        name="nombre"
                        type="text"
                        aria-label="Nombre de la billetera"
                        className={styles.bankPreviewNombreInput}
                        value={nombre}
                        onChange={(e) => dispatch({ type: 'SET_FIELD', field: 'nombre', value: e.target.value })}
                        onBlur={() => {
                          if (!nombre.trim()) {
                            dispatch({ type: 'SET_FIELD', field: 'nombre', value: billetera.nombre })
                          }
                          dispatch({ type: 'SET_FIELD', field: 'isEditingName', value: false })
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            if (!nombre.trim()) {
                              dispatch({ type: 'SET_FIELD', field: 'nombre', value: billetera.nombre })
                            }
                            dispatch({ type: 'SET_FIELD', field: 'isEditingName', value: false })
                          } else if (e.key === 'Escape') {
                            dispatch({ type: 'SET_FIELD', field: 'nombre', value: billetera.nombre })
                            dispatch({ type: 'SET_FIELD', field: 'isEditingName', value: false })
                          }
                        }}
                        placeholder={billetera.nombre}
                        maxLength={40}
                        autoFocus
                      />
                    </div>
                  ) : (
                    <button
                      type="button"
                      className={styles.bankPreviewNombreBtn}
                      onClick={() => dispatch({ type: 'SET_FIELD', field: 'isEditingName', value: true })}
                      title="Editar nombre"
                    >
                      <span className={styles.bankPreviewNombreText}>
                        {nombre.trim() || billetera.nombre}
                      </span>
                      <span className={styles.pencilIconWrapper} aria-hidden="true">
                        <Pencil size={13} strokeWidth={2} />
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            <IconButton
              variant="close"
              size="md"
              onClick={onClose}
              aria-label="Cerrar"
            />
          </div>

          {/* Campos del form agrupados en formFields */}
          <div className={styles.formFields} data-modal-stack>
            <div className={styles.settingsCardsList} data-modal-options>
              {/* Card 1: Marcar como principal */}
              <div
                className={`${styles.settingCard} ${
                  esPrincipal ? styles.settingCardActiveGold : ''
                }`}
              >
                <div
                  className={`${styles.settingIconBox} ${
                    esPrincipal ? styles.iconBoxGold : styles.iconBoxDefault
                  }`}
                >
                  <Star size={18} strokeWidth={2} className={esPrincipal ? styles.starFilled : ''} />
                </div>
                <div className={styles.settingInfo}>
                  <div className={styles.settingLabelRow}>
                    <label htmlFor={principalSwitchId} className={styles.settingLabel}>Marcar como principal</label>
                    {esPrincipal && <span className={styles.badgePillGold}>Principal</span>}
                  </div>
                  <span className={styles.settingSub}>
                    Usar por defecto en transacciones
                  </span>
                </div>
                <Switch
                  id={principalSwitchId}
                  size="sm"
                  checked={esPrincipal}
                  onChange={(checked) => dispatch({ type: 'SET_FIELD', field: 'esPrincipal', value: checked })}
                  aria-label="Marcar como billetera principal"
                />
              </div>

              {/* Card 2: Cuenta de inversión */}
              <div
                className={`${styles.settingCard} ${
                  esInversion ? styles.settingCardActiveGreen : ''
                }`}
              >
                <div
                  className={`${styles.settingIconBox} ${
                    esInversion ? styles.iconBoxGreen : styles.iconBoxDefault
                  }`}
                >
                  <Landmark size={18} strokeWidth={2} />
                </div>
                <div className={styles.settingInfo}>
                  <div className={styles.settingLabelRow}>
                    <label htmlFor={inversionSwitchId} className={styles.settingLabel}>Cuenta de inversión</label>
                    {esInversion && <span className={styles.badgePillGreen}>Inversión</span>}
                  </div>
                  <span className={styles.settingSub}>
                    <TextoConAyuda
                      texto="Para rendimientos o ahorro a largo plazo"
                      ayuda={AYUDAS.cuentaInversion}
                    />
                  </span>
                </div>
                <Switch
                  id={inversionSwitchId}
                  size="sm"
                  checked={esInversion}
                  onChange={(checked) => dispatch({ type: 'SET_FIELD', field: 'esInversion', value: checked })}
                  aria-label="Marcar como cuenta de inversión"
                />
              </div>

              {/* Card 3: Opciones avanzadas — plegable, solo si no es efectivo */}
              {!billetera.es_efectivo && (
                <button
                  type="button"
                  className={`${styles.settingCard} ${styles.settingCardClickable} ${
                    opcionesAvanzadasOpen ? styles.settingCardActiveBlue : ''
                  }`}
                  onClick={() => dispatch({ type: 'SET_FIELD', field: 'opcionesAvanzadasOpen', value: !opcionesAvanzadasOpen })}
                  aria-expanded={opcionesAvanzadasOpen}
                  aria-label="Opciones avanzadas"
                >
                  <div
                    className={`${styles.settingIconBox} ${
                      opcionesAvanzadasOpen ? styles.iconBoxBlue : styles.iconBoxDefault
                    }`}
                  >
                    <SlidersHorizontal size={18} strokeWidth={2} />
                  </div>
                  <div className={styles.settingInfo}>
                    <div className={styles.settingLabelRow}>
                      <span className={styles.settingLabel}>Opciones avanzadas</span>
                    </div>
                    <span className={styles.settingSub}>
                      Tasa de interés y configuración personalizada
                    </span>
                  </div>
                  <div className={`${styles.chevronWrapper} ${opcionesAvanzadasOpen ? styles.chevronOpen : ''}`}>
                    <ChevronRight size={18} strokeWidth={2} />
                  </div>
                </button>
              )}
            </div>

            {/* Contenido desplegable de Opciones avanzadas */}
            {!billetera.es_efectivo && opcionesAvanzadasOpen && (
              <div className={styles.opcionesAvanzadasContent} data-modal-block>
                {/* 1. Selector Nivel de tasa (solo si la entidad tiene niveles) */}
                {tieneNiveles && (
                  <div className={styles.advancedField} data-modal-field>
                    <SelectInput
                      id="edit-nivel"
                      label="Nivel de tasa"
                      value={nivelTasa || ''}
                      onChange={(val) => {
                        dispatch({ type: 'SET_FIELD', field: 'nivelTasa', value: val === '' ? null : val })
                        dispatch({ type: 'SET_FIELD', field: 'nivelTasaTouched', value: true })
                        if (fieldErrors.nivel_tasa) {
                          dispatch({ type: 'SET_FIELD', field: 'fieldErrors', value: { ...fieldErrors, nivel_tasa: '' } })
                        }
                      }}
                      options={selectOptions}
                      placeholder="Seleccionar nivel..."
                      error={fieldErrors.nivel_tasa}
                    />
                    {opcionSeleccionada?.condiciones && (
                      <div className={styles.condicionesCard}>
                        {opcionSeleccionada.condiciones}
                      </div>
                    )}
                  </div>
                )}

                {/* 2. Tasa propia (% por año) usando Field global */}
                <div className={styles.advancedField} data-modal-field>
                  <span className={styles.settingLabel}>
                    <TextoConAyuda
                      texto="Cuánto rinde por año"
                      ayuda={AYUDAS.rendimientoPorAno}
                    />
                  </span>
                  <Field
                    id="edit-tna-propia"
                    name="tna"
                    label="Tasa propia (% por año)"
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    max="1000"
                    placeholder="0.0"
                    value={tna}
                    onChange={(val) => {
                      dispatch({ type: 'SET_FIELD', field: 'tna', value: val })
                      dispatch({ type: 'SET_FIELD', field: 'tnaTouched', value: true })
                      if (fieldErrors.tna) {
                        dispatch({ type: 'SET_FIELD', field: 'fieldErrors', value: { ...fieldErrors, tna: '' } })
                      }
                    }}
                    error={fieldErrors.tna}
                    rightSlot={<span className={styles.tnaSuffix}>%</span>}
                    hint="Si la cargás, reemplaza la tasa automática."
                    className={styles.tnaField}
                  />
                  {tna.trim() !== '' && tasaAutoHoy != null && entidadSeleccionada && (
                    <p className={styles.usarAutomaticaText}>
                      La tasa de hoy de {entidadSeleccionada.nombre} es {tasaAutoHoy}%.
                      <button
                        type="button"
                        className={styles.usarAutomaticaBtn}
                        onClick={() => {
                          dispatch({ type: 'SET_FIELD', field: 'tna', value: '' })
                          dispatch({ type: 'SET_FIELD', field: 'tnaTouched', value: true })
                        }}
                      >
                        Usar la automática
                      </button>
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Advertencia si ya hay una principal */}
            {muestraAdvertencia && (
              <div className={styles.warningBox}>
                <span className={styles.warningIcon} aria-hidden="true">
                  <AlertTriangle size={15} strokeWidth={2} />
                </span>
                <p className={styles.warningText}>
                  Esto va a quitar el estado principal de{' '}
                  <strong>{billeteraPrincipalActual?.nombre}</strong>.
                </p>
              </div>
            )}
          </div>
        </div>
      </form>
    </Modal>
  )
}
