import { useEffect, useState } from 'react'
import { ChevronDown, ChevronUp, Minus, Plus } from '@/components/ui/icons'
import { Button } from '@/components/ui'
import movimientoService from '@/services/movimiento.service'
import type { GoalCuenta } from '@/types/goals'
import type { MovimientoItem } from '@/types/movimiento'
import { formatFechaCorta, formatMonto } from '@/utils/format'
import styles from './GoalDetailModal.module.css'

const VISIBLES = 5

interface Fila {
  item: MovimientoItem
  cuenta: string
}

/** Los pases no figuran en la meta: acá se ve lo que se movió en sus cuentas. */
export default function MovimientosDeCuentas({ cuentas }: { cuentas: GoalCuenta[] }) {
  const [filas, setFilas] = useState<Fila[] | null>(null)
  const [todas, setTodas] = useState(false)
  const clave = cuentas.map(c => `${c.billetera_id}:${c.saldo_actual}`).join('|')

  useEffect(() => {
    const controller = new AbortController()
    const traer = async () => {
      try {
        const porCuenta = await Promise.all(
          cuentas.map(async c => {
            const res = await movimientoService.getMovimientos(
              { modo: 'billetera', billetera_id: c.billetera_id, skip: 0, limit: 20 },
              controller.signal
            )
            return res.items
              .filter(item => item.clase !== 'saldo_inicial')
              .map(item => ({ item, cuenta: c.nombre_visible }))
          })
        )
        if (controller.signal.aborted) return
        setFilas(porCuenta.flat().sort((a, b) => b.item.fecha.localeCompare(a.item.fecha)))
      } catch {
        if (!controller.signal.aborted) setFilas([])
      }
    }
    void traer()
    return () => controller.abort()
    // La clave cambia si se une, se separa o se mueve plata de alguna cuenta
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave])

  if (!filas) return null

  const visibles = todas ? filas : filas.slice(0, VISIBLES)

  return (
    <div className={styles.movementsSection}>
      <div className={styles.sectionHeader}>
        <div className={styles.titleWithBadge}>
          <h3 className={styles.sectionTitle}>Movimientos de sus cuentas</h3>
        </div>
      </div>

      {filas.length === 0 ? (
        <p className={styles.emptyMovSubtitle}>Todavía no se movió plata en estas cuentas.</p>
      ) : (
        <div className={styles.movementsList}>
          {visibles.map(({ item, cuenta }) => {
            const entra = item.sentido === 'entra'
            const signo = entra ? '+' : item.sentido === 'sale' ? '-' : ''
            const titulo = item.descripcion || item.etiqueta
            return (
              <div key={`${item.clase}-${item.id}-${cuenta}`} className={styles.movementItem}>
                <div
                  className={`${styles.movIconWrap} ${
                    entra ? styles.movIconAporte : styles.movIconRetiro
                  }`}
                >
                  {entra
                    ? <Plus size={13} strokeWidth={2.5} />
                    : <Minus size={13} strokeWidth={2.5} />}
                </div>
                <div className={styles.movDetails}>
                  <span className={styles.movTitle} title={titulo}>{titulo}</span>
                  <span className={styles.movMeta} title={cuenta}>
                    {cuenta} · {formatFechaCorta(item.fecha)}
                  </span>
                </div>
                <div className={styles.movAmountGroup}>
                  <span
                    className={`${styles.movAmount} ${
                      entra ? styles.amountPositive : styles.amountNegative
                    }`}
                  >
                    {signo}{formatMonto(item.monto, item.moneda)}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {filas.length > VISIBLES && (
        <Button
          variant="secondary"
          size="sm"
          fullWidth
          leftIcon={todas ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          onClick={() => setTodas(v => !v)}
        >
          {todas
            ? 'Mostrar menos'
            : `Mostrar ${filas.length - VISIBLES} ${filas.length - VISIBLES === 1 ? 'movimiento más' : 'movimientos más'}`}
        </Button>
      )}
    </div>
  )
}
