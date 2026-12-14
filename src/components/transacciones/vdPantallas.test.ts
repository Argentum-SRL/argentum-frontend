/**
 * VD: las pantallas usan las reglas nuevas (fecha de las cuotas sin tarjeta y nombre de cuenta
 * repetido) y muestran el error en el campo. Las reglas en sí se prueban en
 * src/lib/utils/vdValidaciones.test.ts.
 */
import { describe, it, expect, vi } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import fs from 'node:fs'
import path from 'node:path'
import CalculoCuotasResumen from './CalculoCuotasResumen'
import { TEXTO_CUOTA_ANTES_DE_LA_COMPRA } from './payloadTransaccion'

vi.mock('@/hooks/useSimularCuotas', () => ({
  useSimularCuotas: () => ({
    simulacion: {
      planes: [4].map((n) => ({
        cantidad_cuotas: n,
        monto_cuota: 160000 / n,
        total_financiado: 160000,
        ultima_cuota: 160000 / n,
        recargo: null,
        recargo_porcentaje: null,
      })),
    },
    error: null,
  }),
}))

const SRC = path.resolve(process.cwd(), 'src')
const leer = (rel: string) => fs.readFileSync(path.join(SRC, rel), 'utf-8')

const CALCULO = {
  cantidadCuotas: 4,
  cuotaInicial: 1,
  tasaInteres: 0,
  proximoResumen: false,
  monto: 160000,
  moneda: 'ARS' as const,
  precioContado: null,
  onPrecioContadoChange: () => {},
  resumenCompra: null,
  loadingResumenCompra: false,
  errorResumenCompra: false,
  vencimientoDDMM: '',
  onFieldChange: () => {},
  sinTarjeta: true,
  cuentaNombre: 'Mercado Pago',
  primerVencimiento: '2026-12-01',
  fechaCompra: '2026-12-10',
  fechaMaxima: '2027-12-10',
}

describe('VD: pantallas', () => {
  it('VDP.1: el plan sin tarjeta muestra el error de la fecha de la primera cuota', () => {
    const html = renderToStaticMarkup(
      React.createElement(CalculoCuotasResumen, {
        ...CALCULO,
        errorPrimerVencimiento: TEXTO_CUOTA_ANTES_DE_LA_COMPRA,
      })
    )
    expect(html).toContain(TEXTO_CUOTA_ANTES_DE_LA_COMPRA)
    expect(html).toContain('aria-invalid="true"')
    const sinError = renderToStaticMarkup(React.createElement(CalculoCuotasResumen, CALCULO))
    expect(sinError).not.toContain(TEXTO_CUOTA_ANTES_DE_LA_COMPRA)
  })

  it('VDP.2: el modal de transacción controla la fecha al avanzar y al guardar', () => {
    const tm = leer('components/transacciones/TransaccionModal.tsx')
    const usos = tm.split('errorFechaSinTarjeta(esSinTarjeta, primerVencimiento, fecha, todayLocal())')
    expect(usos.length - 1).toBe(2)
    expect(tm).toContain('errorPrimerVencimiento: fieldErrors.primer_vencimiento_manual || null')
  })

  it('VDP.3: editar una compra sin tarjeta pide la próxima cuota y la manda', () => {
    const modal = leer('components/transacciones/GrupoCuotasEditarModal.tsx')
    expect(modal).toContain('id="edit-cuota-proxima"')
    expect(modal).toContain('errorProximaCuota(editFechaReferencia,')
    const tab = leer('components/transacciones/GruposCuotasTab.tsx')
    expect(tab).toContain('payload.proxima_cuota = editFechaReferencia')
    expect(tab).toContain("setEditFechaReferencia(grupo.sin_tarjeta ? (grupo.proximo_vencimiento || '')")
  })

  it('VDP.4: alta y edición de cuenta avisan al toque si el nombre está repetido', () => {
    const alta = leer('components/billeteras/AgregarCuentaModal.tsx')
    expect(alta).toContain('nombreRepetido(nombreMostrado, contenedor.cuentas ?? [])')
    expect(alta).toContain('disabled={repetido}')
    const edicion = leer('components/billeteras/EditBilleteraModal.tsx')
    expect(edicion).toContain('nombreRepetido(nombre.trim() || billetera.nombre, cuentasDeLaBilletera, billetera.id)')
    expect(edicion).toContain('disabled={!nombre.trim() || nombreTomado}')
    expect(edicion).toContain('if (isSubmitting) return')
  })
})
