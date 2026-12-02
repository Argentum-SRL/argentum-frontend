#!/usr/bin/env node
/**
 * scripts/generar-catalogo-avisos.mjs
 * Recorre src/ y genera src/data/catalogo-avisos.json con cada llamada sileo.<tipo>().
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const REPO_ROOT = path.resolve(__dirname, '..')
const SRC_ROOT = path.join(REPO_ROOT, 'src')
const SALIDA_JSON = path.join(SRC_ROOT, 'data', 'catalogo-avisos.json')
const PREFIJO_EXCLUIDO = 'pages/admin/diseno/notificaciones/'
const TEXTO_SIN_LEER = '(no se pudo leer el texto)'

const cacheAst = new Map()

function leerSource(archivoAbs) {
  const hit = cacheAst.get(archivoAbs)
  if (hit) return hit
  const texto = fs.readFileSync(archivoAbs, 'utf-8')
  const kind = archivoAbs.endsWith('.tsx')
    ? ts.ScriptKind.TSX
    : ts.ScriptKind.TS
  const sf = ts.createSourceFile(
    archivoAbs,
    texto,
    ts.ScriptTarget.Latest,
    true,
    kind
  )
  cacheAst.set(archivoAbs, sf)
  return sf
}

function resolverRutaImport(desdeAbs, spec, srcRoot) {
  let base
  if (spec.startsWith('@/')) {
    base = path.join(srcRoot, spec.slice(2))
  } else if (spec.startsWith('.')) {
    base = path.resolve(path.dirname(desdeAbs), spec)
  } else {
    return null
  }
  const candidatos = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    path.join(base, 'index.ts'),
    path.join(base, 'index.tsx'),
  ]
  for (const cand of candidatos) {
    try {
      if (fs.statSync(cand).isFile()) return cand
    } catch {
      // Sigue buscando candidato existente.
    }
  }
  return null
}

function buscarImport(sf, nombre, srcRoot) {
  for (const st of sf.statements) {
    if (!ts.isImportDeclaration(st) || !st.importClause) continue
    if (!ts.isStringLiteral(st.moduleSpecifier)) continue
    const ruta = resolverRutaImport(sf.fileName, st.moduleSpecifier.text, srcRoot)
    if (!ruta) continue
    const ic = st.importClause
    if (ic.name && ic.name.text === nombre) {
      return { archivoAbs: ruta, exportado: 'default' }
    }
    if (ic.namedBindings && ts.isNamedImports(ic.namedBindings)) {
      for (const el of ic.namedBindings.elements) {
        if (el.name.text === nombre) {
          const exp = el.propertyName ? el.propertyName.text : el.name.text
          return { archivoAbs: ruta, exportado: exp }
        }
      }
    }
  }
  return null
}

function resolverTemplate(node, sf) {
  let txt = node.head.text
  for (const span of node.templateSpans) {
    const exprTxt = span.expression.getText(sf).trim()
    txt += `{${exprTxt}}` + span.literal.text
  }
  return [txt]
}

function envolverHookSiAplica(node) {
  if (
    ts.isCallExpression(node) &&
    ts.isIdentifier(node.expression) &&
    (node.expression.text === 'useMemo' ||
      node.expression.text === 'useCallback') &&
    node.arguments.length > 0
  ) {
    return node.arguments[0]
  }
  return null
}

function recolectarReturns(fn) {
  const res = []
  if (
    (ts.isArrowFunction(fn) || ts.isFunctionExpression(fn)) &&
    !ts.isBlock(fn.body)
  ) {
    res.push(fn.body)
    return res
  }
  const visitar = (n) => {
    if (
      n !== fn &&
      (ts.isFunctionDeclaration(n) ||
        ts.isFunctionExpression(n) ||
        ts.isArrowFunction(n))
    ) {
      return
    }
    if (ts.isReturnStatement(n) && n.expression) {
      res.push(n.expression)
      return
    }
    ts.forEachChild(n, visitar)
  }
  ts.forEachChild(fn, visitar)
  return res
}

function buscarDeclaracionEnArchivo(sf, nombre) {
  let init = null
  let fnNode = null
  const asignaciones = []

  const visitar = (n) => {
    if (ts.isFunctionDeclaration(n) && n.name?.text === nombre) {
      fnNode = n
    } else if (
      ts.isVariableDeclaration(n) &&
      ts.isIdentifier(n.name) &&
      n.name.text === nombre &&
      n.initializer
    ) {
      const hookArg = envolverHookSiAplica(n.initializer)
      if (
        ts.isArrowFunction(n.initializer) ||
        ts.isFunctionExpression(n.initializer)
      ) {
        fnNode = n.initializer
      } else if (
        hookArg &&
        (ts.isArrowFunction(hookArg) || ts.isFunctionExpression(hookArg))
      ) {
        fnNode = hookArg
        init = n.initializer
      } else {
        init = n.initializer
      }
    } else if (
      ts.isBinaryExpression(n) &&
      n.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
      ts.isIdentifier(n.left) &&
      n.left.text === nombre
    ) {
      asignaciones.push(n.right)
    }
    ts.forEachChild(n, visitar)
  }
  ts.forEachChild(sf, visitar)
  return { init, fnNode, asignaciones }
}

function buscarExportEnArchivo(sf, exportado) {
  for (const st of sf.statements) {
    if (exportado === 'default' && ts.isExportAssignment(st)) {
      const e = st.expression
      if (ts.isIdentifier(e)) {
        const d = buscarDeclaracionEnArchivo(sf, e.text)
        return { expr: d.init, fn: d.fnNode }
      }
      if (ts.isArrowFunction(e) || ts.isFunctionExpression(e)) {
        return { expr: null, fn: e }
      }
      return { expr: e, fn: null }
    }
    if (ts.isFunctionDeclaration(st) && st.name) {
      const esDefault =
        exportado === 'default' &&
        st.modifiers?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword)
      if (st.name.text === exportado || esDefault) {
        return { expr: null, fn: st }
      }
    }
    if (ts.isVariableStatement(st)) {
      for (const decl of st.declarationList.declarations) {
        if (ts.isIdentifier(decl.name) && decl.name.text === exportado) {
          if (decl.initializer) {
            if (
              ts.isArrowFunction(decl.initializer) ||
              ts.isFunctionExpression(decl.initializer)
            ) {
              return { expr: null, fn: decl.initializer }
            }
            return { expr: decl.initializer, fn: null }
          }
        }
      }
    }
  }
  return { expr: null, fn: null }
}

function desenrollar(expr) {
  let e = expr
  while (
    ts.isParenthesizedExpression(e) ||
    ts.isAsExpression(e) ||
    ts.isTypeAssertionExpression(e) ||
    ts.isNonNullExpression(e) ||
    ts.isSatisfiesExpression(e) ||
    ts.isAwaitExpression(e)
  ) {
    e = e.expression
  }
  return e
}

function propiedadDeObjeto(obj, nombre) {
  for (const prop of obj.properties) {
    if (
      ts.isPropertyAssignment(prop) &&
      (ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name)) &&
      prop.name.text === nombre
    ) {
      return prop.initializer
    }
    if (ts.isShorthandPropertyAssignment(prop) && prop.name.text === nombre) {
      return prop.name
    }
  }
  return null
}

function extraerObjetos(expr, sf, visitados, srcRoot) {
  const e = desenrollar(expr)
  if (ts.isObjectLiteralExpression(e)) {
    return [{ obj: e, sf }]
  }
  if (ts.isIdentifier(e)) {
    const key = `obj:${sf.fileName}:${e.text}`
    if (visitados.has(key)) return []
    visitados.add(key)
    const dec = buscarDeclaracionEnArchivo(sf, e.text)
    if (dec.init) {
      return extraerObjetos(dec.init, sf, visitados, srcRoot)
    }
    const imp = buscarImport(sf, e.text, srcRoot)
    if (imp) {
      const otro = leerSource(imp.archivoAbs)
      const exp = buscarExportEnArchivo(otro, imp.exportado)
      if (exp.expr) {
        return extraerObjetos(exp.expr, otro, visitados, srcRoot)
      }
    }
  }
  if (ts.isCallExpression(e)) {
    const fns = resolverFuncion(e.expression, sf, visitados, srcRoot)
    const out = []
    for (const f of fns) {
      for (const ret of recolectarReturns(f.fn)) {
        out.push(...extraerObjetos(ret, f.sf, visitados, srcRoot))
      }
    }
    return out
  }
  if (ts.isPropertyAccessExpression(e)) {
    const padres = extraerObjetos(e.expression, sf, visitados, srcRoot)
    const out = []
    for (const p of padres) {
      const val = propiedadDeObjeto(p.obj, e.name.text)
      if (val) out.push(...extraerObjetos(val, p.sf, visitados, srcRoot))
    }
    return out
  }
  return []
}

function resolverFuncion(callee, sf, visitados, srcRoot) {
  const c = desenrollar(callee)
  if (ts.isIdentifier(c)) {
    const dec = buscarDeclaracionEnArchivo(sf, c.text)
    if (dec.fnNode) return [{ fn: dec.fnNode, sf }]
    const imp = buscarImport(sf, c.text, srcRoot)
    if (imp) {
      const otro = leerSource(imp.archivoAbs)
      const exp = buscarExportEnArchivo(otro, imp.exportado)
      if (exp.fn) return [{ fn: exp.fn, sf: otro }]
    }
  }
  if (ts.isPropertyAccessExpression(c)) {
    const objs = extraerObjetos(c.expression, sf, visitados, srcRoot)
    const out = []
    for (const o of objs) {
      const prop = propiedadDeObjeto(o.obj, c.name.text)
      if (!prop) continue
      const p = desenrollar(prop)
      const hookArg = envolverHookSiAplica(p)
      if (ts.isArrowFunction(p) || ts.isFunctionExpression(p)) {
        out.push({ fn: p, sf: o.sf })
      } else if (
        hookArg &&
        (ts.isArrowFunction(hookArg) || ts.isFunctionExpression(hookArg))
      ) {
        out.push({ fn: hookArg, sf: o.sf })
      } else if (ts.isIdentifier(p)) {
        const d = buscarDeclaracionEnArchivo(o.sf, p.text)
        if (d.fnNode) out.push({ fn: d.fnNode, sf: o.sf })
      }
    }
    return out
  }
  return []
}

function resolverExpr(expr, sf, visitados, srcRoot) {
  const e = desenrollar(expr)

  if (ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e)) {
    return [e.text]
  }

  if (ts.isTemplateExpression(e)) {
    return resolverTemplate(e, sf)
  }

  if (ts.isConditionalExpression(e)) {
    return [
      ...resolverExpr(e.whenTrue, sf, visitados, srcRoot),
      ...resolverExpr(e.whenFalse, sf, visitados, srcRoot),
    ]
  }

  if (
    ts.isBinaryExpression(e) &&
    (e.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken ||
      e.operatorToken.kind === ts.SyntaxKind.BarBarToken)
  ) {
    return [
      ...resolverExpr(e.left, sf, visitados, srcRoot),
      ...resolverExpr(e.right, sf, visitados, srcRoot),
    ]
  }

  if (ts.isCallExpression(e)) {
    const callee = desenrollar(e.expression)
    if (
      ts.isIdentifier(callee) &&
      (callee.text === 'getErrorMessage' || callee.text === 'leerErrorDescarga')
    ) {
      if (e.arguments.length < 2) return []
      return resolverExpr(e.arguments[1], sf, visitados, srcRoot)
    }
    const fns = resolverFuncion(callee, sf, visitados, srcRoot)
    if (fns.length > 0) {
      const out = []
      for (const f of fns) {
        for (const r of recolectarReturns(f.fn)) {
          out.push(...resolverExpr(r, f.sf, visitados, srcRoot))
        }
      }
      return out
    }
    return []
  }

  if (ts.isPropertyAccessExpression(e)) {
    const objs = extraerObjetos(e.expression, sf, visitados, srcRoot)
    if (objs.length > 0) {
      const out = []
      for (const o of objs) {
        const prop = propiedadDeObjeto(o.obj, e.name.text)
        if (prop) {
          out.push(...resolverExpr(prop, o.sf, visitados, srcRoot))
        }
      }
      return out
    }
    return []
  }

  if (ts.isIdentifier(e)) {
    const key = `id:${sf.fileName}:${e.text}`
    if (visitados.has(key)) return []
    const sigVisitados = new Set(visitados)
    sigVisitados.add(key)

    const dec = buscarDeclaracionEnArchivo(sf, e.text)
    if (dec.init || dec.asignaciones.length > 0) {
      const out = []
      if (dec.init) {
        const memo = envolverHookSiAplica(dec.init)
        if (memo && (ts.isArrowFunction(memo) || ts.isFunctionExpression(memo))) {
          for (const r of recolectarReturns(memo)) {
            out.push(...resolverExpr(r, sf, sigVisitados, srcRoot))
          }
        } else {
          out.push(...resolverExpr(dec.init, sf, sigVisitados, srcRoot))
        }
      }
      for (const asig of dec.asignaciones) {
        out.push(...resolverExpr(asig, sf, sigVisitados, srcRoot))
      }
      return out
    }
    const imp = buscarImport(sf, e.text, srcRoot)
    if (imp) {
      const otro = leerSource(imp.archivoAbs)
      const exp = buscarExportEnArchivo(otro, imp.exportado)
      if (exp.expr) {
        return resolverExpr(exp.expr, otro, sigVisitados, srcRoot)
      }
    }
    return []
  }

  return []
}

function listarArchivosSrc(dir) {
  const out = []
  for (const ent of fs.readdirSync(dir)) {
    const full = path.join(dir, ent)
    const st = fs.statSync(full)
    if (st.isDirectory()) {
      out.push(...listarArchivosSrc(full))
    } else if (
      (ent.endsWith('.ts') || ent.endsWith('.tsx')) &&
      !ent.endsWith('.test.ts') &&
      !ent.endsWith('.test.tsx') &&
      !ent.endsWith('.spec.ts') &&
      !ent.endsWith('.spec.tsx')
    ) {
      out.push(full)
    }
  }
  return out
}

function largoSinLlaves(texto) {
  return texto.replace(/[{}]/g, '').length
}

/**
 * Genera las entradas del catálogo de avisos (sileo.<tipo>) para todo src/.
 */
export function generarCatalogoAvisos(srcRoot = SRC_ROOT) {
  cacheAst.clear()
  const archivos = listarArchivosSrc(srcRoot).sort()
  const entradas = []

  for (const abs of archivos) {
    const rel = path.relative(srcRoot, abs).replace(/\\/g, '/')
    if (rel.startsWith(PREFIJO_EXCLUIDO)) continue
    const contenido = fs.readFileSync(abs, 'utf-8')
    if (!contenido.includes('sileo')) continue
    const sf = leerSource(abs)

    const visitar = (n) => {
      if (
        ts.isCallExpression(n) &&
        ts.isPropertyAccessExpression(n.expression) &&
        ts.isIdentifier(n.expression.expression) &&
        n.expression.expression.text === 'sileo'
      ) {
        const tipo = n.expression.name.text
        const { line } = sf.getLineAndCharacterOfPosition(n.getStart(sf))
        const linea = line + 1
        let titulo = TEXTO_SIN_LEER

        const arg = n.arguments[0]
        if (arg && ts.isObjectLiteralExpression(desenrollar(arg))) {
          const obj = desenrollar(arg)
          const titleExpr = propiedadDeObjeto(obj, 'title')
          if (titleExpr) {
            const candidatos = resolverExpr(titleExpr, sf, new Set(), srcRoot)
              .filter((t) => typeof t === 'string' && t.length > 0)
            if (candidatos.length > 0) {
              // Elegir el candidato más largo como peor caso de desborde
              titulo = candidatos.reduce((a, b) =>
                largoSinLlaves(b) > largoSinLlaves(a) ? b : a
              )
            }
          }
        }

        entradas.push({
          id: `${rel}:${linea}`,
          archivo: rel,
          linea,
          tipo,
          titulo,
          largo: largoSinLlaves(titulo),
        })
      }
      ts.forEachChild(n, visitar)
    }
    ts.forEachChild(sf, visitar)
  }

  entradas.sort((a, b) => {
    if (a.archivo !== b.archivo) return a.archivo.localeCompare(b.archivo)
    return a.linea - b.linea
  })
  return entradas
}

export function formatearCatalogoJson(entradas) {
  const lineas = entradas.map((e) => '  ' + JSON.stringify(e)).join(',\n')
  return '[\n' + lineas + '\n]\n'
}

const isDirectCall =
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1])

if (isDirectCall) {
  const entradas = generarCatalogoAvisos(SRC_ROOT)
  fs.writeFileSync(SALIDA_JSON, formatearCatalogoJson(entradas), 'utf-8')
  const sinLeer = entradas.filter((e) => e.titulo === TEXTO_SIN_LEER)
  console.log(
    `Catálogo de avisos generado: ${entradas.length} entradas ` +
      `(${sinLeer.length} sin leer) en src/data/catalogo-avisos.json`
  )
}
