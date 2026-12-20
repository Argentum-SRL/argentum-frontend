import { useEffect, useId, useReducer, useRef, useState, useMemo } from 'react'
import {
  Pencil,
  Star,
  Wallet,
  ChevronRight,
  SlidersHorizontal,
  AlertTriangle,
} from '@/components/ui/icons'
import type { Billetera, EntidadTasa } from '@/types'
import { getBankById, findBankByNombre, getBankLogoUrl, getInitials } from '@/lib/utils/billeteras.utils'
import { getBankAccentColors, type BankDefinition } from '@/lib/constants/banks'
import styles from './EditBilleteraModal.module.css'
import Modal from '@/components/ui/Modal/Modal'
import { TextoConAyuda, Field, SelectInput, Button, IconButton, ModalFooter, Switch, Collapsible, type SelectOption } from '@/components/ui'
import { AYUDAS } from '@/data/ayudas'
import billeteraService, { type DatosDeCuenta } from '@/services/billetera.service'
import { todayLocal } from '@/components/transacciones/pasosTransaccion'
import {
  esPlazoFijo,
  hermanasDe,
  nombreCuenta,
  nombreRepetido,
  TEXTO_NOMBRE_REPETIDO,
} from '@/lib/utils/cuentas.utils'
import {
  camposDe,
  camposNuevos,
  datosEditados,
  erroresDeCuenta,
  type CamposCuenta,
  type ErroresCuenta,
} from '@/lib/utils/formCuenta.utils'
import CamposDeCuenta from './CamposDeCuenta'

export interface EditPayload extends DatosDeCuenta {
  nombre: string
  es_principal: boolean
  tna?: number | null
  bank_id?: string | null
  nivel_tasa?: string | null
  /** Cuenta que se usa si se nombra solo la billetera: se guarda aparte. */
  principal_en?: string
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
  const accent = getBankAccentColors(id)
  const accentStyle = {
    '--bank-color-light': accent.light,
    '--bank-color-dark': accent.dark,
  } as React.CSSProperties

  if (url && !hasError) {
    return (
      <div
        className={styles.bankPreviewLogo}
        style={accentStyle}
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
      style={accentStyle}
    >
      <span className={styles.bankPreviewLogoInitials}>{init}</span>
    </div>
  )
}

interface EditState {
  nombre: string
  esPrincipal: boolean
  cuenta: CamposCuenta
  porDefecto: boolean
  tna: string
  tnaTouched: boolean
  bankId: string | null
  nivelTasa: string | null
  nivelTasaTouched: boolean
  opcionesAvanzadasOpen: boolean
  isSubmitting: boolean
  isEditingName: boolean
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
        cuenta: camposDe(action.billetera),
        porDefecto: Boolean(action.billetera.principal_de_moneda),
        tna: action.billetera.tna != null ? String(action.billetera.tna) : '',
        tnaTouched: false,
        bankId: initialBankId,
        nivelTasa: action.billetera.nivel_tasa || null,
        nivelTasaTouched: false,
        opcionesAvanzadasOpen: false,
        isSubmitting: false,
        isEditingName: false,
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
    cuenta: camposNuevos(''),
    porDefecto: false,
    tna: '',
    tnaTouched: false,
    bankId: null,
    nivelTasa: null,
    nivelTasaTouched: false,
    opcionesAvanzadasOpen: false,
    isSubmitting: false,
    isEditingName: false,
  })

  const [entidades, setEntidades] = useState<EntidadTasa[]>([])
  const [errores, setErrores] = useState<ErroresCuenta>({})
  const [cuentasHermanas, setCuentasHermanas] = useState<Billetera[]>([])
  // VD: todas las cuentas de la misma billetera, para avisar al toque si el nombre ya está usado
  const [cuentasDeLaBilletera, setCuentasDeLaBilletera] = useState<Billetera[]>([])
  const [hoy] = useState(todayLocal)

  const {
    nombre,
    esPrincipal,
    cuenta,
    porDefecto,
    tna,
    tnaTouched,
    bankId,
    nivelTasa,
    nivelTasaTouched,
    opcionesAvanzadasOpen,
    isSubmitting,
    isEditingName,
  } = state

  const nameInputRef = useRef<HTMLInputElement>(null)
  const uid = useId()
  const principalSwitchId = `${uid}-principal`
  const porDefectoSwitchId = `${uid}-por-defecto`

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

  // Otras cuentas de la misma billetera, para ofrecer "la que se usa si no decís cuál".
  useEffect(() => {
    if (!isOpen || !billetera) return
    billeteraService
      .list()
      .then((todas) => {
        setCuentasHermanas(hermanasDe(billetera, todas))
        setCuentasDeLaBilletera(
          billetera.contenedor_id
            ? todas.filter((b) => b.contenedor_id === billetera.contenedor_id)
            : []
        )
      })
      .catch(() => {
        setCuentasHermanas([])
        setCuentasDeLaBilletera([])
      })
  }, [isOpen, billetera])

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

  const esDiaADia = cuenta.tipo === 'dia_a_dia'
  const muestraPorDefecto = esDiaADia && cuentasHermanas.length > 0
  const nombreTomado =
    billetera != null &&
    nombreRepetido(nombre.trim() || billetera.nombre, cuentasDeLaBilletera, billetera.id)
  const muestraAdvertencia = esPrincipal && !billetera?.es_principal && billeteraPrincipalActual

  if (!isOpen || !billetera) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedNombre = nombre.trim() || billetera.nombre
    if (isSubmitting) return
    if (!trimmedNombre || nombreTomado) return
    // El monto de un plazo fijo ya cargado no se toca; la tasa sí. Si sus fechas no cambian,
    // el plazo de 30 días a 10 años no se controla (VD).
    const faltan = erroresDeCuenta(cuenta, hoy, {
      pfInicio: billetera.pf_fecha_constitucion ?? '',
      pfVence: billetera.pf_fecha_vencimiento ?? '',
    })
    setErrores(faltan)
    if (Object.keys(faltan).length > 0) return
    dispatch({ type: 'SET_FIELD', field: 'isSubmitting', value: true })
    try {
      const payload: EditPayload = {
        nombre: trimmedNombre,
        es_principal: esDiaADia && esPrincipal,
        ...(billetera.es_efectivo ? {} : datosEditados(billetera, cuenta)),
      }
      if (muestraPorDefecto && porDefecto && !billetera.principal_de_moneda) {
        payload.principal_en = billetera.contenedor_id ?? undefined
      }

      if (!billetera.es_efectivo && !cuenta.plazoFijo) {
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
    } finally {
      dispatch({ type: 'SET_FIELD', field: 'isSubmitting', value: false })
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      closeOnOverlayClick={!isSubmitting}
      closeOnEscape={!isSubmitting}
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
              disabled={!nombre.trim() || nombreTomado}
            >
              Guardar cambios
            </Button>
          }
        />
      }
    >
      <form
        id="edit-billetera-form"
        onSubmit={handleSubmit}
        noValidate
        className={styles.formContainer}
        data-modal-frame
      >
        {/* Cuerpo scrolleable que incluye el header */}
        <div className={styles.formBody}>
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
                {nombreTomado && (
                  <span className={styles.nombreError} role="alert">
                    {TEXTO_NOMBRE_REPETIDO}
                  </span>
                )}
              </div>
            </div>

            <IconButton
              variant="close"
              size="md"
              onClick={onClose}
              disabled={isSubmitting}
              aria-label="Cerrar"
            />
          </div>

          {/* Campos del form agrupados en formFields */}
          <div className={styles.formFields} data-modal-stack>
            {muestraPorDefecto && (
              <p className={styles.settingSub}>
                <TextoConAyuda
                  texto="Esta billetera tiene varias cuentas"
                  ayuda={AYUDAS.cuentaSiSoloNombras}
                />
              </p>
            )}

            {/* Tipo de cuenta: el efectivo es siempre del día a día */}
            {!billetera.es_efectivo && (
              <CamposDeCuenta
                campos={cuenta}
                onCambiar={(cambio) => {
                  dispatch({ type: 'SET_FIELD', field: 'cuenta', value: { ...cuenta, ...cambio } })
                  setErrores({})
                }}
                moneda={billetera.moneda}
                errores={errores}
                hoy={hoy}
                permitePlazoFijo={esPlazoFijo(billetera)}
                montoFijo
              />
            )}
            {cuenta.tipo === 'inversion' && (
              <p className={styles.settingSub}>
                <TextoConAyuda
                  texto="No suma a tu saldo ni sirve para pagar"
                  ayuda={AYUDAS.cuentaInversion}
                />
              </p>
            )}

            <div className={styles.settingsCardsList} data-modal-options>
              {/* Card 1: Marcar como principal (solo cuentas del día a día) */}
              {esDiaADia && (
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
              )}

              {/* Card 2: cuenta que se usa si se nombra solo la billetera */}
              {muestraPorDefecto && (
                <div
                  className={`${styles.settingCard} ${
                    porDefecto ? styles.settingCardActiveGreen : ''
                  }`}
                >
                  <div
                    className={`${styles.settingIconBox} ${
                      porDefecto ? styles.iconBoxGreen : styles.iconBoxDefault
                    }`}
                  >
                    <Wallet size={18} strokeWidth={2} />
                  </div>
                  <div className={styles.settingInfo}>
                    <label htmlFor={porDefectoSwitchId} className={styles.settingLabel}>Usar si no decís la cuenta</label>
                    <span className={styles.settingSub}>
                      {porDefecto ? 'Es esta.' : 'Hoy es otra cuenta de la billetera.'}
                    </span>
                  </div>
                  <Switch
                    id={porDefectoSwitchId}
                    size="sm"
                    checked={porDefecto}
                    onChange={(checked) => {
                      // Solo se puede elegir esta; para dejar de usarla se elige otra cuenta
                      if (checked) dispatch({ type: 'SET_FIELD', field: 'porDefecto', value: true })
                    }}
                    aria-label="Usar esta cuenta si nombrás solo la billetera"
                  />
                </div>
              )}

              {/* Card 3: Opciones avanzadas — plegable, solo si no es efectivo */}
              {!billetera.es_efectivo && !cuenta.plazoFijo && (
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
            {!billetera.es_efectivo && !cuenta.plazoFijo && (
              <Collapsible open={opcionesAvanzadasOpen}>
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
                      }}
                      options={selectOptions}
                      placeholder="Seleccionar nivel..."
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
                    }}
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
              </Collapsible>
            )}

            {/* Advertencia si ya hay una principal */}
            {muestraAdvertencia && (
              <div className={styles.warningBox}>
                <span className={styles.warningIcon} aria-hidden="true">
                  <AlertTriangle size={15} strokeWidth={2} />
                </span>
                <p className={styles.warningText}>
                  Esto va a quitar el estado principal de{' '}
                  <strong>
                    {billeteraPrincipalActual && nombreCuenta(billeteraPrincipalActual)}
                  </strong>.
                </p>
              </div>
            )}
          </div>
        </div>

      </form>
    </Modal>
  )
}
