import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// D-AP (09/12/2026): un solo "Apartado", sin preguntar para qué es. El backend lo
// deduce: unido a una meta es para ahorrar; con gastos en los últimos 2 meses es para
// gastos del mes; si no, para ahorrar.
const SRC = path.resolve(__dirname, '../..')
const leer = (rel: string) => fs.readFileSync(path.join(SRC, rel), 'utf-8')

describe('Un solo Apartado (paso VB)', () => {
  it('AU.1 agregar o editar una cuenta no pregunta para qué es el apartado', () => {
    const campos = leer('components/billeteras/CamposDeCuenta.tsx')
    expect(campos).not.toContain('¿Para qué es?')
    expect(campos).not.toContain('proposito')
    expect(campos).toContain("{ value: 'apartado', label: 'Apartado' }")
  })

  it('AU.2 lo que se manda al servidor no lleva proposito_apartado', () => {
    expect(leer('lib/utils/formCuenta.utils.ts')).not.toContain('proposito')
    expect(leer('services/billetera.service.ts')).not.toContain('proposito_apartado')
  })

  it('AU.3 la ayuda de tipos de cuenta explica cómo lo deduce la app', () => {
    const ayudas = leer('data/ayudas.ts')
    expect(ayudas).toContain('salvo que en los **últimos 2 meses** hayas pagado gastos desde ahí')
    expect(ayudas).toContain('Si está unido a una meta, siempre es para ahorrar.')
  })
})
