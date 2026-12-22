import { useId } from 'react'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { SelectableSurface } from '@/components/ui'
import MovimientoAvatar from '@/components/ui/MovimientoAvatar'
import { conSigno, formatFechaCorta, formatMonto } from '@/utils/format'
import type { Categoria } from '@/types'
import { ETIQUETA_QUE_ES, type OpcionQueEsEstaPlata } from '@/utils/queEsEstaPlata'
import QuienDevolvioCampo from './QuienDevolvioCampo'
import type { useQueEsEstaPlata } from './useQueEsEstaPlata'
import fieldStyles from '@/components/ui/Field/Field.module.css'
import styles from './QueEsEstaPlataBloque.module.css'

function formatDDMM(fechaIso?: string | null): string {
  return formatFechaCorta(fechaIso)
}

export interface QueEsEstaPlataBloqueProps {
  hook: ReturnType<typeof useQueEsEstaPlata>
  moneda: string
  categorias?: Categoria[]
  error?: string
}

export function QueEsEstaPlataBloque({ hook, moneda, categorias, error }: QueEsEstaPlataBloqueProps) {
  const gastoLabelId = useId()
  const {
    opcion,
    setOpcion,
    gastoId,
    setGastoId,
    quien,
    setQuien,
    gastos,
    cargandoGastos,
  } = hook

  return (
    <div className={styles.container} data-modal-block>
      <h3 className={styles.titulo} data-modal-section-title>
        ¿Qué es esta plata?
      </h3>

      <div data-modal-field>
        <SegmentedControl<OpcionQueEsEstaPlata>
          layout="wrap"
          fullWidth
          size="lg"
          ariaLabel="¿Qué es esta plata?"
          value={opcion}
          onChange={setOpcion}
          options={[
            { value: 'me_pagaron', label: ETIQUETA_QUE_ES.me_pagaron },
            { value: 'parte_de_gasto', label: ETIQUETA_QUE_ES.parte_de_gasto },
            { value: 'me_debian', label: ETIQUETA_QUE_ES.me_debian },
            { value: 'paso_por_mi_cuenta', label: ETIQUETA_QUE_ES.paso_por_mi_cuenta },
          ]}
        />
      </div>

      {opcion === 'me_debian' && (
        <QuienDevolvioCampo moneda={moneda} eleccion={quien} onElegir={setQuien} />
      )}

      {opcion === 'parte_de_gasto' && (
        <div
          className={styles.gastosSeccion}
          data-modal-field
          role="group"
          aria-labelledby={gastoLabelId}
        >
          <span id={gastoLabelId} className={styles.gastosLabel}>¿De qué gasto?</span>

          {cargandoGastos ? (
            <div className={styles.estadoTexto}>Buscando gastos…</div>
          ) : !gastos || gastos.length === 0 ? (
            <div className={styles.estadoTexto}>No encontramos gastos para elegir.</div>
          ) : (
            <div className={styles.gastosLista}>
              {gastos.map((g) => {
                const titulo = g.descripcion?.trim() || g.subcategoria_nombre || g.categoria_nombre || 'Gasto'
                const catNombre = g.categoria_nombre || categorias?.find((c) => c.id === g.categoria_id)?.nombre
                return (
                  <SelectableSurface
                    key={g.id}
                    selected={gastoId === g.id}
                    onClick={() => setGastoId(g.id)}
                    context="modal"
                    className={styles.gastoItem}
                    aria-label={`${titulo}, ${formatDDMM(g.fecha)}, monto ${formatMonto(g.monto, moneda)}`}
                  >
                    <div className={styles.gastoItemContent}>
                      <div className={styles.gastoPrincipal}>
                        <div className={styles.avatarContainer}>
                          <MovimientoAvatar
                            movimiento={{
                              descripcion: g.descripcion,
                              suscripcion_id: g.suscripcion_id,
                              subcategoria_nombre: g.subcategoria_nombre,
                              categoria_nombre: catNombre,
                              tipo: 'egreso',
                            }}
                            size={18}
                            className={styles.avatarIcon}
                          />
                        </div>
                        <span className={styles.gastoTitulo} title={titulo}>
                          {titulo}
                        </span>
                      </div>
                      <span className={styles.gastoDetalle}>
                        {formatDDMM(g.fecha)} · {conSigno(-Math.abs(g.monto), moneda)}
                      </span>
                    </div>
                  </SelectableSurface>
                )
              })}
            </div>
          )}
        </div>
      )}

      {error && !hook.validar().valido && <p className={fieldStyles.error} role="alert">{error}</p>}
    </div>
  )
}

export default QueEsEstaPlataBloque

