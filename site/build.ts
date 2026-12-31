/**
 * Builds qikbar.com into site/dist.
 *
 *   bun site/build.ts            assets, pages, compression and the server
 *   bun site/build.ts --serve    the same for development, on PORT or 3000, again after each change
 */

import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, watch, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { brotliCompress, constants, gzip } from 'node:zlib'
import { fromPackage } from '../extensions/meta.ts'

const root = join(import.meta.dir, '..')
const made = join(root, 'target/site')
const dist = join(import.meta.dir, 'dist')
const serving = process.argv.includes('--serve')
const env = { ...process.env, PATH: `${process.env.HOME}/.blood/bin:${process.env.PATH}` }

const run = (command: string, ...args: string[]) => {
  const { status, error } = spawnSync(command, args, { cwd: root, env, stdio: ['ignore', 'inherit', 'inherit'] })
  if (status) throw new Error(`${command} ${args[0]} failed`)
  if (error) throw error
}

/** The page's script and styles, the icon sprite and the theme swatches, in target/site. */
async function assets() {
  mkdirSync(made, { recursive: true })
  const built = await Bun.build({
    entrypoints: ['site.ts', 'engine.ts', 'more.ts'].map((name) => join(import.meta.dir, 'client', name)),
    outdir: made,
    minify: true,
    target: 'browser',
  })
  if (!built.success) throw new AggregateError(built.logs, 'client build failed')
  // Not with Bun: it adds a copy of each `:is()` for old browsers, in which the selector weighs more.
  const { transform } = fromPackage('esbuild') as typeof import('esbuild')
  const css = await transform(readFileSync(join(import.meta.dir, 'client/site.css'), 'utf8'), { loader: 'css', minify: true, target: 'chrome123' })
  writeFileSync(join(made, 'site.css'), css.code)

  const src = join(root, 'packages/qikbar/src')
  const { common, circles } = await import(join(src, 'icons.ts'))
  const { more } = await import(join(src, 'icons-more.ts'))
  const { themes } = await import(join(src, 'themes.ts'))
  const symbol = ([name, path]: [string, string]) => `<symbol id="${name}" viewBox="0 0 24 24"><path d="${circles(path)}"/></symbol>`
  writeFileSync(join(made, 'icons.svg'), `<svg xmlns="http://www.w3.org/2000/svg">${Object.entries<string>({ ...common, ...more }).map(symbol).join('')}</svg>`)

  const base = { light: { accent: '#C8142F', onAccent: '#FFFFFF', bg: '#FFFFFF', fg: '#0F0D0D' }, dark: { accent: '#EA2C45', onAccent: '#0A0A0A', bg: '#161413', fg: '#F2F2F2' } }
  const swatch = ([name, theme]: [string, any]) => {
    const of = (key: 'accent' | 'onAccent' | 'bg' | 'fg') => {
      const [light, dark] = (['light', 'dark'] as const).map((mode) => theme[mode]?.[key] ?? theme[key] ?? base[mode][key])
      return light == dark ? light : `light-dark(${light},${dark})`
    }
    const more = (theme.radius ? `;--r:${theme.radius}` : '') + (theme.font ? `;--n:${theme.font}` : '')
    return { name, style: `--a:${of('accent')};--t:${of('onAccent')};--p:${of('bg')};--f:${of('fg')}${more}` }
  }
  writeFileSync(join(made, 'themes.json'), JSON.stringify(Object.entries(themes).filter(([name]) => name != 'auto').map(swatch)))
}

/** Files other builds made, served as they are. */
function copy() {
  const from = (path: string, to: string) => existsSync(join(root, path)) && cpSync(join(root, path), join(dist, to), { recursive: true })
  from('extensions/dist/x', 'x')
  // Pictures of pages. The other previews are in the pages.
  for (const name of readdirSync(join(root, 'extensions/previews'))) if (name.endsWith('.webp')) from(`extensions/previews/${name}`, `previews/${name}`)
  from('packages/qikbar/dist/q.js', 'q.js')
  // `q.js` loads its chunks from `q/`.
  from('packages/qikbar/dist/q', 'q')
}

/** How many earlier releases stay available. */
const KEEP = 5
const LIVE = process.env.SITE_LIVE ?? 'https://qikbar.com'

/**
 * The chunks of earlier releases, copied from the live site. A page that was open during a release, on any website
 * that loads `q.js`, still asks for them: without them its bar opens but runs nothing.
 */
async function keep() {
  const get = async (path: string) => {
    const response = await fetch(`${LIVE}${path}?${Date.now()}`, { signal: AbortSignal.timeout(10_000) })
    // Before 1.0 there was no such file.
    if (response.status == 404) return
    if (!response.ok) throw new Error(`${path} gives ${response.status}`)
    return response.text()
  }
  const boot = readFileSync(join(dist, 'q.js'), 'utf8')
  const now = /q\/([0-9a-f]{8})\/ui\.js/.exec(boot)![1]!
  const files = (hash: string) => readdirSync(join(dist, 'q', hash)).filter((name) => name.endsWith('.js'))
  const releases: [hash: string, files: string[]][] = [[now, files(now)]]
  try {
    const list: typeof releases = JSON.parse(await get('/releases.json') ?? '[]')
    for (const [hash, names] of list) {
      if (hash == now || releases.length > KEEP) continue
      if (!/^[0-9a-f]{8}$/.test(hash) || !names.every((name) => /^[\w-]+\.js$/.test(name))) throw new Error('an odd name in releases.json')
      const texts = await Promise.all(names.map((name) => get(`/q/${hash}/${name}`)))
      mkdirSync(join(dist, 'q', hash), { recursive: true })
      names.forEach((name, i) => { if (texts[i] != null) writeFileSync(join(dist, 'q', hash, name), texts[i]) })
      releases.push([hash, names])
    }
  } catch (e: any) {
    console.warn(`Earlier releases are missing, so pages that are open now need a reload: ${e.message}`)
  }
  writeFileSync(join(dist, 'releases.json'), JSON.stringify(releases))
  return `${releases.length - 1} earlier`
}

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]))

/** Writes a `.br` and a `.gz` beside every file they make smaller. */
async function compress() {
  const files = walk(dist).filter((f) => !/\.(br|gz|png|jpg|webp|woff2)$/.test(f))
  let raw = 0
  let packed = 0
  const work = async () => {
    for (let file; (file = files.pop()); ) {
      const text = readFileSync(file)
      const params = { [constants.BROTLI_PARAM_QUALITY]: serving ? 5 : 11, [constants.BROTLI_PARAM_SIZE_HINT]: text.length }
      const [br, gz] = await Promise.all([promisify(brotliCompress)(text, { params }), promisify(gzip)(text, { level: 9 })])
      if (br.length < text.length) writeFileSync(file + '.br', br)
      if (gz.length < text.length) writeFileSync(file + '.gz', gz)
      raw += text.length
      packed += Math.min(br.length, text.length)
    }
  }
  await Promise.all(Array.from({ length: availableParallelism() }, work))
  return `${(raw / 1000).toFixed(0)} KB, ${(packed / 1000).toFixed(0)} KB as Brotli`
}

const timed = async (name: string, step: () => unknown) => {
  const from = performance.now()
  const note = await step()
  console.log(`${name.padEnd(9)} ${String(Math.round(performance.now() - from)).padStart(5)} ms  ${note ?? ''}`)
}

const mode = serving ? ['--dev'] : []

async function site() {
  await timed('assets', assets)
  await timed('compile', () => run('blood', 'build', 'site.main', '-o', join(made, 'write'), ...mode))
  await timed('pages', () => run(join(made, 'write'), root, dist))
  await timed('copy', copy)
  if (!serving) await timed('releases', keep)
  await timed('compress', compress)
}

const server = join(made, 'server')
await site()
await timed('server', () => run('blood', 'build', 'server.main', '-o', server, ...mode))

if (serving) {
  let child: ChildProcess
  const start = () => { child = spawn(server, [dist], { env, stdio: 'inherit' }) }
  start()
  process.on('exit', () => child.kill())
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => process.exit())
  let timer: Timer | undefined
  let busy = false
  const change = () => {
    clearTimeout(timer)
    timer = setTimeout(async () => {
      if (busy) return change()
      busy = true
      try {
        await site()
        child.kill()
        await new Promise((done) => child.once('exit', done))
        start()
      } catch (e: any) {
        console.error(e.message)
      }
      busy = false
    }, 80)
  }
  for (const dir of ['site/client', 'site/content', 'site/public', 'packages/qikbar/dist', 'extensions/dist'])
    if (existsSync(join(root, dir))) watch(join(root, dir), { recursive: true }, change)
  watch(import.meta.dir, (_, file) => { if (file?.endsWith('.blood') && statSync(import.meta.dir).isDirectory()) change() })
}
