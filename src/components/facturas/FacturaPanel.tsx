import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { Modal, Button, DateInput, SelectInput, FacturaPanelSkeleton, MontoFit } from '@/components/ui'
import ModalFooter from '@/components/ui/Modal/ModalFooter'
import { AlertCircle, Trash2 } from '@/components/ui/icons'
import { useModal } from '@/hooks/useModal'
import type { Factura, Billetera } from '@/types'
import facturaService from '@/services/factura.service'
import transaccionService from '@/services/transaccion.service'
import { nuevaClaveOperacion } from '@/services/api'
import { formatMonto, formatMontoCorto } from '@/utils/format'
import { getErrorMessage } from '@/utils/errorMessages'
import { erroresPorCampo, enfocarPrimerError } from '@/utils/erroresCampo'
import { sileo } from 'sileo'
import styles from './FacturaPanel.module.css'
import { admiteUso, nombreCuenta } from '@/lib/utils/cuentas.utils'

interface FacturaPanelProps {
  isOpen: boolean
  onClose: () => void
  facturaId: string | null
  billeteras: Billetera[]
  onSuccess: () => void
}

function getTodayArgentina(): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Argentina/Buenos_Aires',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
    return formatter.format(new Date())
  } catch {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }
}

function getVencimientoTexto(fechaVencimiento: string): string {
  const hoyStr = getTodayArgentina()
  const partes = fechaVencimiento.split('-')
  const ddmm = partes.length === 3 ? `${partes[2]}/${partes[1]}` : fechaVencimiento

  if (fechaVencimiento === hoyStr) {
    return 'Vence hoy'
  }
  if (fechaVencimiento < hoyStr) {
    return `Venció el ${ddmm}`
  }
  return `Vence el ${ddmm}`
}

export const FacturaPanel: React.FC<FacturaPanelProps> = ({
  isOpen,
  onClose,
  facturaId,
  billeteras,
  onSuccess,
}) => {
  const { confirm } = useModal()
  const [loading, setLoading] = useState(false)
  const [factura, setFactura] = useState<Factura | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const formRef = useRef<HTMLDivElement>(null)
  const [userSelectedBilleteraId, setUserSelectedBilleteraId] = useState<string>('')
  const [fechaPago, setFechaPago] = useState<string>(getTodayArgentina)
  const [submitting, setSubmitting] = useState(false)
  const claveOperacionRef = useRef<string>('')

  useEffect(() => {
    if (isOpen) {
      claveOperacionRef.current = nuevaClaveOperacion()
    }
  }, [isOpen])

  // Cargar factura al abrir el panel (depende solo de isOpen y facturaId)
  useEffect(() => {
    if (!isOpen || !facturaId) {
      return
    }

    let isMounted = true
    const controller = new AbortController()

    const cargar = async () => {
      setLoading(true)
      setError(null)
      setSubmitting(false)
      try {
        const facturas = await facturaService.listar(controller.signal)
        if (!isMounted) return

        const encontrada = facturas.find(f => f.id === facturaId)
        if (encontrada) {
          setFactura(encontrada)
          setFechaPago(getTodayArgentina())
        } else {
          setError('No se encontró la factura seleccionada.')
        }
      } catch (err) {
        if (!isMounted) return
        if (err instanceof Error && (err.name === 'AbortError' || err.name === 'CanceledError')) {
          return
        }
        setError(getErrorMessage(err, 'No se pudieron cargar los datos de la factura.'))
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    void cargar()

    return () => {
      isMounted = false
      controller.abort()
    }
  }, [isOpen, facturaId])

  const billeterasValidas = useMemo(() => {
    if (!factura) return []
    return billeteras.filter(
      b => b.estado === 'activa' && b.moneda === factura.moneda && admiteUso(b, 'gasto')
    )
  }, [billeteras, factura])

  const principal = useMemo(() => {
    return billeterasValidas.find(b => b.es_principal) || billeterasValidas[0]
  }, [billeterasValidas])

  // La billetera por defecto se elige automáticamente si no hay selección de usuario o ya no es válida
  const selectedBilleteraId = useMemo(() => {
    if (userSelectedBilleteraId && billeterasValidas.some(b => b.id === userSelectedBilleteraId)) {
      return userSelectedBilleteraId
    }
    return principal?.id || ''
  }, [userSelectedBilleteraId, billeterasValidas, principal])

  const walletOptions = useMemo(() => {
    return billeterasValidas.map(b => ({
      value: b.id,
      label: `${nombreCuenta(b)} (${formatMonto(b.saldo_actual, b.moneda)})`,
    }))
  }, [billeterasValidas])

  const handlePagar = useCallback(async () => {
    if (!factura) return

    if (!factura.categoria_id) {
      setError('Falta la categoría para anotarla.')
      return
    }

    if (!selectedBilleteraId) {
      setFieldErrors({ billetera_id: 'Tenés que seleccionar una billetera.' })
      enfocarPrimerError(formRef.current, ['factura-billetera', 'billetera_id'])
      return
    }

    const billeteraElegida = billeteras.find(b => b.id === selectedBilleteraId)
    const metodoPago = billeteraElegida?.es_efectivo ? 'efectivo' : 'debito'

    setSubmitting(true)
    setError(null)
    setFieldErrors({})

    try {
      await transaccionService.createTransaccion({
        tipo: 'egreso',
        monto: Number(factura.monto),
        moneda: factura.moneda,
        descripcion: factura.descripcion,
        categoria_id: factura.categoria_id,
        subcategoria_id: factura.subcategoria_id || null,
        billetera_id: selectedBilleteraId,
        fecha: fechaPago,
        metodo_pago: metodoPago,
        origen: 'manual',
        factura_id: factura.id,
      }, claveOperacionRef.current)

      claveOperacionRef.current = nuevaClaveOperacion()
      sileo.success({ title: 'Factura guardada como gasto.' })
      onClose()
      onSuccess()
    } catch (err: unknown) {
      const campos = erroresPorCampo(err)
      if (Object.keys(campos).length > 0) {
        setFieldErrors(campos)
        const ids = [
          campos.billetera_id ? 'factura-billetera' : '',
          campos.fecha ? 'factura-fecha' : '',
          ...Object.keys(campos),
        ].filter(Boolean)
        enfocarPrimerError(formRef.current, ids)
      } else {
        const axiosErr = err as { response?: { data?: { detail?: string } } }
        const detail = axiosErr?.response?.data?.detail
        setError(
          detail || getErrorMessage(err, 'No se pudo registrar el pago de la factura.')
        )
      }
    } finally {
      setSubmitting(false)
    }
  }, [factura, selectedBilleteraId, billeteras, fechaPago, onClose, onSuccess])

  const handleDescartar = useCallback(async () => {
    if (!factura) return

    setSubmitting(true)
    setError(null)

    try {
      await facturaService.descartar(factura.id)
      sileo.success({ title: 'Factura sacada de tus próximos pagos.' })
      onClose()
      onSuccess()
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { detail?: string } } }
      const detail = axiosErr?.response?.data?.detail
      setError(detail || getErrorMessage(err, 'No se pudo borrar la factura.'))
    } finally {
      setSubmitting(false)
    }
  }, [factura, onClose, onSuccess])

  const handleDesmarcar = useCallback(async () => {
    if (!factura) return

    setSubmitting(true)
    setError(null)

    try {
      await facturaService.desmarcar(factura.id)
      sileo.success({ title: 'Factura pendiente otra vez.' })
      onClose()
      onSuccess()
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { detail?: string } } }
      const detail = axiosErr?.response?.data?.detail
      setError(detail || getErrorMessage(err, 'No se pudo desmarcar la factura.'))
    } finally {
      setSubmitting(false)
    }
  }, [factura, onClose, onSuccess])

  const handleConfirmDelete = useCallback(() => {
    if (!factura) return
    confirm({
      title: '¿Eliminás esta factura?',
      description: 'Sale de tus próximos pagos.',
      variant: 'danger',
      confirmLabel: 'Eliminar factura',
      cancelLabel: 'Cancelar',
      onConfirm: handleDescartar,
    })
  }, [factura, confirm, handleDescartar])

  const categoriaSubcategoria = useMemo(() => {
    if (!factura?.categoria_nombre) return null
    if (factura.subcategoria_nombre) {
      return `${factura.categoria_nombre} · ${factura.subcategoria_nombre}`
    }
    return factura.categoria_nombre
  }, [factura])

  const tituloModal = factura ? `Factura de ${factura.descripcion}` : 'Factura'

  const footerContent = !loading && factura ? (
    factura.pagada_automaticamente ? (
      <ModalFooter
        primary={
          <Button
            variant="secondary"
            onClick={handleDesmarcar}
            loading={submitting}
            fullWidth
          >
            No la pagué
          </Button>
        }
      />
    ) : (
      <ModalFooter
        primary={
          <Button
            variant="primary"
            onClick={handlePagar}
            loading={submitting}
            disabled={billeterasValidas.length === 0}
            fullWidth
          >
            Ya la pagué
          </Button>
        }
      />
    )
  ) : undefined

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={tituloModal}
      size="sm"
      footer={footerContent}
    >
      <div className={styles.container} data-modal-stack>
        {loading && <FacturaPanelSkeleton />}

        {!loading && factura && (
          <>
            <div className={styles.headerMeta}>
              <div className={styles.monto}>
                <MontoFit
                  completo={formatMonto(Number(factura.monto), factura.moneda)}
                  corto={formatMontoCorto(Number(factura.monto), factura.moneda)}
                />
              </div>
              <div className={styles.subMeta}>
                <span>{getVencimientoTexto(factura.fecha_vencimiento)}</span>
                {categoriaSubcategoria && (
                  <>
                    <span className={styles.divider}>•</span>
                    <span>{categoriaSubcategoria}</span>
                  </>
                )}
              </div>
            </div>

            {error && (
              <div className={styles.errorBox} role="alert">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            {factura.pagada_automaticamente ? (
              <div className={styles.autoPagadaBox}>
                <p className={styles.autoPagadaText}>
                  La marqué pagada sola porque cargaste un gasto por el mismo importe.
                </p>
              </div>
            ) : (
              <div ref={formRef} className={styles.formSection} data-modal-block>
                <div className={styles.fieldGroup} data-modal-field>
                  <label className={styles.fieldLabel} htmlFor="factura-billetera">
                    ¿Con qué la pagaste?
                  </label>
                  <SelectInput
                    id="factura-billetera"
                    value={selectedBilleteraId}
                    onChange={(v) => {
                      setUserSelectedBilleteraId(v)
                      if (fieldErrors.billetera_id) {
                        setFieldErrors((prev) => ({ ...prev, billetera_id: '' }))
                      }
                    }}
                    options={walletOptions}
                    error={fieldErrors.billetera_id || null}
                    placeholder="Elegir billetera..."
                    disabled={submitting || billeterasValidas.length === 0}
                  />
                </div>

                <div className={styles.fieldGroup} data-modal-field>
                  <label className={styles.fieldLabel} htmlFor="factura-fecha">
                    Fecha del pago
                  </label>
                  <DateInput
                    id="factura-fecha"
                    name="fecha"
                    value={fechaPago}
                    onChange={(v) => {
                      setFechaPago(v)
                      if (fieldErrors.fecha) {
                        setFieldErrors((prev) => ({ ...prev, fecha: '' }))
                      }
                    }}
                    error={fieldErrors.fecha || null}
                    disabled={submitting}
                  />
                </div>

                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  disabled={submitting}
                  className={styles.btnBorrar}
                  data-modal-delete
                >
                  <Trash2 size={15} />
                  <span>Eliminar factura</span>
                </button>
              </div>
            )}
          </>
        )}

        {!loading && !factura && error && (
          <div className={styles.errorBox} role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}
      </div>
    </Modal>
  )
}

export default FacturaPanel
