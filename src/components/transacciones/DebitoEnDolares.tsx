import { useRef } from 'react'
import { formatMonto } from '@/utils/format'
import { TextoConAyuda } from '@/components/ui'
import { AYUDAS } from '@/data/ayudas'
import MontoInput from '@/components/ui/MontoInput/MontoInput'
import { textosDelCambio } from './pasosTransaccion'
import { useDebitoEnDolares } from './useDebitoEnDolares'
import styles from './DebitoEnDolares.module.css'

interface DebitoEnDolaresProps {
  montoUsd: number | null
  montoPesos: number | null
  billeteraNombre?: string
  descripcion?: string
  categoriaNombre?: string
  conPercepcion?: boolean
  fecha?: string
  transaccionId?: string
  /** Pesos que calculó la app; onChangeMontoPesos son los que escribe la persona */
  onSugerirPesos: (monto: number | null) => void
  onChangeMontoPesos: (monto: number | null) => void
  autoFocus?: boolean
}

export function DebitoEnDolares({
  montoUsd,
  montoPesos,
  billeteraNombre,
  conPercepcion = true,
  fecha,
  transaccionId,
  onSugerirPesos,
  onChangeMontoPesos,
  autoFocus = false,
}: DebitoEnDolaresProps) {
  const prevMontoUsdRef = useRef(montoUsd)

  const { cotizacion, cotizacionTarjeta, percepcion, montoPesosSugerido, origen, loading, sinCotizacion } = useDebitoEnDolares({
    montoUsd,
    enabled: Boolean(montoUsd && montoUsd > 0),
    conPercepcion,
    fecha,
    transaccionId,
    onMontoPesosCalculado: (sugerido) => {
      // Si el monto USD cambió o si todavía no hay monto en pesos asignado, aplicar sugerido
      if (montoUsd !== prevMontoUsdRef.current || montoPesos === null || montoPesos === 0) {
        prevMontoUsdRef.current = montoUsd
        onSugerirPesos(sugerido)
      }
    },
  })

  const incluyePercepcion = conPercepcion || (origen === 'dia' && percepcion > 0)
  const cotizacionAplicada = incluyePercepcion
    ? cotizacionTarjeta
    : (cotizacion ?? cotizacionTarjeta)

  const cambio = textosDelCambio(origen, fecha)
  const esMontoSugerido =
    montoPesosSugerido != null && montoPesos === montoPesosSugerido

  const handleRestablecerSugerido = () => {
    if (montoPesosSugerido != null) {
      onSugerirPesos(montoPesosSugerido)
    }
  }

  return (
    <div className={styles.container}>
      {/* 1. Encabezado limpio con contexto y estado */}
      <div className={styles.headerRow}>
        <div className={styles.labelGroup}>
          <span className={styles.fieldLabel}>
            <TextoConAyuda
              texto="Monto debitado en pesos"
              ayuda={AYUDAS.gastoEnDolares}
            />
          </span>
          {billeteraNombre && (
            <span className={styles.walletHint}>
              en {billeteraNombre}
            </span>
          )}
        </div>

        {montoPesosSugerido != null && (
          <span
            className={esMontoSugerido ? styles.badgeSugerido : styles.badgeModificado}
            title={esMontoSugerido ? cambio.titulo : 'Monto editado manualmente'}
          >
            {esMontoSugerido ? cambio.insignia : 'Modificado'}
          </span>
        )}
      </div>

      {/* 2. Tarjeta unificada: MontoInput arriba + Detalle de conversión abajo */}
      <div className={styles.unifiedCard}>
        {/* Entrada principal del monto en pesos */}
        <div className={styles.inputArea}>
          <MontoInput
            value={montoPesos}
            onChange={onChangeMontoPesos}
            moneda="ARS"
            placeholder="0"
            autoFocus={autoFocus}
            allowDecimals={false}
            className={styles.montoOverride}
          />
        </div>

        <div className={styles.cardDivider} />

        {/* Explicación de cómo se calcula este monto */}
        <div className={styles.calculationArea}>
          {loading ? (
            <div className={styles.loadingRow}>
              <span className={styles.pulseDot} />
              <span>Calculando cotización estimada {cambio.dia}...</span>
            </div>
          ) : cotizacion != null && cotizacionAplicada != null ? (
            <div className={styles.calcBody}>
              <div className={styles.formulaRow}>
                <div className={styles.formulaText}>
                  <span>
                    <strong>US$ {montoUsd}</strong> × <strong>{formatMonto(cotizacionAplicada)}</strong>
                  </span>
                  {origen === 'dia' && (
                    <span className={styles.formulaTag}>
                      {incluyePercepcion ? 'dólar tarjeta' : 'dólar oficial'}
                    </span>
                  )}
                </div>

                {!esMontoSugerido && montoPesosSugerido != null && (
                  <button
                    type="button"
                    className={styles.resetBtn}
                    onClick={handleRestablecerSugerido}
                  >
                    ↺ Volver al sugerido ({formatMonto(montoPesosSugerido)})
                  </button>
                )}
              </div>

              {origen === 'dia' && (
                <div className={styles.rateDetailRow}>
                  {incluyePercepcion ? (
                    <span>
                      Oficial <strong>{formatMonto(cotizacion)}</strong> + <strong>{percepcion}%</strong> de percepción
                    </span>
                  ) : (
                    <span>La percepción va aparte, en su propio movimiento.</span>
                  )}
                </div>
              )}

              <p className={styles.disclaimerText}>
                {cambio.aclaracion}
              </p>
            </div>
          ) : (
            <div className={styles.fallbackRow}>
              <span>
                {sinCotizacion
                  ? `No se pudo obtener la cotización oficial ${cambio.dia}. ` +
                    'Ingresá el monto que figura en tu homebanking.'
                  : 'Ingresá el importe en pesos que te debitó el banco.'}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default DebitoEnDolares
