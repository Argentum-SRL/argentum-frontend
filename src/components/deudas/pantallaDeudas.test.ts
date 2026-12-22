import fs from 'node:fs'
import path from 'node:path'
import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../../..')
const leer = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf-8')

describe('Pantalla Deudas: menú, rutas y límites (PD)', () => {
  it('PD.1 está en el menú de escritorio, en Más y en el buscador, para todos', () => {
    for (const rel of [
      'src/components/layout/AppLayout/AppLayout.tsx',
      'src/components/layout/AppLayout/SearchModal.tsx',
      'src/components/layout/MobileBottomNav/MobileMoreSheet.tsx',
    ]) {
      const texto = leer(rel)
      const pos = texto.indexOf("'/app/deudas'")
      expect(pos, rel).toBeGreaterThan(0)
      expect(pos, rel).toBeLessThan(texto.indexOf("'/app/lo-que-se-repite'"))
    }
  })

  it('PD.2 la ruta existe y el enlace viejo de los avisos de tarjeta no se pierde', () => {
    const router = leer('src/router/index.tsx')
    expect(router).toContain("path: '/app/deudas', element: <DeudasPage />")
    expect(router).toContain("path: '/app/tarjetas', element: <Navigate to=\"/app/billeteras\" replace />")
    expect(leer('src/utils/routeTransition.ts')).toContain("pathname === '/app/deudas'")
  })

  it('PD.3 el menú de arriba no se encima con los botones de la derecha', () => {
    expect(leer('src/components/layout/AppLayout/AppLayout.module.css'))
      .toContain('grid-template-columns: minmax(0, 1fr) auto minmax(max-content, 1fr)')
  })

  it('PD.4 los números se leen por el resumen único y los movimientos llevan clave', () => {
    const pagina = leer('src/pages/app/deudas/DeudasPage.tsx')
    expect(pagina).toContain('useResumenDeudas()')
    expect(pagina).not.toContain('getResumen(')
    const servicio = leer('src/services/deudas.service.ts')
    expect(servicio.match(/encabezadoClave\(clave\)/g)).toHaveLength(6)
    for (const f of ['NuevaDeudaModal', 'PagoDeudaModal', 'PerdonarDeudaModal']) {
      expect(leer(`src/components/deudas/${f}.tsx`), f).toContain('claveRef.current')
    }
  })

  it('PD.5 fuera del módulo no se importan los componentes internos de deudas', async () => {
    const eslint = new ESLint({ cwd: ROOT })
    const reglas = async (archivo: string, codigo: string) => {
      const [r] = await eslint.lintText(codigo, { filePath: path.join(ROOT, archivo) })
      return r.messages.filter((m) => m.ruleId === 'no-restricted-imports').length
    }
    const interno = "import DeudaCard from '@/components/deudas/DeudaCard'\nexport const a = DeudaCard\n"
    expect(await reglas('src/pages/app/dashboard/x.ts', interno)).toBe(1)
    expect(await reglas('src/pages/app/deudas/x.ts', interno)).toBe(0)
    const publico = "import { useResumenDeudas } from '@/hooks/useResumenDeudas'\nexport const b = useResumenDeudas\n"
    expect(await reglas('src/pages/app/dashboard/x.ts', publico)).toBe(0)
    const ajeno = "import GoalCard from '@/components/goals/GoalCard'\nexport const c = GoalCard\n"
    expect(await reglas('src/components/deudas/x.ts', ajeno)).toBe(1)
    const canonica = "import B from '@/components/billeteras/BilleteraCard'\nexport const d = B\n"
    expect(await reglas('src/components/deudas/x.ts', canonica)).toBe(0)
  }, 60_000)
})
