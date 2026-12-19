import React, { useState, useEffect, useMemo, useId } from 'react'
import type { Categoria, Subcategoria } from '@/types'
import { CategoriaIcon } from '@/components/ui/CategoriaIcon'
import { SubcategoriaIcon } from '@/components/ui/SubcategoriaIcon'
import { Skeleton } from '../Skeleton'
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence'
import { POPOVER_EXIT_MS } from '@/utils/motionTimings'
import categoriaService from '@/services/categoria.service'
import CategoriaBuscador from './CategoriaBuscador'
import styles from './CategoriaSelector.module.css'

const normText = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()

export interface CategoriaSelectorProps {
  categorias: Categoria[]
  categoriaId: string
  subcategoriaId: string
  onSelectCategoria: (id: string) => void
  onSelectSubcategoria: (id: string) => void
  tipo?: 'egreso' | 'ingreso'
}

export const CategoriaSelector: React.FC<CategoriaSelectorProps> = ({
  categorias,
  categoriaId,
  subcategoriaId,
  onSelectCategoria,
  onSelectSubcategoria,
  tipo = 'egreso',
}) => {
  const subcatLabelId = useId()
  const [subcategorias, setSubcategorias] = useState<Subcategoria[]>([])
  const [loadingSubcats, setLoadingSubcats] = useState(false)
  const {
    shouldRender: shouldRenderSubcats,
    isClosing: isClosingSubcats,
    onAnimationEnd: onSubcatsAnimationEnd,
  } = useAnimatedPresence(Boolean(categoriaId), POPOVER_EXIT_MS + 60)
  const [lastCat, setLastCat] = useState<Categoria | undefined>(undefined)

  const displayCategorias = useMemo(() => {
    const filtered = categorias.filter(c => (!tipo || c.tipo === tipo) && normText(c.nombre) !== 'ahorro')
    return filtered.sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0))
  }, [categorias, tipo])

  useEffect(() => {
    if (!categoriaId) return

    let active = true
    const fetchSubcats = async () => {
      setLoadingSubcats(true)
      try {
        const data = await categoriaService.getSubcategorias(categoriaId)
        if (active) setSubcategorias(data)
      } catch (e) {
        console.error('Error fetching subcategorias:', e)
      } finally {
        if (active) setLoadingSubcats(false)
      }
    }

    fetchSubcats()
    return () => {
      active = false
    }
  }, [categoriaId])

  const currentCat = useMemo(
    () => categorias.find(c => c.id === categoriaId),
    [categorias, categoriaId]
  )

  if (currentCat && currentCat !== lastCat) {
    setLastCat(currentCat)
  }

  const displayCat = currentCat ?? lastCat

  const sortedSubcategorias = useMemo(() => {
    const currentSubcats = categoriaId ? subcategorias : []
    return [...currentSubcats]
      .filter(s => {
        if (normText(s.nombre) === 'otros') return false
        // Las de sistema no se muestran salvo que sean la subcategoría actual del movimiento
        if (s.es_sistema && s.id !== subcategoriaId) return false
        return true
      })
      .sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0))
  }, [categoriaId, subcategorias, subcategoriaId])

  if (!shouldRenderSubcats) {
    return (
      <div className={styles.container}>
        <CategoriaBuscador
          label="Categoría"
          tipo={tipo}
          onSelectResultado={(res) => {
            onSelectCategoria(res.categoria_id)
            onSelectSubcategoria(res.subcategoria_id ?? '')
          }}
        >
          <div className={styles.catGrid} role="group" aria-label="Categorías">
            {displayCategorias.map(cat => {
              const isActive = categoriaId === cat.id
              return (
                <button
                  type="button"
                  key={cat.id}
                  data-active={isActive}
                  aria-pressed={isActive}
                  className={`${styles.catBtn} ${isActive ? styles.catBtnActive : ''}`}
                  title={`Categoría ${cat.nombre}`}
                  aria-label={`Seleccionar categoría ${cat.nombre}`}
                  onClick={() => {
                    onSelectCategoria(cat.id)
                    onSelectSubcategoria('')
                  }}
                >
                  <div className={styles.catIconWrapper}>
                    <CategoriaIcon nombre={cat.nombre} size={36} />
                  </div>
                  <span className={styles.catName} title={cat.nombre}>{cat.nombre}</span>
                </button>
              )
            })}
          </div>
        </CategoriaBuscador>
      </div>
    )
  }

  const isOtrosActive = !subcategoriaId

  return (
    <div
      className={`${styles.container} ${styles.subcatPanel}`}
      data-placement="bottom"
      data-closing={isClosingSubcats ? 'true' : undefined}
      onAnimationEnd={onSubcatsAnimationEnd}
    >
      <div className={styles.selectedCatBanner}>
        <div className={styles.selectedCatInfo}>
          <div className={styles.selectedCatIconWrap}>
            <CategoriaIcon nombre={displayCat?.nombre} size={32} />
          </div>
          <div className={styles.selectedCatText}>
            <span className={styles.selectedCatLabel}>Categoría</span>
            <span className={styles.selectedCatName}>{displayCat?.nombre}</span>
          </div>
        </div>
        <button
          type="button"
          className={styles.changeCatBtn}
          onClick={() => {
            onSelectCategoria('')
            onSelectSubcategoria('')
          }}
        >
          Cambiar
        </button>
      </div>

      <div className={styles.subcatContainer}>
        <span id={subcatLabelId} className={styles.fieldLabel}>Subcategoría</span>
        <div className={styles.subcatGrid} role="group" aria-labelledby={subcatLabelId}>
          {loadingSubcats ? (
            <>
              {[1, 2, 3, 4].map(i => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 12px', background: 'var(--surface-alt)', borderRadius: '10px', width: '100%', maxWidth: '100%', boxSizing: 'border-box' }} aria-hidden="true">
                  <Skeleton variant="rounded" width={24} height={24} borderRadius={6} />
                  <Skeleton variant="text" width="60%" height={12} />
                </div>
              ))}
            </>
          ) : (
            <>
              {sortedSubcategorias.map(sub => {
                const isSubActive = subcategoriaId === sub.id
                return (
                  <button
                    type="button"
                    key={sub.id}
                    data-active={isSubActive}
                    aria-pressed={isSubActive}
                    className={`${styles.subcatChip} ${isSubActive ? styles.subcatChipActive : ''}`}
                    onClick={() => onSelectSubcategoria(sub.id)}
                  >
                    <SubcategoriaIcon nombre={sub.nombre} parentCategory={displayCat?.nombre} size={28} />
                    <span>{sub.nombre}</span>
                  </button>
                )
              })}
              <button
                type="button"
                key="subcat-otros-vacia"
                data-active={isOtrosActive}
                aria-pressed={isOtrosActive}
                className={`${styles.subcatChip} ${isOtrosActive ? styles.subcatChipActive : ''}`}
                onClick={() => onSelectSubcategoria('')}
              >
                <CategoriaIcon nombre={displayCat?.nombre} size={28} />
                <span>Otros</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default CategoriaSelector
