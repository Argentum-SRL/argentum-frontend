// Plazo fijo vencido en la web (paso V6, decisiones 3A y 4A): "¿Lo renovaste o volvió a tu
// cuenta?". Renovar propone los mismos días y la tasa de hoy del banco; volver pasa el total
// a la cuenta y, si el plazo fijo es de una meta, pregunta si la plata sigue siendo para ella.
import { useEffect, useId, useRef, useState } from 'react'
import { sileo } from 'sileo'
import { AlertCircle, Landmark } from '@/components/ui/icons'
import Modal from '@/components/ui/Modal/Modal'
import MontoInput from '@/components/ui/MontoInput/MontoInput'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { Button, Field, IconButton, ModalFooter, TextoConAyuda } from '@/components/ui'
import modalStyles from '@/components/ui/Modal/Modal.module.css'
import { AYUDAS } from '@/data/ayudas'
import plazoFijoService from '@/services/plazoFijo.service'
import { nuevaClaveOperacion } from '@/services/api'
import { getErrorMessage } from '@/utils/errorMessages'
import { tasaIngresada } from '@/lib/utils/formCuenta.utils'
import {
  TEXTO_ELEGI_META,
  erroresRenovar,
  faltaElegirMeta,
  tasaPropuesta,
  textoDestino,
  type QueHizo,
} from '@/lib/utils/plazoFijoVencido.utils'
import type { PlazoFijoVencido } from '@/types/plazosFijos'
import styles from './BankPickerModal.module.css'
import propios from './PlazoFijoVencidoModal.module.css'

interface PlazoFijoVencidoModalProps {
  isOpen: boolean
  onClose: () => void
  onListo: () => void
  plazoFijo: PlazoFijoVencido | null
}

export default function PlazoFijoVencidoModal({
  isOpen,
  onClose,
  onListo,
  plazoFijo,
}: PlazoFijoVencidoModalProps) {
  const [queHizo, setQueHizo] = useState<QueHizo | null>(null)
  const [dias, setDias] = useState('')
  const [tasa, setTasa] = useState('')
  const [total, setTotal] = useState<number | null>(null)
  const [sigue, setSigue] = useState<boolean | null>(null)
  const [errores, setErrores] = useState<{ dias?: string; tasa?: string; meta?: string }>({})
  const [guardando, setGuardando] = useState(false)
  const claveRef = useRef('')
  const [abiertoAntes, setAbiertoAntes] = useState(false)
  const errorMetaId = useId()

  useEffect(() => {
    if (isOpen) claveRef.current = nuevaClaveOperacion()
  }, [isOpen])

  if (isOpen !== abiertoAntes) {
    setAbiertoAntes(isOpen)
    if (isOpen && plazoFijo) {
      setQueHizo(null)
      setDias(String(plazoFijo.dias))
      setTasa(tasaPropuesta(plazoFijo))
      setTotal(Number(plazoFijo.total))
      setSigue(null)
      setErrores({})
      setGuardando(false)
    }
  }

  if (!isOpen || !plazoFijo) return null
  const pf = plazoFijo

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (guardando) return
    if (queHizo === null) return
    if (queHizo === 'renovar') {
      const errs = erroresRenovar(dias, tasa)
      if (errs.dias || errs.tasa) {
        setErrores(errs)
        return
      }
    } else if (faltaElegirMeta(pf, sigue)) {
      setErrores({ meta: TEXTO_ELEGI_META })
      return
    }
    setErrores({})
    setGuardando(true)
    try {
      if (queHizo === 'renovar') {
        await plazoFijoService.renovar(
          pf.billetera_id,
          { dias: Number(dias.trim()), tna: tasaIngresada(tasa) },
          claveRef.current,
        )
        sileo.success({ title: 'Plazo fijo renovado.' })
      } else {
        const masDeLoCalculado = total !== null && total > Number(pf.total)
        const r = await plazoFijoService.volvio(
          pf.billetera_id,
          {
            total: masDeLoCalculado ? total : null,
            sigue_para_meta: pf.meta_nombre ? sigue : null,
          },
          claveRef.current,
        )
        sileo.success({ title: `Plazo fijo cobrado en ${r.destino_nombre ?? pf.billetera_nombre}.` })
      }
      claveRef.current = nuevaClaveOperacion()
      onListo()
      onClose()
    } catch (err: unknown) {
      sileo.error({ title: getErrorMessage(err, 'No se pudo guardar el plazo fijo. Probá de nuevo.') })
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      closeOnOverlayClick={!guardando}
      closeOnEscape={!guardando}
      showHeader={false}
      noPadding
      autoHeight
      ariaLabel="Plazo fijo vencido"
    >
      <form onSubmit={guardar} noValidate className={styles.formContainer} data-modal-frame>
        <div className={`${styles.formBody} ${styles.formBodyWithHeader}`}>
          <div className={styles.formHeader}>
            <div className={`${styles.bankPreview} ${styles.bankPreviewNoMargin}`}>
              <div className={`${styles.settingIconBox} ${styles.iconBoxPrimary}`}>
                <Landmark size={18} strokeWidth={2} />
              </div>
              <div className={styles.bankPreviewInfo}>
                <p className={styles.bankPreviewNombre}>Plazo fijo vencido</p>
                <p className={styles.bankPreviewTipo}>{pf.nombre_visible}</p>
              </div>
            </div>
            <IconButton variant="close" size="md" onClick={onClose} disabled={guardando} aria-label="Cerrar" />
          </div>

          <div className={styles.formFields} data-modal-stack>
            <div data-modal-block>
              <div data-modal-field>
                <span className={propios.etiqueta}>
                  <TextoConAyuda
                    texto="¿Lo renovaste o volvió a tu cuenta?"
                    ayuda={AYUDAS.plazoFijoVencido}
                  />
                </span>
                <SegmentedControl<QueHizo | ''>
                  options={[
                    { value: 'renovar', label: 'Lo renové' },
                    { value: 'volvio', label: 'Volvió a mi cuenta' },
                  ]}
                  value={queHizo ?? ''}
                  onChange={(v) => {
                    if (v) setQueHizo(v)
                    setErrores({})
                  }}
                  ariaLabel="¿Lo renovaste o volvió a tu cuenta?"
                  fullWidth
                  size="lg"
                  layout="wrap"
                />
              </div>
            </div>

            {queHizo === 'renovar' && (
              <div data-modal-block>
                <Field
                  id="pf-renovar-dias"
                  label="Por cuántos días"
                  inputMode="numeric"
                  value={dias}
                  onChange={setDias}
                  error={errores.dias}
                  rightSlot={<span className={propios.sufijo}>días</span>}
                />
                <Field
                  id="pf-renovar-tasa"
                  label="Cuánto rinde por año"
                  inputMode="decimal"
                  value={tasa}
                  onChange={setTasa}
                  error={errores.tasa}
                  hint={pf.tna_hoy != null ? `Es la tasa de hoy de ${pf.billetera_nombre}.` : undefined}
                  rightSlot={<span className={propios.sufijo}>%</span>}
                  placeholder="0"
                />
              </div>
            )}

            {queHizo === 'volvio' && (
              <>
                {pf.meta_nombre && (
                  <div data-modal-block>
                    <div data-modal-field>
                      <span className={propios.etiqueta}>
                        ¿Sigue siendo para la meta {pf.meta_nombre}?
                      </span>
                      <SegmentedControl<'si' | 'no' | ''>
                        options={[
                          { value: 'si', label: 'Sí' },
                          { value: 'no', label: 'No' },
                        ]}
                        value={sigue === null ? '' : sigue ? 'si' : 'no'}
                        onChange={(v) => {
                          setSigue(v === 'si')
                          setErrores({})
                        }}
                        ariaLabel={`¿Sigue siendo para la meta ${pf.meta_nombre}?`}
                        fullWidth
                        size="lg"
                      />
                      {errores.meta && (
                        <p id={errorMetaId} className={propios.error} role="alert">
                          <AlertCircle size={14} aria-hidden="true" />
                          <span>{errores.meta}</span>
                        </p>
                      )}
                    </div>
                  </div>
                )}
                <div data-modal-block>
                  <div data-modal-field>
                    <MontoInput
                      id="pf-volvio-total"
                      label="Cuánto volvió"
                      value={total}
                      onChange={setTotal}
                      moneda={pf.moneda}
                      allowDecimals
                      placeholder="0"
                    />
                    <p className={propios.destino}>{textoDestino(pf, sigue)}</p>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        <div className={modalStyles.footer}>
          <ModalFooter
            secondary={
              <Button type="button" variant="secondary" fullWidth onClick={onClose} disabled={guardando}>
                Cancelar
              </Button>
            }
            primary={
              <Button type="submit" variant="primary" fullWidth loading={guardando} disabled={queHizo === null}>
                Guardar
              </Button>
            }
          />
        </div>
      </form>
    </Modal>
  )
}
