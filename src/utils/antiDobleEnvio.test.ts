import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const SRC_ROOT = path.resolve(__dirname, '..')

function leerFuente(relPath: string): string {
  return readFileSync(path.join(SRC_ROOT, relPath), 'utf-8')
}

describe('Seguridad de mutaciones y anti doble envío (Tanda 1)', () => {
  it('TransaccionesPage protege handleExportar con estado exporting, guarda temprana y loading', () => {
    const src = leerFuente('pages/app/transacciones/TransaccionesPage.tsx')
    expect(src).toMatch(/useState\(false\)/)
    expect(src).toMatch(/const \[exporting,\s*setExporting\]\s*=\s*useState\(false\)/)
    expect(src).toMatch(/const handleExportar\s*=\s*useCallback\(async \(\) => \{\s*if \(exporting\) return/)
    expect(src).toMatch(/finally\s*\{\s*setExporting\(false\)/)
    expect(src).toMatch(/loading=\{exporting\}/)
  })

  it('PagarResumenModal tiene guarda temprana y bloquea cierre por overlay/Escape durante isPaying', () => {
    const src = leerFuente('components/tarjetas/PagarResumenModal.tsx')
    expect(src).toMatch(/const handleConfirm\s*=\s*async \(\) => \{\s*if \(isPaying\) return/)
    expect(src).toMatch(/closeOnOverlayClick=\{!isPaying\}/)
    expect(src).toMatch(/closeOnEscape=\{!isPaying\}/)
  })

  it.each([
    ['TransaccionModal', 'components/transacciones/TransaccionModal.tsx'],
    ['TransferenciaModal', 'components/transferencias/TransferenciaModal.tsx'],
    ['ActualizarSaldoModal', 'components/billeteras/ActualizarSaldoModal.tsx'],
    ['GoalContributionModal', 'components/goals/GoalContributionModal.tsx'],
    ['PagarResumenModal', 'components/tarjetas/PagarResumenModal.tsx'],
  ])(
    '%s bloquea closeOnOverlayClick y closeOnEscape durante el envío',
    (_nombre, relPath) => {
      const src = leerFuente(relPath)
      expect(src).toMatch(/closeOnOverlayClick=\{![^}]+\}/)
      expect(src).toMatch(/closeOnEscape=\{![^}]+\}/)
    },
  )

  it('Modales de descarga y tarjeta de WhatsApp protegen sus handlers contra doble disparo', () => {
    const excel = leerFuente('pages/app/presupuestos/DescargarExcelModal.tsx')
    expect(excel).toMatch(/const handleDescargar\s*=\s*async \(\) => \{\s*if \(descargando\) return/)

    const analisis = leerFuente('pages/app/analisis/DescargarAnalisisModal.tsx')
    expect(analisis).toMatch(/const handleDescargar\s*=\s*async \(\) => \{\s*if \(descargando\) return/)

    const whatsapp = leerFuente('components/whatsapp/VinculacionWhatsAppCard.tsx')
    expect(whatsapp).toMatch(/if \(cargandoRef\.current\) return/)
  })

  it('NotificacionContext protege sus mutaciones contra re-entrada concurrente', () => {
    const src = leerFuente('context/NotificacionContext.tsx')
    expect(src).toMatch(/mutacionesEnVueloRef/)
    expect(src).toMatch(/marcandoTodasRef/)
  })
})
