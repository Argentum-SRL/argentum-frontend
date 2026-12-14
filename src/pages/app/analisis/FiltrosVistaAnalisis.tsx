import { Sparkles } from '@/components/ui/icons'
import { AyudaBoton, Button } from '@/components/ui'
import { AYUDAS } from '@/data/ayudas'
import SegmentedControl from '@/components/ui/SegmentedControl'
import type { VistaActivaAnalisis } from './filtrosAnalisis'
import SelectorMontos from './SelectorMontos'
import styles from './FiltrosAnalisis.module.css'

export interface FiltrosVistaAnalisisProps {
  vista: VistaActivaAnalisis
  modoEvolucion?: 'combinado' | 'barras' | 'lineas'
  onModoEvolucionChange?: (m: 'combinado' | 'barras' | 'lineas') => void
  modoBarrasCustom?: 'separadas' | 'apiladas'
  onModoBarrasCustomChange?: (m: 'separadas' | 'apiladas') => void
  cantidadSeriesPersonalizadas?: number
  onOpenEditorSeries?: () => void
  esModoPersonalizado?: boolean
  onResetSeries?: () => void
  agruparPor?: 'rubro' | 'comercio'
  onAgruparPorChange?: (modo: 'rubro' | 'comercio') => void
  modoCategorias?: 'barras' | 'dona' | 'ranking'
  onModoCategoriasChange?: (modo: 'barras' | 'dona' | 'ranking') => void
  modoComparativa?: 'diferencias' | 'grafico'
  onModoComparativaChange?: (modo: 'diferencias' | 'grafico') => void
  horizonteProyeccion?: '6' | '12'
  onHorizonteProyeccionChange?: (h: '6' | '12') => void
  vistaProyeccion?: 'grafico' | 'planes'
  onVistaProyeccionChange?: (v: 'grafico' | 'planes') => void
  pesosDeHoy?: boolean
  onPesosDeHoyChange?: (valor: boolean) => void
  pesosDeHoyDisponible?: boolean
}

export default function FiltrosVistaAnalisis({
  vista,
  modoEvolucion = 'combinado',
  onModoEvolucionChange,
  modoBarrasCustom = 'separadas',
  onModoBarrasCustomChange,
  cantidadSeriesPersonalizadas = 0,
  onOpenEditorSeries,
  esModoPersonalizado = false,
  onResetSeries,
  agruparPor = 'rubro',
  onAgruparPorChange,
  modoCategorias = 'barras',
  onModoCategoriasChange,
  modoComparativa = 'diferencias',
  onModoComparativaChange,
  horizonteProyeccion = '6',
  onHorizonteProyeccionChange,
  vistaProyeccion = 'grafico',
  onVistaProyeccionChange,
  pesosDeHoy = false,
  onPesosDeHoyChange,
  pesosDeHoyDisponible = false,
}: FiltrosVistaAnalisisProps) {
  const mostrarSelectorMontos =
    (vista === 'evolucion' || vista === 'comparativa') &&
    pesosDeHoyDisponible &&
    Boolean(onPesosDeHoyChange)

  return (
    <>
      {vista === 'evolucion' && onModoEvolucionChange && (
        <div className={styles.sideBlock}>
          <span className={styles.sideBlockTitle}>Tipo de visualización</span>
          {!esModoPersonalizado && (
            <SegmentedControl<'combinado' | 'barras' | 'lineas'>
              options={[
                { value: 'combinado', label: 'Combinado' },
                { value: 'barras', label: 'Barras' },
                { value: 'lineas', label: 'Líneas' },
              ]}
              value={modoEvolucion}
              onChange={onModoEvolucionChange}
              ariaLabel="Tipo de gráfico de evolución"
              fullWidth
              size="sm"
            />
          )}
          {esModoPersonalizado &&
            modoEvolucion !== 'lineas' &&
            cantidadSeriesPersonalizadas > 1 &&
            onModoBarrasCustomChange && (
              <SegmentedControl<'separadas' | 'apiladas'>
                options={[
                  { value: 'separadas', label: 'Separadas' },
                  { value: 'apiladas', label: 'Apiladas' },
                ]}
                value={modoBarrasCustom}
                onChange={onModoBarrasCustomChange}
                ariaLabel="Disposición de barras"
                fullWidth
                size="sm"
              />
            )}
          {onOpenEditorSeries && (
            <Button
              variant="secondary"
              size="sm"
              fullWidth
              leftIcon={<Sparkles size={14} />}
              onClick={onOpenEditorSeries}
            >
              {esModoPersonalizado ? 'Editar series' : 'Elegir categorías'}
            </Button>
          )}
          {esModoPersonalizado && onResetSeries && (
            <Button
              variant="ghost"
              size="sm"
              fullWidth
              onClick={onResetSeries}
            >
              Ver general
            </Button>
          )}
        </div>
      )}

      {vista === 'categorias' && (
        <>
          {onAgruparPorChange && (
            <div className={styles.sideBlock}>
              <span className={styles.sideBlockTitle}>Agrupar gastos</span>
              <SegmentedControl<'rubro' | 'comercio'>
                options={[
                  { value: 'rubro', label: 'Por rubro' },
                  { value: 'comercio', label: 'Por comercio' },
                ]}
                value={agruparPor}
                onChange={onAgruparPorChange}
                ariaLabel="Agrupar gastos"
                fullWidth
                size="sm"
              />
            </div>
          )}

          {agruparPor === 'rubro' && onModoCategoriasChange && (
            <div className={styles.sideBlock}>
              <span className={styles.sideBlockTitle}>Tipo de visualización</span>
              <SegmentedControl<'barras' | 'dona' | 'ranking'>
                options={[
                  { value: 'barras', label: 'Barras' },
                  { value: 'dona', label: 'Dona' },
                  { value: 'ranking', label: 'Ranking' },
                ]}
                value={modoCategorias}
                onChange={onModoCategoriasChange}
                ariaLabel="Modo de visualización de categorías"
                fullWidth
                size="sm"
              />
            </div>
          )}
        </>
      )}

      {vista === 'comparativa' && onModoComparativaChange && (
        <div className={styles.sideBlock}>
          <span className={styles.sideBlockTitle}>Tipo de visualización</span>
          <SegmentedControl<'diferencias' | 'grafico'>
            options={[
              { value: 'diferencias', label: 'Diferencias' },
              { value: 'grafico', label: 'Barras' },
            ]}
            value={modoComparativa}
            onChange={onModoComparativaChange}
            ariaLabel="Modo de vista comparativa"
            fullWidth
            size="sm"
          />
        </div>
      )}

      {vista === 'proyeccion' && (
        <>
          {onHorizonteProyeccionChange && (
            <div className={styles.sideBlock}>
              <span className={styles.sideBlockTitle}>Horizonte</span>
              <SegmentedControl<'6' | '12'>
                options={[
                  { value: '6', label: '6 meses' },
                  { value: '12', label: '12 meses' },
                ]}
                value={horizonteProyeccion}
                onChange={onHorizonteProyeccionChange}
                ariaLabel="Horizonte de proyección"
                fullWidth
                size="sm"
              />
            </div>
          )}

          {onVistaProyeccionChange && (
            <div className={styles.sideBlock}>
              <span className={styles.sideBlockTitle}>Tipo de visualización</span>
              <SegmentedControl<'grafico' | 'planes'>
                options={[
                  { value: 'grafico', label: 'Por ciclo' },
                  { value: 'planes', label: 'Planes activos' },
                ]}
                value={vistaProyeccion}
                onChange={onVistaProyeccionChange}
                ariaLabel="Modo de vista de proyección"
                fullWidth
                size="sm"
              />
            </div>
          )}
        </>
      )}

      {mostrarSelectorMontos && onPesosDeHoyChange && (
        <div className={styles.sideBlock}>
          <div className={styles.sideBlockTitleRow}>
            <span className={styles.sideBlockTitle}>Cómo ver los montos</span>
            <AyudaBoton ayuda={AYUDAS.montosAnalisis} />
          </div>
          <SelectorMontos
            pesosDeHoy={pesosDeHoy}
            onChange={onPesosDeHoyChange}
            disponible={pesosDeHoyDisponible}
            fullWidth
            labelTalCual="Tal cual"
            labelPesosHoy="En pesos de hoy"
          />
        </div>
      )}
    </>
  )
}
