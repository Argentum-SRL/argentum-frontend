import type { ReactNode } from 'react'
import ViewerKpisBlock from './ViewerKpisBlock'
import EvolucionCiclosCard from './EvolucionCiclosCard'
import DesgloseCategoriasCard from './DesgloseCategoriasCard'
import ComparativaCiclosCard from './ComparativaCiclosCard'
import ProyeccionCuotasCard from './ProyeccionCuotasCard'
import type { AnalisisQueryParams, AnalisisResumenResponse } from '@/services/analisis.service'
import styles from './MisInformesTab.module.css'

interface InformeVisorContenidoProps {
  tiposActivos: string[]
  visorData: AnalisisResumenResponse | null
  monedaVis: 'ARS' | 'USD'
  visorQueryParams: AnalisisQueryParams
  visorCicloA?: string
  visorCicloB?: string
  onCiclosChange: (a: string, b: string) => void
  visorMeses: number
  onMesesChange: (meses: number) => void
  mobileActionsSlot?: ReactNode
}

/**
 * Renderiza los bloques configurados dentro del visor de un informe personalizado.
 */
export default function InformeVisorContenido({
  tiposActivos,
  visorData,
  monedaVis,
  visorQueryParams,
  visorCicloA,
  visorCicloB,
  onCiclosChange,
  visorMeses,
  onMesesChange,
  mobileActionsSlot,
}: InformeVisorContenidoProps) {
  return (
    <div className={styles.viewerBlocks}>
      {tiposActivos.includes('kpis') && visorData && (
        <ViewerKpisBlock visorData={visorData} monedaVis={monedaVis} />
      )}

      {mobileActionsSlot}

      {tiposActivos.includes('evolucion_ciclos') && visorData && (
        <EvolucionCiclosCard
          serie={visorData.serie_ciclos}
          monedaVisual={monedaVis}
          promedioHistoricoGastos={visorData.kpis.promedio_gasto_ciclo ?? null}
          collapsible
        />
      )}

      {tiposActivos.includes('desglose_categorias') && visorData && (
        <DesgloseCategoriasCard
          categorias={visorData.desglose_categorias}
          deudas={visorData.deudas}
          monedaVisual={monedaVis}
          gastoTotal={visorData.kpis.gastos_totales}
          queryParams={visorQueryParams}
          collapsible
        />
      )}

      {tiposActivos.includes('comparativa_ciclos') && (
        <ComparativaCiclosCard
          queryParams={visorQueryParams}
          monedaVisual={monedaVis}
          cicloA={visorCicloA}
          cicloB={visorCicloB}
          onCiclosChange={onCiclosChange}
          collapsible
        />
      )}

      {tiposActivos.includes('proyeccion_cuotas') && (
        <ProyeccionCuotasCard
          monedaModo={visorQueryParams.moneda_modo ?? 'solo_ars'}
          monedaVisual={monedaVis}
          billeteraId={visorQueryParams.billetera_id}
          tarjetaId={visorQueryParams.tarjeta_id}
          horizonteExterno={String(visorMeses) as '6' | '12'}
          onHorizonteChange={(h) => onMesesChange(h === '12' ? 12 : 6)}
          collapsible
        />
      )}
    </div>
  )
}
