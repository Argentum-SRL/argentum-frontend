import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const FRONT_ROOT = path.resolve(__dirname, '../..')

const EXCEPCIONES_HISTORIA = new Set<string>([
  'src/styles/cloudflare.test.ts',
  '.agents/skills/design-taste-frontend/SKILL.md',
  '.agents/skills/emil-design-eng/SKILL.md',
  '.agents/skills/huashu-design/README.md',
  '.agents/skills/huashu-design/references/brand-asset-protocol.md',
  '.agents/skills/huashu-design/references/design-styles.md',
  '.agents/skills/huashu-design/references/typography.md',
  '.agents/skills/pick-ui-library/SKILL.md',
])

const EXTS = new Set(['.md', '.mjs', '.yml', '.ts'])

function listarArchivos(dir: string, acc: string[] = []): string[] {
  if (!fs.existsSync(dir)) return acc
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', 'dist', '.git', '.claude'].includes(entry.name)) {
      continue
    }
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      listarArchivos(full, acc)
    } else if (EXTS.has(path.extname(entry.name).toLowerCase())) {
      acc.push(full)
    }
  }
  return acc
}

describe('Cloudflare y limpieza de Vercel (Parte W)', () => {
  it('CF.1 existe public/_headers con las 3 reglas de caché y COOP', () => {
    const headersPath = path.join(FRONT_ROOT, 'public/_headers')
    expect(fs.existsSync(headersPath)).toBe(true)
    const raw = fs.readFileSync(headersPath, 'utf8')

    expect(raw).toMatch(
      /\/assets\/\*\s*\r?\n\s+Cache-Control:\s*public,\s*max-age=31536000,\s*immutable/
    )
    for (const ruta of ['/sw.js', '/pwa-sw.js', '/registerSW.js', '/index.html']) {
      const escaped = ruta.replace('.', '\\.')
      const re = new RegExp(
        `${escaped}\\s*\\r?\\n\\s+Cache-Control:\\s*no-cache,\\s*no-store,\\s*must-revalidate`
      )
      expect(raw, `Falta regla no-cache para ${ruta}`).toMatch(re)
    }
    expect(raw).toMatch(
      /\/\*\s*\r?\n\s+Cross-Origin-Opener-Policy:\s*same-origin-allow-popups/
    )
  })

  it('CF.2 no existe vercel.json', () => {
    expect(fs.existsSync(path.join(FRONT_ROOT, 'vercel.json'))).toBe(false)
  })

  it('CF.3 no existe public/_redirects', () => {
    expect(fs.existsSync(path.join(FRONT_ROOT, 'public/_redirects'))).toBe(false)
  })

  it('CF.4 ningún .md, .mjs, .yml ni .ts del proyecto dice "Vercel" fuera de EXCEPCIONES', () => {
    const archivos: string[] = []
    for (const entry of fs.readdirSync(FRONT_ROOT, { withFileTypes: true })) {
      if (entry.isFile() && EXTS.has(path.extname(entry.name).toLowerCase())) {
        archivos.push(path.join(FRONT_ROOT, entry.name))
      }
    }
    for (const sub of ['scripts', '.github', 'src', '.agents']) {
      listarArchivos(path.join(FRONT_ROOT, sub), archivos)
    }

    const hallados: string[] = []
    for (const file of archivos) {
      const rel = path.relative(FRONT_ROOT, file).replace(/\\/g, '/')
      if (EXCEPCIONES_HISTORIA.has(rel)) continue
      const content = fs.readFileSync(file, 'utf8')
      if (/\bvercel\b/i.test(content)) {
        hallados.push(rel)
      }
    }
    expect(hallados).toEqual([])
  })
})
