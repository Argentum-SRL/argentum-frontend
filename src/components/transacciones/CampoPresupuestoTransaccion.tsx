import { useEffect, useMemo, useState } from 'react'
import { SelectInput, type SelectOption } from '@/components/ui'
import { PieChart, EyeOff, Sparkles } from '@/components/ui/icons'
import presupuestoService from '@/services/presupuesto.service'
import type { Presupuesto } from '@/types'
import styles from './CampoPresupuestoTransaccion.module.css'

const VALOR_AUTO = '__auto__'
const VALOR_EXCLUIR = '__excluir__'

interface CampoPresupuestoTransaccionProps {
  open: boolean
  categoriaId: string
  subcategoriaId: string
  presupuestoId: string
  excluirPresupuestos: boolean
  onChange: (presupuestoId: string, excluirPresupuestos: boolean) => void
}

export default function CampoPresupuestoTransaccion({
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
    const lista: SelectOption[] = [
      {
        value: VALOR_AUTO,
        label: 'Automático (según categoría)',
        icon: <Sparkles size={15} />,
        searchText: 'automatico segun categoria',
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
  }, [presupuestos])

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

  let textoAyuda: string
  if (excluirPresupuestos) {
    textoAyuda = 'Este gasto no se va a sumar en ningún presupuesto.'
  } else if (presupuestoId) {
    textoAyuda = 'Entra únicamente en el presupuesto elegido, sin depender de la categoría.'
  } else if (coincidenciasAuto.length > 0) {
    const nombres = coincidenciasAuto.map((p) => p.nombre).join(', ')
    textoAyuda = `Por categoría entra automáticamente en: ${nombres}.`
  } else {
    textoAyuda = 'No coincide con ningún presupuesto automático; podés elegir uno a mano.'
  }

  return (
    <div data-modal-block className={styles.fieldWrap}>
      <SelectInput
        id="tx-presupuesto"
        label="Presupuesto"
        sheetTitle="Asignar a un presupuesto"
        value={valorActual}
        onChange={handleSelect}
        options={options}
        searchable={presupuestos.length >= 6}
        searchPlaceholder="Buscar presupuesto..."
      />
      <p className={styles.hint}>{textoAyuda}</p>
    </div>
  )
}
