import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

// Contrato de EmptyState y migraciones de estados vacíos (Prioridad 2 — Tanda 4)
describe('EmptyState base, limpieza CSS muerto y migraciones de estados vacíos', () => {
  const rootDir = process.cwd()

  const read = (relPath: string) => fs.readFileSync(path.resolve(rootDir, relPath), 'utf-8')

  it('EmptyState.tsx usa shape="pill" en sus botones CTA y solo monta .actions con acción ejecutable', () => {
    const tsx = read('src/components/ui/EmptyState/EmptyState.tsx')

    // Verifica que ambos botones CTA utilicen shape="pill"
    const pillMatches = tsx.match(/shape="pill"/g) ?? []
    expect(pillMatches.length).toBeGreaterThanOrEqual(2)

    // Verifica que .actions solo se monte cuando existe etiqueta + callback efectivo
    expect(tsx).toContain('Boolean(actionLabel && onActionClick)')
    expect(tsx).toContain('Boolean(secondaryActionLabel && onSecondaryActionClick)')
    expect(tsx).not.toMatch(/\{\(actionLabel \|\| secondaryActionLabel\)\s*&&\s*\(/)
  })

  it('EmptyState.module.css declara flex-shrink: 0 en .compact .iconWrapper', () => {
    const css = read('src/components/ui/EmptyState/EmptyState.module.css')
    const compactIconMatch = css.match(/\.compact\s+\.iconWrapper\s*\{([^}]+)\}/)

    expect(compactIconMatch).not.toBeNull()
    expect(compactIconMatch![1]).toContain('flex-shrink: 0')
  })

  it('NotificacionesDrawer.module.css no conserva CSS muerto (.emptyState, .emptyIcon, .emptyText)', () => {
    const css = read('src/components/notificaciones/NotificacionesDrawer.module.css')

    expect(css).not.toMatch(/\.emptyState\b/)
    expect(css).not.toMatch(/\.emptyIcon\b/)
    expect(css).not.toMatch(/\.emptyText\b/)
  })

  it('los módulos migrados usan <EmptyState y los casos de búsqueda/filtro incluyen acción de limpiar', () => {
    const modulosMigrados = [
      'src/components/transacciones/GruposCuotasTab.tsx',
      'src/components/layout/AppLayout/SearchModal.tsx',
      'src/pages/app/perfil/components/ComerciosRecordados.tsx',
      'src/pages/app/lo-que-se-repite/LoQueSeRepitePage.tsx',
      'src/pages/app/dashboard/DashboardPage.tsx',
      'src/components/billeteras/BankPickerModal.tsx',
      'src/components/suscripciones/SuscripcionModal.tsx',
    ]

    for (const relPath of modulosMigrados) {
      const tsx = read(relPath)
      expect(tsx, `${relPath} debe usar <EmptyState`).toContain('<EmptyState')
    }

    // Casos de búsqueda/filtro con acción de limpiar
    expect(read('src/components/transacciones/GruposCuotasTab.tsx')).toContain('Limpiar filtros')
    expect(read('src/components/layout/AppLayout/SearchModal.tsx')).toContain('Limpiar búsqueda')
    expect(read('src/pages/app/perfil/components/ComerciosRecordados.tsx')).toContain('Limpiar búsqueda')
    expect(read('src/components/billeteras/BankPickerModal.tsx')).toContain('Limpiar búsqueda')
    expect(read('src/components/suscripciones/SuscripcionModal.tsx')).toContain('Limpiar búsqueda')

    // Clases locales ad-hoc reemplazadas ya no existen
    expect(read('src/components/transacciones/GruposCuotasTab.parte1.css')).not.toContain('.emptyFilterState')
    expect(read('src/pages/app/lo-que-se-repite/LoQueSeRepitePage.module.css')).not.toContain('.todoVacio')
  })
})
