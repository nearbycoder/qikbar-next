/**
 * Checks every extension and writes the registry: dist/x/<id>.js, dist/x/index.json, dist/x/src/<id>.js
 * (what `qikbar add` copies into a project) and dist/catalog.json (for the website).
 */

import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { brotliCompressSync } from 'node:zlib'
import { bundle, check, checkAll, DIST, list, load, manifest, read, report, SRC, terms, type Module, type Source } from './meta.ts'

const started = performance.now()
const ids = list()
const problems = new Map<string, string[]>()
const sources = new Map<string, Source>()
const mods = new Map<string, Module>()

const built = await Promise.all(
  ids.map(async (id) => {
    const source = read(id)
    const errors = [...source.errors]
    problems.set(id, errors)
    sources.set(id, source)
    if (errors.length) return
    let mod: Module
    try {
      mod = await load(id)
    } catch (e: any) {
      return void errors.push(`does not load without a page: ${e.message}`)
    }
    mods.set(id, mod)
    errors.push(...(await check(source, mod)))
    const { code, errors: big } = await bundle(source)
    errors.push(...big)
    return { id, code, size: brotliCompressSync(code).length, v: createHash('sha256').update(code).digest('hex').slice(0, 8) }
  }),
)

const failed = report(problems, checkAll(mods))
if (failed) {
  console.error(`\n${failed} problem${failed > 1 ? 's' : ''}. Nothing was written.`)
  process.exit(1)
}

const key = (s: string) => s.toLowerCase()
const files = built.map((b) => b!)
const entries = files
  .map((b) => manifest(sources.get(b.id)!, mods.get(b.id)!, b.v, b.size))
  .sort((a, b) => (key(a.title) < key(b.title) ? -1 : 1))

rmSync(DIST, { recursive: true, force: true })
mkdirSync(DIST + 'x/src', { recursive: true })
for (const b of files) {
  writeFileSync(`${DIST}x/${b.id}.js`, b.code)
  writeFileSync(`${DIST}x/src/${b.id}.js`, sources.get(b.id)!.clean)
}
const index = JSON.stringify({ v: 1, extensions: entries })
writeFileSync(DIST + 'x/index.json', index)
// Made by preview.ts and kept in the repository.
const shots = new URL('previews/previews.json', import.meta.url)
const previews = existsSync(shots) ? JSON.parse(readFileSync(shots, 'utf8')) : {}
writeFileSync(
  DIST + 'catalog.json',
  JSON.stringify({ v: 1, extensions: entries.map((m) => ({ ...m, category: m.tags[0], demo: m.try, preview: previews[m.id], terms: terms(m.net), source: sources.get(m.id)!.clean })) }),
)

const sizes = files.map((b) => b.size).sort((a, b) => a - b)
const median = sizes[sizes.length >> 1]!
console.log(
  `${files.length} extensions, median ${median} B, largest ${sizes.at(-1)} B, index ${brotliCompressSync(index).length} B (Brotli), ${Math.round(performance.now() - started)} ms`,
)
// The first ones were chosen to show what is possible, so they are larger than most.
if (files.length >= 100 && median > 900) {
  console.error('The median extension is over 900 B.')
  process.exit(1)
}
