import React, { useMemo, useState } from 'react'
import { Edit2, Play, Pause, Trash2, CreditCard, Wallet, Bell, Calendar, TrendingUp } from '@/components/ui/icons'
import type { Suscripcion, Billetera, TarjetaCredito, Categoria, Subcategoria } from '@/types'
import { findServicioCatalogo } from '@/lib/constants/suscripciones'
import { formatMonto, formatMontoCorto, formatFechaCorta } from '@/utils/format'
import { SubcategoriaIcon } from '@/components/ui/SubcategoriaIcon'
import { getSubcategoriaVisual, getCategoriaVisual } from '@/lib/utils/categoria.utils'
import { sugerirCategoriaNombre } from '@/lib/utils/sugerirCategoriaSuscripcion'
import { IconButton, MontoFit } from '@/components/ui'
import styles from './SuscripcionCard.module.css'
import { nombreCuenta } from '@/lib/utils/cuentas.utils'

interface SuscripcionCardProps {
  suscripcion: Suscripcion
  billeteras: Billetera[]
  tarjetas: TarjetaCredito[]
  categorias?: Categoria[]
  subcategorias?: Subcategoria[]
  onEdit: (s: Suscripcion) => void
  onUpdatePrecio: (s: Suscripcion) => void
  onToggleEstado: (s: Suscripcion) => void
  togglingEstado?: boolean
  onDelete: (s: Suscripcion) => void
}

const SuscripcionCard: React.FC<SuscripcionCardProps> = ({ 
  suscripcion, 
  billeteras, 
  tarjetas, 
  categorias,
  subcategorias,
  onEdit, 
  onUpdatePrecio, 
  onToggleEstado, 
  togglingEstado,
  onDelete 
}) => {
  const [logoError, setLogoError] = useState(false)
  const [iconError, setIconError] = useState(false)
  const catalogoItem = findServicioCatalogo(suscripcion.nombre)
  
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
  
  const hoy = new Date()
  hoy.setHours(0, 0, 0, 0)
  const fechaCobro = parseLocalDate(suscripcion.proximo_cobro)
  fechaCobro.setHours(0, 0, 0, 0)
  const diffTime = fechaCobro.getTime() - hoy.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

  const urgenciaClass = diffDays <= 0 ? styles.chipRojo : diffDays <= 7 ? styles.chipNaranja : ''
  const urgenciaText = diffDays < 0 ? 'Pendiente' : diffDays === 0 ? 'Hoy' : diffDays === 1 ? 'Mañana' : `En ${diffDays} días`

  const billetera = billeteras.find(b => b.id === suscripcion.billetera_id)
  const tarjeta = tarjetas.find(t => t.id === suscripcion.tarjeta_id)

  const cardStatusClass = 
    suscripcion.estado === 'pausada' ? styles.cardPausada : 
    suscripcion.estado === 'cancelada' ? styles.cardCancelada : ''

  const isBrand = !!catalogoItem
  const bgColor = catalogoItem?.color ?? 'var(--surface)'
  const textColor = catalogoItem?.colorTexto ?? 'var(--text)'

  const hasBrandLogo = Boolean(catalogoItem?.logoPath && !catalogoItem?.generico && !logoError)

  // 1. Resolver nombre de la subcategoría asociada
  const subcategoriaNombre = useMemo(() => {
    if (suscripcion.subcategoria?.nombre) {
      return suscripcion.subcategoria.nombre
    }
    if (suscripcion.subcategoria_id && subcategorias) {
      const match = subcategorias.find(s => s.id === suscripcion.subcategoria_id)
      if (match?.nombre) return match.nombre
    }
    if (catalogoItem?.subcategoria) {
      return catalogoItem.subcategoria
    }
    const sugerido = sugerirCategoriaNombre(suscripcion.nombre)
    if (sugerido.subcategoria) {
      return sugerido.subcategoria
    }
    return null
  }, [suscripcion.subcategoria, suscripcion.subcategoria_id, suscripcion.nombre, subcategorias, catalogoItem])

  // 2. Resolver nombre de la categoría (padre)
  const categoriaNombre = useMemo(() => {
    if (suscripcion.categoria?.nombre) {
      return suscripcion.categoria.nombre
    }
    if (suscripcion.categoria_id && categorias) {
      const match = categorias.find(c => c.id === suscripcion.categoria_id)
      if (match?.nombre) return match.nombre
    }
    if (suscripcion.subcategoria_id && subcategorias && categorias) {
      const sub = subcategorias.find(s => s.id === suscripcion.subcategoria_id)
      if (sub?.categoria_id) {
        const match = categorias.find(c => c.id === sub.categoria_id)
        if (match?.nombre) return match.nombre
      }
    }
    if (catalogoItem?.categoria) {
      return catalogoItem.categoria
    }
    const sugerido = sugerirCategoriaNombre(suscripcion.nombre)
    if (sugerido.categoria) {
      return sugerido.categoria
    }
    return null
  }, [suscripcion.categoria, suscripcion.categoria_id, suscripcion.subcategoria_id, suscripcion.nombre, categorias, subcategorias, catalogoItem])

  const subcatVisual = subcategoriaNombre ? getSubcategoriaVisual(subcategoriaNombre) : null
  const catVisual = (!subcatVisual && categoriaNombre) ? getCategoriaVisual(categoriaNombre) : null
  const hasCategoryIcon = Boolean(subcatVisual || (catVisual && catVisual.label !== 'Sin categoría'))

  return (
    <div 
      className={`${styles.card} ${cardStatusClass}`} 
      ref={el => {
        if (el) {
          if (isBrand) {
            el.style.backgroundColor = bgColor
            el.style.color = textColor
            el.style.borderColor = 'transparent'
          } else {
            el.style.backgroundColor = ''
            el.style.color = ''
            el.style.borderColor = ''
          }
        }
      }}
    >
      {/* ZONA TOP: Logo, Nombre y Frecuencia */}
      <div className={styles.header}>
        <div className={styles.logoWrapper}>
          {hasBrandLogo ? (
            <img 
              src={catalogoItem!.logoPath} 
              alt={suscripcion.nombre} 
              className={styles.logo}
              onError={() => setLogoError(true)}
            />
          ) : (
            <div 
              className={styles.logoFallback}
              style={{
                backgroundColor: isBrand ? 'var(--on-dark-surface-hover)' : 'var(--surface-alt)',
                color: isBrand ? 'var(--on-dark-text)' : 'var(--text-2)'
              }}
            >
              {hasCategoryIcon && !iconError ? (
                <SubcategoriaIcon 
                  nombre={subcategoriaNombre} 
                  parentCategory={categoriaNombre} 
                  size={26}
                  onError={() => setIconError(true)}
                />
              ) : (
                suscripcion.nombre ? suscripcion.nombre[0].toUpperCase() : '?'
              )}
            </div>
          )}
        </div>

        <div className={styles.info}>
          <div className={styles.nameRow}>
            <h3 className={styles.name} title={suscripcion.nombre}>{suscripcion.nombre}</h3>
            <div className={styles.nameBadges}>
              {suscripcion.estado !== 'activa' && (
                <span className={`${styles.estadoBadge} ${suscripcion.estado === 'pausada' ? styles.badgePausada : styles.badgeCancelada}`}>
                  {suscripcion.estado}
                </span>
              )}
              <span 
                className={styles.frecuencia} 
                ref={el => {
                  if (el) {
                    el.style.backgroundColor = isBrand ? 'rgba(var(--ink-rgb), 0.14)' : 'var(--surface-alt)'
                  }
                }}
              >
                {suscripcion.frecuencia}
              </span>
            </div>
          </div>
          <div 
            className={styles.proximoCobro} 
            ref={el => {
              if (el) {
                el.style.opacity = isBrand ? '0.8' : '1'
              }
            }}
          >
            <Calendar size={12} />
            <span>{formatFechaCorta(suscripcion.proximo_cobro)}</span>
            {urgenciaClass && <span className={`${styles.chipUrgencia} ${urgenciaClass}`}>{urgenciaText}</span>}
          </div>
        </div>
      </div>

      {/* ZONA BOTTOM: Monto, Método y Acciones */}
      <div className={styles.footer}>
        <div className={styles.montoSection}>
          <div className={styles.montoGroup}>
            <span className={styles.montoReal}>
              <MontoFit
                completo={formatMonto(suscripcion.precio_actual?.monto || 0, suscripcion.precio_actual?.moneda || 'ARS')}
                corto={formatMontoCorto(suscripcion.precio_actual?.monto || 0, suscripcion.precio_actual?.moneda || 'ARS')}
              />
            </span>
            {suscripcion.frecuencia !== 'mensual' && suscripcion.costo_mensual_equivalente && (
              <span 
                className={styles.montoEquiv} 
                ref={el => {
                  if (el) {
                    el.style.opacity = isBrand ? '0.7' : '1'
                  }
                }}
              >
                <MontoFit
                  completo={`/ ${formatMonto(suscripcion.costo_mensual_equivalente, suscripcion.precio_actual?.moneda || 'ARS')} mes`}
                  corto={`/ ${formatMontoCorto(suscripcion.costo_mensual_equivalente, suscripcion.precio_actual?.moneda || 'ARS')} mes`}
                />
              </span>
            )}
          </div>

          <div 
            className={styles.vinculacion} 
            ref={el => {
              if (el) {
                el.style.opacity = isBrand ? '0.8' : '1'
              }
            }}
          >
            {tarjeta ? (
              <><CreditCard size={14} /> <span>{tarjeta.nombre}</span></>
            ) : billetera ? (
              <><Wallet size={14} /> <span>{nombreCuenta(billetera)}</span></>
            ) : (
              <><Bell size={14} /> <span>Recordatorio</span></>
            )}
          </div>
        </div>

        <div className={styles.actions}>
          <IconButton
            variant="ghost"
            size="md"
            className={styles.cardActionSurface}
            onClick={() => onEdit(suscripcion)}
            title="Editar"
            aria-label={`Editar ${suscripcion.nombre}`}
          >
            <Edit2 size={14} aria-hidden="true" />
          </IconButton>
          <IconButton
            variant="ghost"
            size="md"
            className={styles.cardActionSurface}
            onClick={() => onUpdatePrecio(suscripcion)}
            title="Actualizar precio"
            aria-label={`Actualizar precio de ${suscripcion.nombre}`}
          >
            <TrendingUp size={14} aria-hidden="true" />
          </IconButton>
          <IconButton
            variant="ghost"
            size="md"
            className={styles.cardActionSurface}
            onClick={() => onToggleEstado(suscripcion)}
            title={suscripcion.estado === 'activa' ? 'Pausar' : 'Reactivar'}
            aria-label={suscripcion.estado === 'activa' ? `Pausar ${suscripcion.nombre}` : `Reactivar ${suscripcion.nombre}`}
            disabled={suscripcion.estado === 'cancelada' || togglingEstado}
            aria-busy={togglingEstado}
          >
            {suscripcion.estado === 'activa' ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
          </IconButton>
          <IconButton
            variant="danger-ghost"
            size="md"
            className={`${styles.cardActionSurface} ${styles.cardActionDanger}`}
            onClick={() => onDelete(suscripcion)}
            title="Eliminar"
            aria-label={`Eliminar ${suscripcion.nombre}`}
          >
            <Trash2 size={14} aria-hidden="true" />
          </IconButton>
        </div>
      </div>
    </div>
  )
}

export default SuscripcionCard
