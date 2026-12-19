import { useCallback, useEffect, useRef, useState } from 'react'
import { Pencil, Trash2 } from '@/components/ui/icons'
import Modal from '@/components/ui/Modal/Modal'
import { Button, IconButton, ModalFooter, StepTransition, type StepTransitionDirection } from '@/components/ui'
import { useViewport } from '@/hooks/useViewport'
import { useModal } from '@/hooks/useModal'
import { useBorrador } from '@/hooks/useBorrador'
import analisisService, {
  type InformePersonalizadoItem,
  type MonedaModoAnalisis,
  type NaturalezaGastoFiltro,
  type TipoBloqueInforme,
} from '@/services/analisis.service'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import modalStyles from '@/components/ui/Modal/Modal.module.css'
import fieldStyles from '@/components/ui/Field/Field.module.css'
import { sileo } from 'sileo'
import {
  armarConfigInforme,
  BLOQUES_POR_DEFECTO,
  validarInformeCampos,
  validarPasoDetallesInforme,
} from './informeEditorOpciones'
import InformeFiltrosBloque from './InformeFiltrosBloque'
import InformeModulosPaso from './InformeModulosPaso'
import styles from './InformeEditor.module.css'

export interface InformeEditorProps {
  open: boolean
  initialInforme?: InformePersonalizadoItem | null
  onClose: () => void
  onGuardarExito: (guardado: InformePersonalizadoItem) => void
  onEliminarExito?: (id: string) => void
}

const NOMBRE_POR_DEFECTO = 'Nuevo informe'

export default function InformeEditor({
  open, initialInforme, onClose, onGuardarExito, onEliminarExito,
}: InformeEditorProps) {
  const editingId = initialInforme?.id ?? null
  const isEdit = Boolean(editingId)
  const { esCelular: isMobile } = useViewport()
  const { confirm } = useModal()

  const [step, setStep] = useState<1 | 2>(1)
  const [stepDirection, setStepDirection] = useState<StepTransitionDirection>('forward')
  const [formNombre, setFormNombre] = useState(NOMBRE_POR_DEFECTO)
  const [isEditingName, setIsEditingName] = useState(false)
  const [formDesc, setFormDesc] = useState('')
  const [formMoneda, setFormMoneda] = useState<MonedaModoAnalisis>('solo_ars')
  const [formCiclos, setFormCiclos] = useState<number>(6)
  const [formNaturaleza, setFormNaturaleza] = useState<NaturalezaGastoFiltro>('todos')
  const [formBloques, setFormBloques] = useState<TipoBloqueInforme[]>(BLOQUES_POR_DEFECTO)
  const [saving, setSaving] = useState<boolean>(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const modalFormRef = useRef<HTMLDivElement>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)
  const nombrePrevioRef = useRef<string>(NOMBRE_POR_DEFECTO)
  const submittingRef = useRef(false)

  const fallbackNombre = initialInforme?.nombre || NOMBRE_POR_DEFECTO

  const resetForm = useCallback((inf: InformePersonalizadoItem | null | undefined) => {
    const cfg = inf?.configuracion
    setStep(1)
    setStepDirection('forward')
    setFormNombre(inf?.nombre ?? NOMBRE_POR_DEFECTO)
    setIsEditingName(false)
    setFormDesc(inf?.descripcion ?? '')
    setFormMoneda(cfg?.moneda_modo ?? 'solo_ars')
    setFormCiclos(cfg?.ciclos ?? 6)
    setFormNaturaleza(cfg?.naturaleza ?? 'todos')
    setFormBloques(cfg?.bloques?.map((b) => b.tipo) ?? BLOQUES_POR_DEFECTO)
    setFieldErrors({})
    setSaving(false)
  }, [])

  const openKey = open ? (editingId ?? 'nuevo') : null
  const [prevOpenKey, setPrevOpenKey] = useState<string | null>(null)
  if (openKey !== prevOpenKey) {
    setPrevOpenKey(openKey)
    if (openKey !== null) resetForm(initialInforme)
  }

  useEffect(() => {
    if (!isEditingName || !nameInputRef.current) return
    const input = nameInputRef.current
    input.focus()
    if (!isEdit && input.value === NOMBRE_POR_DEFECTO) input.select()
    else input.setSelectionRange(input.value.length, input.value.length)
  }, [isEditingName, isEdit])

  const handleStartEditingName = () => {
    nombrePrevioRef.current = formNombre.trim() || fallbackNombre
    setIsEditingName(true)
  }

  const handleCommitName = () => {
    setFormNombre(formNombre.trim() || fallbackNombre)
    setIsEditingName(false)
  }

  const { recuperado, descartar, limpiar } = useBorrador(
    editingId ? `informe:${editingId}` : 'informe:nuevo',
    { formNombre, formDesc, formMoneda, formCiclos, formNaturaleza, formBloques },
    (b) => {
      if (typeof b.formNombre === 'string') setFormNombre(b.formNombre)
      if (typeof b.formDesc === 'string') setFormDesc(b.formDesc)
      if (typeof b.formMoneda === 'string') setFormMoneda(b.formMoneda as MonedaModoAnalisis)
      if (typeof b.formCiclos === 'number') setFormCiclos(b.formCiclos)
      if (typeof b.formNaturaleza === 'string') setFormNaturaleza(b.formNaturaleza as NaturalezaGastoFiltro)
      if (Array.isArray(b.formBloques)) setFormBloques(b.formBloques as TipoBloqueInforme[])
    },
    { activo: open, alDescartar: () => resetForm(initialInforme) }
  )

  const handleClose = useCallback(() => {
    if (saving || submittingRef.current) return
    limpiar()
    onClose()
  }, [saving, limpiar, onClose])

  const goNext = () => {
    const nombreEfectivo = formNombre.trim() || fallbackNombre
    if (formNombre !== nombreEfectivo) setFormNombre(nombreEfectivo)
    setIsEditingName(false)
    const errores = validarPasoDetallesInforme(nombreEfectivo, formDesc)
    if (Object.keys(errores).length > 0) {
      setFieldErrors(errores)
      if (errores.nombre) setIsEditingName(true)
      enfocarPrimerError(
        modalFormRef.current,
        [errores.nombre ? 'inf-nombre' : '', errores.descripcion ? 'inf-desc' : ''].filter(Boolean)
      )
      return
    }
    setFieldErrors({})
    setStepDirection('forward')
    setStep(2)
  }

  const goBack = () => {
    setFieldErrors({})
    setStepDirection('backward')
    setStep(1)
  }

  const handleToggleBloque = (tipo: TipoBloqueInforme) => {
    setFormBloques((prev) => {
      if (prev.includes(tipo)) {
        if (prev.length <= 1) {
          sileo.info({ title: 'Agregá al menos un bloque al informe.' })
          return prev
        }
        return prev.filter((t) => t !== tipo)
      }
      if (fieldErrors.bloques) setFieldErrors((e) => ({ ...e, bloques: '' }))
      return [...prev, tipo]
    })
  }

  const handleDeleteInforme = () => {
    if (!initialInforme || !onEliminarExito) return
    confirm({
      title: '¿Eliminás este informe?',
      description: 'Se borra tu configuración guardada. Tus movimientos no cambian.',
      variant: 'danger',
      confirmLabel: 'Eliminar informe',
      cancelLabel: 'Cancelar',
      onConfirm: async () => {
        try {
          await analisisService.deleteInforme(initialInforme.id)
          limpiar()
          onEliminarExito(initialInforme.id)
          onClose()
          sileo.success({ title: 'Informe eliminado.' })
        } catch (err) {
          sileo.error({ title: getErrorMessage(err, 'No se pudo eliminar el informe. Probá de nuevo.') })
        }
      },
    })
  }

  const handleGuardarInforme = async () => {
    if (saving || submittingRef.current) return
    const nuevos = validarInformeCampos(formNombre, formBloques, formDesc)
    if (Object.keys(nuevos).length > 0) {
      setFieldErrors(nuevos)
      if (nuevos.nombre || nuevos.descripcion) {
        setStepDirection('backward')
        setStep(1)
        if (nuevos.nombre) setIsEditingName(true)
      }
      enfocarPrimerError(
        modalFormRef.current,
        [nuevos.nombre ? 'inf-nombre' : '', nuevos.descripcion ? 'inf-desc' : '', nuevos.bloques ? 'inf-bloques' : ''].filter(Boolean)
      )
      return
    }

    setFieldErrors({})
    submittingRef.current = true
    setSaving(true)
    const payload = {
      nombre: formNombre.trim(),
      descripcion: formDesc.trim() || null,
      configuracion: armarConfigInforme(formMoneda, formCiclos, formNaturaleza, formBloques),
    }

    try {
      const guardado = editingId
        ? await analisisService.updateInforme(editingId, payload)
        : await analisisService.createInforme({ ...payload, icono: 'pie-chart' })
      sileo.success({ title: editingId ? 'Informe actualizado.' : 'Informe guardado.' })
      limpiar()
      onGuardarExito(guardado)
      onClose()
    } catch (err) {
      const campos = erroresPorCampo(err)
      if (Object.keys(campos).length > 0) {
        setFieldErrors(campos)
        if (campos.nombre || campos.descripcion) {
          setStepDirection('backward')
          setStep(1)
          if (campos.nombre) setIsEditingName(true)
        }
        enfocarPrimerError(
          modalFormRef.current,
          [campos.nombre ? 'inf-nombre' : '', campos.descripcion ? 'inf-desc' : '', ...Object.keys(campos)].filter(Boolean)
        )
      } else {
        sileo.error({ title: getErrorMessage(err, 'No se pudo guardar el informe. Probá de nuevo.') })
      }
    } finally {
      submittingRef.current = false
      setSaving(false)
    }
  }

  const displayNombre = formNombre.trim() || fallbackNombre
  const submitLabel = saving ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Crear informe'

  return (
    <Modal
      isOpen={open}
      onClose={handleClose}
      showHeader={false}
      noPadding
      autoHeight
      stepDots={{ total: 2, current: step - 1 }}
      className={styles.modalInforme}
      ariaLabel={isEdit ? 'Editar informe' : 'Nuevo informe'}
      closeOnOverlayClick={!saving}
      closeOnEscape={!saving && !isEditingName}
    >
      <div ref={modalFormRef} className={styles.slidesContainer}>
        {step === 1 && (
          <StepTransition stepKey={1} direction={stepDirection} className={styles.slide} data-modal-frame>
            <form className={styles.formContainer} noValidate onSubmit={(e) => { e.preventDefault(); goNext() }}>
              <div className={styles.formHeader}>
                <div className={styles.headerLeft}>
                  {isEditingName ? (
                    <div className={styles.inlineNameWrap}>
                      <input
                        ref={nameInputRef}
                        id="inf-nombre"
                        name="nombre"
                        type="text"
                        aria-label="Nombre del informe"
                        aria-invalid={fieldErrors.nombre ? true : undefined}
                        aria-describedby={fieldErrors.nombre ? 'inf-nombre-error' : undefined}
                        className={styles.inlineNameInput}
                        value={formNombre}
                        onChange={(e) => {
                          setFormNombre(e.target.value)
                          if (fieldErrors.nombre) setFieldErrors((prev) => ({ ...prev, nombre: '' }))
                        }}
                        onBlur={handleCommitName}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') { e.preventDefault(); handleCommitName() }
                          else if (e.key === 'Escape') {
                            e.preventDefault(); e.stopPropagation()
                            setFormNombre(nombrePrevioRef.current); setIsEditingName(false)
                          }
                        }}
                        placeholder="Ej: Cierre mensual familiar"
                        maxLength={120}
                        autoFocus
                      />
                    </div>
                  ) : (
                    <button
                      type="button"
                      className={styles.headerTitleBtn}
                      onClick={handleStartEditingName}
                      title="Editar nombre del informe"
                      aria-label={`Editar nombre del informe: ${displayNombre}`}
                    >
                      <h2 className={styles.headerTitle} title={displayNombre}>{displayNombre}</h2>
                      <span className={styles.pencilIcon} aria-hidden="true">
                        <Pencil size={15} strokeWidth={2} />
                      </span>
                    </button>
                  )}
                </div>
                <div className={styles.headerRightActions}>
                  <IconButton variant="close" size="md" onClick={handleClose} title="Cerrar" aria-label="Cerrar" />
                </div>
              </div>

              <div className={styles.formBody}>
                <div className={styles.formFields} data-modal-stack>
                  {recuperado && (
                    <div className={modalStyles.borradorBanner} role="status">
                      <span className={modalStyles.borradorText}>Se recuperó lo que estabas cargando.</span>
                      <button type="button" className={modalStyles.borradorBtn} onClick={descartar}>
                        Descartar
                      </button>
                    </div>
                  )}

                  {fieldErrors.nombre && (
                    <p id="inf-nombre-error" className={fieldStyles.error}>{fieldErrors.nombre}</p>
                  )}

                  <div data-modal-block>
                    <div className={styles.formField} data-modal-field>
                      <label htmlFor="inf-desc" className={styles.fieldLabel}>
                        Descripción <span className={styles.labelSub}>(opcional)</span>
                      </label>
                      <input
                        id="inf-desc"
                        name="descripcion"
                        type="text"
                        enterKeyHint="next"
                        autoCapitalize="sentences"
                        className={styles.fieldInput}
                        value={formDesc}
                        onChange={(e) => {
                          setFormDesc(e.target.value)
                          if (fieldErrors.descripcion) setFieldErrors((prev) => ({ ...prev, descripcion: '' }))
                        }}
                        aria-invalid={fieldErrors.descripcion ? true : undefined}
                        aria-describedby={fieldErrors.descripcion ? 'inf-desc-error' : undefined}
                        placeholder="Ej: Seguimiento de gastos y tarjetas"
                        maxLength={300}
                      />
                      {fieldErrors.descripcion && <p id="inf-desc-error" className={fieldStyles.error}>{fieldErrors.descripcion}</p>}
                    </div>
                  </div>

                  <InformeFiltrosBloque
                    isMobile={isMobile} moneda={formMoneda} ciclos={formCiclos} naturaleza={formNaturaleza}
                    onMonedaChange={setFormMoneda} onCiclosChange={setFormCiclos} onNaturalezaChange={setFormNaturaleza}
                  />

                  {isEdit && onEliminarExito && (
                    <div className={styles.bodyDeleteBlock} data-modal-block>
                      <button type="button" className={styles.bodyDeleteBtn} onClick={handleDeleteInforme} data-modal-delete>
                        <Trash2 size={15} /><span>Eliminar informe</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className={modalStyles.footer}>
                <ModalFooter
                  secondary={
                    <Button type="button" variant="secondary" fullWidth onClick={handleClose}>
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

        {step === 2 && (
          <InformeModulosPaso
            direction={stepDirection} bloques={formBloques} errorBloques={fieldErrors.bloques}
            saving={saving} submitLabel={submitLabel} onToggleBloque={handleToggleBloque}
            onBack={goBack} onClose={handleClose} onSubmit={() => void handleGuardarInforme()}
          />
        )}
      </div>
    </Modal>
  )
}
