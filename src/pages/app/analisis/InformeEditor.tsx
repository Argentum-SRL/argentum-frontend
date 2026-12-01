import { useRef, useState } from 'react'
import { ArrowLeft, Check } from '@/components/ui/icons'
import { Button, SelectInput } from '@/components/ui'
import { useViewport } from '@/hooks/useViewport'
import SegmentedControl from '@/components/ui/SegmentedControl'
import analisisService, {
  type InformePersonalizadoItem,
  type MonedaModoAnalisis,
  type NaturalezaGastoFiltro,
  type TipoBloqueInforme,
} from '@/services/analisis.service'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import { useBorrador } from '@/hooks/useBorrador'
import fieldStyles from '@/components/ui/Field/Field.module.css'
import { sileo } from 'sileo'
import {
  armarConfigInforme,
  CATALOGO_BLOQUES,
  OPCIONES_CICLOS_DESKTOP,
  OPCIONES_CICLOS_MOBILE,
  OPCIONES_MONEDA,
  OPCIONES_NATURALEZA,
  validarInformeCampos,
  type BloqueCatalogoItem,
} from './informeEditorOpciones'
import styles from './MisInformesTab.module.css'

export { type TipoBloqueInforme, type BloqueCatalogoItem }

interface InformeEditorProps {
  initialInforme?: InformePersonalizadoItem | null
  onCancelar: () => void
  onGuardarExito: (guardado: InformePersonalizadoItem) => void
}

export default function InformeEditor({
  initialInforme,
  onCancelar,
  onGuardarExito,
}: InformeEditorProps) {
  const editingId = initialInforme?.id ?? null
  const cfg = initialInforme?.configuracion

  const [formNombre, setFormNombre] = useState<string>(initialInforme?.nombre ?? 'Informe Personalizado')
  const [formDesc, setFormDesc] = useState<string>(initialInforme?.descripcion ?? '')
  const [formMoneda, setFormMoneda] = useState<MonedaModoAnalisis>(cfg?.moneda_modo ?? 'solo_ars')
  const [formCiclos, setFormCiclos] = useState<number>(cfg?.ciclos ?? 6)
  const [formNaturaleza, setFormNaturaleza] = useState<NaturalezaGastoFiltro>(cfg?.naturaleza ?? 'todos')
  const [formBloques, setFormBloques] = useState<TipoBloqueInforme[]>(
    cfg?.bloques?.map((b) => b.tipo) ?? ['kpis', 'evolucion_ciclos', 'desglose_categorias', 'comparativa_ciclos']
  )
  const [saving, setSaving] = useState<boolean>(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const formRef = useRef<HTMLElement>(null)
  const { esCelular: isMobile } = useViewport()

  const { recuperado, descartar, limpiar } = useBorrador(
    editingId ? `informe:${editingId}` : 'informe:nuevo',
    { formNombre, formDesc, formMoneda, formCiclos, formNaturaleza, formBloques },
    (b) => {
      if (typeof b.formNombre === 'string') setFormNombre(b.formNombre)
      if (typeof b.formDesc === 'string') setFormDesc(b.formDesc)
      if (typeof b.formMoneda === 'string') {
        setFormMoneda(b.formMoneda as MonedaModoAnalisis)
      }
      if (typeof b.formCiclos === 'number') setFormCiclos(b.formCiclos)
      if (typeof b.formNaturaleza === 'string') {
        setFormNaturaleza(b.formNaturaleza as NaturalezaGastoFiltro)
      }
      if (Array.isArray(b.formBloques)) {
        setFormBloques(b.formBloques as TipoBloqueInforme[])
      }
    },
    {
      activo: true,
      alDescartar: () => {
        setFormNombre('')
        setFormDesc('')
      },
    }
  )

  const handleCancelar = () => {
    limpiar()
    onCancelar()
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
      return [...prev, tipo]
    })
  }

  const handleGuardarInforme = async () => {
    const nuevos = validarInformeCampos(formNombre, formBloques)
    if (Object.keys(nuevos).length > 0) {
      setFieldErrors(nuevos)
      enfocarPrimerError(
        formRef.current,
        [nuevos.nombre ? 'inf-nombre' : '', nuevos.bloques ? 'inf-bloques' : ''].filter(Boolean)
      )
      return
    }
    setFieldErrors({})
    setSaving(true)
    const configuracion = armarConfigInforme(formMoneda, formCiclos, formNaturaleza, formBloques)
    const payload = {
      nombre: formNombre.trim(),
      descripcion: formDesc.trim() || null,
      configuracion,
    }

    try {
      const guardado = editingId
        ? await analisisService.updateInforme(editingId, payload)
        : await analisisService.createInforme({ ...payload, icono: 'pie-chart' })
      sileo.success({ title: editingId ? 'Informe actualizado.' : 'Informe guardado.' })
      limpiar()
      onGuardarExito(guardado)
    } catch (err) {
      const campos = erroresPorCampo(err)
      if (Object.keys(campos).length > 0) {
        setFieldErrors(campos)
        const ids = [
          campos.nombre ? 'inf-nombre' : '',
          campos.descripcion ? 'inf-desc' : '',
          ...Object.keys(campos),
        ].filter(Boolean)
        enfocarPrimerError(formRef.current, ids)
      } else {
        sileo.error({
          title: getErrorMessage(err, 'No se pudo guardar el informe. Probá de nuevo.'),
        })
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <section
      ref={formRef}
      className={styles.builderCard}
      aria-label="Constructor de informe personalizado"
    >
      <header className={styles.builderHeader}>
        <div className={styles.builderHeaderLeft}>
          <button type="button" className={styles.backBtn} onClick={onCancelar} aria-label="Volver a Mis Informes">
            <ArrowLeft size={15} />
            <span>{isMobile ? 'Volver' : 'Volver a Mis Informes'}</span>
          </button>
          <div className={styles.titleWithBadge}>
            <h2 className={styles.builderTitle} title={editingId ? 'Editar Informe' : 'Crear Informe'}>
              {editingId ? 'Editar Informe' : 'Crear Informe'}
            </h2>
            {!isMobile && (
              <span className={styles.statusBadge}>
                {formBloques.length} {formBloques.length === 1 ? 'bloque' : 'bloques'}
              </span>
            )}
          </div>
        </div>

        <div className={styles.builderHeaderActions}>
          {!isMobile && (
            <Button variant="secondary" className={styles.headerBtnSecondary} onClick={handleCancelar} disabled={saving}>
              Cancelar
            </Button>
          )}
          <Button className={styles.headerBtnPrimary} onClick={() => void handleGuardarInforme()} disabled={saving} loading={saving}>
            <Check size={15} />
            <span>{isMobile ? 'Guardar' : 'Guardar y Abrir'}</span>
          </Button>
        </div>
      </header>

      <div className={styles.builderLayout}>
        <div className={styles.builderParamsCol}>
          {recuperado && (
            <div className={styles.borradorBanner} role="status">
              <span className={styles.borradorText}>
                Se recuperó lo que estabas cargando.
              </span>
              <button
                type="button"
                className={styles.borradorBtn}
                onClick={descartar}
              >
                Descartar
              </button>
            </div>
          )}
          <div className={styles.sectionPanel}>
            <h3 className={styles.sectionHeaderTitle}>Detalles del informe</h3>
            <div className={styles.compactInputsRow}>
              <div className={styles.fieldGroup}>
                <label htmlFor="inf-nombre" className={styles.fieldLabel}>Nombre</label>
                <input
                  id="inf-nombre"
                  name="nombre"
                  type="text"
                  className={styles.textInput}
                  value={formNombre}
                  onChange={(e) => {
                    setFormNombre(e.target.value)
                    if (fieldErrors.nombre) {
                      setFieldErrors((prev) => ({ ...prev, nombre: '' }))
                    }
                  }}
                  aria-invalid={fieldErrors.nombre ? true : undefined}
                  aria-describedby={
                    fieldErrors.nombre ? 'inf-nombre-error' : undefined
                  }
                  placeholder="Ej: Cierre mensual familiar"
                  maxLength={120}
                />
                {fieldErrors.nombre && (
                  <p id="inf-nombre-error" className={fieldStyles.error}>
                    {fieldErrors.nombre}
                  </p>
                )}
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="inf-desc" className={styles.fieldLabel}>
                  Descripción <span className={styles.labelSub}>(opcional)</span>
                </label>
                <input
                  id="inf-desc"
                  name="descripcion"
                  type="text"
                  className={styles.textInput}
                  value={formDesc}
                  onChange={(e) => {
                    setFormDesc(e.target.value)
                    if (fieldErrors.descripcion) {
                      setFieldErrors((prev) => ({ ...prev, descripcion: '' }))
                    }
                  }}
                  aria-invalid={fieldErrors.descripcion ? true : undefined}
                  aria-describedby={
                    fieldErrors.descripcion ? 'inf-desc-error' : undefined
                  }
                  placeholder="Ej: Seguimiento de gastos y tarjetas"
                  maxLength={300}
                />
                {fieldErrors.descripcion && (
                  <p id="inf-desc-error" className={fieldStyles.error}>
                    {fieldErrors.descripcion}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className={styles.sectionPanel}>
            <div className={styles.sectionHeader}>
              <div className={styles.sectionHeaderTexts}>
                <h3 className={styles.sectionHeaderTitle}>Filtros iniciales</h3>
                <span className={styles.sectionHint}>Se aplican al abrir este informe</span>
              </div>
            </div>

            <div className={styles.filterControlsList}>
              {isMobile ? (
                <>
                  <div className={styles.mobileFilterRow}>
                    <SelectInput
                      id="inf-moneda-select"
                      label="Moneda"
                      size="sm"
                      value={formMoneda}
                      onChange={(v) => setFormMoneda(v as MonedaModoAnalisis)}
                      options={OPCIONES_MONEDA}
                    />

                    <SelectInput
                      id="inf-naturaleza-select"
                      label="Tipo de gasto"
                      size="sm"
                      value={formNaturaleza}
                      onChange={(v) => setFormNaturaleza(v as NaturalezaGastoFiltro)}
                      options={OPCIONES_NATURALEZA}
                    />
                  </div>

                  <div className={styles.fieldGroup}>
                    <span className={styles.fieldLabel}>Período a mostrar</span>
                    <SegmentedControl
                      options={OPCIONES_CICLOS_MOBILE}
                      value={String(formCiclos)}
                      onChange={(v: string) => setFormCiclos(Number(v))}
                      ariaLabel="Período a mostrar"
                      fullWidth
                      size="lg"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className={styles.fieldGroup}>
                    <span className={styles.fieldLabel}>Moneda por defecto</span>
                    <SegmentedControl
                      options={OPCIONES_MONEDA}
                      value={formMoneda}
                      onChange={(v: string) => setFormMoneda(v as MonedaModoAnalisis)}
                      ariaLabel="Moneda del informe"
                      fullWidth
                      size="lg"
                    />
                  </div>

                  <div className={styles.fieldGroup}>
                    <span className={styles.fieldLabel}>Período a mostrar</span>
                    <SegmentedControl
                      options={OPCIONES_CICLOS_DESKTOP}
                      value={String(formCiclos)}
                      onChange={(v: string) => setFormCiclos(Number(v))}
                      ariaLabel="Cuántos ciclos ver en el informe"
                      fullWidth
                      size="lg"
                    />
                  </div>

                  <div className={styles.fieldGroup}>
                    <span className={styles.fieldLabel}>Tipo de gasto</span>
                    <SegmentedControl
                      options={OPCIONES_NATURALEZA}
                      value={formNaturaleza}
                      onChange={(v: string) => setFormNaturaleza(v as NaturalezaGastoFiltro)}
                      ariaLabel="Tipo de gasto del informe"
                      fullWidth
                      size="lg"
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className={styles.builderBlocksCol}>
          <div className={styles.sectionPanel}>
            <div className={styles.sectionHeader}>
              <div className={styles.sectionHeaderTexts}>
                <h3 className={styles.sectionHeaderTitle}>Módulos incluidos</h3>
                <span className={styles.sectionHint}>Elegí qué bloques querés que aparezcan en tu informe</span>
              </div>
              <span className={styles.blocksCounterBadge}>
                {formBloques.length} de {CATALOGO_BLOQUES.length}
              </span>
            </div>

            <div className={styles.blocksList}>
              {CATALOGO_BLOQUES.map((b) => {
                const active = formBloques.includes(b.tipo)
                const Icon = b.icon
                return (
                  <button
                    key={b.tipo}
                    type="button"
                    role="checkbox"
                    aria-checked={active}
                    className={`${styles.blockRow} ${active ? styles.blockRowActive : ''}`}
                    onClick={() => handleToggleBloque(b.tipo)}
                  >
                    <div className={`${styles.blockIconWrap} ${active ? styles.blockIconActive : ''}`}>
                      <Icon size={16} />
                    </div>
                    <div className={styles.blockTexts}>
                      <span className={styles.blockTitle}>{b.titulo}</span>
                      <span className={styles.blockDesc}>{b.descripcion}</span>
                    </div>
                    <div className={`${styles.blockCheckCircle} ${active ? styles.blockCheckActive : ''}`}>
                      {active && <Check size={12} strokeWidth={2.5} />}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
