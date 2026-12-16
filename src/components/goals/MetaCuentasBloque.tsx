import { useState } from 'react'
import { sileo } from 'sileo'
import goalsService from '@/services/goals.service'
import type { CuentasParaUnir, Goal, GoalCuenta } from '@/types/goals'
import SelectableSurface from '@/components/ui/SelectableSurface'
import { Button, TextoConAyuda } from '@/components/ui'
import { Plus } from '@/components/ui/icons'
import { AYUDAS } from '@/data/ayudas'
import { useModal } from '@/hooks/useModal'
import { formatMonto } from '@/utils/format'
import { getErrorMessage } from '@/utils/errorMessages'
import { aportadoFuera, cuentasDeMeta } from '@/lib/utils/metas.utils'
import styles from './MetaCuentasBloque.module.css'

interface MetaCuentasBloqueProps {
  goal: Goal
  onCambiar: (goal: Goal) => void
}

export default function MetaCuentasBloque({ goal, onCambiar }: MetaCuentasBloqueProps) {
  const { confirm } = useModal()
  const [opciones, setOpciones] = useState<CuentasParaUnir | null>(null)
  const [elegida, setElegida] = useState<GoalCuenta | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const cuentas = cuentasDeMeta(goal)
  const monedaMeta = goal.moneda as 'ARS' | 'USD'
  const fuera = aportadoFuera(goal)

  const cerrarOpciones = () => {
    setOpciones(null)
    setElegida(null)
  }

  const abrirOpciones = async () => {
    setOcupado(true)
    try {
      setOpciones(await goalsService.getCuentasParaUnir(goal.id))
    } catch (err: unknown) {
      sileo.error({ title: getErrorMessage(err, 'No se pudieron traer las cuentas.') })
    } finally {
      setOcupado(false)
    }
  }

  const unir = async (cuenta: GoalCuenta, yaEstaba: boolean | null) => {
    setOcupado(true)
    try {
      const actualizada = await goalsService.unirCuenta(goal.id, cuenta.billetera_id, yaEstaba)
      sileo.success({ title: `Cuenta ${cuenta.nombre_visible} unida a la meta.` })
      cerrarOpciones()
      onCambiar(actualizada)
    } catch (err: unknown) {
      sileo.error({ title: getErrorMessage(err, 'No se pudo unir la cuenta.') })
    } finally {
      setOcupado(false)
    }
  }

  const elegir = (cuenta: GoalCuenta) => {
    if (opciones?.pregunta_aportes_viejos) setElegida(cuenta)
    else void unir(cuenta, null)
  }

  const separar = (cuenta: GoalCuenta) => {
    confirm({
      title: `¿Separás ${cuenta.nombre_visible}?`,
      description: 'La plata queda en la cuenta y la meta deja de contarla.',
      variant: 'warning',
      confirmLabel: 'Separar',
      cancelLabel: 'Cancelar',
      onConfirm: async () => {
        try {
          onCambiar(await goalsService.separarCuenta(goal.id, cuenta.billetera_id))
          sileo.success({ title: 'Cuenta separada de la meta.' })
        } catch (err: unknown) {
          sileo.error({ title: getErrorMessage(err, 'No se pudo separar la cuenta.') })
        }
      },
    })
  }

  return (
    <div className={styles.bloque} data-modal-block>
      <h3 className={styles.titulo}>
        <TextoConAyuda texto="Cuentas de la meta" ayuda={AYUDAS.metaConCuentas} />
      </h3>

      {cuentas.length > 0 && (
        <ul className={styles.lista}>
          {cuentas.map(c => (
            <li key={c.billetera_id} className={styles.fila}>
              <span className={styles.nombre}>{c.nombre_visible}</span>
              <span className={styles.monto}>{formatMonto(c.saldo_actual, c.moneda)}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => separar(c)}
                aria-label={`Separar ${c.nombre_visible}`}
              >
                Separar
              </Button>
            </li>
          ))}
          {fuera > 0 && (
            <li className={styles.fila}>
              <span className={styles.nombre}>Aportado por fuera</span>
              <span className={styles.monto}>{formatMonto(fuera, monedaMeta)}</span>
            </li>
          )}
        </ul>
      )}

      {!opciones && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          fullWidth
          leftIcon={<Plus size={14} strokeWidth={2.5} />}
          onClick={() => void abrirOpciones()}
          disabled={ocupado}
        >
          Unir una cuenta
        </Button>
      )}

      {opciones && !elegida && (
        <div className={styles.opciones}>
          {opciones.cuentas.length === 0 ? (
            <p className={styles.texto}>
              Para unir una cuenta, primero creá en Billeteras un apartado para ahorrar o una
              cuenta de inversión.
            </p>
          ) : (
            opciones.cuentas.map(c => (
              <SelectableSurface
                key={c.billetera_id}
                selected={false}
                context="modal"
                className={styles.superficie}
                onClick={() => { if (!ocupado) elegir(c) }}
                aria-label={`Unir ${c.nombre_visible}`}
              >
                <span className={styles.opcion}>
                  <span className={styles.nombre}>{c.nombre_visible}</span>
                  <span className={styles.monto}>{formatMonto(c.saldo_actual, c.moneda)}</span>
                </span>
              </SelectableSurface>
            ))
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={styles.enlace}
            onClick={cerrarOpciones}
          >
            Cancelar
          </Button>
        </div>
      )}

      {opciones && elegida && (
        <div className={styles.opciones} role="group" aria-label="¿Esa plata ya está en la cuenta?">
          <p className={styles.texto}>
            Ya aportaste {formatMonto(opciones.aportado_fuera, monedaMeta)}.{' '}
            <strong>¿Esa plata ya está en {elegida.nombre_visible}?</strong>
          </p>
          <div className={styles.respuestas}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className={styles.respuesta}
              disabled={ocupado}
              onClick={() => void unir(elegida, true)}
            >
              Sí, ya está ahí
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className={styles.respuesta}
              disabled={ocupado}
              onClick={() => void unir(elegida, false)}
            >
              No, es aparte
            </Button>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={styles.enlace}
            onClick={cerrarOpciones}
          >
            Cancelar
          </Button>
        </div>
      )}
    </div>
  )
}
