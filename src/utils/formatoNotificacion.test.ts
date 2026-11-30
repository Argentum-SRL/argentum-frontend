import { describe, expect, it, vi } from 'vitest'
import type { SileoOptions } from 'sileo'
import {
  formatearOpcionesNotificacion,
  formatearTextoNotificacion,
  instalarFormatoSileo,
} from './formatoNotificacion'

describe('formatoNotificacion', () => {
  it('separa oraciones consecutivas en renglones distintos', () => {
    expect(
      formatearTextoNotificacion('No se pudo revisar el saldo. Probá de nuevo.')
    ).toBe('No se pudo revisar el saldo.\nProbá de nuevo.')

    expect(
      formatearTextoNotificacion(
        'No se pudo guardar la contraseña. Revisá los datos y probá de nuevo.'
      )
    ).toBe('No se pudo guardar la contraseña.\nRevisá los datos y probá de nuevo.')

    expect(
      formatearTextoNotificacion('Email verificado. Ya podés entrar.')
    ).toBe('Email verificado.\nYa podés entrar.')
  })

  it('preserva números con puntos, emails y avisos de una sola oración', () => {
    expect(formatearTextoNotificacion('Contraseña creada.')).toBe(
      'Contraseña creada.'
    )

    expect(
      formatearTextoNotificacion(
        'Se mandó un mail a lucia.fernandez@gmail.com. Tocá el link para terminar el cambio.'
      )
    ).toBe(
      'Se mandó un mail a lucia.fernandez@gmail.com.\nTocá el link para terminar el cambio.'
    )

    expect(
      formatearTextoNotificacion(
        'Pago del resumen guardado: $ 5.393.731,05 quedaron como gasto.'
      )
    ).toBe('Pago del resumen guardado: $ 5.393.731,05 quedaron como gasto.')
  })

  it('formatea opciones de título y descripción y envuelve la instancia de forma idempotente', () => {
    const spyError = vi.fn((opts: SileoOptions) => opts.title ?? '')
    const spySuccess = vi.fn((opts: SileoOptions) => opts.title ?? '')
    const stub = {
      show: vi.fn(() => 'id'),
      success: spySuccess,
      error: spyError,
      warning: vi.fn(() => 'id'),
      info: vi.fn(() => 'id'),
      action: vi.fn(() => 'id'),
    }

    instalarFormatoSileo(stub)
    instalarFormatoSileo(stub)

    stub.error({ title: 'No se pudo actualizar el saldo. Probá de nuevo.' })
    expect(spyError).toHaveBeenCalledWith({
      title: 'No se pudo actualizar el saldo.\nProbá de nuevo.',
      description: undefined,
    })

    const opts = formatearOpcionesNotificacion({
      title: 'No se pudo.',
      description: 'El link venció o ya se usó. Pedí el cambio de nuevo desde Perfil.',
    })
    expect(opts.description).toBe(
      'El link venció o ya se usó.\nPedí el cambio de nuevo desde Perfil.'
    )
  })
})
