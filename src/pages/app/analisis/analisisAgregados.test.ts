import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { paramsResumenVista, mostrarAtajoAnioPasado } from './analisisAgregados'
import { armarPedidoDescarga } from './descargaAnalisis'

const ANALISIS_DIR = path.resolve(__dirname)

describe('analisisAgregados: lógica pura de Fase D', () => {
  it('paramsResumenVista incluye pesos_de_hoy solo en evolucion cuando pesosDeHoy es true', () => {
    const base = {
      moneda_modo: 'solo_ars' as const,
      ciclos: 6,
    }

    const evoTrue = paramsResumenVista(base, 'evolucion', true)
    expect(evoTrue.pesos_de_hoy).toBe(true)
    expect(evoTrue.moneda_modo).toBe('solo_ars')
    expect(evoTrue.ciclos).toBe(6)

    const catTrue = paramsResumenVista(base, 'categorias', true)
    expect('pesos_de_hoy' in catTrue).toBe(false)

    const evoFalse = paramsResumenVista(base, 'evolucion', false)
    expect('pesos_de_hoy' in evoFalse).toBe(false)
  })

  it('mostrarAtajoAnioPasado muestra el botón solo cuando existe y difiere de cicloB', () => {
    expect(mostrarAtajoAnioPasado({ ciclo_anio_pasado: 'X' }, 'Y')).toBe(true)
    expect(mostrarAtajoAnioPasado({ ciclo_anio_pasado: 'X' }, 'X')).toBe(false)
    expect(mostrarAtajoAnioPasado({ ciclo_anio_pasado: null }, 'Y')).toBe(false)
    expect(mostrarAtajoAnioPasado(null, 'Y')).toBe(false)
  })

  it('armarPedidoDescarga propaga pesos_de_hoy en Evolución y Comparar, y desglose_comercios en Categorías', () => {
    const baseFiltros = {
      moneda_modo: 'solo_ars',
      ciclos: 6,
      naturaleza: 'todos',
    }

    const evoHoy = armarPedidoDescarga({
      tab: 'evolucion',
      filtros: baseFiltros,
      pesosDeHoy: true,
    })
    expect(evoHoy?.params.pesos_de_hoy).toBe(true)

    const compHoy = armarPedidoDescarga({
      tab: 'comparar',
      filtros: baseFiltros,
      pesosDeHoy: true,
    })
    expect(compHoy?.params.pesos_de_hoy).toBe(true)

    const proyHoy = armarPedidoDescarga({
      tab: 'proyeccion',
      filtros: baseFiltros,
      pesosDeHoy: true,
    })
    expect(proyHoy).not.toBeNull()
    expect('pesos_de_hoy' in (proyHoy?.params ?? {})).toBe(false)

    const evoFalse = armarPedidoDescarga({
      tab: 'evolucion',
      filtros: baseFiltros,
      pesosDeHoy: false,
    })
    expect(evoFalse).not.toBeNull()
    expect('pesos_de_hoy' in (evoFalse?.params ?? {})).toBe(false)

    const catComercio = armarPedidoDescarga({
      tab: 'categorias',
      filtros: baseFiltros,
      agruparPor: 'comercio',
    })
    expect(catComercio?.titulo).toBe('Análisis - Comercios')
    expect(catComercio?.bloques).toEqual(['kpis', 'desglose_comercios'])

    const catRubro = armarPedidoDescarga({
      tab: 'categorias',
      filtros: baseFiltros,
      agruparPor: 'rubro',
    })
    expect(catRubro?.titulo).toBe('Análisis - Categorías')
    expect(catRubro?.bloques).toEqual(['kpis', 'desglose_categorias'])
  })

  it('verificación estática de etiquetas y ausencia de tecnicismos o porcentajes manuales', () => {
    const leer = (nombre: string) =>
      fs.readFileSync(path.join(ANALISIS_DIR, nombre), 'utf-8')

    const catTxt = leer('DesgloseCategoriasCard.tsx')
    const compTxt = leer('ComparativaCiclosCard.tsx')
    const evoTxt = leer('EvolucionCiclosCard.tsx')
    const comTxt = leer('ComerciosLista.tsx')
    const selTxt = leer('SelectorMontos.tsx')

    expect(catTxt).toContain('Por rubro')
    expect(catTxt).toContain('Por comercio')
    expect(compTxt).toContain('Contra el año pasado')
    expect(compTxt).toContain('Tal cual')
    expect(compTxt).toContain('En pesos de hoy')
    expect(evoTxt).toContain('Tal cual')
    expect(evoTxt).toContain('En pesos de hoy')

    const archivos = [
      { nombre: 'DesgloseCategoriasCard.tsx', contenido: catTxt },
      { nombre: 'ComparativaCiclosCard.tsx', contenido: compTxt },
      { nombre: 'EvolucionCiclosCard.tsx', contenido: evoTxt },
      { nombre: 'ComerciosLista.tsx', contenido: comTxt },
      { nombre: 'SelectorMontos.tsx', contenido: selTxt },
    ]

    for (const arch of archivos) {
      expect(arch.contenido, `${arch.nombre} contiene IPC`).not.toMatch(/\bipc\b/i)
      expect(arch.contenido, `${arch.nombre} contiene deflact`).not.toMatch(/deflact/i)
      expect(arch.contenido, `${arch.nombre} contiene nominal`).not.toMatch(/\bnominal\b/i)
      expect(arch.contenido, `${arch.nombre} contiene real`).not.toMatch(/\breal\b/i)
      expect(arch.contenido, `${arch.nombre} contiene }%`).not.toContain('}%')
    }

    expect(comTxt).not.toContain('%')
    expect(selTxt).not.toContain('%')
  })
})

describe('ayuda de montos', () => {
  const leer = (nombre: string) =>
    fs.readFileSync(path.join(ANALISIS_DIR, nombre), 'utf-8')

  it('AyudaMontosBoton.tsx contiene los 5 textos exactos, la etiqueta accesible y el import de Modal', () => {
    const txt = leer('AyudaMontosBoton.tsx')

    expect(txt).toContain('Tal cual')
    expect(txt).toContain(
      'cada monto como lo pagaste o lo cobraste. Coincide con tu banco y con tus movimientos.'
    )
    expect(txt).toContain('En pesos de hoy')
    expect(txt).toContain(
      'lo de meses anteriores se pasa a precios de hoy con la inflación del INDEC. Sirve para comparar meses sin que la suba de precios te confunda.'
    )
    expect(txt).toContain(
      'Ejemplo: en marzo gastaste $100.000 en el súper y desde entonces los precios subieron 20%. En pesos de hoy, marzo se ve como $120.000. Si este mes gastaste $110.000, en realidad compraste menos que en marzo.'
    )
    expect(txt).toContain(
      'El INDEC publica la inflación de cada mes a mediados del mes siguiente: lo más reciente se ve igual en las dos opciones.'
    )
    expect(txt).toContain(
      'Solo aparece cuando mirás en pesos, porque la inflación es de los pesos.'
    )
    expect(txt).toContain('Ver explicación de cómo ver los montos')
    expect(txt).toMatch(/import\s+Modal\s+from\s+['"]@\/components\/ui\/Modal['"]/)
  })

  it('FiltrosVistaAnalisis.tsx integra AyudaMontosBoton', () => {
    const filtrosTxt = leer('FiltrosVistaAnalisis.tsx')
    expect(filtrosTxt).toContain('AyudaMontosBoton')
  })

  it('AyudaMontosBoton.module.css cumple zona de toque y no tiene colores escritos a mano', () => {
    const cssTxt = leer('AyudaMontosBoton.module.css')
    expect(cssTxt).toContain('inset: -10px')
    expect(cssTxt).not.toContain('#')
    expect(cssTxt).not.toContain('rgb(')
    expect(cssTxt).not.toContain('hsl(')
  })
})

describe('meses en letras en frases de Análisis', () => {
  const leer = (nombre: string) =>
    fs.readFileSync(path.join(ANALISIS_DIR, nombre), 'utf-8')

  it('ProyeccionCuotasCard.tsx usa mes_texto y ultimo_mes_texto en las frases', () => {
    const proyTxt = leer('ProyeccionCuotasCard.tsx')
    expect(proyTxt).toContain('alivio.mes_texto')
    expect(proyTxt).toContain('plan.ultimo_mes_texto')
    expect(proyTxt).not.toContain('{alivio.etiqueta}')
    expect(proyTxt).not.toContain('{plan.ultimo_mes_etiqueta}')
  })

  it('ComparativaCiclosCard.tsx usa mes_texto en las frases de gastos por ciclo', () => {
    const compTxt = leer('ComparativaCiclosCard.tsx')
    expect(compTxt).toContain('ciclo_a.mes_texto')
    expect(compTxt).toContain('ciclo_b.mes_texto')
    expect(compTxt).not.toContain('Gastos en {etiquetaA}')
    expect(compTxt).not.toContain('Gastos en {etiquetaB}')
  })
})

describe('comparar en celular', () => {
  // Extrae el contenido balanceado entre llaves de un bloque @media específico
  const extraerBloqueMedia = (css: string, consulta: string): string => {
    const inicio = css.indexOf(consulta)
    if (inicio === -1) return ''
    const llaveAbre = css.indexOf('{', inicio)
    if (llaveAbre === -1) return ''
    let profundidad = 1
    let idx = llaveAbre + 1
    while (idx < css.length && profundidad > 0) {
      if (css[idx] === '{') profundidad += 1
      else if (css[idx] === '}') profundidad -= 1
      idx += 1
    }
    return css.slice(llaveAbre + 1, idx - 1)
  }

  const leerCssComparativa = () =>
    fs.readFileSync(
      path.join(ANALISIS_DIR, 'ComparativaCiclosCard.module.css'),
      'utf-8'
    )

  it('ningún bloque de .summaryCaption en ComparativaCiclosCard.module.css corta el mes con ellipsis ni nowrap', () => {
    const css = leerCssComparativa()
    const bloques = [...css.matchAll(/\.summaryCaption\s*\{([^}]*)\}/g)].map(
      (m) => m[1]
    )

    expect(bloques.length).toBeGreaterThanOrEqual(2)
    for (const cuerpo of bloques) {
      expect(cuerpo).not.toMatch(/text-overflow\s*:\s*ellipsis/i)
      expect(cuerpo).not.toMatch(/white-space\s*:\s*nowrap/i)
      expect(cuerpo).not.toMatch(/overflow\s*:\s*hidden/i)
    }
  })

  it('el bloque de celular de .deltaRight envuelve el globo de diferencia con flex-wrap: wrap', () => {
    const css = leerCssComparativa()
    const bloqueCelular = extraerBloqueMedia(css, '@media (max-width: 767.98px)')
    expect(bloqueCelular.length).toBeGreaterThan(0)

    const deltaRightMatch = bloqueCelular.match(/\.deltaRight\s*\{([^}]*)\}/)
    expect(deltaRightMatch).not.toBeNull()
    expect(deltaRightMatch![1]).toMatch(/flex-wrap\s*:\s*wrap/i)
  })
})
