import React, { useEffect, useState } from 'react'
import type { PresionFuturaData } from '@/types'
import tarjetaService from '@/services/tarjeta.service'
import { CreditCard, Calendar } from '@/components/ui/icons'
import { formatMonto, formatMontoCorto } from '@/utils/format'
import { MontoFit } from '@/components/ui/MontoFit/MontoFit'
import { Skeleton } from '@/components/ui'
import styles from './PresionFuturaCard.module.css'

interface Props {
  tarjetaId?: string
  tarjetaNombre?: string
  meses?: number
}

const ProgressBar: React.FC<{ proporcion: number }> = ({ proporcion }) => {
  const ref = React.useRef<HTMLDivElement>(null)

  React.useLayoutEffect(() => {
    if (ref.current) {
      const pct = Math.min(100, Math.max(proporcion, 3))
      ref.current.style.transform = `translateX(calc(-100% + ${pct}%))`
    }
  }, [proporcion])

  return (
    <div className={styles.barTrack}>
      <div ref={ref} className={styles.barFill} />
    </div>
  )
}

export const PresionFuturaCard: React.FC<Props> = ({ 
  tarjetaId, 
  tarjetaNombre, 
  meses = 6 
}) => {
  const [data, setData] = useState<PresionFuturaData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [prevMeses, setPrevMeses] = useState(meses)
  const [prevTarjetaId, setPrevTarjetaId] = useState(tarjetaId)

  if (meses !== prevMeses || tarjetaId !== prevTarjetaId) {
    setPrevMeses(meses)
    setPrevTarjetaId(tarjetaId)
    setLoading(true)
    setError(false)
  }

  useEffect(() => {
    const controller = new AbortController()

    tarjetaService
      .getPresionFutura(meses, controller.signal, tarjetaId)
      .then((d) => {
        if (d) {
          setData(d)
        }
      })
      .catch((err) => {
        if (err.name === 'AbortError' || err.name === 'CanceledError') return
        console.error('Error loading future financial pressure:', err)
        setError(true)
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      })

    return () => {
      controller.abort()
    }
  }, [meses, tarjetaId])

  const filteredData = data

  if (loading) {
    return <PresionFuturaSkeleton />
  }

  if (error || !filteredData) {
    return null
  }

  const totalComprometidoArs = filteredData.total_comprometido.ars
  const totalComprometidoUsd = filteredData.total_comprometido.usd

  const hasArs = totalComprometidoArs > 0
  const hasUsd = totalComprometidoUsd > 0

  if (!hasArs && !hasUsd) {
    return (
      <div className={styles.emptyCard}>
        <div className={styles.emptyIconCircle}>
          <CreditCard size={18} strokeWidth={2} className={styles.emptyIcon} />
        </div>
        <div className={styles.emptyInfo}>
          <span className={styles.emptyTitle}>Sin cuotas pendientes</span>
          <span className={styles.emptyDesc}>
            {tarjetaNombre 
              ? `"${tarjetaNombre}" no tiene cuotas a vencer en los próximos ${meses} meses.` 
              : `No hay compras en cuotas registradas para los próximos ${meses} meses.`}
          </span>
        </div>
      </div>
    )
  }

  const renderCard = (moneda: 'ARS' | 'USD') => {
    const totalComprometido = moneda === 'ARS' ? totalComprometidoArs : totalComprometidoUsd
    const key = moneda === 'ARS' ? 'ars' : 'usd'
    const mesesConCuotas = filteredData.meses.filter(m => (m.total[key] || 0) > 0)
    if (mesesConCuotas.length === 0) return null

    const maxMonto = Math.max(...mesesConCuotas.map(m => m.total[key] || 0), 1)
    const totalRedondeado = Math.round(totalComprometido)

    const subtitleText = `${tarjetaNombre ? `${tarjetaNombre} · ` : ''}Compromiso de pago en ${moneda === 'ARS' ? 'pesos' : 'dólares'}`

    return (
      <div className={styles.card}>
        {/* Header con resumen métrico */}
        <div className={styles.cardHeader}>
          <div className={styles.headerLeft}>
            <div className={styles.titleRow}>
              <Calendar size={15} className={styles.headerIcon} />
              <h3 className={styles.cardTitle}>
                Cuotas futuras {hasArs && hasUsd ? `(${moneda === 'ARS' ? 'Pesos' : 'Dólares'})` : ''}
              </h3>
              <span className={styles.mesesTag}>Próximos {meses} meses</span>
            </div>
            <p className={styles.cardSubtitle} title={subtitleText}>
              {subtitleText}
            </p>
          </div>

          <div className={styles.headerRight}>
            <span className={styles.totalLabel}>Total comprometido</span>
            <MontoFit
              className={styles.totalValue}
              completo={formatMonto(totalRedondeado, moneda)}
              corto={formatMontoCorto(totalRedondeado, moneda)}
            />
          </div>
        </div>

        {/* Lista de meses con barras de avance */}
        <div className={styles.monthsList}>
          {mesesConCuotas.map(mes => {
            const mesTotal = mes.total[key] || 0
            const mesRedondeado = Math.round(mesTotal)
            const porcentaje = maxMonto > 0 ? (mesTotal / maxMonto) * 100 : 0

            return (
              <div key={`${mes.anio}-${mes.mes}`} className={styles.monthRow}>
                <div className={styles.monthLabelCol}>
                  <span className={styles.monthLabel}>{mes.mes_label}</span>
                </div>

                <div className={styles.barArea}>
                  <ProgressBar proporcion={porcentaje} />
                </div>

                <div className={styles.monthTotalCol}>
                  <MontoFit
                    className={styles.monthTotal}
                    completo={formatMonto(mesRedondeado, moneda)}
                    corto={formatMontoCorto(mesRedondeado, moneda)}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div className={styles.summaryContainer}>
      <div className={styles.summaryContainerMulti}>
        {hasArs && renderCard('ARS')}
        {hasUsd && renderCard('USD')}
      </div>
    </div>
  )
}

const PresionFuturaSkeleton: React.FC = () => (
  <div
    role="status"
    aria-label="Cargando proyección de cuotas..."
    className={styles.summaryContainer}
  >
    <div className={styles.skeletonCard} aria-hidden="true">
      <div className={styles.cardHeader}>
        <div className={styles.headerLeft}>
          <Skeleton variant="text" width="45%" height={14} />
          <Skeleton variant="text" width="65%" height={11} />
        </div>
        <div className={styles.headerRight}>
          <Skeleton variant="text" width={70} height={10} />
          <Skeleton variant="text" width={80} height={14} />
        </div>
      </div>
      <div className={styles.monthsList}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className={styles.monthRow}>
            <Skeleton variant="text" width={50} height={12} />
            <Skeleton variant="rounded" width="100%" height={7} borderRadius={9999} style={{ flex: 1 }} />
            <Skeleton variant="text" width={65} height={12} />
          </div>
        ))}
      </div>
    </div>
  </div>
)
