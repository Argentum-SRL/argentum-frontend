import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const FRONT_ROOT = path.resolve(__dirname, '../..')

const BORRADOS_DISENO = [
  'src/pages/admin/diseno/DisenoPage.tsx',
  'src/pages/admin/diseno/DisenoPage.module.css',
  'src/pages/admin/diseno/constants.ts',
  'src/pages/admin/diseno/components',
  'src/data/design-audit-inventory.json',
  'src/data/design-audit-metrics.json',
  'src/services/disenoService.ts',
  'src/types/diseno.ts',
  'scripts/audit-design-system.mjs',
]

describe('Sin página de Diseño del admin (Parte D)', () => {
  it('SD.1 no existen DisenoPage, design-audit-inventory ni disenoService', () => {
    const presentes = BORRADOS_DISENO.filter((rel) =>
      fs.existsSync(path.join(FRONT_ROOT, rel))
    )
    expect(presentes).toEqual([])

    const dirDiseno = path.join(FRONT_ROOT, 'src/pages/admin/diseno')
    if (fs.existsSync(dirDiseno)) {
      const hijos = fs.readdirSync(dirDiseno)
      expect(hijos).toEqual(['notificaciones'])
    }
  })

  it('SD.2 el router no tiene rutas de Diseño salvo las del laboratorio de avisos', () => {
    const routerSrc = fs.readFileSync(
      path.join(FRONT_ROOT, 'src/router/index.tsx'),
      'utf8'
    )
    const rutas = [...routerSrc.matchAll(/path:\s*['"]([^'"]+)['"]/g)].map(
      (m) => m[1]
    )
    const rutasDisenoProhibidas = rutas.filter(
      (r) =>
        /disen|diseñ/i.test(r) && !r.includes('/notificacion')
    )
    expect(rutasDisenoProhibidas).toEqual([])
    expect(routerSrc).not.toMatch(/DisenoPage/)
  })

  it('SD.3 el laboratorio de avisos sigue montado en el router', () => {
    const routerSrc = fs.readFileSync(
      path.join(FRONT_ROOT, 'src/router/index.tsx'),
      'utf8'
    )
    expect(routerSrc).toMatch(/LaboratorioAvisos/)
    expect(routerSrc).toMatch(/MarcoAvisos/)
    expect(routerSrc).toContain('/diseno/notificacion/marco')
    expect(routerSrc).toContain('/diseno/notificacion')
    expect(routerSrc).toContain('/admin/diseno/notificacion')
  })

  it('SD.4 package.json, ci.yml e install-hooks.mjs no nombran archivos borrados', () => {
    const archivos = [
      'package.json',
      '.github/workflows/ci.yml',
      'scripts/install-hooks.mjs',
    ]
    const prohibidos = [
      'audit-design-system',
      'audit:design',
      'DisenoPage',
      'disenoService',
      'design-audit-inventory',
      'design-audit-metrics',
    ]
    const hallados: string[] = []
    for (const rel of archivos) {
      const raw = fs.readFileSync(path.join(FRONT_ROOT, rel), 'utf8')
      for (const token of prohibidos) {
        if (raw.includes(token)) hallados.push(`${rel} -> ${token}`)
      }
    }
    expect(hallados).toEqual([])
  })
})
