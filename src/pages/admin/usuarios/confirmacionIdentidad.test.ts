import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { confirmacionIdentidad } from './confirmacionIdentidad'

// 3.3b (16/12/2026): borrar desde el panel de admin una cuenta que solo tiene teléfono
// (commit 49009df de Manuel) quedó sin tests propios.
const leer = (rel: string) =>
  readFileSync(path.resolve(__dirname, rel), 'utf-8').replace(/\r\n/g, '\n')

describe('Confirmación al borrar una cuenta desde admin (3.3b)', () => {
  it('IM.1 cuenta solo con teléfono: pide el teléfono', () => {
    const c = confirmacionIdentidad('eliminar', null, '+5491199998888', '')
    expect(c.usaTelefono).toBe(true)
    expect(c.etiqueta).toBe('Escribí el teléfono de la cuenta')
    expect(c.tipoInput).toBe('text')
    expect(c.placeholder).toBe('+5491199998888')
    expect(c.error).toBe('Escribí el teléfono de la cuenta para confirmar.')
  })

  it('IM.2 solo con teléfono: sirve el mismo teléfono (con espacios alrededor), no otro ni vacío', () => {
    expect(confirmacionIdentidad('eliminar', null, '+5491199998888', ' +5491199998888 ').valida).toBe(true)
    expect(confirmacionIdentidad('eliminar', null, '+5491199998888', '+5491199990000').valida).toBe(false)
    expect(confirmacionIdentidad('eliminar', null, '+5491199998888', '').valida).toBe(false)
  })

  it('IM.3 con email: pide el email sin importar mayúsculas; si tiene email y teléfono, vale solo el email', () => {
    const c = confirmacionIdentidad('eliminar', 'Lucia@Argentum.app', '+5491199998888', 'lucia@argentum.APP')
    expect(c.usaTelefono).toBe(false)
    expect(c.valida).toBe(true)
    expect(c.etiqueta).toBe('Escribí el email de la cuenta')
    expect(c.tipoInput).toBe('email')
    expect(c.placeholder).toBe('Lucia@Argentum.app')
    expect(c.error).toBe('Escribí el correo de la cuenta para confirmar.')
    expect(confirmacionIdentidad('eliminar', 'lucia@argentum.app', '+5491199998888', '+5491199998888').valida).toBe(false)
  })

  it('IM.4 dar o quitar permisos de admin no pide escribir nada', () => {
    expect(confirmacionIdentidad('hacer_admin', 'a@b.com', null, '').valida).toBe(true)
    expect(confirmacionIdentidad('quitar_admin', null, '+5491199998888', '').valida).toBe(true)
  })

  it('IM.5 estático: el modal usa esta función y el detalle de usuario le pasa el teléfono', () => {
    const modal = leer('IdentidadModal.tsx')
    expect(modal).toMatch(/const confirmacion = confirmacionIdentidad\(\s*modo,\s*emailObjetivo,\s*telefonoObjetivo,\s*emailConfirmacion,\s*\)/)
    expect(modal).toContain('nuevos.email = confirmacion.error')
    expect(modal).toContain('type={confirmacion.tipoInput}')
    expect(leer('UsuarioDetalle.tsx')).toContain('telefonoObjetivo={usuario.telefono}')
  })
})
