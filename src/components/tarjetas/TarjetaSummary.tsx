import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { AlertCircle, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, CreditCard, Calendar, Clock, CheckCircle2 } from '@/components/ui/icons'
import type { TarjetaCredito, ResumenTarjeta, CuotaResumen, Billetera, ItemSaldoArrastrado, PagarTarjetaPayload } from '@/types'
import tarjetaService from '@/services/tarjeta.service'
import notificacionService from '@/services/notificacion.service'
import { nuevaClaveOperacion } from '@/services/api'
import { sileo } from 'sileo'
import { getErrorMessage } from '@/utils/errorMessages'
import { formatFechaCorta, formatMonto, formatMontoCorto } from '@/utils/format'
import {
  Button,
  EmptyState,
  IconButton,
  TarjetaSummarySkeleton,
  TextoConAyuda,
} from '@/components/ui'
import { AYUDAS } from '@/data/ayudas'
import { MontoFit } from '@/components/ui/MontoFit/MontoFit'
import PagarResumenModal from './PagarResumenModal'
import FechasResumenModal from './FechasResumenModal'
import DebitoAutomaticoTarjeta from './DebitoAutomaticoTarjeta'
import { puedeCambiarFechasResumen } from './fechasResumen'
import { claveAvisoImpago } from './avisoImpago'
import {
  monedasParaMostrar,
  monedasParaPagar,
  resumenPagado,
  totalesDeMoneda,
} from './totalesResumen'
import DebitoAutomaticoBadge from '@/components/ui/DebitoAutomaticoBadge/DebitoAutomaticoBadge'
import MovimientoAvatar from '@/components/ui/MovimientoAvatar'
import styles from './TarjetaSummary.module.css'

interface TarjetaSummaryProps {
  tarjeta: TarjetaCredito
  billeteras: Billetera[]
  onRefresh?: () => void
  isExpanded?: boolean
  onToggleExpand?: () => void
}

interface TicketData {
  title: string
  cierre: string
  vencimiento: string
  cuotas: CuotaResumen[]
  itemsSaldoArrastrado?: ItemSaldoArrastrado[]
  pagoMinimoAclaracion?: string
  isPast?: boolean
  pagado?: boolean
  // Multimoneda
  totalARS?: number
  totalUSD?: number
  totalVencidoAnteriorARS?: number
  totalVencidoAnteriorUSD?: number
  saldoArrastradoARS?: number
  saldoArrastradoUSD?: number
  totalAPagarARS?: number
  totalAPagarUSD?: number
  pagoMinimoARS?: number
  pagoMinimoUSD?: number
  cotizacionOficialUSD?: number | null
  porcentajePercepcionUSD?: number | null
  totalEstimadoARSUSD?: number | null
}

const parseLocalDate = (dateStr: string): Date => {
  if (!dateStr) return new Date()
  const cleanDateStr = dateStr.split('T')[0]
  const parts = cleanDateStr.split('-')
  if (parts.length === 3) {
    const year = parseInt(parts[0], 10)
    const month = parseInt(parts[1], 10) - 1
    const day = parseInt(parts[2], 10)
    return new Date(year, month, day)
  }
  return new Date(dateStr)
}

const TarjetaSummary: React.FC<TarjetaSummaryProps> = ({ 
  tarjeta, 
  billeteras, 
  onRefresh,
  isExpanded = false,
  onToggleExpand
}) => {
  const [resumen, setResumen] = useState<ResumenTarjeta | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [slideDir, setSlideDir] = useState<'none' | 'next' | 'prev'>('none')
  const [isPaying, setIsPaying] = useState(false)
  const [isPagarModalOpen, setIsPagarModalOpen] = useState(false)
  const [isFechasModalOpen, setIsFechasModalOpen] = useState(false)
  const [payingTicket, setPayingTicket] = useState<TicketData | null>(null)
  const [payingMoneda, setPayingMoneda] = useState<'ARS' | 'USD'>('ARS')
  const [modalInitialTipoPago, setModalInitialTipoPago] = useState<'total' | 'otro'>('total')
  const [modalInitialMonto, setModalInitialMonto] = useState<number | null>(null)
  const [modalFechaResumen, setModalFechaResumen] = useState<string | undefined>(undefined)
  const [avisoOculto, setAvisoOculto] = useState<string | null>(null)
  const claveOperacionRef = useRef<string>('')

  useEffect(() => {
    if (isPagarModalOpen) {
      claveOperacionRef.current = nuevaClaveOperacion()
    }
  }, [isPagarModalOpen])



  const fetchResumen = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await tarjetaService.getResumenTarjeta(tarjeta.id)
      setResumen(data)
      const actualIdx = data.resumenes_anteriores?.length || 0
      setActiveIndex(actualIdx)
    } catch (err: unknown) {
      console.error('Error fetching resumen:', err)
      setError('Error al cargar resúmenes.')
    } finally {
      setLoading(false)
    }
  }, [tarjeta.id])

  useEffect(() => {
    let ignore = false
    tarjetaService.getResumenTarjeta(tarjeta.id)
      .then(data => {
        if (!ignore) {
          setResumen(data)
          const actualIdx = data.resumenes_anteriores?.length || 0
          setActiveIndex(actualIdx)
        }
      })
      .catch((err: unknown) => {
        if (!ignore) {
          console.error('Error fetching resumen:', err)
          setError('Error al cargar resúmenes.')
        }
      })
      .finally(() => {
        if (!ignore) {
          setLoading(false)
        }
      })
    return () => {
      ignore = true
    }
  }, [tarjeta.id])

  const tickets: TicketData[] = useMemo(() => {
    if (!resumen) return []
    const list: TicketData[] = []

    // 1. Prepend past statements
    if (resumen.resumenes_anteriores) {
      resumen.resumenes_anteriores.forEach(ant => {
        list.push({
          title: ant.mes,
          cierre: ant.fecha_cierre,
          vencimiento: ant.fecha_vencimiento,
          cuotas: ant.cuotas,
          totalARS: ant.total_ars !== undefined ? Number(ant.total_ars) : (ant.moneda === 'ARS' ? Number(ant.total) : 0),
          totalUSD: ant.total_usd !== undefined ? Number(ant.total_usd) : (ant.moneda === 'USD' ? Number(ant.total) : 0),
          isPast: true,
          pagado: ant.pagado
        })
      })
    }

    // 2. Add current statement
    const bARS = resumen.totales_por_moneda?.ARS
    const bUSD = resumen.totales_por_moneda?.USD

    const tPagarARS = bARS ? Number(bARS.total_a_pagar) : (resumen.total_actual_ars !== undefined ? Number(resumen.total_actual_ars) : 0)
    const tPagarUSD = bUSD ? Number(bUSD.total_a_pagar) : (resumen.total_actual_usd !== undefined ? Number(resumen.total_actual_usd) : 0)
    const itemsSaldoArrastrado = resumen.totales_por_moneda
      ? [...(bARS?.items_saldo_arrastrado || []), ...(bUSD?.items_saldo_arrastrado || [])]
      : (resumen.items_saldo_arrastrado || [])

    list.push({
      title: 'Resumen Actual',
      cierre: resumen.fecha_cierre_proximo,
      vencimiento: resumen.fecha_vencimiento_proximo,
      cuotas: resumen.cuotas_resumen_actual,
      itemsSaldoArrastrado,
      pagoMinimoAclaracion: resumen.pago_minimo_aclaracion,
      // Multimoneda
      totalARS: bARS ? Number(bARS.total_cuotas_periodo) : Number(resumen.total_actual_ars || 0),
      totalUSD: bUSD ? Number(bUSD.total_cuotas_periodo) : Number(resumen.total_actual_usd || 0),
      totalVencidoAnteriorARS: bARS ? Number(bARS.total_deuda_vencida_anterior) : 0,
      totalVencidoAnteriorUSD: bUSD ? Number(bUSD.total_deuda_vencida_anterior) : 0,
      saldoArrastradoARS: bARS ? Number(bARS.saldo_arrastrado_impago) : 0,
      saldoArrastradoUSD: bUSD ? Number(bUSD.saldo_arrastrado_impago) : 0,
      totalAPagarARS: tPagarARS,
      totalAPagarUSD: tPagarUSD,
      pagoMinimoARS: bARS ? Number(bARS.pago_minimo_estimado) : 0,
      pagoMinimoUSD: bUSD ? Number(bUSD.pago_minimo_estimado) : 0,
      cotizacionOficialUSD: bUSD?.cotizacion_oficial_estimada,
      porcentajePercepcionUSD: bUSD?.porcentaje_percepcion,
      totalEstimadoARSUSD: bUSD?.total_estimado_ars ? Number(bUSD.total_estimado_ars) : null
    })

    const proxCierre = parseLocalDate(resumen.fecha_cierre_proximo)
    proxCierre.setMonth(proxCierre.getMonth() + 1)
    const proxVenc = parseLocalDate(resumen.fecha_vencimiento_proximo)
    proxVenc.setMonth(proxVenc.getMonth() + 1)

    // 3. Append next statement
    const futARS = Number(resumen.total_siguiente_ars ?? (tarjeta.moneda === 'ARS' ? resumen.total_comprometido_resumen_siguiente : 0))
    const futUSD = Number(resumen.total_siguiente_usd ?? (tarjeta.moneda === 'USD' ? resumen.total_comprometido_resumen_siguiente : 0))

    list.push({
      title: 'Próximo Resumen',
      cierre: proxCierre.toISOString(),
      vencimiento: proxVenc.toISOString(),
      cuotas: resumen.cuotas_resumen_siguiente || [],
      totalARS: futARS,
      totalUSD: futUSD
    })

    return list
  }, [resumen, tarjeta.moneda])

  const currentTicket = tickets[activeIndex]

  const handlePrev = () => {
    if (activeIndex > 0) {
      setSlideDir('prev')
      setActiveIndex(i => i - 1)
    }
  }

  const handleNext = () => {
    if (activeIndex < tickets.length - 1) {
      setSlideDir('next')
      setActiveIndex(i => i + 1)
    }
  }

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '-'
    return formatFechaCorta(dateStr) || '-'
  }

  const isVencePronto = (dateStr: string) => {
    if (!dateStr) return false
    const venc = parseLocalDate(dateStr)
    const hoy = new Date()
    venc.setHours(0, 0, 0, 0)
    hoy.setHours(0, 0, 0, 0)
    const diff = venc.getTime() - hoy.getTime()
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24))
    return days >= 0 && days <= 5
  }

  const handleOpenPagarModal = (ticket: TicketData, moneda: 'ARS' | 'USD' = 'ARS') => {
    setPayingTicket(ticket)
    setPayingMoneda(moneda)
    setModalInitialTipoPago('total')
    setModalInitialMonto(null)
    setModalFechaResumen(ticket.vencimiento)
    setIsPagarModalOpen(true)
  }

  const handlePagarResumenImpagoEntero = () => {
    if (!tarjeta.resumen_impago) return
    const impago = tarjeta.resumen_impago
    const matchingTicket = tickets.find(t => t.vencimiento?.startsWith(impago.vencimiento)) || {
      title: `Resumen ${formatDate(impago.vencimiento)}`,
      cierre: '',
      vencimiento: impago.vencimiento,
      cuotas: [],
      totalARS: impago.moneda === 'ARS' ? impago.monto : 0,
      totalUSD: impago.moneda === 'USD' ? impago.monto : 0,
      isPast: true,
    }
    setPayingTicket(matchingTicket)
    setPayingMoneda((impago.moneda as 'ARS' | 'USD') || 'ARS')
    setModalInitialTipoPago('total')
    setModalInitialMonto(impago.monto)
    setModalFechaResumen(impago.vencimiento)
    setIsPagarModalOpen(true)
  }

  const handlePagarResumenImpagoParcial = () => {
    if (!tarjeta.resumen_impago) return
    const impago = tarjeta.resumen_impago
    const matchingTicket = tickets.find(t => t.vencimiento?.startsWith(impago.vencimiento)) || {
      title: `Resumen ${formatDate(impago.vencimiento)}`,
      cierre: '',
      vencimiento: impago.vencimiento,
      cuotas: [],
      totalARS: impago.moneda === 'ARS' ? impago.monto : 0,
      totalUSD: impago.moneda === 'USD' ? impago.monto : 0,
      isPast: true,
    }
    setPayingTicket(matchingTicket)
    setPayingMoneda((impago.moneda as 'ARS' | 'USD') || 'ARS')
    setModalInitialTipoPago('otro')
    setModalInitialMonto(null)
    setModalFechaResumen(impago.vencimiento)
    setIsPagarModalOpen(true)
  }

  const handleArchivarResumenImpago = async () => {
    if (!tarjeta.resumen_impago) return
    const notifId = tarjeta.resumen_impago.notificacion_id
    setAvisoOculto(claveAvisoImpago(tarjeta.resumen_impago))
    try {
      await notificacionService.archivar(notifId)
    } catch {
      try {
        await notificacionService.delete(notifId)
      } catch {
        // Ignorar
      }
    }
    if (onRefresh) onRefresh()
  }

  const handleConfirmarPago = async (payload: PagarTarjetaPayload) => {
    if (!payingTicket && !modalFechaResumen && !payload.fecha_resumen) return
    setIsPaying(true)
    try {
      const fechaResumenFinal = payload.fecha_resumen || modalFechaResumen || payingTicket?.vencimiento
      const res = await tarjetaService.pagarResumenTarjeta(tarjeta.id, {
        ...payload,
        fecha_resumen: fechaResumenFinal
      }, claveOperacionRef.current)
      claveOperacionRef.current = nuevaClaveOperacion()
      // Aviso de éxito según respuesta del servidor
      if (res?.monto_diferencia && Number(res.monto_diferencia) > 0) {
        const tipoLabel =
          payload.diferencia_tipo === 'cargos_banco'
            ? 'cargos del banco'
            : payload.diferencia_tipo === 'intereses'
              ? 'intereses'
              : 'compras no cargadas'
        const difFmt = formatMonto(res.monto_diferencia, payload.moneda || 'ARS')
        sileo.success({
          title: `Pago del resumen guardado: ${difFmt} quedaron como ${tipoLabel}.`,
        })
      } else {
        sileo.success({ title: 'Pago del resumen guardado.' })
      }
      setIsPagarModalOpen(false)
      setAvisoOculto(claveAvisoImpago(tarjeta.resumen_impago))
      fetchResumen()
      if (onRefresh) onRefresh()
      return res
    } catch (err: unknown) {
      console.error(err)
            sileo.error({
        title: getErrorMessage(err, 'No se pudo guardar el pago del resumen. Probá de nuevo.'),
      })
    } finally {
      setIsPaying(false)
    }
  }

  if (loading) return <TarjetaSummarySkeleton />

  if (error) {
    return (
      <div className={styles.errorContainer}>
        <AlertCircle size={32} color="var(--error)" />
        <p className={styles.errorText}>{error}</p>
        <Button variant="secondary" size="sm" onClick={fetchResumen}>Reintentar</Button>
      </div>
    )
  }

  if (!currentTicket) return null

  const payingTotales = payingTicket ? totalesDeMoneda(payingTicket, payingMoneda) : null
  const totalConsumosCount = currentTicket.cuotas.length + (currentTicket.itemsSaldoArrastrado?.length || 0)

  return (
    <div className={styles.summaryContainer}>
      {/* Aviso Resumen Impago */}
      {tarjeta.resumen_impago && claveAvisoImpago(tarjeta.resumen_impago) !== avisoOculto && (
        <div className={styles.resumenImpagoBanner} role="alert">
          <div className={styles.resumenImpagoContent}>
            <AlertCircle size={18} className={styles.resumenImpagoIcon} />
            <span className={styles.resumenImpagoTexto}>
              {tarjeta.resumen_impago.mensaje || `¿Pagaste el resumen de ${tarjeta.nombre} de ${formatMonto(tarjeta.resumen_impago.monto, tarjeta.resumen_impago.moneda)} que venció el ${formatDate(tarjeta.resumen_impago.vencimiento)}?`}
            </span>
          </div>
          <div className={styles.resumenImpagoActions}>
            <Button
              variant="primary"
              size="sm"
              shape="pill"
              onClick={handlePagarResumenImpagoEntero}
            >
              Sí, entero
            </Button>
            <Button
              variant="secondary"
              size="sm"
              shape="pill"
              onClick={handlePagarResumenImpagoParcial}
            >
              Pagué una parte
            </Button>
            <Button
              variant="ghost"
              size="sm"
              shape="pill"
              onClick={handleArchivarResumenImpago}
            >
              Todavía no
            </Button>
          </div>
        </div>
      )}

      {/* Selector de Mes / Ciclo */}
      <div className={styles.ticketNav}>
        <IconButton
          variant="subtle"
          size="md"
          onClick={handlePrev}
          disabled={activeIndex === 0}
          aria-label="Resumen anterior"
          title="Resumen anterior"
        >
          <ChevronLeft size={16} aria-hidden="true" />
        </IconButton>
        <div className={styles.navCenter}>
          <h4 className={styles.monthTitle}>{currentTicket.title}</h4>
          <div className={styles.fechasBlock}>
            <span className={styles.navSubtitle}>
              {currentTicket.cierre ? (
                <TextoConAyuda
                  texto={
                    `Cierre: ${formatDate(currentTicket.cierre)}` +
                    (currentTicket.vencimiento
                      ? ` • Vence: ${formatDate(currentTicket.vencimiento)}`
                      : '')
                  }
                  ayuda={AYUDAS.cierreVencimiento}
                />
              ) : (
                'Estimación Futura'
              )}
            </span>
            {tarjeta.texto_fechas && (
              <span className={styles.textoFechas}>
                {tarjeta.texto_fechas}
              </span>
            )}
            {puedeCambiarFechasResumen(currentTicket) && (
              <Button
                variant="ghost"
                size="sm"
                shape="pill"
                className={styles.cambiarFechasBtn}
                onClick={() => setIsFechasModalOpen(true)}
              >
                Corregir fechas de este resumen
              </Button>
            )}
            <DebitoAutomaticoTarjeta
              tarjeta={tarjeta}
              billeteras={billeteras}
              vencidoAMano={resumen?.vencido_a_mano}
              onGuardado={() => {
                fetchResumen()
                if (onRefresh) onRefresh()
              }}
            />
          </div>
        </div>
        <IconButton
          variant="subtle"
          size="md"
          onClick={handleNext}
          disabled={activeIndex === tickets.length - 1}
          aria-label="Siguiente resumen"
          title="Siguiente resumen"
        >
          <ChevronRight size={16} aria-hidden="true" />
        </IconButton>
      </div>

      {/* Tarjeta de Resumen */}
      <div
        className={`${styles.summaryCard} ${
          slideDir === 'next'
            ? styles.summarySlideNext
            : slideDir === 'prev'
              ? styles.summarySlidePrev
              : ''
        }`}
        key={activeIndex}
      >
        {/* Lista de consumos (solo cuando está expandido) */}
        {isExpanded && (
          <div className={styles.itemListContainer}>
            <div className={styles.itemsHeaderRow}>
              <span className={styles.itemsHeaderTitle}>Consumos del período</span>
              <span className={styles.itemsCountBadge}>
                {totalConsumosCount} {totalConsumosCount === 1 ? 'ítem' : 'ítems'}
              </span>
            </div>

            <div className={styles.itemList}>
              {/* Saldo Arrastrado / Financiado */}
              {currentTicket.itemsSaldoArrastrado && currentTicket.itemsSaldoArrastrado.length > 0 && (
                currentTicket.itemsSaldoArrastrado.map((item) => (
                  <div key={item.id} className={`${styles.itemRow} ${styles.itemRowFinanciado}`}>
                    <div className={styles.itemMain}>
                      <div className={styles.itemTitleRow}>
                        <span className={styles.itemTitle}>{item.descripcion}</span>
                        <span className={styles.badgeFinanciado}>Financiado</span>
                      </div>
                      <span className={styles.itemSub}>
                        Monto inicial: {formatMonto(item.monto_inicial, item.moneda)} • Saldo impago restante
                      </span>
                    </div>
                    <div className={styles.itemRight}>
                      <MontoFit
                        className={styles.itemMonto}
                        completo={formatMonto(item.monto_restante, item.moneda)}
                        corto={formatMontoCorto(item.monto_restante, item.moneda)}
                      />
                    </div>
                  </div>
                ))
              )}

              {/* Cuotas del período */}
              {currentTicket.cuotas.length > 0 ? (
                currentTicket.cuotas.map((cuota, idx) => (
                  <div key={cuota.id || idx} className={styles.itemRow}>
                    <MovimientoAvatar
                      movimiento={{
                        descripcion: cuota.descripcion,
                        suscripcion_id: cuota.suscripcion_id,
                        subcategoria_nombre: cuota.subcategoria_nombre,
                      }}
                      size={24}
                    />
                    <div className={styles.itemMain}>
                      <div className={styles.itemTitleRow}>
                        <span className={`${styles.itemTitle} ${cuota.pagada ? styles.itemTitlePaid : ''}`}>
                          {cuota.descripcion}
                        </span>
                        {Boolean(cuota.suscripcion_id) && <DebitoAutomaticoBadge />}
                      </div>
                      <span className={styles.itemSub}>
                        Cuota {cuota.numero_cuota}/{cuota.total_cuotas}
                        {(cuota.subcategoria_nombre || 'Otros') !== cuota.descripcion && (
                          <> • {cuota.subcategoria_nombre || 'Otros'}</>
                        )}
                      </span>
                    </div>
                    <div className={styles.itemRight}>
                      <MontoFit
                        className={styles.itemMonto}
                        completo={formatMonto(cuota.monto, cuota.moneda)}
                        corto={formatMontoCorto(cuota.monto, cuota.moneda)}
                      />
                    </div>
                  </div>
                ))
              ) : (!currentTicket.itemsSaldoArrastrado || currentTicket.itemsSaldoArrastrado.length === 0) ? (
                <EmptyState
                  variant="compact"
                  icon={CreditCard}
                  title="Sin movimientos en este período"
                />
              ) : null}
            </div>
          </div>
        )}

        {/* Totales y Liquidación */}
        <div className={styles.summaryFooter}>
          {(() => {
            const monedas = monedasParaMostrar(currentTicket)

            if (monedas.length === 2) {
              const totARS = totalesDeMoneda(currentTicket, 'ARS')
              const totUSD = totalesDeMoneda(currentTicket, 'USD')

              return (
                <div className={styles.bimonedaContainer}>
                  {/* Bloque Pesos */}
                  <div className={styles.monedaBlock}>
                    <div className={styles.monedaMainRow}>
                      <div className={styles.monedaBadgeGroup}>
                        <span className={styles.monedaBadge}>Pesos</span>
                        <span className={styles.heroTotalLabel}>Total a pagar</span>
                      </div>
                      <MontoFit
                        className={styles.heroTotalValue}
                        completo={formatMonto(totARS.aPagar, 'ARS')}
                        corto={formatMontoCorto(totARS.aPagar, 'ARS')}
                      />
                    </div>

                    {/* Solo mostrar desglose si hay deuda anterior o saldo financiado */}
                    {(totARS.vencidoAnterior > 0 || totARS.saldoArrastrado > 0) && (
                      <div className={styles.breakdownList}>
                        <div className={styles.breakdownRow}>
                          <span>Cuotas del período</span>
                          <span>{formatMonto(totARS.periodo, 'ARS')}</span>
                        </div>
                        {totARS.vencidoAnterior > 0 && (
                          <div className={styles.breakdownRow}>
                            <span>Deuda anterior</span>
                            <span className={styles.debtValue}>+{formatMonto(totARS.vencidoAnterior, 'ARS')}</span>
                          </div>
                        )}
                        {totARS.saldoArrastrado > 0 && (
                          <div className={styles.breakdownRow}>
                            <span>Saldo financiado</span>
                            <span className={styles.debtValue}>+{formatMonto(totARS.saldoArrastrado, 'ARS')}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {totARS.pagoMinimo > 0 && (
                      <div className={styles.minimoRow}>
                        <span className={styles.minimoLabel}>
                          Pago mínimo
                          <span className={styles.minimoTag}>Estimado</span>
                        </span>
                        <span className={styles.minimoVal}>{formatMonto(totARS.pagoMinimo, 'ARS')}</span>
                      </div>
                    )}
                  </div>

                  <div className={styles.bimonedaDivider} />

                  {/* Bloque Dólares */}
                  <div className={styles.monedaBlock}>
                    <div className={styles.monedaMainRow}>
                      <div className={styles.monedaBadgeGroup}>
                        <span className={styles.monedaBadge}>Dólares</span>
                        <span className={styles.heroTotalLabel}>Total a pagar</span>
                      </div>
                      <MontoFit
                        className={styles.heroTotalValue}
                        completo={formatMonto(totUSD.aPagar, 'USD')}
                        corto={formatMontoCorto(totUSD.aPagar, 'USD')}
                      />
                    </div>

                    {/* Solo mostrar desglose si hay deuda anterior o saldo financiado */}
                    {(totUSD.vencidoAnterior > 0 || totUSD.saldoArrastrado > 0) && (
                      <div className={styles.breakdownList}>
                        <div className={styles.breakdownRow}>
                          <span>Cuotas del período</span>
                          <span>{formatMonto(totUSD.periodo, 'USD')}</span>
                        </div>
                        {totUSD.vencidoAnterior > 0 && (
                          <div className={styles.breakdownRow}>
                            <span>Deuda anterior</span>
                            <span className={styles.debtValue}>+{formatMonto(totUSD.vencidoAnterior, 'USD')}</span>
                          </div>
                        )}
                        {totUSD.saldoArrastrado > 0 && (
                          <div className={styles.breakdownRow}>
                            <span>Saldo financiado</span>
                            <span className={styles.debtValue}>+{formatMonto(totUSD.saldoArrastrado, 'USD')}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {((currentTicket.totalEstimadoARSUSD !== undefined && currentTicket.totalEstimadoARSUSD !== null) ||
                      totUSD.pagoMinimo > 0) && (
                      <div className={styles.monedaSubRow}>
                        {currentTicket.totalEstimadoARSUSD !== undefined && currentTicket.totalEstimadoARSUSD !== null && (
                          <div className={styles.monedaEstimacionRow}>
                            <span className={styles.monedaEstimacionVal}>
                              ≈ {formatMonto(currentTicket.totalEstimadoARSUSD, 'ARS')}
                            </span>
                            <span className={styles.monedaEstimacionTag}>
                              (Oficial ${currentTicket.cotizacionOficialUSD || ''} + {currentTicket.porcentajePercepcionUSD ?? 30}%)
                            </span>
                          </div>
                        )}
                        {totUSD.pagoMinimo > 0 && (
                          <div className={styles.minimoRow}>
                            <span className={styles.minimoLabel}>
                              Pago mínimo
                              <span className={styles.minimoTag}>Estimado</span>
                            </span>
                            <span className={styles.minimoVal}>{formatMonto(totUSD.pagoMinimo, 'USD')}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )
            }

            const ticketMoneda = monedas[0] ?? tarjeta.moneda
            const tot = totalesDeMoneda(currentTicket, ticketMoneda)
            const hasPriorDebt = tot.vencidoAnterior > 0
            const hasRefinanced = tot.saldoArrastrado > 0
            const hasBreakdown = hasPriorDebt || hasRefinanced

            return (
              <div className={styles.singleMonedaBlock}>
                {/* Desglose solo si hay diferencias reales que justifiquen sumar */}
                {hasBreakdown && (
                  <div className={styles.breakdownList}>
                    <div className={styles.breakdownRow}>
                      <span>Cuotas del período</span>
                      <span>{formatMonto(tot.periodo, ticketMoneda)}</span>
                    </div>
                    {hasPriorDebt && (
                      <div className={styles.breakdownRow}>
                        <span>Deuda anterior</span>
                        <span className={styles.debtValue}>+{formatMonto(tot.vencidoAnterior, ticketMoneda)}</span>
                      </div>
                    )}
                    {hasRefinanced && (
                      <div className={styles.breakdownRow}>
                        <span>Saldo financiado</span>
                        <span className={styles.debtValue}>+{formatMonto(tot.saldoArrastrado, ticketMoneda)}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Total principal unificado */}
                <div className={styles.heroTotalRow}>
                  <span className={styles.heroTotalLabel}>Total a pagar</span>
                  <MontoFit
                    className={styles.heroTotalValue}
                    completo={formatMonto(tot.aPagar, ticketMoneda)}
                    corto={formatMontoCorto(tot.aPagar, ticketMoneda)}
                  />
                </div>

                {ticketMoneda === 'USD' && currentTicket.totalEstimadoARSUSD !== undefined && currentTicket.totalEstimadoARSUSD !== null && (
                  <div className={styles.monedaEstimacionRow}>
                    <span className={styles.monedaEstimacionVal}>
                      ≈ {formatMonto(currentTicket.totalEstimadoARSUSD, 'ARS')}
                    </span>
                    <span className={styles.monedaEstimacionTag}>
                      (Oficial ${currentTicket.cotizacionOficialUSD || ''} + {currentTicket.porcentajePercepcionUSD ?? 30}%)
                    </span>
                  </div>
                )}

                {tot.pagoMinimo > 0 && (
                  <div className={styles.minimoRow}>
                    <span className={styles.minimoLabel}>
                      Pago mínimo
                      <span className={styles.minimoTag}>Estimado</span>
                    </span>
                    <span className={styles.minimoVal}>
                      {formatMonto(tot.pagoMinimo, ticketMoneda)}
                    </span>
                  </div>
                )}
              </div>
            )
          })()}
          
          {(() => {
            const monedasMostradas = monedasParaMostrar(currentTicket)
            const isPaid = resumenPagado(currentTicket)
            const paraPagar = monedasParaPagar(currentTicket)
            const sinNadaParaPagar = !isPaid && monedasMostradas.length === 0
            const esUrgente = isVencePronto(currentTicket.vencimiento) && !sinNadaParaPagar

            return (
              <>
                {/* Fila de Vencimiento */}
                {currentTicket.vencimiento && (
                  <div className={`${styles.vencimientoRow} ${esUrgente ? styles.vencimientoUrgent : ''}`}>
                    <div className={styles.vencimientoLeft}>
                      {esUrgente ? (
                        <Clock size={14} className={styles.vencimientoIcon} />
                      ) : (
                        <Calendar size={14} className={styles.vencimientoIcon} />
                      )}
                      <span className={styles.vencimientoLabel}>Vencimiento</span>
                    </div>
                    <span className={styles.vencimientoValue}>
                      {formatDate(currentTicket.vencimiento)}
                      {esUrgente && (
                        <span className={styles.urgentBadge}>¡Próximo!</span>
                      )}
                    </span>
                  </div>
                )}

                {/* Botones de Pago */}
                {(currentTicket.isPast || currentTicket.title === 'Resumen Actual') && (
                  (() => {
                    if (isPaid) {
                      return (
                        <div className={styles.paidBadge}>
                          <CheckCircle2 size={16} strokeWidth={2.5} />
                          <span>Resumen Pagado</span>
                        </div>
                      )
                    }

                    if (paraPagar.length === 0) {
                      return (
                        <div className={styles.sinDeudaText}>
                          No hay nada para pagar en este resumen.
                        </div>
                      )
                    }

                    if (monedasMostradas.length === 2) {
                      return (
                        <div className={styles.buttonsRow}>
                          {paraPagar.includes('ARS') && (
                            <Button
                              variant="primary"
                              size="md"
                              fullWidth
                              loading={isPaying}
                              onClick={() => handleOpenPagarModal(currentTicket, 'ARS')}
                            >
                              Pagar Pesos
                            </Button>
                          )}
                          {paraPagar.includes('USD') && (
                            <Button
                              variant="primary"
                              size="md"
                              fullWidth
                              loading={isPaying}
                              className={styles.payUsdTone}
                              onClick={() => handleOpenPagarModal(currentTicket, 'USD')}
                            >
                              Pagar Dólares
                            </Button>
                          )}
                        </div>
                      )
                    }

                    const targetMoneda = paraPagar[0]
                    return (
                      <Button
                        variant="primary"
                        size="md"
                        fullWidth
                        loading={isPaying}
                        onClick={() => handleOpenPagarModal(currentTicket, targetMoneda)}
                      >
                        {targetMoneda === 'USD' ? 'Pagar Dólares' : 'Pagar Tarjeta'}
                      </Button>
                    )
                  })()
                )}
              </>
            )
          })()}

          {/* Toggle Expandir / Contraer */}
          {onToggleExpand && (
            <div className={styles.expandWrap}>
              <Button
                variant="ghost"
                size="sm"
                fullWidth
                rightIcon={isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                onClick={onToggleExpand}
              >
                {isExpanded
                  ? 'Ocultar detalle'
                  : `Ver detalle (${totalConsumosCount} ${totalConsumosCount === 1 ? 'consumo' : 'consumos'})`}
              </Button>
            </div>
          )}
        </div>
      </div>

      {payingTicket && payingTotales && (
        <PagarResumenModal
          isOpen={isPagarModalOpen}
          onClose={() => {
            setIsPagarModalOpen(false)
            setModalInitialTipoPago('total')
            setModalInitialMonto(null)
            setModalFechaResumen(undefined)
          }}
          tarjeta={tarjeta}
          monedaAPagar={payingMoneda}
          billeteras={billeteras}
          fechaResumen={modalFechaResumen || payingTicket.vencimiento}
          initialTipoPago={modalInitialTipoPago}
          initialMonto={modalInitialMonto}
          totalAPagar={payingTotales.aPagar}
          cuotasPeriodo={payingTotales.periodo}
          deudaVencidaAnterior={payingTotales.vencidoAnterior}
          saldoArrastrado={payingTotales.saldoArrastrado}
          pagoMinimoEstimado={payingTotales.pagoMinimo}
          pagoMinimoAclaracion={payingTicket.pagoMinimoAclaracion}
          onConfirm={handleConfirmarPago}
          isPaying={isPaying}
        />
      )}

      {currentTicket && puedeCambiarFechasResumen(currentTicket) && (
        <FechasResumenModal
          isOpen={isFechasModalOpen}
          onClose={() => setIsFechasModalOpen(false)}
          tarjetaId={tarjeta.id}
          cierreActual={currentTicket.cierre}
          vencimientoActual={currentTicket.vencimiento}
          onGuardado={() => {
            fetchResumen()
            if (onRefresh) onRefresh()
          }}
        />
      )}
    </div>
  )
}

export default TarjetaSummary
