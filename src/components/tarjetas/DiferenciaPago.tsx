import { useId } from 'react'
import type { Categoria, DiferenciaPagoTipo } from '@/types'
import CategoriaSelector from '@/components/ui/CategoriaSelector/CategoriaSelector'
import styles from './DiferenciaPago.module.css'

export interface DiferenciaPagoProps {
  leyenda: string
  tipo: DiferenciaPagoTipo
  categoriaId: string | null
  subcategoriaId: string | null
  categorias: Categoria[]
  onTipo: (tipo: DiferenciaPagoTipo) => void
  onCategoria: (id: string) => void
  onSubcategoria: (id: string) => void
  disabled?: boolean
}

/** Elección de a qué corresponde el excedente al pagar o editar un pago del resumen. */
export function DiferenciaPago({
  leyenda,
  tipo,
  categoriaId,
  subcategoriaId,
  categorias,
  onTipo,
  onCategoria,
  onSubcategoria,
  disabled,
}: DiferenciaPagoProps) {
  const uid = useId()
  const groupName = `${uid}-diferencia-tipo`
  const radioCargosId = `${uid}-diff-cargos`
  const radioInteresesId = `${uid}-diff-intereses`
  const radioComprasId = `${uid}-diff-compras`

  return (
    <div className={styles.excedenteCard}>
      <fieldset className={styles.excedenteFieldset} disabled={disabled}>
        <legend className={styles.excedenteLegend}>{leyenda}</legend>

        <div className={styles.excedenteOpciones}>
          <label
            htmlFor={radioCargosId}
            className={`${styles.excedenteOpcion} ${tipo === 'cargos_banco' ? styles.excedenteOpcionActiva : ''}`}
          >
            <div className={styles.excedenteRadioRow}>
              <input
                id={radioCargosId}
                type="radio"
                name={groupName}
                checked={tipo === 'cargos_banco'}
                onChange={() => onTipo('cargos_banco')}
                disabled={disabled}
                className={styles.excedenteRadio}
              />
              <div className={styles.excedenteTextos}>
                <span className={styles.excedenteOpcionLabel}>
                  Cargos del banco (comisiones e impuestos)
                </span>
                <span className={styles.excedenteOpcionSublabel}>
                  Se anota como gasto en Banco &gt; Impuestos.
                </span>
              </div>
            </div>
          </label>

          <label
            htmlFor={radioInteresesId}
            className={`${styles.excedenteOpcion} ${tipo === 'intereses' ? styles.excedenteOpcionActiva : ''}`}
          >
            <div className={styles.excedenteRadioRow}>
              <input
                id={radioInteresesId}
                type="radio"
                name={groupName}
                checked={tipo === 'intereses'}
                onChange={() => onTipo('intereses')}
                disabled={disabled}
                className={styles.excedenteRadio}
              />
              <div className={styles.excedenteTextos}>
                <span className={styles.excedenteOpcionLabel}>
                  Intereses por no pagar el total
                </span>
                <span className={styles.excedenteOpcionSublabel}>
                  Se anota como gasto en Banco &gt; Intereses.
                </span>
              </div>
            </div>
          </label>

          <div
            className={`${styles.excedenteOpcion} ${styles.excedenteOpcionConCategoria} ${tipo === 'compras_no_cargadas' ? styles.excedenteOpcionActiva : ''}`}
          >
            <label htmlFor={radioComprasId} className={styles.excedenteRadioRow}>
              <input
                id={radioComprasId}
                type="radio"
                name={groupName}
                checked={tipo === 'compras_no_cargadas'}
                onChange={() => onTipo('compras_no_cargadas')}
                disabled={disabled}
                className={styles.excedenteRadio}
              />
              <div className={styles.excedenteTextos}>
                <span className={styles.excedenteOpcionLabel}>
                  Compras que no cargué
                </span>
              </div>
            </label>

            {tipo === 'compras_no_cargadas' && (
              <div className={styles.excedenteCategoriaSelectorWrap}>
                <CategoriaSelector
                  categorias={categorias}
                  categoriaId={categoriaId || ''}
                  subcategoriaId={subcategoriaId || ''}
                  tipo="egreso"
                  onSelectCategoria={onCategoria}
                  onSelectSubcategoria={onSubcategoria}
                />
              </div>
            )}
          </div>
        </div>
      </fieldset>
    </div>
  )
}

export default DiferenciaPago
