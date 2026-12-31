/**
 * bun site/content/check.ts           check every sample, link, id and name in the docs
 * bun site/content/check.ts --write   write docs/api.md from the types first
 * bun site/content/check.ts --out x   also write the samples to a folder, to try them elsewhere
 *
 * A sample must work when it is pasted. It may import the package, the framework it is about, and
 * `@/lib/auth`, which stands for the reader's own code. `stubs.d.ts` describes those that are not installed here.
 */

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { compileScript, compileTemplate, parse as parseVue } from '../../packages/qikbar/node_modules/vue/compiler-sfc/index.mjs'
import ts from '../../packages/qikbar/node_modules/typescript/lib/typescript.js'
import { common } from '../../packages/qikbar/src/icons.ts'
import { more } from '../../packages/qikbar/src/icons-more.ts'
import { api, exportsOf } from './api.ts'

const root = join(import.meta.dir, '../..')
const pkg = join(root, 'packages/qikbar')
const docs = join(import.meta.dir, 'docs')
const read = (path: string) => readFileSync(join(root, path), 'utf8')
const src = (name: string) => read(`packages/qikbar/src/${name}.ts`)
const arg = (name: string) => process.argv.includes(name) && process.argv[process.argv.indexOf(name) + 1]!

const problems: string[] = []

// ─── What exists ────────────────────────────────────────────────────────────

const all = (text: string, pattern: RegExp) => [...text.matchAll(pattern)].map((m) => m[1]!)
const list = (text: string) => text.split(/[\s,]+/).filter(Boolean)

const extensions = new Set(readdirSync(join(root, 'extensions/src')).filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3)))
const icons = new Set(Object.keys({ ...common, ...more }))
const kebab = (name: string) => 'data-' + name.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())

/** Attributes by the element they belong to. */
const attributes = {
  script: new Set([...list(/const \{([^}]*)\} = dataset/.exec(src('global'))![1]!), ...all(src('global'), /dataset\.(\w+)/g)].map(kebab)),
  bar: new Set(['name', 'lang', ...list(/const OPTIONS = '([^']*)'/.exec(src('element'))![1]!)]),
  inside: new Set(list(/const \{([^}]*)\} = el\.dataset/.exec(src('element'))![1]!).map(kebab)),
  page: new Set([...list(/const \{([^}]*)\} = el\.dataset/.exec(src('ui-ext'))![1]!).map(kebab), ...all(src('ui-ext') + src('boot'), /\[(data-qikbar[\w-]*)\]/g)]),
}
const properties = new Set(all(src('styles'), /var\((--qik-[\w-]+)/g).filter((p) => p != '--qik-mode'))

const cli = read('packages/qikbar/bin/qikbar.mjs')
const commands = new Set(all(/const COMMANDS = \{([^}]*)\}/.exec(cli)![1]!, /(\w+)(?=[,:}\s]|$)/g))
const themesText = src('themes')
const flags = new Set([...all(/const FLAGS = \[([^\]]*)\]/.exec(cli)![1]!, /'([\w-]+)'/g), ...all(/const VALUES = \[([^\]]*)\]/.exec(cli)![1]!, /'([\w-]+)'/g)].map((f) => '--' + f).concat(all(/const SHORT = \{([^}]*)\}/.exec(cli)![1]!, /(\w):/g).map((f) => '-' + f)))
const scripts = new Set(Object.keys(JSON.parse(read('package.json')).scripts).concat(Object.keys(JSON.parse(read('packages/qikbar/package.json')).scripts)))

// ─── The pages ──────────────────────────────────────────────────────────────

interface Page { path: string; text: string; address?: string }
interface Sample { page: Page; line: number; lang: string; code: string }

const load = (path: string, address?: string): Page => ({ path, text: read(path), address })
const slugs = readdirSync(docs).filter((f) => f.endsWith('.md') && f != 'api.md').map((f) => f.slice(0, -3))
const pages: Page[] = [
  ...slugs.map((s) => load(`site/content/docs/${s}.md`, s == 'index' ? '/docs' : '/docs/' + s)),
  ...['README.md', 'CONTRIBUTING.md', 'packages/qikbar/README.md', 'site/public/prompt.txt'].map((p) => load(p)),
]
const at = (page: Page, line: number) => `${page.path}:${line}`
const lineOf = (text: string, index: number) => text.slice(0, index).split('\n').length

const samples: Sample[] = []
/** The text of a page with its code blocks blanked, so line numbers stay. */
const prose = new Map<Page, string>()
for (const page of pages) {
  prose.set(page, page.text.replace(/^( *)```(\w*)\n([^]*?)^\1```$/gm, (block, _, lang, code, index) => {
    samples.push({ page, lang, code, line: lineOf(page.text, index) + 1 })
    if (!lang) problems.push(`${at(page, lineOf(page.text, index))} code block without a language`)
    return block.replace(/[^\n]/g, '')
  }))
}

// ─── Samples ────────────────────────────────────────────────────────────────

/** A generated file, and how its lines map to the page. */
interface Source { page: Page; line: number; text: string }
const sources = new Map<string, Source>()
const options: ts.CompilerOptions = {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  moduleDetection: ts.ModuleDetectionKind.Force,
  lib: ['lib.es2023.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts', 'lib.dom.asynciterable.d.ts'],
  types: ['node'],
  typeRoots: [join(pkg, 'node_modules/@types')],
  jsx: ts.JsxEmit.ReactJSX,
  strict: true,
  noUncheckedIndexedAccess: true,
  noUnusedLocals: true,
  skipLibCheck: true,
  allowJs: true,
  checkJs: true,
  allowImportingTsExtensions: true,
  noEmit: true,
  paths: { '@qikbar/qikbar': [join(pkg, 'src/index.ts')], '@qikbar/qikbar/ai': [join(pkg, 'src/ai/index.ts')], '@qikbar/qikbar/server': [join(pkg, 'src/server/index.ts')], '@qikbar/qikbar/*': [join(pkg, 'src/*.ts')] },
}

/** The text between a brace at `from` and the one that closes it. */
function braces(text: string, from: number) {
  let depth = 0
  for (let i = from; i < text.length; i++) {
    if (text[i] == '{') depth++
    else if (text[i] == '}' && !--depth) return text.slice(from + 1, i)
  }
  throw new Error('A brace is never closed')
}

/** The script of a component, followed by the expressions of its markup as code. */
function component(sample: Sample): { text: string; ext: string } {
  const { code, lang } = sample
  const [open, attrs, script] = /<script([^>]*)>([^]*?)<\/script>/.exec(code) ?? ['', '', '']
  const start = code.indexOf(open) + open.indexOf('>') + 1
  const markup = code.replace(open, '')
  const extra: string[] = []
  if (lang == 'vue') {
    const { descriptor, errors } = parseVue(code)
    const id = 'x'
    const compiled = descriptor.scriptSetup && compileScript(descriptor, { id })
    const template = descriptor.template && compileTemplate({ id, filename: id, source: descriptor.template.content, compilerOptions: { bindingMetadata: compiled?.bindings } })
    for (const e of [...errors, ...(template?.errors ?? [])]) problems.push(`${at(sample.page, sample.line)} ${typeof e == 'string' ? e : e.message}`)
    // Vue doesn't check the attributes of `<Qikbar>`, so they are checked as its props.
    for (const attrs of all(markup, /<Qikbar((?:\s+[:@\w-]+(?:="[^"]*")?)*)\s*\/?>/g))
      extra.push(`({ ${[...attrs.matchAll(/([:\w-]+)(?:="([^"]*)")?/g)].map(([, name, value]) => name![0] == ':' ? `${name!.slice(1)}: ${value}` : `${name}: ${JSON.stringify(value ?? true)}`).join(', ')} }) satisfies import('@qikbar/qikbar/vue').QikbarProps`)
    for (const [, value] of markup.matchAll(/\s(?:v-[\w:]+|@\w+)="([^"]*)"/g)) extra.push(`(() => ${value})`)
  } else {
    for (const m of markup.matchAll(/use:(\w+)=\{/g)) extra.push(`${m[1]}(document.body, ${braces(markup, m.index! + m[0].length - 1)})`)
    for (const m of markup.matchAll(/[\s>](?:on\w+=)?\{(?![#/:@])/g)) extra.push(`(${braces(markup, m.index! + m[0].length - 1)})`)
    for (const name of new Set(all(markup + script, /\$(\w+)\b(?![(/])/g))) extra.push(`declare const $${name}: typeof ${name} extends { subscribe(run: (value: infer V) => void): any } ? V : never`)
  }
  // Names the markup uses count as used.
  const names = ts.createSourceFile('x.ts', script!, ts.ScriptTarget.Latest).statements.flatMap((s) => {
    const clause = ts.isImportDeclaration(s) ? s.importClause : undefined
    const bound = clause?.namedBindings
    return [clause?.name?.text, ...(bound && ts.isNamedImports(bound) ? bound.elements.map((e) => e.name.text) : [])]
  }).filter((name) => name && new RegExp(`[<$:]${name}\\b`).test(markup))
  if (/\{@render children\(\)\}/.test(markup)) names.push('children')
  const before = '\n'.repeat(code.slice(0, start).split('\n').length - 1)
  return { text: `${before}${script}\n;${[...extra, ...names.map((n) => `void ${n}`)].join('\n;')}`, ext: /lang="ts"/.test(attrs!) ? 'ts' : 'js' }
}

/** Checks tags and attributes, and returns the scripts. */
function markup({ page, line, code }: Sample) {
  const here = (index: number) => at(page, line + lineOf(code, index) - 1)
  let inside = false
  for (const m of code.matchAll(/<(\/?)([a-z][\w-]*)((?:\s+[^\s=>]+(?:=(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*\/?>/gi)) {
    const [, closing, tag, text] = m
    if (tag == 'qik-bar') inside = !closing
    if (closing) continue
    for (const [, name, , value = ''] of text!.matchAll(/([^\s=]+)(?:=(["'])([^]*?)\2)?/g)) {
      const known = tag == 'script' && /q\.js/.test(text!) ? attributes.script : tag == 'qik-bar' ? attributes.bar : inside ? attributes.inside : attributes.page
      if ((tag == 'qik-bar' || name!.startsWith('data-')) && !known.has(name!)) problems.push(`${here(m.index!)} <${tag}> has no attribute ${name}`)
      if (/^(data-)?use$/.test(name!)) for (const id of list(value)) if (!extensions.has(id)) problems.push(`${here(m.index!)} there is no extension "${id}"`)
      if (/^data-(qikbar-)?icon$/.test(name!) && !icons.has(value)) problems.push(`${here(m.index!)} there is no icon "${value}"`)
      if (/^on[a-z]+$/.test(name!)) try { new Function(value) } catch (e: any) { problems.push(`${here(m.index!)} ${name}: ${e.message}`) }
    }
  }
  return [...code.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([^]*?)<\/script>/g)].map((m) => ({ text: m[1]!, line: line + lineOf(code, m.index! + m[0].indexOf('>') + 1) - 1 }))
}

const ids = (sample: Sample) => {
  const { code, page, line } = sample
  for (const [, inner] of code.matchAll(/\buse: \[([^\]]*)\]/g)) for (const id of all(inner!, /'([^']+)'/g)) if (!extensions.has(id)) problems.push(`${at(page, line)} there is no extension "${id}"`)
  for (const id of all(code, /(?:useExtension|\badd)\('([^']+)'/g)) if (!extensions.has(id)) problems.push(`${at(page, line)} there is no extension "${id}"`)
  for (const id of all(code, /\bicon: '([a-z][a-z\d-]*)'/g)) if (!icons.has(id)) problems.push(`${at(page, line)} there is no icon "${id}"`)
}

/** Commands in a shell block must exist: ours, the repository's scripts and its files. */
function shell({ page, line, code }: Sample) {
  code.split('\n').forEach((text, i) => {
    const no = (what: string) => problems.push(`${at(page, line + i)} there is no ${what}`)
    for (const [, words] of text.replace(/\s#.*/, '').matchAll(/npx @qikbar\/qikbar([^&|]*)/g)) {
      const [name, ...rest] = list(words!).filter((w) => w[0] != '-')
      if (name && !commands.has(name)) no(`command ${name}`)
      if (/^(add|info)$/.test(name ?? '')) for (const id of rest) if (!extensions.has(id)) no(`extension "${id}"`)
      for (const flag of list(words!).filter((w) => w[0] == '-')) if (!flags.has(flag.replace(/=.*/, ''))) no(`option ${flag}`)
    }
    for (const [, script] of text.matchAll(/\bbun run (?:--filter \S+ )?([\w:-]+)/g)) if (!scripts.has(script!)) no(`script ${script}`)
    for (const [, path] of text.matchAll(/\bbun ([\w./-]+\.ts)/g)) if (!existsSync(join(root, path!))) no(`file ${path}`)
  })
}

const kinds: Record<string, string> = { ts: 'ts', tsx: 'tsx', js: 'js', jsx: 'jsx' }
samples.forEach((sample, i) => {
  // Inside the package, so that imports find its node_modules.
  const name = join(pkg, '.docs', `${sample.page.path.replace(/\W+/g, '-')}-${i}`)
  const add = (text: string, ext: string, line = sample.line) => sources.set(`${name}${sources.size}.${ext}`, { page: sample.page, line, text })
  let { code, lang } = sample
  try {
    if (kinds[lang]) {
      if (/@qikbar\/qikbar\/solid/.test(code)) code = `/** @jsxImportSource solid-js */ ${code}`
      // A plain object says nothing about its type, so an extension gets it here.
      if (lang == 'js') code = code.replace(/^export default \{\n {2}id:([^]*?)^\}$/m, (_, inner) => `/** @type {import('@qikbar/qikbar').Extension} */ const extension = {\n  id:${inner}}; export default extension`)
      add(code, kinds[lang]!)
    } else if (lang == 'vue' || lang == 'svelte') {
      const { text, ext } = component(sample)
      add(text, ext)
    } else if (lang == 'html') for (const { text, line } of markup(sample)) add(text, 'js', line)
    else if (lang == 'sh') shell(sample)
    else if (!/^(css|text|http|json)$/.test(lang)) problems.push(`${at(sample.page, sample.line)} unknown language ${lang}`)
  } catch (e: any) {
    problems.push(`${at(sample.page, sample.line)} ${e.message}`)
  }
  ids(sample)
})

const stubs = join(import.meta.dir, 'stubs.d.ts')
const host = ts.createCompilerHost(options)
const { fileExists, readFile, getSourceFile, directoryExists } = host
host.fileExists = (path) => sources.has(path) || fileExists(path)
host.directoryExists = (path) => path == join(pkg, '.docs') || directoryExists!(path)
host.readFile = (path) => sources.get(path)?.text ?? readFile(path)
host.getSourceFile = (path, version, ...rest) => {
  const source = sources.get(path)
  return source ? ts.createSourceFile(path, source.text, version, true) : getSourceFile(path, version, ...rest)
}
const entries = ['index', 'element', 'react', 'vue', 'svelte', 'solid', 'themes', 'ai/index', 'server/index'].map((f) => join(pkg, 'src', f + '.ts'))
const program = ts.createProgram([...sources.keys(), ...entries, stubs], options, host)
for (const d of ts.getPreEmitDiagnostics(program)) {
  const text = ts.flattenDiagnosticMessageText(d.messageText, '\n')
  const source = d.file && sources.get(d.file.fileName)
  // Samples in plain JavaScript have no annotations, so their parameters may be anything.
  if (source && /\.js$/.test(d.file!.fileName) && /^7\d{3}$/.test(String(d.code))) continue
  if (!source) {
    if (!d.file || d.file.fileName == stubs) problems.push(`stubs.d.ts ${text}`)
    continue
  }
  problems.push(`${at(source.page, source.line + d.file!.getLineAndCharacterOfPosition(d.start!).line)} ${text}`)
}

const out = arg('--out')
if (out) for (const [path, { text }] of sources) {
  mkdirSync(out, { recursive: true })
  writeFileSync(join(out, path.slice(join(pkg, '.docs/').length)), text)
}

// ─── The reference ──────────────────────────────────────────────────────────

const reference = api(program)
const written = join(docs, 'api.md')
if (process.argv.includes('--write')) writeFileSync(written, reference)
else if (!existsSync(written) || readFileSync(written, 'utf8') != reference) problems.push('site/content/docs/api.md is not what the types say. Run: bun site/content/check.ts --write')
const apiPage = { path: 'site/content/docs/api.md', text: reference, address: '/docs/api' }

// ─── Links ──────────────────────────────────────────────────────────────────

/** The id the site gives a heading. */
const slug = (heading: string) => heading.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s/g, '-')
const headings = (text: string) => new Set(all(text.replace(/^```[^]*?^```$/gm, ''), /^#{2,6} (.*)$/gm).map(slug))
const anchors = new Map([...pages.filter((p) => p.address), apiPage].map((p) => [p.address!, headings(p.text)]))
const served = /^\/(extensions|themes|demo|prompt\.txt|llms\.txt|llms-full\.txt|setup|q\.js|x|x\/index\.json)?$/

function link(page: Page, line: number, href: string) {
  const no = () => problems.push(`${at(page, line)} ${href} leads nowhere`)
  const own = /^https:\/\/qikbar\.com(\/[^\s]*)?$/.exec(href)
  if (own) href = own[1] ?? '/'
  const file = /^https:\/\/github\.com\/nearbycoder\/qikbar-next\/(?:blob|tree)\/main\/([^#]*)/.exec(href)
  if (file) return existsSync(join(root, file[1]!)) || no()
  if (/^(https?|mailto):/.test(href)) return
  const [path = '', hash] = href.split('#')
  if (!path) return hash && !headings(page.text).has(hash) && no()
  if (path[0] != '/') return existsSync(join(root, dirname(page.path), path)) || no()
  const id = /^\/extensions\/([\w-]+)$/.exec(path)
  if (id) return extensions.has(id[1]!) || no()
  const target = anchors.get(path.replace(/\.md$/, '').replace(/^\/docs\/index$/, '/docs'))
  if (target ? hash && !target.has(hash) : !served.test(path)) no()
}

for (const page of [...pages, apiPage]) {
  const text = prose.get(page) ?? page.text
  for (const m of text.matchAll(/\]\(([^)\s]+)\)|(?:href|src(?:set)?)="([^"#]+)"|(https:\/\/[^\s<>`"')]+[^\s<>`"').,;:])/g))
    link(page, lineOf(text, m.index!), m[1] ?? m[2] ?? m[3]!)
}

// ─── Names in the text ──────────────────────────────────────────────────────

const names = new Set<string>()
const literals = new Set<string>()
const collect = (node: ts.Node) => {
  const { name } = node as any
  if (name && ts.isIdentifier(name)) names.add(name.text)
  if (ts.isStringLiteral(node)) literals.add(node.text)
  ts.forEachChild(node, collect)
}
for (const file of entries.concat(['types', 'ai/stream', 'ai/openai', 'ai/byok', 'ai/proxy', 'ai/mcp', 'ai/embed'].map((f) => join(pkg, 'src', f + '.ts')))) collect(program.getSourceFile(file)!)
for (const [entry, exported] of exportsOf(program)) {
  literals.add(entry).add(entry.replace('@qikbar/qikbar', ''))
  for (const name of exported) names.add(name)
}
for (const code of ['es', 'fr', 'de', 'pt', 'it', 'nl', 'ja', 'zh', 'ko', 'en']) if (existsSync(join(pkg, `src/labels/${code}.ts`))) literals.add(code)

/** Words in backticks that are not ours: HTML, JavaScript, other tools, and examples. */
const others = new Set(list(readFileSync(join(import.meta.dir, 'words.txt'), 'utf8')))
// What a shader can use, from the declarations in front of every shader.
for (const [, type, rest] of readFileSync(join(pkg, 'src/shader.ts'), 'utf8').matchAll(/^(?:uniform )?(float|vec\d) ([\w, ]+)[;(]/gm)) for (const name of [type!, ...rest!.split(', ')]) others.add(name)
others.add('paint')
/** Names from version 0.x, which only the first column of the tables that compare may use. */
const past = (page: Page, text: string) => page.path.endsWith('migrating.md') ? text.replace(/^\| .*? \| /gm, (cell) => cell.replace(/`/g, ' ')) : text

for (const page of pages) {
  const text = past(page, prose.get(page)!)
  for (const m of text.matchAll(/(?<!`)`([^`\n]+)`/g)) {
    const [, code] = m
    const where = at(page, lineOf(text, m.index!))
    const no = (what: string) => problems.push(`${where} \`${code}\`: there is no ${what}`)
    const attribute = /^(data-[\w-]+)(?:="([^"]*)")?$/.exec(code!)
    if (attribute) {
      if (!Object.values(attributes).some((set) => set.has(attribute[1]!)) && !others.has(code!)) no('such attribute')
      if (attribute[1] == 'data-use') for (const id of list(attribute[2] ?? '')) if (!extensions.has(id)) no(`extension "${id}"`)
      continue
    }
    if (/^--qik/.test(code!)) {
      if (!properties.has(code!)) no('such property')
      continue
    }
    // Statements, addresses and commands of other tools.
    if (/^(export|import|const|https?:|npm|curl|bun (?!run |\S+\.ts))/.test(code!)) continue
    if (/^(npx|bun) /.test(code!)) {
      shell({ page, line: lineOf(text, m.index!), lang: 'sh', code: code! })
      continue
    }
    // Tokens that `theme: 'auto'` reads from the page.
    if (themesText.includes(`'${code}'`)) continue
    if (/^--?[a-z-]+$/.test(code!)) {
      if (!flags.has(code!)) no('such option')
      continue
    }
    if (others.has(code!.replace(/\s/g, '')) || extensions.has(code!) || icons.has(code!) || literals.has(code!)) continue
    // `ctx.store.get(key)`, `mode: 'dark'`, `add(what)`, `handler()`: every name on the left must be known.
    const path = /^(?:[{(]+ ?)?([\w$]+(?:\.[\w$]+)*)(?=$|[:(=, ?}])/.exec(code!)
    if (!path) continue
    for (const name of path[1]!.split('.')) if (!names.has(name) && !literals.has(name) && !others.has(name)) no(`name ${name}. If it isn't ours, add it to words.txt`)
  }
}

// ─── Style and old addresses ────────────────────────────────────────────────

for (const page of pages) {
  const text = prose.get(page)!.replace(/`[^`\n]+`/g, '')
  for (const m of text.matchAll(/—|\w!(?=\s|$)/g)) problems.push(`${at(page, lineOf(text, m.index!))} no em dashes and exclamation marks: ${JSON.stringify(text.slice(Math.max(0, m.index! - 20), m.index! + 10))}`)
}

/** The docs of 0.2.2. None of these addresses may break. */
const OLD = `accessibility actions ai-providers ai-server ai-setup ai-tools ai angular api arguments built-in-extensions changelog commands context
example-extensions extension-registry extensions faq i18n inline-mode installation keyboard mcp migrating mobile multi-select nextjs performance
pins-and-aliases publishing-extensions quick-start react recipes-analytics recipes-backend-search recipes-copilot recipes-permissions recipes-settings
recipes-switcher recipes-testing routing semantic-search solid sources styling svelte theming toasts troubleshooting vanilla views vue web-component webmcp`
const moved = new Map(readFileSync(join(import.meta.dir, 'moved.txt'), 'utf8').trim().split('\n').map((l) => l.split(' ') as [string, string]))
for (const [from, to] of moved) {
  if (anchors.has(from)) problems.push(`moved.txt sends ${from} away, but the page exists`)
  // Files of the site, and those that its build makes.
  if (!anchors.has(to) && !served.test(to) && !/^\/(search\.json|og\.png)$/.test(to) && !existsSync(join(root, 'site/public', to))) problems.push(`moved.txt: ${to} leads nowhere`)
}
for (const name of list(OLD)) if (!anchors.has('/docs/' + name) && !moved.has('/docs/' + name)) problems.push(`moved.txt has no line for /docs/${name}`)

// Sizes in the README are promises, so they are compared with the build when there is one.
const sizes = join(pkg, 'dist/sizes.json')
if (existsSync(sizes)) {
  const built = JSON.parse(readFileSync(sizes, 'utf8'))
  const [, boot, ui] = /less than ([\d.]+) KB[^]*?under ([\d.]+) KB/.exec(read('README.md')) ?? []
  if (!(built.boot.brotli < Number(boot) * 1000 && built.interface.brotli < Number(ui) * 1000)) problems.push('README.md: the sizes are not what the build says')
}
const { version } = JSON.parse(read('packages/qikbar/package.json'))
for (const page of pages) for (const m of page.text.matchAll(/@qikbar\/qikbar@([\d.]+)/g)) if (m[1] != version && m[1] != '0.2.2') problems.push(`${at(page, lineOf(page.text, m.index!))} names version ${m[1]}, but this is ${version}`)

for (const p of [...new Set(problems)].sort()) console.error(p)
console.log(`${pages.length + 1} pages, ${samples.length} samples, ${problems.length ? problems.length + ' problems' : 'no problems'}`)
process.exit(problems.length ? 1 : 0)
