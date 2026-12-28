import { useEffect, useMemo, useState } from 'react'
import { SelectInput, type SelectOption } from '@/components/ui'
import { PieChart, EyeOff, Sparkles } from '@/components/ui/icons'
import presupuestoService from '@/services/presupuesto.service'
import type { Presupuesto } from '@/types'
import styles from './CampoPresupuestoTransaccion.module.css'

const VALOR_AUTO = '__auto__'
const VALOR_EXCLUIR = '__excluir__'

interface CampoPresupuestoTransaccionProps {
  id?: string
  open: boolean
  categoriaId: string
  subcategoriaId: string
  presupuestoId: string
  excluirPresupuestos: boolean
  onChange: (presupuestoId: string, excluirPresupuestos: boolean) => void
}

export default function CampoPresupuestoTransaccion({
  id = 'tx-presupuesto',
  open,
  categoriaId,
  subcategoriaId,
  presupuestoId,
  excluirPresupuestos,
  onChange,
}: CampoPresupuestoTransaccionProps) {
  const [presupuestos, setPresupuestos] = useState<Presupuesto[]>([])

  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    presupuestoService
      .getPresupuestos(undefined, controller.signal)
      .then((lista) => {
        if (!controller.signal.aborted) {
          setPresupuestos(lista)
        }
      })
      .catch(() => {
        // Silencioso: si falla no bloquea la carga de la transacción
      })
    return () => controller.abort()
  }, [open])

  const coincidenciasAuto = useMemo(() => {
    if (!categoriaId && !subcategoriaId) return []
    return presupuestos.filter((p) =>
      (p.categorias || []).some((c) => {
        if (c.es_subcategoria && c.subcategoria_id) {
          return Boolean(subcategoriaId && c.subcategoria_id === subcategoriaId)
        }
        return Boolean(categoriaId && c.categoria_id === categoriaId)
      })
    )
  }, [presupuestos, categoriaId, subcategoriaId])

  const options = useMemo<SelectOption[]>(() => {
    const nombresAuto = coincidenciasAuto.map((p) => p.nombre).join(', ')
    const labelAuto = nombresAuto
      ? `Automático (${nombresAuto})`
      : 'Automático (sin presupuesto)'

    const lista: SelectOption[] = [
      {
        value: VALOR_AUTO,
        label: labelAuto,
        icon: <Sparkles size={15} />,
        searchText: `automatico segun categoria sin presupuesto ${nombresAuto}`,
      },
    ]

    for (const p of presupuestos) {
      const sufijoMoneda = p.moneda === 'USD' ? ' · Dólares' : ''
      const sufijoPausa = p.estado === 'pausado' ? ' (pausado)' : ''
      lista.push({
        value: p.id,
        label: `${p.nombre}${sufijoMoneda}${sufijoPausa}`,
        icon: <PieChart size={15} />,
        searchText: `${p.nombre} ${p.moneda === 'USD' ? 'dolares' : 'pesos'}`,
      })
    }

    lista.push({
      value: VALOR_EXCLUIR,
      label: 'No contar en presupuestos',
      icon: <EyeOff size={15} />,
      searchText: 'no contar excluir ningun presupuesto',
    })

    return lista
  }, [presupuestos, coincidenciasAuto])

  // Si no hay presupuestos creados y tampoco está editando una asignación/exclusión previa, no recargamos el paso
  if (presupuestos.length === 0 && !presupuestoId && !excluirPresupuestos) {
    return null
  }

  const valorActual = excluirPresupuestos
    ? VALOR_EXCLUIR
    : presupuestoId
      ? presupuestoId
      : VALOR_AUTO

  const handleSelect = (val: string) => {
    if (val === VALOR_EXCLUIR) {
      onChange('', true)
    } else if (val === VALOR_AUTO) {
      onChange('', false)
    } else {
      onChange(val, false)
    }
  }

  return (
    <div data-modal-block>
      <div className={styles.presupuestoBar}>
        <label htmlFor={id} className={styles.inlineLabel}>
          Presupuesto
        </label>
        <div className={styles.selectWrap}>
          <SelectInput
            id={id}
            size="sm"
            sheetTitle="Asignar a un presupuesto"
            value={valorActual}
            onChange={handleSelect}
            options={options}
            searchable={presupuestos.length >= 6}
            searchPlaceholder="Buscar presupuesto..."
          />
        </div>
      </div>
    </div>
  )
}
