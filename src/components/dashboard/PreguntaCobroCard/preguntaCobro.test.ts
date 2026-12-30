import { describe, expect, it } from 'vitest'
import {
  alternarMarcado,
  armarRespuestaPregunta,
  esErrorPreguntaCerrada,
  puedeEnviarRespuesta,
} from './preguntaCobro'

describe('preguntaCobro — selección múltiple y armado de respuesta', () => {
  it('marcar dos y sacar una arma marcados correctamente', () => {
    let marcados: string[] = []
    marcados = alternarMarcado(marcados, 'cobro-a')
    marcados = alternarMarcado(marcados, 'cobro-b')
    expect(marcados).toEqual(['cobro-a', 'cobro-b'])

    marcados = alternarMarcado(marcados, 'cobro-a')
    expect(marcados).toEqual(['cobro-b'])

    expect(armarRespuestaPregunta({ varias: true }, 'listo', marcados)).toEqual({
      respuesta: 'listo',
      marcados: ['cobro-b'],
    })
  })

  it('con varias: true, Listo se deshabilita sin marcas y Ninguno siempre manda marcados vacíos', () => {
    expect(puedeEnviarRespuesta({ varias: true }, 'listo', [])).toBe(false)
    expect(puedeEnviarRespuesta({ varias: true }, 'listo', ['cobro-a'])).toBe(true)
    expect(puedeEnviarRespuesta({ varias: true }, 'ninguno', [])).toBe(true)

    expect(armarRespuestaPregunta({ varias: true }, 'ninguno', ['cobro-a'])).toEqual({
      respuesta: 'ninguno',
      marcados: [],
    })
  })

  it('detecta 404 y 409 como pregunta cerrada', () => {
    expect(esErrorPreguntaCerrada({ response: { status: 404 } })).toBe(true)
    expect(esErrorPreguntaCerrada({ response: { status: 409 } })).toBe(true)
    expect(esErrorPreguntaCerrada({ response: { status: 500 } })).toBe(false)
  })
})
