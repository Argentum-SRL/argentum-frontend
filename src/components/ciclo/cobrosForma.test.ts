import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import type { Cobro, CobrosResponse } from '@/types/cobros'
import {
  armarCobro,
  armarPatchCambioCobro,
  armarPedidoAlta,
  armarPedidoMes,
  armarPedidoVistaPrevia,
  borradorDesdeCobro,
  cambiarFormaBorrador,
  cambiarSubModoMes,
  clasificarErrorCargaCobros,
  crearBorradorVacio,
  crearGuardaUnica,
  eleccionMesInicial,
  OPCIONES_COBROS_DEFECTO,
  validarBorrador,
  type BorradorCobro,
  type EstadoAltaCobros,
  resumenCortoBorrador,
} from './cobrosForma'

const SRC_ROOT = path.resolve(__dirname, '../..')

function crearEstadoBase(overrides: Partial<EstadoAltaCobros> = {}): EstadoAltaCobros {
  return {
    opcion: 'mes',
    borrador: crearBorradorVacio('mes'),
    cobros: [],
    mesSimple: 'cuando_cobro',
    inicioVarios: { tipo: 'el_que_mas_paga' },
    mesDia: 1,
    ...overrides,
  }
}

describe('cobrosForma — alta de cobros (las 7 opciones)', () => {
  it('1. Una vez por mes: día fijo, día hábil, entre dos días y no sé', () => {
    const fijo = armarPedidoAlta(
      crearEstadoBase({
        opcion: 'mes',
        borrador: { ...crearBorradorVacio('mes'), subModoMes: 'fijo', diaFijo: 5, ajuste: 'anterior' },
        mesSimple: 'cuando_cobro',
      }),
    )
    expect(fijo).toEqual({
      cobros: [{ forma: 'mes', regla: '5', ajuste: 'anterior', arranca_mes: true }],
      mes: 'cuando_cobro',
      saltear: false,
    })

    const habil = armarPedidoAlta(
      crearEstadoBase({
        opcion: 'mes',
        borrador: { ...crearBorradorVacio('mes'), subModoMes: 'habil', diaHabil: 'dia_habil_4' },
        mesSimple: 'siempre',
        mesDia: 10,
      }),
    )
    expect(habil).toEqual({
      cobros: [{ forma: 'mes', regla: 'dia_habil_4', arranca_mes: false }],
      mes: 'siempre',
      saltear: false,
      ciclo_tipo: 'dia_fijo',
      ciclo_valor: '10',
      ciclo_ajuste_direccion: null,
    })

    const rango = armarPedidoAlta(
      crearEstadoBase({
        opcion: 'mes',
        borrador: { ...crearBorradorVacio('mes'), subModoMes: 'rango', desdeDia: '28', hastaDia: '3' },
        mesSimple: 'cuando_cobro',
      }),
    )
    expect(rango).toEqual({
      cobros: [{ forma: 'mes', desde_dia: 28, hasta_dia: 3, arranca_mes: true }],
      mes: 'cuando_cobro',
      saltear: false,
    })

    const noSe = armarPedidoAlta(
      crearEstadoBase({
        opcion: 'mes',
        borrador: { ...crearBorradorVacio('mes'), subModoMes: 'no_se' },
        mesSimple: 'cuando_cobro',
      }),
    )
    expect(noSe).toEqual({
      cobros: [{ forma: 'mes', arranca_mes: true }],
      mes: 'cuando_cobro',
      saltear: false,
    })
  })

  it('2. Por quincena: con días y con no sé', () => {
    const conDias = armarPedidoAlta(
      crearEstadoBase({
        opcion: 'quincena',
        borrador: { ...crearBorradorVacio('quincena'), desdeDia: '1', hastaDia: '15' },
        mesSimple: 'cuando_cobro',
      }),
    )
    expect(conDias).toEqual({
      cobros: [{ forma: 'quincena', desde_dia: 1, hasta_dia: 15, arranca_mes: true }],
      mes: 'cuando_cobro',
      saltear: false,
    })

    const noSe = armarPedidoAlta(
      crearEstadoBase({
        opcion: 'quincena',
        borrador: { ...crearBorradorVacio('quincena'), quincenaNoSe: true },
        mesSimple: 'siempre',
        mesDia: 1,
      }),
    )
    expect(noSe).toEqual({
      cobros: [{ forma: 'quincena', arranca_mes: false }],
      mes: 'siempre',
      saltear: false,
      ciclo_tipo: 'dia_fijo',
      ciclo_valor: '1',
      ciclo_ajuste_direccion: null,
    })
  })

  it('3. Por semana: con día elegido y con otro día de inicio de mes', () => {
    const res = armarPedidoAlta(
      crearEstadoBase({
        opcion: 'semana',
        borrador: { ...crearBorradorVacio('semana'), diaSemana: 4 },
        mesSimple: 'cuando_cobro',
        mesDia: 15,
      }),
    )
    expect(res).toEqual({
      cobros: [{ forma: 'semana', dia_semana: 4, arranca_mes: false }],
      mes: 'siempre',
      saltear: false,
      ciclo_tipo: 'dia_fijo',
      ciclo_valor: '15',
      ciclo_ajuste_direccion: null,
    })
  })

  it('4. Por día o por trabajo arranca el 1 por defecto', () => {
    const res = armarPedidoAlta(
      crearEstadoBase({
        opcion: 'dia_o_trabajo',
        borrador: crearBorradorVacio('dia_o_trabajo'),
      }),
    )
    expect(res).toEqual({
      cobros: [{ forma: 'dia_o_trabajo', arranca_mes: false }],
      mes: 'siempre',
      saltear: false,
      ciclo_tipo: 'dia_fijo',
      ciclo_valor: '1',
      ciclo_ajuste_direccion: null,
    })
  })

  it('5. No tengo fecha fija arranca el 1 por defecto', () => {
    const res = armarPedidoAlta(
      crearEstadoBase({
        opcion: 'sin_fecha',
        borrador: crearBorradorVacio('sin_fecha'),
      }),
    )
    expect(res).toEqual({
      cobros: [{ forma: 'sin_fecha', arranca_mes: false }],
      mes: 'siempre',
      saltear: false,
      ciclo_tipo: 'dia_fijo',
      ciclo_valor: '1',
      ciclo_ajuste_direccion: null,
    })
  })

  it('6. Ahora no manda solo { saltear: true } y vista previa devuelve null', () => {
    const estado = crearEstadoBase({ opcion: 'ahora_no' })
    expect(armarPedidoAlta(estado)).toEqual({ saltear: true })
    expect(armarPedidoVistaPrevia(estado)).toBeNull()
  })

  it('7. En más de un lugar: con 2 y 3 trabajos (uno arranca / el que más paga / siempre el mismo día)', () => {
    const trabajo1: BorradorCobro = {
      ...crearBorradorVacio('mes'),
      nombre: 'Trabajo',
      subModoMes: 'fijo',
      diaFijo: 5,
      ajuste: 'anterior',
    }
    const alquiler: BorradorCobro = {
      ...crearBorradorVacio('mes'),
      nombre: 'Alquiler',
      subModoMes: 'rango',
      desdeDia: '1',
      hastaDia: '10',
    }
    const changas: BorradorCobro = {
      ...crearBorradorVacio('semana'),
      nombre: 'Clases',
      diaSemana: 2,
    }

    const dosUnoArranca = armarPedidoAlta(
      crearEstadoBase({
        opcion: 'varios',
        cobros: [trabajo1, alquiler],
        inicioVarios: { tipo: 'cobro', indice: 0 },
      }),
    )
    expect(dosUnoArranca).toEqual({
      cobros: [
        { nombre: 'Trabajo', forma: 'mes', regla: '5', ajuste: 'anterior', arranca_mes: true },
        { nombre: 'Alquiler', forma: 'mes', desde_dia: 1, hasta_dia: 10, arranca_mes: false },
      ],
      mes: 'cuando_cobro',
      saltear: false,
    })

    const tresMasPaga = armarPedidoAlta(
      crearEstadoBase({
        opcion: 'varios',
        cobros: [trabajo1, alquiler, changas],
        inicioVarios: { tipo: 'el_que_mas_paga' },
      }),
    )
    expect(tresMasPaga).toEqual({
      cobros: [
        { nombre: 'Trabajo', forma: 'mes', regla: '5', ajuste: 'anterior', arranca_mes: false },
        { nombre: 'Alquiler', forma: 'mes', desde_dia: 1, hasta_dia: 10, arranca_mes: false },
        { nombre: 'Clases', forma: 'semana', dia_semana: 2, arranca_mes: false },
      ],
      mes: 'el_que_mas_paga',
      saltear: false,
    })

    const tresSiempre = armarPedidoAlta(
      crearEstadoBase({
        opcion: 'varios',
        cobros: [trabajo1, alquiler, changas],
        inicioVarios: { tipo: 'siempre' },
        mesDia: 7,
      }),
    )
    expect(tresSiempre).toEqual({
      cobros: [
        { nombre: 'Trabajo', forma: 'mes', regla: '5', ajuste: 'anterior', arranca_mes: false },
        { nombre: 'Alquiler', forma: 'mes', desde_dia: 1, hasta_dia: 10, arranca_mes: false },
        { nombre: 'Clases', forma: 'semana', dia_semana: 2, arranca_mes: false },
      ],
      mes: 'siempre',
      saltear: false,
      ciclo_tipo: 'dia_fijo',
      ciclo_valor: '7',
      ciclo_ajuste_direccion: null,
    })

    expect(armarPedidoVistaPrevia(crearEstadoBase({
      opcion: 'varios',
      cobros: [trabajo1, alquiler, changas],
      inicioVarios: { tipo: 'siempre' },
      mesDia: 7,
    }))).toEqual({
      cobros: tresSiempre.cobros,
      mes: 'siempre',
      ciclo_tipo: 'dia_fijo',
      ciclo_valor: '7',
      ciclo_ajuste_direccion: null,
    })
  })
})

describe('cobrosForma — validación desde/hasta', () => {
  it('una vez por mes no trae ningún día elegido y lo pide', () => {
    const vacio = crearBorradorVacio('mes')
    expect(vacio.subModoMes).toBeNull()
    expect(validarBorrador(vacio)).toEqual({ regla: 'Elegí qué día cobrás.' })
    expect(validarBorrador({ ...vacio, subModoMes: 'no_se' })).toEqual({})
  })

  it('acepta 1 al 10 y 28 al 3, rechaza faltantes, 0 y 32', () => {
    const base = { ...crearBorradorVacio('mes'), subModoMes: 'rango' as const }

    expect(validarBorrador({ ...base, desdeDia: '1', hastaDia: '10' })).toEqual({})
    expect(validarBorrador({ ...base, desdeDia: '28', hastaDia: '3' })).toEqual({})

    expect(validarBorrador({ ...base, desdeDia: '5', hastaDia: '' })).toEqual({
      hasta_dia: 'Elegí hasta qué día.',
    })
    expect(validarBorrador({ ...base, desdeDia: '', hastaDia: '10' })).toEqual({
      desde_dia: 'Elegí desde qué día.',
    })

    const errCero = validarBorrador({ ...base, desdeDia: '0', hastaDia: '10' })
    expect(errCero.desde_dia).toBeTruthy()
    expect(errCero.hasta_dia).toBeUndefined()

    const errTreintaYDos = validarBorrador({ ...base, desdeDia: '1', hastaDia: '32' })
    expect(errTreintaYDos.hasta_dia).toBeTruthy()
    expect(errTreintaYDos.desde_dia).toBeUndefined()
  })
})

describe('cobrosForma — cambiar de opción a mitad de camino no arrastra datos viejos', () => {
  it('al pasar de mes (rango/fijo) a semana o sin_fecha no manda regla ni desde/hasta', () => {
    let b = crearBorradorVacio('mes')
    b = { ...b, nombre: 'Trabajo', subModoMes: 'rango', desdeDia: '1', hastaDia: '10' }
    b = cambiarSubModoMes(b, 'habil')
    b = { ...b, diaHabil: 'ultimo_dia_habil' }
    expect(armarCobro(b)).toEqual({
      nombre: 'Trabajo',
      forma: 'mes',
      regla: 'ultimo_dia_habil',
    })

    const semana = cambiarFormaBorrador(b, 'semana')
    const cobroSemana = armarCobro({ ...semana, diaSemana: 1 })
    expect(cobroSemana).toEqual({
      nombre: 'Trabajo',
      forma: 'semana',
      dia_semana: 1,
    })
    expect('regla' in cobroSemana).toBe(false)
    expect('desde_dia' in cobroSemana).toBe(false)
    expect('hasta_dia' in cobroSemana).toBe(false)
    expect('ajuste' in cobroSemana).toBe(false)
  })
})

describe('cobrosForma — doble toque, error 404 y PATCH de cambio de forma', () => {
  it('doble toque dispara un solo pedido mientras está en curso', async () => {
    const guarda = crearGuardaUnica()
    let resolver!: () => void
    const pedido = vi.fn(
      () =>
        new Promise<string>((resolve) => {
          resolver = () => resolve('ok')
        }),
    )

    const p1 = guarda.correr(pedido)
    const p2 = guarda.correr(pedido)
    expect(guarda.ocupado()).toBe(true)
    resolver()
    const [r1, r2] = await Promise.all([p1, p2])

    expect(pedido).toHaveBeenCalledTimes(1)
    expect(r1).toBe('ok')
    expect(r2).toBeUndefined()
    expect(guarda.ocupado()).toBe(false)
  })

  it('404 en GET /cobros activa modo selector de hoy; otro error pide reintentar', () => {
    expect(clasificarErrorCargaCobros({ response: { status: 404 } })).toBe('viejo')
    expect(clasificarErrorCargaCobros({ response: { status: 500 } })).toBe('error')
    expect(clasificarErrorCargaCobros(new Error('Sin red'))).toBe('error')
  })

  it('cambiar el que arranca por Por semana manda arranca_mes: false y mes_dia: 1; por otra que puede no manda arranca_mes', () => {
    const cobroArranca: Cobro = {
      id: 'cobro-1',
      nombre: 'Trabajo',
      texto: 'El 5 de cada mes',
      detalle: '',
      origen: 'persona',
      forma: 'mes',
      regla: '5',
      ajuste: 'anterior',
      desde_dia: null,
      hasta_dia: null,
      dia_semana: null,
      moneda: 'ARS',
      arranca_mes: true,
      puede_arrancar: true,
      estado: 'activo',
      monto_texto: null,
      partes: [],
    }

    const borradorSemana: BorradorCobro = {
      ...crearBorradorVacio('semana'),
      nombre: 'Trabajo',
      diaSemana: 4,
    }
    expect(armarPatchCambioCobro(cobroArranca, borradorSemana, OPCIONES_COBROS_DEFECTO)).toEqual({
      forma: 'semana',
      dia_semana: 4,
      arranca_mes: false,
      mes_dia: 1,
    })

    const borradorQuincena: BorradorCobro = {
      ...crearBorradorVacio('quincena'),
      nombre: 'Trabajo',
      desdeDia: '1',
      hastaDia: '15',
    }
    const patchQuincena = armarPatchCambioCobro(
      cobroArranca,
      borradorQuincena,
      OPCIONES_COBROS_DEFECTO,
    )
    expect(patchQuincena).toEqual({
      forma: 'quincena',
      desde_dia: 1,
      hasta_dia: 15,
    })
    expect('arranca_mes' in patchQuincena).toBe(false)
    expect('mes_dia' in patchQuincena).toBe(false)

    // Cambiar solo el nombre no toca el día, y borrarlo vuelve al nombre de siempre
    const igual = borradorDesdeCobro(cobroArranca)
    expect(armarPatchCambioCobro(cobroArranca, { ...igual, nombre: 'Fábrica' })).toEqual({
      nombre: 'Fábrica',
    })
    expect(armarPatchCambioCobro(cobroArranca, { ...igual, nombre: '  ' })).toEqual({ nombre: null })
    // Sin cambiar nada manda el día: así se confirma un cobro que la app aprendió sola
    expect(armarPatchCambioCobro(cobroArranca, igual)).toEqual({
      forma: 'mes',
      regla: '5',
      ajuste: 'anterior',
    })
  })
})

describe('Textos visibles de los archivos tocados por sueldos_s6', () => {
  const ARCHIVOS_REVISAR = [
    'components/onboarding/StepCicloFinanciero.tsx',
    'pages/onboarding/OnboardingPage.tsx',
    'components/ciclo/FormaCobroPreguntas.tsx',
    'components/ciclo/CobrosCard.tsx',
    'components/ciclo/CicloDeSiempreCard.tsx',
    'components/ciclo/VistaPreviaMes.tsx',
    'pages/app/perfil/components/TabFinanzas.tsx',
    'pages/app/perfil/components/TabNotificaciones.tsx',
    'components/dashboard/FinDeMesCard/FinDeMesCard.tsx',
    'components/dashboard/PreguntaCobroCard/PreguntaCobroCard.tsx',
    'pages/app/analisis/ComparativaCiclosCard.tsx',
    'pages/admin/usuarios/UsuarioDetalle.tsx',
    'lib/utils/ciclo.ts',
  ]

  it('ningún archivo tocado muestra "ciclo financiero", "sueldo", "ARS" ni "USD" en textos visibles', () => {
    const hallazgos: string[] = []
    for (const rel of ARCHIVOS_REVISAR) {
      const abs = path.join(SRC_ROOT, rel)
      const contenido = fs.readFileSync(abs, 'utf-8')

      if (/ciclo\s+financiero/i.test(contenido)) {
        hallazgos.push(`${rel}: menciona "ciclo financiero"`)
      }
      if (/\bsueldos?\b/i.test(contenido)) {
        hallazgos.push(`${rel}: menciona "sueldo"`)
      }
      // Revisa texto directo entre etiquetas JSX para evitar siglas ARS/USD visibles
      const textosJsx = contenido.matchAll(/>([^<>{}]+)</g)
      for (const m of textosJsx) {
        const txt = m[1].trim()
        if (!txt) continue
        if (/\b(?:ARS|USD)\b/.test(txt)) {
          hallazgos.push(`${rel}: muestra sigla de moneda en "${txt}"`)
        }
      }
    }
    expect(hallazgos).toEqual([])
  })

  it('el resumen de cada cobro dice lo mismo que la lista del Perfil', () => {
    const mes = { ...crearBorradorVacio('mes'), subModoMes: 'fijo' as const, diaFijo: 5 }
    const casos: Array<[BorradorCobro, string]> = [
      [{ ...mes, ajuste: 'mismo' }, 'El 5 de cada mes'],
      [{ ...mes, ajuste: 'anterior' }, 'El 5 o el día hábil anterior'],
      [{ ...mes, ajuste: 'posterior' }, 'El 5 o el día hábil siguiente'],
      [{ ...mes, subModoMes: 'rango', desdeDia: '28', hastaDia: '3' }, 'Entre el 28 y el 3'],
      [{ ...crearBorradorVacio('quincena'), desdeDia: '5', hastaDia: '20' }, 'El 5 y el 20'],
      [{ ...crearBorradorVacio('semana'), diaSemana: 4 }, 'Todos los viernes'],
      [{ ...crearBorradorVacio('semana'), diaSemana: 5 }, 'Todos los sábados'],
      [{ ...crearBorradorVacio('semana'), diaSemana: 6 }, 'Todos los domingos'],
      [crearBorradorVacio('sin_fecha'), 'Sin fecha fija'],
    ]
    for (const [borrador, texto] of casos) expect(resumenCortoBorrador(borrador)).toBe(texto)
  })
})

describe('cobrosForma — "Cuándo arranca tu mes"', () => {
  const cobro = (id: string, arranca_mes = false) => ({ id, arranca_mes, puede_arrancar: true }) as Cobro
  const datos = (cambios: Partial<CobrosResponse> = {}) =>
    ({
      mes_modo: 'fijo',
      cobros: [cobro('a'), cobro('b')],
      terminados: [],
      dia_siempre: { ciclo_tipo: 'dia_fijo', ciclo_valor: '1', ciclo_ajuste_direccion: null, texto: 'El 1 de cada mes' },
      ...cambios,
    }) as CobrosResponse
  const ultimoHabil = {
    ciclo_tipo: 'regla',
    ciclo_valor: 'ultimo_dia_habil',
    ciclo_ajuste_direccion: null,
    texto: 'Último día hábil',
  } as const
  const cincoAnterior = {
    ciclo_tipo: 'dia_fijo',
    ciclo_valor: '5',
    ciclo_ajuste_direccion: 'anterior',
    texto: 'El 5 o el día hábil anterior',
  } as const

  it.each([
    ['día 1', datos()],
    ['último día hábil', datos({ dia_siempre: ultimoHabil })],
    ['el 5 o el hábil anterior', datos({ dia_siempre: cincoAnterior })],
    ['con el que más me paga, sin resolver', datos({ mes_modo: 'cobro' })],
    ['cuando cobro', datos({ mes_modo: 'cobro', cobros: [cobro('a', true)], dia_siempre: ultimoHabil })],
  ])('guardar sin tocar nada no manda nada: %s', (_, d) => {
    expect(armarPedidoMes(d, eleccionMesInicial(d))).toBeNull()
  })

  it('abre marcado lo que tiene hoy', () => {
    expect(eleccionMesInicial(datos({ dia_siempre: ultimoHabil }))).toEqual({ opcion: 'siempre', otroDia: false, dia: 1 })
    expect(eleccionMesInicial(datos({ dia_siempre: cincoAnterior }))).toEqual({ opcion: 'siempre', otroDia: false, dia: 5 })
    expect(eleccionMesInicial(datos({ mes_modo: 'cobro' })).opcion).toBe('el_que_mas_paga')
    expect(eleccionMesInicial(datos({ mes_modo: 'cobro', cobros: [cobro('a'), cobro('b', true)] })).opcion).toBe('b')
    // Terminó el que arrancaba: no hay nada marcado hasta que elija
    const terminado = datos({ mes_modo: 'cobro', terminados: [cobro('z', true)] })
    expect(eleccionMesInicial(terminado).opcion).toBe('')
    expect(armarPedidoMes(terminado, eleccionMesInicial(terminado))).toBeNull()
  })

  it('de "cuando cobro" a "Siempre el mismo día" vuelve al día que tenía, con su regla', () => {
    const d = datos({ mes_modo: 'cobro', cobros: [cobro('a', true)], dia_siempre: ultimoHabil })
    expect(armarPedidoMes(d, { ...eleccionMesInicial(d), opcion: 'siempre' })).toEqual({
      tipo: 'siempre',
      ciclo_tipo: 'regla',
      ciclo_valor: 'ultimo_dia_habil',
      ciclo_ajuste_direccion: null,
    })
  })

  it('manda solo lo que cambió', () => {
    const d = datos({ dia_siempre: cincoAnterior })
    const e = eleccionMesInicial(d)
    expect(armarPedidoMes(d, { ...e, otroDia: true })).toEqual({
      tipo: 'siempre',
      ciclo_tipo: 'dia_fijo',
      ciclo_valor: '5',
      ciclo_ajuste_direccion: null,
    })
    expect(armarPedidoMes(d, { ...e, opcion: 'b' })).toEqual({ tipo: 'cobro', id: 'b' })
    const paga = datos({ mes_modo: 'cobro' })
    expect(armarPedidoMes(paga, { ...eleccionMesInicial(paga), opcion: 'siempre' })).toMatchObject({
      tipo: 'siempre',
      ciclo_valor: '1',
    })
  })
})
