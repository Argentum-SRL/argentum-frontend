import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import type { CaminoPlan, PasoPlan, PlanSalida, SalidaPlata } from '@/types/deudas'
import { ayudaExtra, caminoElegido, costoDeSalida, mesCorto, PLAZOS, terminaEn } from './salidaVista'

const ROOT = path.resolve(__dirname, '../../..')
const leer = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf-8')
/** Intl pone un espacio duro entre el signo y el número. */
const limpio = (t: string | null) => t?.replace(/\u00a0/g, ' ')

const camino = (modo: 'cara' | 'chica'): CaminoPlan => ({ modo, titulo: '', detalle: '', texto: null, pasos: [] })
const plan = (extra: Partial<PlanSalida> = {}): PlanSalida => ({
  moneda: 'ARS', monedas: ['ARS'], extra: '87000.00', extra_sugerido: '87000.00', te_queda: '174900.40',
  al_dia: [], total_al_dia: '0.00', como_venis: null, caminos: [camino('cara'), camino('chica')], ...extra,
})
const salida = (extra: Partial<SalidaPlata>): SalidaPlata => ({
  clave: 'x', titulo: '', texto: '', costo: '2187.95', alcanza: true, aviso: null, ...extra,
})

describe('Plan para salir y ¿te falta plata? (SV)', () => {
  it('SV.1 dice cuándo termina cada deuda, o nada si no se sabe', () => {
    expect(mesCorto('2027-04-01')).toBe('abr 2027')
    expect(mesCorto('2026-12-01')).toBe('dic 2026')
    expect(terminaEn({ termina: '2027-01-01' } as PasoPlan)).toBe('Termina en ene 2027')
    expect(terminaEn({ termina: null } as PasoPlan)).toBe('')
  })

  it('SV.2 el camino elegido, o el único si los dos órdenes son iguales', () => {
    expect(caminoElegido(plan(), 'chica')?.modo).toBe('chica')
    expect(caminoElegido(plan({ caminos: [camino('cara')] }), 'chica')?.modo).toBe('cara')
    expect(caminoElegido(plan({ caminos: [] }), 'cara')).toBeNull()
  })

  it('SV.3 explica de dónde sale el monto propuesto', () => {
    expect(limpio(ayudaExtra(plan())))
      .toBe('Suelen quedarte unos $ 174.900 por mes: arrancamos con la mitad.')
    expect(ayudaExtra(plan({ extra_sugerido: null, te_queda: '-5000' })))
      .toBe('Aunque sea poco, terminás antes.')
  })

  it('SV.4 el costo sin centavos; sin número si no hay dato o no alcanza', () => {
    expect(limpio(costoDeSalida(salida({})))).toBe('$ 2.188')
    expect(costoDeSalida(salida({ costo: '0.00' }))).toBe('Sin interés')
    expect(costoDeSalida(salida({ costo: null }))).toBeNull()
    expect(costoDeSalida(salida({ costo: '0.00', alcanza: false }))).toBeNull()
    expect(PLAZOS.map((p) => p.value)).toEqual(['0', '3', '12'])
  })

  it('SV.5 las ayudas están en Debés y el detalle explica el atraso con lo que dice el servidor', () => {
    const pagina = leer('src/pages/app/deudas/DeudasPage.tsx')
    expect(pagina).toMatch(/sentido === 'debes' && \(\s*<>\s*<AyudasDeudas/)
    const ventanas = leer('src/components/deudas/VentanasDeudas.tsx')
    expect(ventanas).toContain("modal.tipo === 'plan'")
    expect(ventanas).toContain("modal.tipo === 'falta_plata'")
    const detalle = leer('src/components/deudas/DeudaDetalleModal.tsx')
    expect(detalle).toContain('{detalle.atraso.texto}')
    expect(detalle).toContain('{detalle.atraso.que_hacer}')
    expect(detalle).toContain('numeroDe(detalle.valor_hoy) > 0')
  })
})
