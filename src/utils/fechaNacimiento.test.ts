import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { problemasTextoWeb } from '@/utils/reglasTextoWeb'
import {
  ERRORES_FECHA_NACIMIENTO,
  validarFechaNacimiento,
} from './fechaNacimiento'

// Fecha fija de referencia para evitar dependencia con el reloj real
const HOY_FIJO = new Date(2026, 11, 1) // 01/12/2026

function formatearDdMmAaaa(fecha: Date): string {
  const dd = String(fecha.getDate()).padStart(2, '0')
  const mm = String(fecha.getMonth() + 1).padStart(2, '0')
  const yyyy = String(fecha.getFullYear())
  return `${dd}/${mm}/${yyyy}`
}

describe('Fecha de nacimiento (Parte O — FN.1 a FN.5 y ON.1)', () => {
  it('FN.1: vacío devuelve "Completá tu fecha de nacimiento."', () => {
    expect(validarFechaNacimiento('', HOY_FIJO)).toBe(
      'Completá tu fecha de nacimiento.',
    )
    expect(validarFechaNacimiento('   ', HOY_FIJO)).toBe(
      'Completá tu fecha de nacimiento.',
    )
  })

  it('FN.1b: solo día y mes sin año completo devuelve "Poné también el año."', () => {
    expect(validarFechaNacimiento('15/03', HOY_FIJO)).toBe(
      'Poné también el año.',
    )
    expect(validarFechaNacimiento('15/03/', HOY_FIJO)).toBe(
      'Poné también el año.',
    )
    expect(validarFechaNacimiento('15/03/90', HOY_FIJO)).toBe(
      'Poné también el año.',
    )
  })

  it('FN.2: "31/02/1990" devuelve "Esa fecha no existe. Revisala."', () => {
    expect(validarFechaNacimiento('31/02/1990', HOY_FIJO)).toBe(
      'Esa fecha no existe. Revisala.',
    )
    expect(validarFechaNacimiento('29/02/1999', HOY_FIJO)).toBe(
      'Esa fecha no existe. Revisala.',
    )
  })

  it('FN.3: una fecha de mañana devuelve "La fecha no puede ser posterior a hoy."', () => {
    const maniana = new Date(
      HOY_FIJO.getFullYear(),
      HOY_FIJO.getMonth(),
      HOY_FIJO.getDate() + 1,
    )
    expect(validarFechaNacimiento(formatearDdMmAaaa(maniana), HOY_FIJO)).toBe(
      'La fecha no puede ser posterior a hoy.',
    )
    expect(validarFechaNacimiento('2026-12-02', HOY_FIJO)).toBe(
      'La fecha no puede ser posterior a hoy.',
    )
  })

  it('FN.4: "15/03/1990" (y su ISO) devuelve null', () => {
    expect(validarFechaNacimiento('15/03/1990', HOY_FIJO)).toBeNull()
    expect(validarFechaNacimiento('1990-03-15', HOY_FIJO)).toBeNull()
  })

  it('FN.4b: controles de edad mínima (< 18) y máxima (> 120)', () => {
    expect(validarFechaNacimiento('15/03/2015', HOY_FIJO)).toBe(
      'Tenés que ser mayor de 18 años para usar Argentum.',
    )
    expect(validarFechaNacimiento('15/03/1890', HOY_FIJO)).toBe(
      'Revisá el año de nacimiento.',
    )
  })

  it('FN.5: ningún texto devuelto por la función da problemas en problemasTextoWeb', () => {
    const textosCatalogo = Object.values(ERRORES_FECHA_NACIMIENTO)
    const entradasDePrueba = [
      '',
      '15/03',
      '31/02/1990',
      '02/12/2026',
      '15/03/2015',
      '15/03/1890',
    ]
    const textosDevueltos = entradasDePrueba
      .map((entrada) => validarFechaNacimiento(entrada, HOY_FIJO))
      .filter((msg): msg is string => msg !== null)

    const todos = new Set<string>([...textosCatalogo, ...textosDevueltos])
    expect(todos.size).toBeGreaterThanOrEqual(textosCatalogo.length)
    for (const texto of todos) {
      expect(problemasTextoWeb(texto), `texto con problemas: ${texto}`).toEqual(
        [],
      )
    }
  })

  it(
    'ON.1: StepDatosPersonales y EditModals sin textos prohibidos ni defaultYear',
    () => {
    const srcDir = path.resolve(__dirname, '..')
    const stepCode = fs.readFileSync(
      path.join(srcDir, 'components/onboarding/StepDatosPersonales.tsx'),
      'utf-8',
    )
    const editCode = fs.readFileSync(
      path.join(srcDir, 'pages/app/perfil/components/EditModals.tsx'),
      'utf-8',
    )

    for (const [nombre, codigo] of [
      ['StepDatosPersonales.tsx', stepCode],
      ['EditModals.tsx', editCode],
    ]) {
      expect(codigo, `${nombre} no debe contener "no es válida"`).not.toContain(
        'no es válida',
      )
      expect(codigo, `${nombre} no debe contener "defaultYear"`).not.toContain(
        'defaultYear',
      )
      expect(
        codigo,
        `${nombre} no debe contener "Seleccioná tu género"`,
      ).not.toContain('Seleccioná tu género')
      expect(codigo, `${nombre} debe usar pedirAnio`).toContain('pedirAnio')
      expect(codigo, `${nombre} debe usar validarFechaNacimiento`).toContain(
        'validarFechaNacimiento',
      )
    }

    expect(stepCode).toContain('Elegí una opción.')
  })
})
