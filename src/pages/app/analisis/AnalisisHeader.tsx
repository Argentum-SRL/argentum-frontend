import type { ReactNode } from 'react'
import { Download, SlidersHorizontal, FileSpreadsheet, ChevronLeft } from '@/components/ui/icons'
import { Button, IconButton } from '@/components/ui'
import { useViewport } from '@/hooks/useViewport'
import type { InformeActivoHeader } from './MisInformesTab'
import styles from './AnalisisPage.module.css'

interface AnalisisHeaderProps {
  headerInforme: InformeActivoHeader | null
  esInformes: boolean
  subtituloDesktop: ReactNode
  subtituloMobile: ReactNode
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
  const { esCelular } = useViewport()
  const subtituloActivo = esCelular ? subtituloMobile : subtituloDesktop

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
          {esInformes ? (
            !esCelular && (
              <p
                className={styles.subtitle}
                title="Reportes a medida exportables a Excel o PDF"
              >
                Reportes a medida exportables a Excel o PDF
              </p>
            )
          ) : typeof subtituloActivo === 'string' ? (
            <p className={styles.subtitle} title={typeof subtituloDesktop === 'string' ? subtituloDesktop : subtituloActivo}>
              {subtituloActivo}
            </p>
          ) : (
            <div className={styles.subtitle} role="status" aria-label="Cargando período">
              {subtituloActivo}
            </div>
          )}
        </div>
      )}

      <div className={styles.headerActions}>
        {!esInformes && (
          <Button
            variant={mostrarSidebar ? 'secondary' : 'ghost'}
            size="sm"
            shape="pill"
            leftIcon={<SlidersHorizontal size={16} />}
            onClick={onToggleSidebar}
            aria-label={mostrarSidebar ? 'Ocultar filtros' : 'Filtros'}
            title={mostrarSidebar ? 'Ocultar filtros' : 'Filtros'}
          >
            {mostrarSidebar ? 'Ocultar filtros' : 'Filtros'}
          </Button>
        )}

        <Button
          variant={esInformes ? 'secondary' : 'ghost'}
          size="sm"
          shape="pill"
          leftIcon={<FileSpreadsheet size={16} />}
          onClick={onToggleInformes}
          aria-label="Mis informes"
          title="Mis informes"
        >
          Mis informes
        </Button>

        {puedeDescargar && (
          <Button
            variant="ghost"
            size="sm"
            shape="pill"
            leftIcon={<Download size={16} />}
            onClick={onAbrirDescarga}
            aria-label="Descargar"
            title="Descargar análisis"
          >
            Descargar
          </Button>
        )}
      </div>
    </header>
  )
}
