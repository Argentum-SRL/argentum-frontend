import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  formatearFechaDateInput,
  parsearTextoDateInput,
  placeholderDateInput,
} from '@/utils/fechaNacimiento'

describe('DateInput con pedirAnio (Parte O — DI.1)', () => {
  it('DI.1: con pedirAnio placeholder es "DD/MM/AAAA" y "15/03" no se convierte en fecha', () => {
    // Con pedirAnio=true: placeholder completo y solo acepta DD/MM/AAAA
    expect(placeholderDateInput(true)).toBe('DD/MM/AAAA')
    expect(parsearTextoDateInput('15/03', 2026, true)).toBeNull()
    expect(parsearTextoDateInput('15/03/90', 2026, true)).toBeNull()

    const completa = parsearTextoDateInput('15/03/1990', 2026, true)
    expect(completa).not.toBeNull()
    expect(completa!.getFullYear()).toBe(1990)
    expect(completa!.getMonth()).toBe(2)
    expect(completa!.getDate()).toBe(15)
    expect(formatearFechaDateInput(completa!, 2026, true)).toBe('15/03/1990')

    // Sin pedirAnio: mantiene comportamiento actual ("DD/MM" y autocompleta año actual)
    expect(placeholderDateInput()).toBe('DD/MM')
    expect(placeholderDateInput(false)).toBe('DD/MM')

    const corta = parsearTextoDateInput('15/03', 2026)
    expect(corta).not.toBeNull()
    expect(corta!.getFullYear()).toBe(2026)
    expect(corta!.getMonth()).toBe(2)
    expect(corta!.getDate()).toBe(15)
    expect(formatearFechaDateInput(corta!, 2026, false)).toBe('15/03')

    const anioCorto = parsearTextoDateInput('15/03/90', 2026, false)
    expect(anioCorto).not.toBeNull()
    expect(anioCorto!.getFullYear()).toBe(1990)

    // Verificación estática de cableado en DateInput.tsx
    const dateInputCode = fs.readFileSync(
      path.join(__dirname, 'DateInput.tsx'),
      'utf-8',
    )
    expect(dateInputCode).toContain('pedirAnio?: boolean')
    expect(dateInputCode).toContain('pedirAnio = false')
    expect(dateInputCode).toContain(
      'placeholderDateInput(pedirAnio, placeholder)',
    )
    expect(dateInputCode).toContain(
      'parsearTextoDateInput(formatted, currentYearNow, pedirAnio)',
    )
    expect(dateInputCode).toContain('>Año</span>')
  })
})
