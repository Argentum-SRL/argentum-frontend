import React, { useState, useEffect, memo } from 'react'
import { Target, ArrowLeftRight, CreditCard } from '@/components/ui/icons'
import { CategoriaIcon } from '@/components/ui/CategoriaIcon'
import { SubcategoriaIcon } from '@/components/ui/SubcategoriaIcon'
import {
  resolverVisualMovimiento,
  getCachedSuscripciones,
  getCachedSuscripcionesSync,
  onSuscripcionesCacheChange,
  type VisualMovimientoEntrada,
} from '@/lib/utils/movimientoVisual.utils'
import { resolverBilleterasTransferencia } from '@/lib/utils/transferenciaVisual.utils'
import TransferenciaDualAvatar from '@/components/ui/TransferenciaDualAvatar'
import type { Billetera, Suscripcion } from '@/types'

export interface MovimientoAvatarProps {
  movimiento: VisualMovimientoEntrada
  suscripciones?: Suscripcion[]
  billeteras?: Billetera[]
  billeteraOrigen?: Billetera
  billeteraDestino?: Billetera
  size?: number
  className?: string
  style?: React.CSSProperties
  fallbackIconSize?: number
  fallbackClassName?: string
  fallbackStyle?: React.CSSProperties
}

export const MovimientoAvatar = memo(({
  movimiento,
  suscripciones: suscripcionesProp,
  billeteras,
  billeteraOrigen,
  billeteraDestino,
  size = 24,
  className,
  style,
  fallbackIconSize,
  fallbackClassName,
  fallbackStyle,
}: MovimientoAvatarProps) => {
  const [imgError, setImgError] = useState(false)
  const [asyncSubs, setAsyncSubs] = useState<Suscripcion[] | null>(() => getCachedSuscripcionesSync())

  useEffect(() => {
    if (suscripcionesProp) return

    let active = true
    const unsubscribe = onSuscripcionesCacheChange(() => {
      if (active) {
        setAsyncSubs(getCachedSuscripcionesSync())
      }
    })

    if (!getCachedSuscripcionesSync()) {
      getCachedSuscripciones().then((subs) => {
        if (active) setAsyncSubs(subs)
      })
    }

    return () => {
      active = false
      unsubscribe()
    }
  }, [suscripcionesProp])

  const suscripciones = suscripcionesProp ?? asyncSubs ?? undefined
  const visual = resolverVisualMovimiento(movimiento, { suscripciones })

  // 1. Logo de suscripción con marca
  if (visual.tipo === 'suscripcion_logo' && visual.logoUrl && !imgError) {
    return (
      <img
        src={visual.logoUrl}
        alt={visual.alt || 'Suscripción'}
        width={size}
        height={size}
        loading="lazy"
        className={className}
        style={{
          objectFit: 'contain',
          display: 'block',
          flexShrink: 0,
          background: 'var(--logo-plate-bg)',
          border: '1px solid var(--logo-plate-border)',
          borderRadius: '8px',
          padding: '2px',
          boxSizing: 'border-box',
          ...style,
        }}
        onError={() => setImgError(true)}
      />
    )
  }

  // 2. Aporte o retiro de meta
  if (visual.tipo === 'meta') {
    return (
      <Target
        size={size}
        className={className}
        style={{ flexShrink: 0, ...style }}
      />
    )
  }

  // 3. Transferencia entre cuentas
  if (visual.tipo === 'transferencia') {
    const parBilleteras = resolverBilleterasTransferencia({
      billeteraOrigen,
      billeteraDestino,
      billeteras,
      billetera_id: movimiento.billetera_id,
      billetera_nombre: movimiento.billetera_nombre,
      billetera_destino_nombre: movimiento.billetera_destino_nombre,
      descripcion: movimiento.descripcion,
      sentido: movimiento.sentido,
      moneda: movimiento.moneda,
      moneda_destino: movimiento.moneda_destino,
    })

    if (parBilleteras) {
      return (
        <TransferenciaDualAvatar
          origen={parBilleteras.origen}
          destino={parBilleteras.destino}
          className={className}
        />
      )
    }

    return (
      <ArrowLeftRight
        size={size}
        className={className}
        style={{ flexShrink: 0, ...style }}
      />
    )
  }

  // 4. Subcategoría específica (o fallback de suscripción genérica)
  if (visual.tipo === 'subcategoria' || (visual.tipo === 'suscripcion_logo' && imgError)) {
    return (
      <SubcategoriaIcon
        nombre={visual.subcategoriaNombre}
        parentCategory={visual.categoriaNombre}
        size={size}
        className={className}
        style={{ flexShrink: 0, ...style }}
      />
    )
  }

  // 5. Categoría padre
  if (visual.tipo === 'categoria' && visual.categoriaNombre) {
    return (
      <CategoriaIcon
        nombre={visual.categoriaNombre}
        size={size}
        className={className}
      />
    )
  }

  // 6. Default / Fallback final
  if (fallbackClassName || fallbackStyle || fallbackIconSize) {
    return (
      <CreditCard
        size={fallbackIconSize ?? size}
        className={fallbackClassName}
        style={{ flexShrink: 0, ...fallbackStyle }}
      />
    )
  }

  return (
    <CategoriaIcon
      nombre="default"
      size={size}
      className={className}
    />
  )
})

MovimientoAvatar.displayName = 'MovimientoAvatar'
export default MovimientoAvatar
