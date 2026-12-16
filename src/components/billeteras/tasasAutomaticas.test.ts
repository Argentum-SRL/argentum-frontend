import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// VE (D-TNA, 09/12/2026): tasas automáticas. La pantalla de la cuenta muestra la tasa
// automática con su fecha, la manual con el día en que se cargó (y a los 30 días pregunta
// si sigue igual), y al crear un plazo fijo se propone la tasa de hoy del banco.
const SRC = path.resolve(__dirname, '../..')
const leer = (rel: string) => fs.readFileSync(path.join(SRC, rel), 'utf-8')

describe('Tasas automáticas (paso VE)', () => {
  it('TA.1 la cuenta muestra la tasa automática y no solo la manual', () => {
    const pagina = leer('pages/app/billeteras/BilleteraDetallePage.tsx')
    expect(pagina).toContain('const tasaMostrada = tasaVisible(billetera, rendimientoEstimado)')
    expect(pagina).toContain('{tasaMostrada != null && (')
    expect(pagina).not.toContain('billetera.tna != null && (')
    expect(pagina).not.toContain('data.tna != null')
    expect(pagina).toContain('textoTasaAutomatica(rendimientoEstimado.fecha_dato_tasa')
  })

  it('TA.2 tasa manual: día en que se cargó y Sí, sigue igual a los 30 días', () => {
    const pagina = leer('pages/app/billeteras/BilleteraDetallePage.tsx')
    expect(pagina).toContain('textoTasaManual(rendimientoEstimado.fecha_tasa_manual)')
    expect(pagina).toContain('{rendimientoEstimado.revisar_tasa && (')
    expect(pagina).toContain('Sí, sigue igual')
    expect(pagina).toContain('billeteraService.update(billetera.id, { tna: billetera.tna })')
  })

  it('TA.3 el plazo fijo nuevo propone la tasa de hoy del banco', () => {
    const modal = leer('components/billeteras/AgregarCuentaModal.tsx')
    expect(modal).toContain('.getTasaPlazoFijo(entidad, control.signal)')
    expect(modal).toContain("previo.tasa.trim() === '' ? { ...previo, tasa: texto } : previo")
    expect(modal).toContain('textoTasaPlazoFijo(bank.nombre, tasaPf)')
    expect(leer('components/billeteras/CamposDeCuenta.tsx')).toContain('hint={notaTasa}')
    expect(leer('services/billetera.service.ts')).toContain("'/billeteras/tasa-plazo-fijo'")
  })
})
