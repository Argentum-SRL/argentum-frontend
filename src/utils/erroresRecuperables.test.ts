import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { isRequestCanceled } from './errorMessages'

const SRC_ROOT = path.resolve(__dirname, '..')

function leerFuente(relPath: string): string {
  return readFileSync(path.join(SRC_ROOT, relPath), 'utf-8')
}

describe('isRequestCanceled', () => {
  it('detecta AbortError, CanceledError, ERR_CANCELED, __CANCEL__ y signal.aborted', () => {
    const abortErr = new Error('aborted')
    abortErr.name = 'AbortError'
    expect(isRequestCanceled(abortErr)).toBe(true)

    const canceledErr = new Error('canceled')
    canceledErr.name = 'CanceledError'
    expect(isRequestCanceled(canceledErr)).toBe(true)

    expect(isRequestCanceled({ code: 'ERR_CANCELED' })).toBe(true)
    expect(isRequestCanceled({ __CANCEL__: true })).toBe(true)

    const controller = new AbortController()
    controller.abort()
    expect(isRequestCanceled(new Error('any'), controller.signal)).toBe(true)
  })

  it('no marca errores reales de red o servidor como cancelaciones', () => {
    expect(isRequestCanceled(new Error('Network Error'))).toBe(false)
    expect(isRequestCanceled({ code: 'ERR_NETWORK' })).toBe(false)
    expect(isRequestCanceled({ response: { status: 500 } })).toBe(false)
    expect(isRequestCanceled(null)).toBe(false)
    expect(isRequestCanceled(undefined)).toBe(false)
  })
})

describe('Estados de error recuperables y fin de catch silenciados (Tanda 2)', () => {
  it('ErrorState usa Button shape="pill", texto Reintentar y guarda anti doble clic', () => {
    const src = leerFuente('components/ui/ErrorState/ErrorState.tsx')
    expect(src).toMatch(/shape="pill"/)
    expect(src).toMatch(/retryLabel\s*=\s*'Reintentar'/)
    expect(src).toMatch(/if \(retrying\) return/)
    expect(src).toMatch(/role="alert"/)
  })

  it.each([
    ['BilleterasPage', 'pages/app/billeteras/BilleterasPage.tsx', '<EstadoVacio'],
    ['BilleteraDetallePage', 'pages/app/billeteras/BilleteraDetallePage.tsx', '<EmptyState'],
    ['TransaccionesPage', 'pages/app/transacciones/TransaccionesPage.tsx', '<EmptyState'],
    ['PresupuestosPage', 'pages/app/presupuestos/PresupuestosPage.tsx', '<EmptyState'],
    ['MetasPage', 'pages/app/metas/MetasPage.tsx', '<EmptyState'],
    ['SuscripcionesPage', 'pages/app/suscripciones/SuscripcionesPage.tsx', 'showEmptyState'],
  ])(
    '%s maneja loadError con ErrorState y reintento antes de caer en estado vacío',
    (_nombre, relPath, marcadorVacio) => {
      const src = leerFuente(relPath)
      expect(src).toMatch(/const \[loadError,\s*setLoadError\]\s*=\s*useState<string \| null>\(null\)/)
      expect(src).toMatch(/<ErrorState/)
      expect(src).toMatch(/onRetry=\{/)
      const idxError = src.indexOf('<ErrorState')
      const idxVacio = src.indexOf(marcadorVacio, src.indexOf('return ('))
      expect(idxError).toBeGreaterThan(-1)
      expect(idxVacio).toBeGreaterThan(-1)
      expect(idxError).toBeLessThan(idxVacio)
    },
  )

  it('ToolsPage/FinancialContextBanner y AdminPage ofrecen ErrorState con reintento', () => {
    const tools = leerFuente('pages/app/tools/ToolsPage.tsx')
    expect(tools).toMatch(/onRetry=\{loadFinancialContext\}/)

    const banner = leerFuente('components/tools/FinancialContextBanner.tsx')
    expect(banner).toMatch(/<ErrorState/)
    expect(banner).toMatch(/onRetry=\{onRetry\}/)

    const admin = leerFuente('pages/AdminPage.tsx')
    expect(admin).toMatch(/statsError/)
    expect(admin).toMatch(/<ErrorState/)
    expect(admin).toMatch(/onRetry=\{handleRetryStats\}/)
  })

  it.each([
    ['AnalisisPage', 'pages/app/analisis/AnalisisPage.tsx'],
    ['ComparativaCiclosCard', 'pages/app/analisis/ComparativaCiclosCard.tsx'],
    ['ProyeccionCuotasCard', 'pages/app/analisis/ProyeccionCuotasCard.tsx'],
    ['MisInformesTab', 'pages/app/analisis/MisInformesTab.tsx'],
  ])(
    '%s filtra cancelaciones, ofrece ErrorState y no tiene catch silenciosos',
    (_nombre, relPath) => {
      const src = leerFuente(relPath)
      expect(src).toMatch(/isRequestCanceled\(/)
      expect(src).toMatch(/<ErrorState/)
      expect(src).toMatch(/onRetry=\{/)
      expect(src).not.toMatch(/catch\s*\{\s*\/\/\s*Silencioso/i)
      expect(src).not.toMatch(/\.catch\(\(\)\s*=>\s*\{\s*\/\*\s*Silencioso/i)
    },
  )

  it('NotificacionContext avisa con sileo.error en sus mutaciones sin catch silenciados', () => {
    const src = leerFuente('context/NotificacionContext.tsx')
    const bloque = src.slice(src.indexOf('const marcarLeida'), src.indexOf('const reproducirSiSonNuevos'))
    const ocurrenciasSileoError = bloque.match(/sileo\.error\(/g) ?? []
    expect(ocurrenciasSileoError.length).toBeGreaterThanOrEqual(5)
    expect(bloque).toMatch(/No se pudo marcar como leída\. Probá de nuevo\./)
    expect(bloque).toMatch(/No se pudo marcar como no leída\. Probá de nuevo\./)
    expect(bloque).toMatch(/No se pudo silenciar la notificación\. Probá de nuevo\./)
    expect(bloque).toMatch(/No se pudieron marcar todas como leídas\. Probá de nuevo\./)
  })
})
