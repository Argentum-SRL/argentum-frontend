import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  armarConfigInforme,
  BLOQUES_POR_DEFECTO,
  CATALOGO_BLOQUES,
  OPCIONES_MONEDA,
  validarInformeCampos,
  validarPasoDetallesInforme,
} from './informeEditorOpciones'

const ANALISIS_DIR = path.resolve(__dirname)

describe('InformeEditor: validaciones y configuración', () => {
  it('validarPasoDetallesInforme rechaza nombre vacío o solo espacios y límites de longitud', () => {
    expect(validarPasoDetallesInforme('')).toEqual({
      nombre: 'Ingresá un nombre para el informe.',
    })
    expect(validarPasoDetallesInforme('   ')).toEqual({
      nombre: 'Ingresá un nombre para el informe.',
    })
    expect(validarPasoDetallesInforme('a'.repeat(121))).toHaveProperty('nombre')
    expect(validarPasoDetallesInforme('Cierre', 'b'.repeat(301))).toHaveProperty('descripcion')
    expect(validarPasoDetallesInforme('Cierre mensual', 'Gastos y tarjetas')).toEqual({})
  })

  it('validarInformeCampos exige al menos un bloque además de los detalles', () => {
    expect(validarInformeCampos('Resumen', [])).toEqual({
      bloques: 'Elegí al menos un bloque para el informe.',
    })
    expect(validarInformeCampos('   ', [])).toEqual({
      nombre: 'Ingresá un nombre para el informe.',
      bloques: 'Elegí al menos un bloque para el informe.',
    })
    expect(validarInformeCampos('Resumen', BLOQUES_POR_DEFECTO)).toEqual({})
  })

  it('armarConfigInforme arma el payload esperado con títulos del catálogo', () => {
    const cfg = armarConfigInforme('consolidado_ars', 12, 'fijos', ['kpis', 'proyeccion_cuotas'])
    expect(cfg).toEqual({
      moneda_modo: 'consolidado_ars',
      ciclos: 12,
      naturaleza: 'fijos',
      bloques: [
        { id: 'bloque-0-kpis', tipo: 'kpis', titulo: 'Números principales' },
        {
          id: 'bloque-1-proyeccion_cuotas',
          tipo: 'proyeccion_cuotas',
          titulo: 'Proyección de Tarjetas y Cuotas',
        },
      ],
    })
  })

  it('OPCIONES_MONEDA usa Pesos/Dólares y no siglas ARS/USD visibles', () => {
    for (const op of OPCIONES_MONEDA) {
      expect(op.label).not.toMatch(/\b(ARS|USD)\b/)
    }
    expect(CATALOGO_BLOQUES.length).toBeGreaterThanOrEqual(5)
  })
})

describe('InformeEditor: contrato modal canónico (desktop y mobile)', () => {
  const editorTsx = fs.readFileSync(path.join(ANALISIS_DIR, 'InformeEditor.tsx'), 'utf-8')
  const pasoTsx = fs.readFileSync(path.join(ANALISIS_DIR, 'InformeModulosPaso.tsx'), 'utf-8')
  const editorCss = fs.readFileSync(path.join(ANALISIS_DIR, 'InformeEditor.module.css'), 'utf-8')
  const tabTsx = fs.readFileSync(path.join(ANALISIS_DIR, 'MisInformesTab.tsx'), 'utf-8')

  it('compone sobre ui/Modal con stepDots, atributos v3 y edición inline del nombre en cabecera', () => {
    expect(editorTsx).toContain("import Modal from '@/components/ui/Modal/Modal'")
    expect(editorTsx).toContain('stepDots={{ total: 2, current: step - 1 }}')
    expect(editorTsx).toContain('noPadding')
    expect(editorTsx).toContain('autoHeight')
    expect(editorTsx).toContain('showHeader={false}')
    expect(editorTsx).toContain('data-modal-frame')
    expect(editorTsx).toContain('data-modal-stack')
    expect(editorTsx).toContain('data-modal-block')
    expect(editorTsx).toContain('data-modal-field')
    expect(editorTsx).toContain('data-modal-delete')
    expect(editorTsx).toContain('headerTitleBtn')
    expect(editorTsx).toContain('inlineNameInput')
    expect(editorTsx).toContain('<Pencil')
    expect(editorTsx).toContain('activo: open')
    expect(pasoTsx).toContain('data-modal-options')
    expect(pasoTsx).toContain('role="checkbox"')
  })

  it('MisInformesTab abre InformeEditor como modal sin reemplazar la galería por vista constructor', () => {
    expect(tabTsx).not.toContain("'constructor'")
    expect(tabTsx).toContain('<InformeEditor')
    expect(tabTsx).toContain('open={editorOpen}')
    expect(tabTsx).toContain('onEliminarExito={handleEliminarDesdeModal}')
  })

  it('InformeEditor.module.css usa tokens oficiales de modal, cierre circular y reduced-motion', () => {
    expect(editorCss).toContain('--modal-w: var(--modal-w-md)')
    expect(editorCss).not.toContain('max-height: var(--modal-max-h)')
    expect(editorCss).toContain('.formFields')
    expect(editorCss).toContain('padding: var(--modal-header-gap) var(--modal-pad-x) var(--modal-footer-gap)')
    expect(editorTsx).toContain('<ModalFooter')
    expect(editorTsx).toContain('modalStyles.footer')
    expect(editorTsx).toContain('<IconButton')
    expect(editorTsx).toContain('variant="close"')
    expect(pasoTsx).toContain('<IconButton')
    expect(editorCss).toContain('font-size: var(--control-font-mobile)')
    expect(editorCss).toContain('prefers-reduced-motion: reduce')
  })
})
