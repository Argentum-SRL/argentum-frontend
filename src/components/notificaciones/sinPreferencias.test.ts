import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

describe('Eliminación de Preferencias de Notificaciones (fase_j4d)', () => {
  it(
    'SN.1: no existe NotificacionesConfigModal y drawer navega a Perfil > Notificaciones',
    () => {
    const dir = __dirname
    const modalTsx = path.join(dir, 'NotificacionesConfigModal.tsx')
    const modalCss = path.join(dir, 'NotificacionesConfigModal.module.css')
    const drawerTsx = path.join(dir, 'NotificacionesDrawer.tsx')

    expect(fs.existsSync(modalTsx)).toBe(false)
    expect(fs.existsSync(modalCss)).toBe(false)

    const contenido = fs.readFileSync(drawerTsx, 'utf-8')
    expect(contenido).not.toContain('NotificacionesConfigModal')
    expect(contenido).not.toContain('isConfigOpen')
    expect(contenido).toContain("navigate('/app/perfil?tab=notificaciones')")
    expect(contenido).toContain('Configurar avisos')
  })
})
