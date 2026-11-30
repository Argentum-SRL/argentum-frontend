/** Resultado de la confirmación de cambio de email que llega por URL. */
export interface ResultadoCambioEmail {
  tipo: 'ok' | 'error'
  texto: string
}

/** Traduce el parámetro `email_cambio` de Perfil a un mensaje visible. */
export function textoCambioEmail(valor: string | null): ResultadoCambioEmail | null {
  if (valor === 'ok') {
    return {
      tipo: 'ok',
      texto: 'Ya cambiaste tu email.',
    }
  }
  if (valor === 'vencido' || valor === 'invalido') {
    return {
      tipo: 'error',
      texto: 'El link venció o ya se usó. Pedí el cambio de nuevo desde Perfil.',
    }
  }
  if (valor === 'no_disponible') {
    return {
      tipo: 'error',
      texto: 'No se pudo cambiar el email. Probá con otro.',
    }
  }
  return null
}
