// Pruebas de V6 en la web (decisiones 16A, 1A, 2A, 3A y 4A del 10/12/2026).
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  TEXTO_DIAS_RENOVAR,
  TEXTO_TASA_RENOVAR,
  avisosDe,
  erroresRenovar,
  faltaElegirMeta,
  tasaPropuesta,
  textoDestino,
  tituloVencido,
} from '@/lib/utils/plazoFijoVencido.utils'
import { problemasTextoWeb } from '@/utils/reglasTextoWeb'
import { formatMonto } from '@/utils/format'
import type { AvisoCuenta, PlazoFijoVencido } from '@/types/plazosFijos'

const SRC = path.resolve(__dirname, '../..')
const leer = (rel: string) => fs.readFileSync(path.join(SRC, rel), 'utf-8')

const T = formatMonto(102465.75, 'ARS')

const PF: PlazoFijoVencido = {
  billetera_id: 'pf-1',
  nombre_visible: 'Galicia · Plazo fijo',
  billetera_nombre: 'Galicia',
  moneda: 'ARS',
  fecha_vencimiento: '2026-11-18',
  total: '102465.75',
  dias: 30,
  tna: '30.00',
  tna_hoy: '28.50',
  meta_id: null,
  meta_nombre: null,
  cuenta_destino: 'Galicia · Pesos',
}

describe('V6: plazo fijo vencido en la web (3A y 4A)', () => {
  it('PV.1: título y tasa propuesta (la de hoy del banco o la de antes)', () => {
    expect(tituloVencido(PF)).toBe('Venció tu plazo fijo de Galicia.')
    expect(tasaPropuesta(PF)).toBe('28,5')
    expect(tasaPropuesta({ ...PF, tna_hoy: null })).toBe('30')
    expect(tasaPropuesta({ ...PF, tna_hoy: null, tna: null })).toBe('')
  })

  it('PV.2: días de 30 a 3.650 y tasa de 0 a 1.000, los mismos topes que el servidor', () => {
    expect(erroresRenovar('30', '28,5')).toEqual({})
    expect(erroresRenovar('3650', '0')).toEqual({})
    expect(erroresRenovar('29', '28')).toEqual({ dias: TEXTO_DIAS_RENOVAR })
    expect(erroresRenovar('3651', '28')).toEqual({ dias: TEXTO_DIAS_RENOVAR })
    expect(erroresRenovar('30,5', '28')).toEqual({ dias: TEXTO_DIAS_RENOVAR })
    expect(erroresRenovar('60', '1000,1')).toEqual({ tasa: TEXTO_TASA_RENOVAR })
    expect(erroresRenovar('60', '')).toEqual({ tasa: TEXTO_TASA_RENOVAR })
    expect(TEXTO_DIAS_RENOVAR).toBe('El plazo fijo va de 30 días a 10 años. Elegí otro plazo.')
  })

  it('PV.3: a qué cuenta va la plata; con meta, al apartado si sigue', () => {
    expect(textoDestino(PF, null)).toBe(`Pasan ${T} a Galicia · Pesos.`)
    expect(textoDestino({ ...PF, cuenta_destino: null }, null)).toBe(
      `Pasan ${T} a Galicia · Pesos.`,
    )
    const deMeta = { ...PF, meta_id: 'm', meta_nombre: 'Auto' }
    expect(textoDestino(deMeta, true)).toBe(
      `Pasan ${T} a un apartado de Galicia para tu meta Auto.`,
    )
    expect(textoDestino(deMeta, false)).toBe(`Pasan ${T} a Galicia · Pesos.`)
    expect(faltaElegirMeta(deMeta, null)).toBe(true)
    expect(faltaElegirMeta(deMeta, false)).toBe(false)
    expect(faltaElegirMeta(PF, null)).toBe(false)
  })

  it('PV.4: los cartelitos nuevos cumplen las reglas de textos', () => {
    for (const t of [
      'Plazo fijo renovado.',
      'Plazo fijo cobrado en Galicia · Pesos.',
      'No se pudo guardar el plazo fijo. Probá de nuevo.',
    ]) {
      expect(problemasTextoWeb(t), t).toEqual([])
    }
  })

  it('PV.5: Inicio y el detalle de la cuenta muestran la tarjeta; renovar y volver llevan la clave', () => {
    expect(leer('pages/app/dashboard/DashboardPage.tsx')).toContain('<PlazosFijosVencidos')
    const detalle = leer('pages/app/billeteras/BilleteraDetallePage.tsx')
    expect(detalle).toContain('<PlazosFijosVencidos billeteraId={billetera.id}')
    expect(detalle).toContain('<AvisosDeCuenta billeteraId={billetera.id}')
    const servicio = leer('services/plazoFijo.service.ts')
    expect(servicio.match(/encabezadoClave\(clave\)/g)?.length).toBe(2)
    expect(servicio).toContain("'/plazos-fijos/vencidos'")
    expect(servicio).toContain("'/avisos-cuentas'")
  })
})

describe('V6: avisos de la cuenta (16A) y la campanita (1A)', () => {
  it('AC.1: solo los avisos de esa cuenta, en el orden del servidor', () => {
    const lista: AvisoCuenta[] = [
      { billetera_id: 'a', tipo: 'tope', texto: 'x', monto: 1, moneda: 'ARS' },
      { billetera_id: 'b', tipo: 'no_rinde', texto: 'y', monto: 2, moneda: 'ARS' },
      { billetera_id: 'a', tipo: 'inflacion', texto: 'z', monto: 3, moneda: 'ARS' },
    ]
    expect(avisosDe(lista, 'a').map((a) => a.tipo)).toEqual(['tope', 'inflacion'])
    expect(avisosDe(lista, 'c')).toEqual([])
  })

  it('AC.2: la campanita conoce AVISO_CUENTA y le pone ícono', () => {
    expect(leer('types/index.ts')).toContain("| 'AVISO_CUENTA'")
    expect(leer('components/notificaciones/NotificacionesDrawer.tsx')).toContain(
      "case 'AVISO_CUENTA':",
    )
  })

  it('PV.6: el modal usa las piezas comunes, no se manda dos veces y no usa colores sueltos', () => {
    const modal = leer('components/billeteras/PlazoFijoVencidoModal.tsx')
    expect(modal).toContain('noValidate')
    expect(modal).toContain('if (guardando) return')
    expect(modal).toContain('<ModalFooter')
    expect(modal).toContain('<IconButton variant="close"')
    expect(modal).not.toMatch(/<button\b/)
    const avisos = leer('components/billeteras/AvisosDeCuenta.module.css')
    expect(avisos).not.toMatch(/#[0-9a-fA-F]{3,6}\b/)
  })
})
