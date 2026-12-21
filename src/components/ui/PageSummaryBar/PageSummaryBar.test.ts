import { describe, it, expect, vi, afterEach } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import fs from 'node:fs'
import path from 'node:path'

const viewportMock = vi.hoisted(() => ({
  tipo: 'escritorio' as 'celular' | 'tablet' | 'escritorio',
  esCelular: false,
  esTablet: false,
  esEscritorio: true,
}))

vi.mock('@/hooks/useViewport', () => ({
  useViewport: () => viewportMock,
}))

import PageSummaryBar from './PageSummaryBar'

const ROOT_DIR = process.cwd()

describe('PageSummaryBar unificado', () => {
  afterEach(() => {
    viewportMock.tipo = 'escritorio'
    viewportMock.esCelular = false
    viewportMock.esTablet = false
    viewportMock.esEscritorio = true
  })

  it('renderiza ítems básicos, subValue, highlight y notice nativo', () => {
    const html = renderToStaticMarkup(
      React.createElement(PageSummaryBar, {
        mobileVariant: 'none',
        items: [
          {
            label: 'Gastado este ciclo',
            value: '$ 117.577,25',
            highlight: true,
            notice: {
              text: React.createElement(
                React.Fragment,
                null,
                'Límite total asignado ',
                React.createElement('strong', null, '$ 100.000')
              ),
              tooltip: 'Límite total asignado $ 100.000',
            },
          },
          {
            label: 'Del límite total',
            value: '117.6%',
            tone: 'negative',
            subValue: 'excedido',
          },
        ],
      })
    )

    expect(html).toContain('Gastado este ciclo')
    expect(html).toContain('$ 117.577,25')
    expect(html).toContain('Límite total asignado')
    expect(html).toContain('$ 100.000')
    expect(html).toContain('Del límite total')
    expect(html).toContain('117.6%')
    expect(html).toContain('excedido')
    expect(html).not.toContain('hideMobile')
    expect(html).toContain('itemWithNotice')
    expect(html).toContain('colorRed')

    // En celular con mobileVariant="none" no monta el contenedor
    viewportMock.tipo = 'celular'
    viewportMock.esCelular = true
    viewportMock.esEscritorio = false
    const mobileNoneHtml = renderToStaticMarkup(
      React.createElement(PageSummaryBar, {
        mobileVariant: 'none',
        items: [{ label: 'Gastado este ciclo', value: '$ 117.577,25' }],
      })
    )
    expect(mobileNoneHtml).toBe('')
  })

  it('soporta todos los valores semánticos de tone', () => {
    const html = renderToStaticMarkup(
      React.createElement(PageSummaryBar, {
        items: [
          { label: 'Neutro', value: '1', tone: 'default' },
          { label: 'Positivo', value: '2', tone: 'positive' },
          { label: 'Advertencia', value: '3', tone: 'warning' },
          { label: 'Negativo', value: '4', tone: 'negative' },
        ],
      })
    )

    expect(html.match(/colorGreen/g)).toHaveLength(1)
    expect(html.match(/colorOrange/g)).toHaveLength(1)
    expect(html.match(/colorRed/g)).toHaveLength(1)
  })

  it('renderiza mobileVariant="strip" con montaje único según useViewport (barra desktop o tira móvil)', () => {
    const props = {
      mobileVariant: 'strip' as const,
      items: [
        {
          label: 'Balance del ciclo',
          value: '+$ 50.000',
          highlight: true,
          notice: { text: 'Texto desktop largo' },
        },
        { label: 'Ingresos', value: '+$ 100.000', tone: 'positive' as const },
        { label: 'Egresos', value: '-$ 50.000', tone: 'negative' as const },
      ],
      mobileItems: [
        { label: 'Balance', value: '+$ 50.000', tone: 'positive' as const },
        { label: 'Ingresos', value: '+$ 100.000', tone: 'positive' as const },
        { label: 'Egresos', value: '-$ 50.000', tone: 'negative' as const },
      ],
      mobileNotice: { text: 'Texto mobile corto' },
    }

    // En escritorio/tablet monta solo la barra desktop (sin doble montaje de mobileStrip)
    const desktopHtml = renderToStaticMarkup(React.createElement(PageSummaryBar, props))
    expect(desktopHtml).toContain('Balance del ciclo')
    expect(desktopHtml).toContain('Texto desktop largo')
    expect(desktopHtml).not.toContain('mobileStrip')

    // En celular monta solo mobileStrip con mobileItems y mobileNotice (sin barra desktop)
    viewportMock.tipo = 'celular'
    viewportMock.esCelular = true
    viewportMock.esEscritorio = false
    const mobileHtml = renderToStaticMarkup(React.createElement(PageSummaryBar, props))
    expect(mobileHtml).toContain('mobileStrip')
    expect(mobileHtml).toContain('Balance')
    expect(mobileHtml).toContain('Texto mobile corto')
    expect(mobileHtml).toContain('stripColorGreen')
    expect(mobileHtml).toContain('stripColorRed')
    expect(mobileHtml).not.toContain('Balance del ciclo')
  })

  it('ningún módulo unificado duplica .mobileSplitStrip, .desktopSummaryBar, .resumenSlot, .balanceCicloSlot ni .metricsBar', () => {
    const filesToCheck = [
      'src/pages/app/presupuestos/PresupuestosPage.tsx',
      'src/pages/app/presupuestos/PresupuestosPage.module.css',
      'src/pages/app/transacciones/TransaccionesPage.tsx',
      'src/pages/app/transacciones/TransaccionesPage.module.css',
      'src/components/transacciones/GruposCuotasTab.tsx',
      'src/components/transacciones/GruposCuotasTab.parte1.css',
      'src/pages/app/analisis/NumerosPrincipales.tsx',
      'src/pages/app/analisis/ViewerKpisBlock.tsx',
      'src/pages/app/analisis/AnalisisPage.module.css',
      'src/pages/app/analisis/ViewerKpisBlock.module.css',
      'src/pages/app/billeteras/BilleterasPage.tsx',
      'src/pages/app/billeteras/BilleterasPage.module.css',
      'src/pages/app/metas/MetasPage.tsx',
      'src/pages/app/metas/MetasPage.module.css',
      'src/pages/app/suscripciones/SuscripcionesPage.tsx',
      'src/pages/app/suscripciones/SuscripcionesPage.module.css',
    ]

    const legacyTokens = [
      'mobileSplitStrip',
      'desktopSummaryBar',
      'resumenSlot',
      'balanceCicloSlot',
      'metricsBar',
    ]

    for (const rel of filesToCheck) {
      const content = fs.readFileSync(path.resolve(ROOT_DIR, rel), 'utf-8')
      for (const token of legacyTokens) {
        expect(content, `${rel} no debe contener ${token}`).not.toContain(token)
      }
    }
  })

  it('GruposCuotasTab, Presupuestos, Transacciones, Analisis, Billeteras, Metas y Suscripciones importan PageSummaryBar', () => {
    const pagesUsingSummaryBar = [
      'src/pages/app/presupuestos/PresupuestosPage.tsx',
      'src/pages/app/transacciones/TransaccionesPage.tsx',
      'src/components/transacciones/GruposCuotasTab.tsx',
      'src/pages/app/analisis/NumerosPrincipales.tsx',
      'src/pages/app/analisis/ViewerKpisBlock.tsx',
      'src/pages/app/billeteras/BilleterasPage.tsx',
      'src/pages/app/metas/MetasPage.tsx',
      'src/pages/app/suscripciones/SuscripcionesPage.tsx',
      'src/pages/AdminPage.tsx',
      'src/pages/admin/components/MonitorWppPanel.tsx',
    ]

    for (const rel of pagesUsingSummaryBar) {
      const content = fs.readFileSync(path.resolve(ROOT_DIR, rel), 'utf-8')
      expect(content, `${rel} debe usar PageSummaryBar`).toContain('PageSummaryBar')
    }
  })

  it('PageSummaryBar.module.css no usa !important ni word-break y define reglas dark mode', () => {
    const cssPath = path.resolve(ROOT_DIR, 'src/components/ui/PageSummaryBar/PageSummaryBar.module.css')
    const content = fs.readFileSync(cssPath, 'utf-8')

    expect(content).not.toContain('!important')
    expect(content).not.toContain('word-break')
    expect(content).toContain('container-type: inline-size')
    expect(content).toContain('[data-theme="dark"]')
  })
})
