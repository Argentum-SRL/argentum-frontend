/**
 * VD: validaciones completas del bloque de varias cuentas en la web. El servidor es la fuente
 * de verdad; la web repite sus reglas y sus textos para avisar antes de mandar.
 */
import { describe, expect, it } from 'vitest'
import type { Billetera } from '@/types'
import {
  nombreRepetido,
  normalizarNombreCuenta,
  TEXTO_NOMBRE_REPETIDO,
} from './cuentas.utils'
import {
  camposNuevos,
  diasEntre,
  erroresDeCuenta,
  sumarAnios,
  TEXTO_PLAZO_MAXIMO,
  TEXTO_PLAZO_MINIMO,
  TEXTO_TASA_FUERA_DE_RANGO,
} from './formCuenta.utils'
import {
  errorFechaSinTarjeta,
  errorPrimeraCuota,
  errorProximaCuota,
  fechaMaximaCuota,
  TEXTO_CUOTA_ANTES_DE_LA_COMPRA,
  TEXTO_CUOTA_MUY_LEJOS,
  TEXTO_PROXIMA_PASADA,
  textoConfirmarSinTarjeta,
} from '@/components/transacciones/payloadTransaccion'

const HOY = '2026-12-10'

const cuenta = (id: string, nombre: string) => ({ id, nombre }) as Billetera

const plazo = (pfInicio: string, pfVence: string, tasa = '30') => ({
  ...camposNuevos(HOY),
  tipo: 'inversion' as const,
  plazoFijo: true,
  pfMonto: 500000,
  pfInicio,
  pfVence,
  tasa,
})

describe('VD: nombre de cuenta repetido en la billetera', () => {
  it('compara como el servidor: sin tildes, mayúsculas ni espacios de más', () => {
    expect(normalizarNombreCuenta('  Ahórro   Viaje ')).toBe('ahorro viaje')
    expect(normalizarNombreCuenta('Pesos / Dólares')).toBe('pesos/dolares')
    expect(normalizarNombreCuenta('Casa y Auto')).toBe('casa auto')
  })

  it('avisa si otra cuenta ya usa el nombre; la que se edita no cuenta', () => {
    const cuentas = [cuenta('a', 'Pesos'), cuenta('b', 'Reserva')]
    expect(nombreRepetido('pesos', cuentas)).toBe(true)
    expect(nombreRepetido('RESERVA ', cuentas)).toBe(true)
    expect(nombreRepetido('Reserva', cuentas, 'b')).toBe(false)
    expect(nombreRepetido('Dólares', cuentas)).toBe(false)
    expect(nombreRepetido('   ', cuentas)).toBe(false)
    expect(TEXTO_NOMBRE_REPETIDO).toBe('Ya tenés otra cuenta con ese nombre en esta billetera.')
  })
})

describe('VD: tasa y plazo fijo', () => {
  it('la tasa va de 0% a 1.000% por año, con el texto del servidor', () => {
    expect(erroresDeCuenta({ ...camposNuevos(HOY), tasa: '1000' }, HOY)).toEqual({})
    expect(erroresDeCuenta({ ...camposNuevos(HOY), tasa: '1000,01' }, HOY)).toEqual({
      tasa: TEXTO_TASA_FUERA_DE_RANGO,
    })
  })

  it('el plazo fijo dura de 30 días a 10 años', () => {
    expect(erroresDeCuenta(plazo(HOY, '2027-01-09'), HOY)).toEqual({})
    expect(erroresDeCuenta(plazo(HOY, '2027-01-08'), HOY)).toEqual({ pfVence: TEXTO_PLAZO_MINIMO })
    expect(erroresDeCuenta(plazo(HOY, '2036-12-10'), HOY)).toEqual({})
    expect(erroresDeCuenta(plazo(HOY, '2036-12-11'), HOY)).toEqual({ pfVence: TEXTO_PLAZO_MAXIMO })
  })

  it('al editar sin cambiar las fechas no se traba un plazo fijo ya cargado', () => {
    const corto = plazo('2026-12-05', '2026-12-25')
    const original = { pfInicio: '2026-12-05', pfVence: '2026-12-25' }
    expect(erroresDeCuenta(corto, HOY, original)).toEqual({})
    expect(erroresDeCuenta({ ...corto, pfVence: '2026-12-26' }, HOY, original)).toEqual({
      pfVence: TEXTO_PLAZO_MINIMO,
    })
  })

  it('fechas sin horario: días justos y años con 29/02', () => {
    expect(diasEntre('2026-03-01', '2026-03-31')).toBe(30)
    expect(diasEntre('2026-10-01', '2026-10-31')).toBe(30)
    expect(sumarAnios('2028-02-29', 1)).toBe('2029-02-28')
    expect(sumarAnios(HOY, 10)).toBe('2036-12-10')
  })
})

describe('VD: fecha de las cuotas sin tarjeta', () => {
  it('la cuota elegida al cargar no sale antes de la compra ni a más de un año', () => {
    expect(fechaMaximaCuota(HOY)).toBe('2027-12-10')
    expect(errorPrimeraCuota('2026-12-09', HOY, HOY)).toBe(TEXTO_CUOTA_ANTES_DE_LA_COMPRA)
    expect(errorPrimeraCuota('2027-12-11', HOY, HOY)).toBe(TEXTO_CUOTA_MUY_LEJOS)
    expect(errorPrimeraCuota(HOY, HOY, HOY)).toBeNull()
    expect(errorPrimeraCuota('2027-12-10', HOY, HOY)).toBeNull()
    expect(errorPrimeraCuota('', HOY, HOY)).toBeNull()
  })

  it('en el modal: solo sin tarjeta, con la fecha por defecto un mes después', () => {
    expect(errorFechaSinTarjeta(false, '2020-01-01', HOY, HOY)).toBeNull()
    expect(errorFechaSinTarjeta(true, '', HOY, HOY)).toBeNull()
    expect(errorFechaSinTarjeta(true, '2026-12-01', HOY, HOY)).toEqual({
      campo: 'primer_vencimiento_manual',
      mensaje: TEXTO_CUOTA_ANTES_DE_LA_COMPRA,
    })
  })

  it('la próxima cuota al editar: no pasada, no antes de la compra, no a más de un año', () => {
    expect(errorProximaCuota('2026-12-09', '2026-11-01', HOY)).toBe(TEXTO_PROXIMA_PASADA)
    expect(errorProximaCuota(HOY, '2026-11-01', HOY)).toBeNull()
    expect(errorProximaCuota('2027-12-11', '2026-11-01', HOY)).toBe(TEXTO_CUOTA_MUY_LEJOS)
    expect(errorProximaCuota('', '2026-11-01', HOY)).toBeNull()
  })

  it('la confirmación dice qué cambia, con la fecha en d/mm', () => {
    expect(textoConfirmarSinTarjeta(3, false, '2027-02-01')).toBe(
      'La próxima cuota va a salir el 1/02 y las demás, una por mes. Las ya pagadas no cambian.'
    )
    expect(textoConfirmarSinTarjeta(1, false, '2027-02-20')).toBe(
      'La cuota que falta va a salir el 20/02. La ya pagada no cambia.'
    )
    expect(textoConfirmarSinTarjeta(3, true, '2027-02-01')).toBe(
      'Las cuotas que faltan van a salir de la cuenta elegida: la próxima, el 1/02, y las demás, una por mes. Las ya pagadas no cambian.'
    )
    expect(textoConfirmarSinTarjeta(2, true, null)).toBe(
      'Las cuotas que faltan van a salir de la cuenta elegida, en las mismas fechas. Las ya pagadas no cambian.'
    )
  })
})
