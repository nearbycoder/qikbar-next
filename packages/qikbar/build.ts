/** Builds `dist`: the npm modules, `q.js` with its chunks in `q/`, types, and `sizes.json`. */
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { brotliCompressSync, gzipSync } from 'node:zlib'
import { build, transform, type BuildOptions, type BuildResult, type Metafile, type Plugin } from 'esbuild'

const here = dirname(fileURLToPath(import.meta.url))
const src = (name: string) => join(here, 'src', name)
const dist = join(here, 'dist')

/** Minify CSS in templates marked with a css comment. */
const styles: Plugin = {
  name: 'styles',
  setup(b) {
    b.onLoad({ filter: /[\\/]src[\\/].*\.ts$/ }, async ({ path }) => {
      let contents = readFileSync(path, 'utf8')
      for (const [all, css] of contents.matchAll(/\/\* css \*\/ `([^`]*)`/g)) {
        const { code } = await transform(css!, { loader: 'css', minify: true, target: 'chrome123' })
        contents = contents.replace(all, () => JSON.stringify(code.trim()))
      }
      for (const [all, glsl] of contents.matchAll(/\/\* glsl \*\/ `([^`]*)`/g)) {
        // Lines that start with # stay lines of their own.
        const lines = glsl!.replace(/\/\/.*|\/\*[^]*?\*\//g, '').split('\n').map((l) => l.trim()).filter(Boolean)
        const code = lines.map((l) => (l[0] == '#' ? `\n${l}\n` : l.replace(/\s*([-+*/=<>!&|?:;,(){}[\]])\s*/g, '$1') + (/\w$/.test(l) ? ' ' : ''))).join('').replace(/\b0\.(\d)/g, '.$1')
        contents = contents.replace(all, () => JSON.stringify(code.replace(/^\n/, '')))
      }
      return { contents, loader: 'ts' }
    })
  },
}

/**
 * A few lines shared by two chunks would become a third chunk, and a third request.
 * Give every chunk its own copy instead.
 */
const copies: Plugin = {
  name: 'copies',
  setup(b) {
    b.onResolve({ filter: /^\.\/(dom|hotkeys)\.js$/ }, ({ path, importer }) => {
      const name = basename(importer).replace(/\.ts$/, '')
      return { path: src(path.slice(2).replace(/js$/, 'ts')), suffix: '?' + (/^(ui|icons)/.test(name) ? 'ui' : name == 'chat' ? 'md' : name) }
    })
  },
}

const common: BuildOptions = {
  absWorkingDir: here, bundle: true, minify: true, format: 'esm', target: 'es2022', charset: 'utf8', legalComments: 'none', metafile: true, mangleProps: /_$/, plugins: [styles, copies],
}

const entries = { index: 'index', ai: 'ai/index', server: 'server/index', react: 'react', vue: 'vue', svelte: 'svelte', solid: 'solid', element: 'element', themes: 'themes' }

/** Everything the browser downloads for one module before it runs. */
const closure = (outputs: Metafile['outputs'], file: string, seen = new Set<string>()): Set<string> => {
  if (seen.has(file)) return seen
  seen.add(file)
  for (const i of outputs[file]!.imports) if (i.kind == 'import-statement' && !i.external) closure(outputs, i.path, seen)
  return seen
}

const size = (...files: (string | Uint8Array)[]) => {
  const parts = files.map((f) => (typeof f == 'string' ? readFileSync(f) : f))
  const sum = (of: (part: Uint8Array) => number) => parts.reduce((n, part) => n + of(part), 0)
  return { raw: sum((p) => p.length), gzip: sum((p) => gzipSync(p, { level: 9 }).length), brotli: sum((p) => brotliCompressSync(p).length) }
}

/**
 * Write a split build without hashes in its file names. They cost the interface 100 bytes, because it names
 * every chunk, and the folder can carry one hash for all. Returns the metafile with the new names.
 */
function write({ outputFiles, metafile }: BuildResult, dir: string, hashed?: boolean) {
  const names = new Map<string, string>()
  const taken = new Set<string>()
  for (const { path } of outputFiles!) {
    const old = basename(path)
    const name = old.replace(/-[A-Z\d]{8}\.js$/, '')
    let short = name.replace(/\.js$/, '')
    for (let n = 2; taken.has(short); n++) short = name + n
    taken.add(short)
    names.set(old, short + '.js')
  }
  const rename = (text: string) => text.replace(/[\w-]+\.js/g, (name) => names.get(name) ?? name)
  // Our modules do nothing by themselves, so a chunk nothing is taken from is a wasted request.
  const files = outputFiles!.map(({ path, text }) => [rename(path), rename(text).replace(/import"\.\/[^"]+";/g, '')] as const)
  if (hashed) dir = join(dir, createHash('sha256').update(files.join()).digest('hex').slice(0, 8))
  for (const [path, text] of files) {
    const file = join(dir, relative(join(here, 'out'), path))
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, text)
  }
  const outputs: Metafile['outputs'] = JSON.parse(rename(JSON.stringify(metafile!.outputs)))
  return { dir, outputs }
}

export async function bundle(out = dist) {
  mkdirSync(out, { recursive: true })
  const split: BuildOptions = { ...common, splitting: true, outdir: 'out', write: false, chunkNames: '[name]-[hash]' }
  const { dir, outputs } = write(await build({ ...split, entryPoints: [src('ui.ts')] }), join(out, 'q'), true)
  await build({ ...common, entryPoints: [src('global.ts')], format: 'iife', outfile: join(out, 'q.js'), define: { UI_CHUNK: JSON.stringify(`q/${basename(dir)}/ui.js`) } })
  write(await build({
    ...split,
    entryPoints: Object.fromEntries(Object.entries(entries).map(([name, file]) => [name, src(file + '.ts')])),
    chunkNames: 'c/[name]-[hash]', external: ['react', 'react-dom', 'vue', 'solid-js'],
  }), out)

  // What a bundled app ships for the bar, not counting the chunks it loads later.
  const app = await build({ ...common, stdin: { contents: `import { qikbar } from ${JSON.stringify(join(out, 'index.js'))}\nqikbar()`, resolveDir: here }, splitting: true, write: false, outdir: 'out', logLevel: 'error' })
  const engine = await build({ ...common, entryPoints: [src('engine.ts')], write: false, external: ['./engine-js.js'] })
  const files = (names: string[]) => size(...names.map((f) => join(dir, basename(f))))
  const first = closure(outputs, 'out/ui.js')
  // A chunk and what it shares with others, but not modules listed by themselves: the chat also needs `md`.
  const listed = new Set(Object.values(outputs).map((o) => o.entryPoint))
  const chunks: Record<string, ReturnType<typeof size>> = {}
  for (const [file, { entryPoint }] of Object.entries(outputs))
    if (entryPoint && !first.has(file)) chunks[basename(entryPoint, '.ts')] = files([...closure(outputs, file)].filter((f) => !first.has(f) && !Object.keys(outputs[f]!.inputs).some((i) => i != entryPoint && listed.has(i))))
  const sizes = {
    boot: size(join(out, 'q.js')),
    app: size(app.outputFiles!.find((f) => /stdin\.js$/.test(f.path))!.contents),
    interface: files([...first]),
    engine: size(engine.outputFiles![0]!.contents),
    chunks,
  }
  writeFileSync(join(out, 'sizes.json'), JSON.stringify(sizes, null, 2) + '\n')
  return sizes
}

/** Type declarations, from the same sources. */
function types() {
  const config = join(dist, 'tsconfig.json')
  writeFileSync(config, JSON.stringify({
    extends: '../tsconfig.json',
    compilerOptions: { noEmit: false, declaration: true, emitDeclarationOnly: true, outDir: '.', rootDir: '../src' },
    include: ['../src'],
    exclude: ['../src/global.ts'],
  }))
  const { status } = spawnSync('bun', ['x', 'tsc', '-p', config], { cwd: here, stdio: 'inherit' })
  rmSync(config)
  if (status) process.exitCode = 1
}

if (import.meta.main) {
  rmSync(dist, { recursive: true, force: true })
  const sizes = await bundle()
  types()
  const extensions = join(here, '../../extensions/dist/x')
  if (existsSync(extensions)) cpSync(extensions, join(dist, 'x'), { recursive: true, filter: (path) => path != join(extensions, 'src') })
  const { chunks, ...rest } = sizes
  console.table({ ...rest, ...chunks })
}
