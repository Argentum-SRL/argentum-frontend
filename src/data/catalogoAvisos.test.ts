import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import catalogoJson from './catalogo-avisos.json'

interface EntradaCatalogo {
  id: string
  archivo: string
  linea: number
  tipo: string
  titulo: string
  largo: number
}

const ROOT_DIR = path.resolve(__dirname, '../..')
const SRC_DIR = path.join(ROOT_DIR, 'src')
const CATALOGO_PATH = path.join(SRC_DIR, 'data', 'catalogo-avisos.json')
const PREFIJO_LAB = 'pages/admin/diseno/notificaciones/'

function walkSrc(dir: string, acc: string[] = []): string[] {
  for (const ent of fs.readdirSync(dir)) {
    const full = path.join(dir, ent)
    const st = fs.statSync(full)
    if (st.isDirectory()) {
      walkSrc(full, acc)
    } else if (
      (ent.endsWith('.ts') || ent.endsWith('.tsx')) &&
      !ent.endsWith('.test.ts') &&
      !ent.endsWith('.test.tsx') &&
      !ent.endsWith('.spec.ts') &&
      !ent.endsWith('.spec.tsx')
    ) {
      acc.push(full)
    }
  }
  return acc
}

function contarLlamadasTextoEnSrc(): number {
  let totalLlamadas = 0
  for (const abs of walkSrc(SRC_DIR)) {
    const rel = path.relative(SRC_DIR, abs).replace(/\\/g, '/')
    if (rel.startsWith(PREFIJO_LAB)) continue
    const texto = fs.readFileSync(abs, 'utf-8')
    const matches = texto.match(/\bsileo\.[a-zA-Z0-9_]+\s*\(/g)
    if (matches) {
      totalLlamadas += matches.length
    }
  }
  return totalLlamadas
}

function propiedadTexto(
  obj: ts.ObjectLiteralExpression,
  nombre: string
): ts.Expression | null {
  for (const prop of obj.properties) {
    if (
      ts.isPropertyAssignment(prop) &&
      ts.isIdentifier(prop.name) &&
      prop.name.text === nombre
    ) {
      return prop.initializer
    }
  }
  return null
}

function extraerRutasDeChildren(
  arr: ts.ArrayLiteralExpression
): { directas: string[]; dentroWrapper: string[] } {
  const directas: string[] = []
  const dentroWrapper: string[] = []

  for (const el of arr.elements) {
    if (!ts.isObjectLiteralExpression(el)) continue
    const pathProp = propiedadTexto(el, 'path')
    if (pathProp && ts.isStringLiteral(pathProp)) {
      directas.push(pathProp.text)
    }
    const elemProp = propiedadTexto(el, 'element')
    const childrenProp = propiedadTexto(el, 'children')
    if (
      elemProp &&
      childrenProp &&
      ts.isArrayLiteralExpression(childrenProp) &&
      elemProp.getText().includes('AppWrapper')
    ) {
      for (const hijo of childrenProp.elements) {
        if (!ts.isObjectLiteralExpression(hijo)) continue
        const p = propiedadTexto(hijo, 'path')
        if (p && ts.isStringLiteral(p)) {
          dentroWrapper.push(p.text)
        }
      }
    }
  }
  return { directas, dentroWrapper }
}

describe('Catálogo y laboratorio de avisos (CA.1 a CA.5)', () => {
  const entradas = catalogoJson as EntradaCatalogo[]

  it('CA.1 el catálogo cubre exactamente cada sileo.<algo>( de src sin duplicados', () => {
    const cuentaTexto = contarLlamadasTextoEnSrc()
    expect(entradas).toHaveLength(cuentaTexto)

    const ids = new Set(entradas.map((e) => e.id))
    expect(ids.size).toBe(entradas.length)

    for (const entrada of entradas) {
      expect(entrada.tipo.trim().length).toBeGreaterThan(0)
    }
  })

  it('CA.2 el catálogo guardado coincide con la salida actual del generador', async () => {
    // @ts-expect-error script ESM sin .d.ts
    const mod = await import('../../scripts/generar-catalogo-avisos.mjs')
    const generado = mod.generarCatalogoAvisos(SRC_DIR)
    const esperadoJson = mod.formatearCatalogoJson(generado)
    const guardadoJson = fs.readFileSync(CATALOGO_PATH, 'utf-8')
    expect(guardadoJson).toBe(esperadoJson)
  })

  it('CA.3 incluye el aviso de cambio de email en EditModals.tsx', () => {
    const match = entradas.find(
      (e) =>
        e.id.startsWith('pages/app/perfil/components/EditModals.tsx:') &&
        e.titulo ===
          'Se mandó un mail a {emailLimpio}. Tocá el link para terminar el cambio.'
    )
    expect(match).toBeDefined()
  })

  it('CA.4 MarcoAvisos.tsx tiene 4 sileo.<tipo>(, 1 sileo.clear() y sin sileo[', () => {
    const rutaMarco = path.join(
      SRC_DIR,
      'pages/admin/diseno/notificaciones/MarcoAvisos.tsx'
    )
    const contenido = fs.readFileSync(rutaMarco, 'utf-8')
    expect(contenido).not.toContain('sileo[')

    const llamadas = [...contenido.matchAll(/\bsileo\.([a-zA-Z0-9_]+)\s*\(/g)]
    const tipos = llamadas.map((m) => m[1])
    const clears = tipos.filter((t) => t === 'clear')
    const avisos = tipos.filter((t) => t !== 'clear').sort()

    expect(clears).toHaveLength(1)
    expect(avisos).toEqual(['error', 'info', 'success', 'warning'])
  })

  it(
    'CA.5 router deja /diseno/notificacion/marco fuera de AppWrapper',
    () => {
    const rutaRouter = path.join(SRC_DIR, 'router/index.tsx')
    const texto = fs.readFileSync(rutaRouter, 'utf-8')
    const sf = ts.createSourceFile(
      rutaRouter,
      texto,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX
    )

    let bloqueAdmin: ts.ObjectLiteralExpression | null = null
    const visitar = (n: ts.Node) => {
      if (ts.isObjectLiteralExpression(n)) {
        const elem = propiedadTexto(n, 'element')
        if (elem && elem.getText(sf).includes('mode="admin"')) {
          bloqueAdmin = n
        }
      }
      ts.forEachChild(n, visitar)
    }
    ts.forEachChild(sf, visitar)

    expect(bloqueAdmin).not.toBeNull()
    const childrenProp = propiedadTexto(bloqueAdmin!, 'children')
    expect(childrenProp && ts.isArrayLiteralExpression(childrenProp)).toBe(true)

    const { directas, dentroWrapper } = extraerRutasDeChildren(
      childrenProp as ts.ArrayLiteralExpression
    )

    expect(directas).toContain('/diseno/notificacion/marco')
    expect(dentroWrapper).not.toContain('/diseno/notificacion/marco')

    for (const rutaDiseno of ['/diseño', '/diseno', '/admin/diseno', '/app/diseno']) {
      expect(dentroWrapper).not.toContain(rutaDiseno)
    }
    for (const rutaLab of [
      '/diseño/notificacion',
      '/diseno/notificacion',
      '/admin/diseno/notificacion',
      '/app/diseno/notificacion',
    ]) {
      expect(dentroWrapper).toContain(rutaLab)
    }
  })
})
