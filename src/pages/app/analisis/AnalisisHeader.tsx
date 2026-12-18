import { Download, SlidersHorizontal, FileSpreadsheet, ChevronLeft } from '@/components/ui/icons'
import { IconButton } from '@/components/ui'
import type { InformeActivoHeader } from './MisInformesTab'
import styles from './AnalisisPage.module.css'

interface AnalisisHeaderProps {
  headerInforme: InformeActivoHeader | null
  esInformes: boolean
  subtituloDesktop: string
  subtituloMobile: string
  mostrarSidebar: boolean
  onToggleSidebar: () => void
  onToggleInformes: () => void
  puedeDescargar: boolean
  onAbrirDescarga: () => void
}

/**
 * Encabezado principal del módulo Análisis (título, subtítulo y acciones de cabecera).
 */
export default function AnalisisHeader({
  headerInforme,
  esInformes,
  subtituloDesktop,
  subtituloMobile,
  mostrarSidebar,
  onToggleSidebar,
  onToggleInformes,
  puedeDescargar,
  onAbrirDescarga,
}: AnalisisHeaderProps) {
  return (
    <header className={styles.pageHeader}>
      {headerInforme ? (
        <div className={styles.informeHeaderGroup}>
          <IconButton
            variant="subtle"
            size="md"
            onClick={headerInforme.onVolver}
            title="Atrás"
            aria-label="Atrás"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </IconButton>
          <div className={styles.titleGroup}>
            <h1 title={headerInforme.nombre}>{headerInforme.nombre}</h1>
          </div>
        </div>
      ) : (
        <div className={styles.titleGroup}>
          <h1 title={esInformes ? 'Mis Informes Personalizados' : 'Análisis'}>
            {esInformes ? 'Mis Informes Personalizados' : 'Análisis'}
          </h1>
          <p
            className={styles.subtitle}
            title={esInformes ? 'Reportes a medida exportables a Excel o PDF' : subtituloDesktop}
          >
            <span className={styles.subtitleDesktop}>
              {esInformes ? 'Reportes a medida exportables a Excel o PDF' : subtituloDesktop}
            </span>
            {!esInformes && <span className={styles.subtitleMobile}>{subtituloMobile}</span>}
          </p>
        </div>
      )}

      <div className={styles.headerActions}>
        {!esInformes && (
          <button
            type="button"
            className={`${styles.btnGhost} ${mostrarSidebar ? styles.btnGhostActive : ''}`}
            onClick={onToggleSidebar}
            aria-label={mostrarSidebar ? 'Ocultar filtros' : 'Filtros'}
            title={mostrarSidebar ? 'Ocultar filtros' : 'Filtros'}
          >
            <SlidersHorizontal size={16} className={styles.btnIcon} />
            <span className={styles.btnText}>
              {mostrarSidebar ? 'Ocultar filtros' : 'Filtros'}
            </span>
          </button>
        )}

        <button
          type="button"
          className={`${styles.btnGhost} ${esInformes ? styles.btnGhostActive : ''}`}
          onClick={onToggleInformes}
          aria-label="Mis informes"
          title="Mis informes"
        >
          <FileSpreadsheet size={16} className={styles.btnIcon} />
          <span className={styles.btnText}>Mis informes</span>
        </button>

        {puedeDescargar && (
          <button
            type="button"
            className={styles.btnGhost}
            onClick={onAbrirDescarga}
            aria-label="Descargar"
            title="Descargar análisis"
          >
            <Download size={16} className={styles.btnIcon} />
            <span className={styles.btnText}>Descargar</span>
          </button>
        )}
      </div>
    </header>
  )
}
