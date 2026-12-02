import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { AYUDAS } from '@/data/ayudas'
import { problemasTextoWeb } from '@/utils/reglasTextoWeb'
import {
  armarPedidoFechasResumen,
  puedeCambiarFechasResumen,
} from './fechasResumen'

const TARJETAS_DIR = __dirname

describe('Fechas de un solo resumen (Parte T — FRF.1 a FRF.5)', () => {
  it('FRF.1: el botón solo aparece si vence hoy o después, no pagado y con cierre', () => {
    const hoy = '2026-12-10'

    // Resumen que vence hoy -> aparece
    expect(
      puedeCambiarFechasResumen(
        { cierre: '2026-11-24', vencimiento: '2026-12-10', pagado: false },
        hoy,
      ),
    ).toBe(true)

    // Resumen que vence después de hoy -> aparece
    expect(
      puedeCambiarFechasResumen(
        { cierre: '2026-12-24', vencimiento: '2027-01-05' },
        hoy,
      ),
    ).toBe(true)

    // Resumen vencido (anterior a hoy) -> no aparece
    expect(
      puedeCambiarFechasResumen(
        { cierre: '2026-11-24', vencimiento: '2026-12-09', pagado: false },
        hoy,
      ),
    ).toBe(false)

    // Resumen pagado -> no aparece
    expect(
      puedeCambiarFechasResumen(
        { cierre: '2026-12-24', vencimiento: '2027-01-05', pagado: true },
        hoy,
      ),
    ).toBe(false)

    // Estimación Futura (sin cierre) -> no aparece
    expect(
      puedeCambiarFechasResumen(
        { cierre: '', vencimiento: '2027-02-05' },
        hoy,
      ),
    ).toBe(false)

    // TarjetaSummary usa la función y el texto exacto del botón
    const summaryCode = fs.readFileSync(
      path.join(TARJETAS_DIR, 'TarjetaSummary.tsx'),
      'utf-8',
    )
    expect(summaryCode).toContain('puedeCambiarFechasResumen')
    expect(summaryCode).toContain('Corregir fechas de este resumen')
  })

  it('FRF.2: arma el pedido con vencimiento_actual y las dos fechas en AAAA-MM-DD', () => {
    expect(
      armarPedidoFechasResumen(
        '2027-01-05T03:00:00.000Z',
        '2026-12-21',
        '2027-01-04',
      ),
    ).toEqual({
      vencimiento_actual: '2027-01-05',
      fecha_cierre: '2026-12-21',
      fecha_vencimiento: '2027-01-04',
    })

    const modalCode = fs.readFileSync(
      path.join(TARJETAS_DIR, 'FechasResumenModal.tsx'),
      'utf-8',
    )
    expect(modalCode).toContain('armarPedidoFechasResumen')
    expect(modalCode).toContain('tarjetaService.actualizarFechasResumen')
  })

  it('FRF.3: FechasResumenModal usa Modal, ModalFooter y DateInput sin patrones prohibidos', () => {
    const modalCode = fs.readFileSync(
      path.join(TARJETAS_DIR, 'FechasResumenModal.tsx'),
      'utf-8',
    )
    expect(modalCode).toContain('<Modal')
    expect(modalCode).toContain('<ModalFooter')
    expect(modalCode).toContain('<DateInput')
    expect(modalCode).not.toContain('autoFocus')
    expect(modalCode).not.toContain('style={{')
    expect(modalCode).not.toContain('<button')
  })

  it('FRF.4: AYUDAS.cierreVencimiento tiene el título, las 5 opciones y el ejemplo exactos', () => {
    expect(AYUDAS.cierreVencimiento).toEqual({
      titulo: 'Fechas de la tarjeta',
      intro:
        'Con las fechas del resumen, Argentum sabe en qué resumen pagás cada ' +
        'compra y cuánto vas a pagar cada mes.',
      opciones: [
        {
          titulo: 'Cierre',
          texto:
            'Último día en que una compra entra en ese resumen. Lo que comprás ' +
            'después va al siguiente.',
        },
        {
          titulo: 'Vencimiento',
          texto: 'Hasta qué día tenés para pagar el resumen.',
        },
        {
          titulo: 'Cómo las sigue Argentum',
          texto:
            'Al cargar la tarjeta ponés el próximo cierre y el próximo ' +
            'vencimiento (y el último cierre, si lo tenés). Con eso aprende ' +
            'cada cuánto cierra, por ejemplo el 25 de cada mes o el cuarto ' +
            'jueves, y calcula sola los meses que vienen.',
        },
        {
          titulo: 'Si el banco cambia un solo mes',
          texto:
            'Debajo de las fechas de ese resumen tocá el link para cambiarlas. ' +
            'Cambia solo ese mes y las compras pasan solas al resumen que ' +
            'corresponde.',
        },
        {
          titulo: 'Si cambian para siempre',
          texto:
            'Editá la tarjeta y poné las fechas de tu último resumen. Cambian ' +
            'todos los meses que vienen y las compras pasan solas al resumen ' +
            'que corresponde.',
        },
      ],
      ejemplo:
        'Tu tarjeta cierra el 25 y vence el 5. Una compra del 20/11 la pagás ' +
        'el 5/12 y una del 26/11, el 5/01. Si en diciembre el banco cierra el ' +
        '22, una compra del 23/12 pasa al resumen de enero.',
    })
  })

  it('FRF.5: los textos nuevos de la Parte T del front pasan problemasTextoWeb', () => {
    const textos = [
      'Fechas del resumen actualizadas.',
      'No se pudieron cambiar las fechas. Probá de nuevo.',
      'Cambia solo este resumen. Si tu banco cambió las fechas para siempre, editá la tarjeta.',
      '¿El banco cambió las fechas de este resumen?',
    ]
    for (const texto of textos) {
      expect(problemasTextoWeb(texto), `texto con problemas: ${texto}`).toEqual([])
    }
  })

  it(
    'FRF.6: el botón de fechas usa nowrap y dice "Corregir fechas de este resumen"',
    () => {
      const summaryCss = fs.readFileSync(
        path.join(TARJETAS_DIR, 'TarjetaSummary.module.css'),
        'utf-8',
      )
      const cssSinComentarios = summaryCss.replace(/\/\*[\s\S]*?\*\//g, '')
      const bloqueBtn = cssSinComentarios.match(
        /\.cambiarFechasBtn\s*\{([^{}]*)\}/,
      )
      expect(bloqueBtn).not.toBeNull()
      expect(bloqueBtn![1]).toMatch(/white-space\s*:\s*nowrap\b/)
      expect(bloqueBtn![1]).not.toMatch(/white-space\s*:\s*normal\b/)

      const summaryCode = fs.readFileSync(
        path.join(TARJETAS_DIR, 'TarjetaSummary.tsx'),
        'utf-8',
      )
      const btnMatch = summaryCode.match(
        /className=\{styles\.cambiarFechasBtn\}[\s\S]*?(?<!=)>\s*([^<]+?)\s*<\/Button>/,
      )
      expect(btnMatch).not.toBeNull()
      expect(btnMatch![1].trim()).toBe('Corregir fechas de este resumen')
      expect(summaryCode).not.toContain(
        '¿El banco cambió las fechas de este resumen?',
      )
    },
  )
})
