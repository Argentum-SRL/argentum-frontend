export type ModoIdentidadAdmin = 'hacer_admin' | 'quitar_admin' | 'eliminar'

/** Lo que muestra y exige el campo de confirmación del modal "Confirmá que sos vos". */
export interface ConfirmacionIdentidad {
  /** La cuenta no tiene email: se confirma escribiendo su teléfono. */
  usaTelefono: boolean
  /** Lo escrito alcanza para seguir (al eliminar, tiene que ser el email o teléfono de la cuenta). */
  valida: boolean
  etiqueta: string
  tipoInput: 'text' | 'email'
  placeholder: string
  error: string
}

/**
 * Al eliminar una cuenta, el admin escribe el email de la cuenta o, si la cuenta solo tiene
 * teléfono, el teléfono. Se compara sin espacios alrededor ni mayúsculas, igual que el backend
 * (admin_service.validar_eliminacion_admin). Para dar o quitar permisos no hace falta escribir nada.
 */
export function confirmacionIdentidad(
  modo: ModoIdentidadAdmin,
  emailObjetivo: string | null,
  telefonoObjetivo: string | null | undefined,
  ingresado: string,
): ConfirmacionIdentidad {
  const usaTelefono = !emailObjetivo && Boolean(telefonoObjetivo)
  const esperado = (emailObjetivo || telefonoObjetivo || '').trim().toLowerCase()
  const escrito = ingresado.trim().toLowerCase()
  const valida =
    modo !== 'eliminar' || (esperado ? escrito === esperado : escrito.length > 0)
  return {
    usaTelefono,
    valida,
    etiqueta: usaTelefono ? 'Escribí el teléfono de la cuenta' : 'Escribí el email de la cuenta',
    tipoInput: usaTelefono ? 'text' : 'email',
    placeholder: usaTelefono
      ? (telefonoObjetivo ?? '+54 9 11 ...')
      : (emailObjetivo ?? 'usuario@ejemplo.com'),
    error: usaTelefono
      ? 'Escribí el teléfono de la cuenta para confirmar.'
      : 'Escribí el correo de la cuenta para confirmar.',
  }
}
