import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  delete: vi.fn(),
}))
vi.mock('./api', () => ({ default: api, encabezadoClave: (c?: string) => ({ clave: c }) }))
const actualizar = vi.hoisted(() => vi.fn())
vi.mock('./billetera.service', () => ({
  default: { update: actualizar },
  invalidateBilleteras: vi.fn(),
}))
vi.mock('./dashboard.service', () => ({ invalidateResumen: vi.fn() }))
vi.mock('./presupuesto.service', () => ({ invalidatePresupuestos: vi.fn() }))

import contenedoresService, { guardarCuenta } from './contenedores.service'
import goalsService from './goals.service'

beforeEach(() => {
  vi.clearAllMocks()
  api.post.mockResolvedValue({ data: {} })
  api.delete.mockResolvedValue({ data: {} })
})

describe('lo que se manda al servidor', () => {
  it('unir una cuenta manda la respuesta sobre los aportes viejos', async () => {
    await goalsService.unirCuenta('m1', 'c1', false)
    expect(api.post).toHaveBeenCalledWith('/goals/m1/cuentas', {
      billetera_id: 'c1',
      plata_ya_en_cuenta: false,
    })
  })

  it('separar de una meta borra ese vínculo', async () => {
    await goalsService.separarCuenta('m1', 'c1')
    expect(api.delete).toHaveBeenCalledWith('/goals/m1/cuentas/c1')
  })

  it('el pase viaja con su clave para no duplicarse', async () => {
    const datos = {
      tipo: 'aporte' as const,
      billetera_id: 'o',
      cuenta_meta_id: 'c1',
      monto: 10,
      monto_destino: null,
      cotizacion: null,
      fecha: '2026-12-08',
    }
    await goalsService.pase('m1', datos, 'k1')
    expect(api.post).toHaveBeenCalledWith('/goals/m1/pase', datos, { clave: 'k1' })
  })

  it('guardar una cuenta elegida como principal hace los dos pedidos', async () => {
    await guardarCuenta('c1', { nombre: 'Uno', principal_en: 'mp' } as never)
    expect(actualizar).toHaveBeenCalledWith('c1', { nombre: 'Uno' })
    expect(api.post).toHaveBeenCalledWith('/contenedores/mp/principal', { billetera_id: 'c1' })
  })

  it('sin elegir principal solo actualiza', async () => {
    await guardarCuenta('c1', { nombre: 'Uno' } as never)
    expect(api.post).not.toHaveBeenCalled()
  })

  it('separar una billetera unida', async () => {
    await contenedoresService.separar('mp')
    expect(api.post).toHaveBeenCalledWith('/contenedores/mp/separar')
  })
})
