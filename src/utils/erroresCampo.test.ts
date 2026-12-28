import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { enfocarPrimerError, erroresPorCampo, llevarErrorALaVista } from './erroresCampo'

const FRONT_ROOT = path.resolve(__dirname, '../..')

const FORMULARIOS_E = [
  'src/components/billeteras/ActualizarSaldoModal.tsx',
  'src/components/billeteras/RegistrarRendimientoModal.tsx',
  'src/components/facturas/FacturaPanel.tsx',
  'src/components/onboarding/StepCicloFinanciero.tsx',
  'src/components/onboarding/StepMoneda.tsx',
  'src/components/perfil/FotoCropModal.tsx',
  'src/components/presupuestos/PresupuestoModal.tsx',
  'src/components/tarjetas/TarjetaModal.tsx',
  'src/components/transacciones/GrupoCuotasEditarModal.tsx',
  'src/components/transacciones/GruposCuotasTab.tsx',
  'src/components/transacciones/TransaccionModal.tsx',
  'src/components/transferencias/TransferenciaModal.tsx',
  'src/pages/admin/usuarios/IdentidadModal.tsx',
  'src/pages/app/analisis/InformeEditor.tsx',
  'src/pages/app/perfil/components/TabFinanzas.tsx',
  'src/pages/app/perfil/components/TabNotificaciones.tsx',
  'src/pages/app/perfil/components/TabSeguridad.tsx',
]

describe('erroresCampo (Parte E)', () => {
  it('EC.1 un 422 con dos errores devuelve ambos campos con los textos del mapa', () => {
    const err422 = {
      response: {
        status: 422,
        data: {
          detail: [
            { loc: ['body', 'nombre'], msg: 'Field required', type: 'missing' },
            {
              loc: ['body', 'monto'],
              msg: 'Input should be greater than 0',
              type: 'greater_than',
            },
          ],
        },
      },
    }

    expect(erroresPorCampo(err422)).toEqual({
      nombre: 'Completá este campo.',
      monto: 'Ingresá un monto mayor a 0.',
    })
  })

  it('EC.2 un detail string (400 o 409) devuelve {}', () => {
    const err400 = {
      response: {
        status: 400,
        data: { detail: 'Ya existe una billetera con ese nombre.' },
      },
    }
    const err409 = {
      response: {
        status: 409,
        data: { detail: 'Conflicto de estado.' },
      },
    }

    expect(erroresPorCampo(err400)).toEqual({})
    expect(erroresPorCampo(err409)).toEqual({})
  })

  it('EC.3 un msg desconocido devuelve "Revisá este dato."', () => {
    const err = {
      response: {
        status: 422,
        data: {
          detail: [
            {
              loc: ['body', 'codigo_raro'],
              msg: 'Custom pydantic assertion failed xyz',
              type: 'value_error',
            },
          ],
        },
      },
    }

    expect(erroresPorCampo(err)).toEqual({
      codigo_raro: 'Revisá este dato.',
    })
  })

  it('EC.4 enfocarPrimerError enfoca el primer campo según el orden del DOM', () => {
    const focusPrimero = vi.fn()
    const focusSegundo = vi.fn()
    const focusTercero = vi.fn()

    const crearInput = (
      attrs: Record<string, string>,
      focusFn: () => void
    ): HTMLElement =>
      ({
        getAttribute: (k: string) => attrs[k] ?? null,
        focus: focusFn,
      }) as unknown as HTMLElement

    const nodos = [
      crearInput({ id: 'campo-a', name: 'nombre' }, focusPrimero),
      crearInput({ id: 'campo-b', name: 'monto' }, focusSegundo),
      crearInput({ id: 'campo-c', name: 'fecha' }, focusTercero),
    ]

    const fakeForm = {
      querySelectorAll: () => nodos,
    } as unknown as HTMLElement

    // Pasamos 'fecha' antes que 'monto' para comprobar que respeta el orden del DOM
    const enfocado = enfocarPrimerError(fakeForm, ['fecha', 'monto'])
    expect(enfocado).toBe(true)
    expect(focusPrimero).not.toHaveBeenCalled()
    expect(focusSegundo).toHaveBeenCalledTimes(1)
    expect(focusTercero).not.toHaveBeenCalled()
  })

  it('EC.5 los 18 formularios importan erroresPorCampo o muestran errores por campo', () => {
    const faltantes: string[] = []
    for (const rel of FORMULARIOS_E) {
      const full = path.join(FRONT_ROOT, rel)
      const src = fs.readFileSync(full, 'utf8')
      const usaErroresPorCampo = /erroresPorCampo/.test(src)
      const tieneErrorPorCampo = /fieldErrors|aria-invalid/.test(src)
      if (!usaErroresPorCampo && !tieneErrorPorCampo) {
        faltantes.push(rel)
      }
    }
    expect(faltantes).toEqual([])
  })

  it('EC.6 llevarErrorALaVista espera a que el mensaje se dibuje y lo trae a la pantalla', () => {
    const scrollIntoView = vi.fn()
    const pendientes: Array<() => void> = []
    const dibujados: Record<string, unknown> = {}
    vi.stubGlobal('requestAnimationFrame', (fn: () => void) => pendientes.push(fn))
    vi.stubGlobal('document', { getElementById: (id: string) => dibujados[id] ?? null })
    try {
      llevarErrorALaVista('tx-diferencia-error')
      expect(scrollIntoView).not.toHaveBeenCalled()
      dibujados['tx-diferencia-error'] = { scrollIntoView }
      pendientes.forEach((fn) => fn())
      expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' })

      llevarErrorALaVista('no-existe')
      expect(() => pendientes.forEach((fn) => fn())).not.toThrow()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('EC.7 al editar un pago sin elegir la categoría, el error se trae a la vista', () => {
    const src = fs.readFileSync(path.join(FRONT_ROOT, 'src/components/transacciones/TransaccionModal.tsx'), 'utf8')
    const id = src.match(/llevarErrorALaVista\('([^']+)'\)/)?.[1]
    expect(id).toBeTruthy()
    expect(src).toContain(`id="${id}"`)
  })
})
