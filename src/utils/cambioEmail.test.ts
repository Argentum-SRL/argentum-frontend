import { describe, expect, it } from 'vitest'
import { textoCambioEmail } from './cambioEmail'

describe('textoCambioEmail', () => {
  it('devuelve el mensaje correcto para cada resultado válido', () => {
    expect(textoCambioEmail('ok')).toEqual({
      tipo: 'ok',
      texto: 'Ya cambiaste tu email.',
    })
    expect(textoCambioEmail('vencido')).toEqual({
      tipo: 'error',
      texto: 'El link venció o ya se usó. Pedí el cambio de nuevo desde Perfil.',
    })
    expect(textoCambioEmail('invalido')).toEqual({
      tipo: 'error',
      texto: 'El link venció o ya se usó. Pedí el cambio de nuevo desde Perfil.',
    })
    expect(textoCambioEmail('no_disponible')).toEqual({
      tipo: 'error',
      texto: 'No se pudo cambiar el email. Probá con otro.',
    })
  })

  it('devuelve null para valores vacíos o desconocidos', () => {
    expect(textoCambioEmail(null)).toBeNull()
    expect(textoCambioEmail('')).toBeNull()
    expect(textoCambioEmail('x')).toBeNull()
  })
})
