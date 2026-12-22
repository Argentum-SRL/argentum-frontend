import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const SRC = path.resolve(__dirname, '../..')
const leer = (rel: string) => fs.readFileSync(path.join(SRC, rel), 'utf-8')

describe('Deudas en el resto de la app (DE, 7.1 T7b)', () => {
  it('DE.1 Inicio: Debés y Te deben, la pregunta del descubierto y el pago que lleva a su deuda', () => {
    const inicio = leer('pages/app/dashboard/DashboardPage.tsx')
    expect(inicio).toContain('<DeudasInicio moneda={moneda}')
    expect(inicio).toContain('<PreguntaDescubierto')
    expect(inicio).toContain('navigate(enlaceDeuda(p.deuda_id))')
    expect(leer('components/dashboard/DeudasInicio/DeudasInicio.tsx')).toContain('useResumenDeudas()')
  })

  it('DE.2 el detalle de la cuenta avisa el negativo y deja actualizar el saldo', () => {
    const detalle = leer('pages/app/billeteras/BilleteraDetallePage.tsx')
    expect(detalle).toContain('<SaldoNegativo')
    expect(detalle).toContain('onActualizarSaldo={() => setIsActualizarModalOpen(true)}')
  })

  it('DE.3 Análisis e informes muestran las deudas con las categorías', () => {
    expect(leer('pages/app/analisis/AnalisisPage.tsx')).toContain('deudas={data?.deudas}')
    expect(leer('pages/app/analisis/InformeVisorContenido.tsx')).toContain('deudas={visorData.deudas}')
    expect(leer('pages/app/analisis/DesgloseCategoriasCard.tsx')).toContain('{!selectedCat && <LineaDeudas')
  })

  it('DE.4 el gasto se guarda y se confirma antes de repartirlo o anotar la devolución', () => {
    const modal = leer('components/transacciones/TransaccionModal.tsx')
    expect(modal.match(/repartir\.abrir\(savedTx\)/g)).toHaveLength(2)
    expect(modal.indexOf('confirmarIA(transaccion.id)'))
      .toBeLessThan(modal.indexOf('guardarExtrasPostTx(transaccion.id)'))
    expect(leer('components/ui/ModalPortal/ModalPortal.tsx')).toContain('<RepartirGastoModal')
  })

  it('DE.5 la plata de una deuda abre su deuda y no el formulario', () => {
    const entrada = leer('components/transacciones/TransaccionModalEntrada.tsx')
    expect(entrada.indexOf('esParteDeDeuda(transaccion)'))
      .toBeLessThan(entrada.indexOf('<QueEsEstaPlataModal'))
    expect(entrada).toContain('<DeudaDeTransaccionModal')
  })

  it('DE.6 "Me devolvió plata que me debía" está en los dos lugares donde se pregunta', () => {
    for (const rel of ['QueEsEstaPlataBloque.tsx', 'QueEsEstaPlataModal.tsx']) {
      const texto = leer(`components/transacciones/${rel}`)
      expect(texto, rel).toContain("value: 'me_debian'")
      expect(texto, rel).toContain('<QuienDevolvioCampo')
      // Con cuatro opciones largas, en columnas se enciman en el celular
      expect(texto, rel).toContain('layout="wrap"')
    }
  })
})
