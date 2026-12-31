/** Reads, checks and describes extensions. Shared by build.ts, test.ts and live.ts. */

import { createRequire } from 'node:module'
import { readdirSync, readFileSync } from 'node:fs'
import type TS from 'typescript'
import { iconNames } from '../packages/qikbar/src/icon-names.ts'
import type { Extension, Manifest } from '../packages/qikbar/src/types.ts'

const pkg = new URL('../packages/qikbar/', import.meta.url)
export const fromPackage = createRequire(new URL('package.json', pkg))
const ts: typeof TS = fromPackage('typescript')

/** Another folder can be checked with `EXT_SRC` and `EXT_DIST`. */
const dir = (name: string) => (process.env[`EXT_${name.toUpperCase()}`] ?? new URL(`./${name}`, import.meta.url).pathname) + '/'
export const SRC = dir('src')
export const DIST = dir('dist')
export const MAX_BYTES = 4096
export const CATEGORIES = [
  'Developer', 'Text', 'Data', 'Math', 'Design', 'Page', 'Time', 'Productivity', 'Money', 'Science', 'Knowledge', 'Language', 'Live', 'Health', 'Fun',
]

/** What people type into any site's bar. A `match` pattern must stay silent for these. */
const EVERYDAY = [
  'a', 'home', 'settings', 'log in', 'sign out', 'docs', 'getting started', 'pricing', 'dark mode', 'new project', 'search', 'profile',
  'billing', 'help me', 'contact us', 'invoice 1042', 'q3 report', 'api keys', 'how do i export', 'team', 'change password', 'john smith', '2', '42',
]

export interface Source {
  id: string
  file: string
  text: string
  /** The text without the exports that never ship and what only they used. */
  clean: string
  exports: Set<string>
  errors: string[]
  hosts: string[]
  fetches: boolean
  lines: { fetch?: number }
}

export interface Module {
  default: Extension
  demo?: string
  tests?: any[]
  net?: string[]
  live?: string | object | (string | object)[]
  allow?: string[]
}

export const list = (only: string[] = []) => {
  const all = readdirSync(SRC).filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3)).sort()
  const missing = only.filter((id) => !all.includes(id))
  if (missing.length) throw new Error(`No such extension: ${missing.join(', ')}`)
  return only.length ? all.filter((id) => only.includes(id)) : all
}

export const load = (id: string): Promise<Module> => import(SRC + id + '.js')

/** `*` stands for one or more labels: `*.wikipedia.org`. */
export const hostMatches = (host: string, pattern: string) =>
  pattern === host || (pattern.startsWith('*.') && host.endsWith(pattern.slice(1)))

// ─── Source checks ──────────────────────────────────────────────────────────

const EXPORTS = ['default', 'demo', 'tests', 'net', 'live', 'allow']

/** Global names and members to stay away from. `allow` lifts those that have a legitimate use. */
const AVOID: Record<string, string> = {
  localStorage: 'use ctx.store',
  sessionStorage: 'use ctx.store',
  indexedDB: 'use ctx.store',
  XMLHttpRequest: 'use fetch',
  alert: 'use ctx.toast',
  confirm: 'use ctx.confirm',
  prompt: 'use args or a form',
  console: 'remove it',
  cookie: 'use ctx.store',
  writeText: 'return { copy } or call ctx.copy',
  sendBeacon: 'extensions do not track',
  open: 'use href or ctx.go',
  innerHTML: 'use textContent or DOM nodes',
  outerHTML: 'use DOM nodes',
  insertAdjacentHTML: 'use DOM nodes',
  write: 'use DOM nodes',
  execCommand: 'use ctx.copy',
}
const MEMBERS: Record<string, RegExp> = {
  cookie: /^document$/, write: /^document$/, execCommand: /^document$/, open: /^(window|globalThis|self)$/,
  writeText: /clipboard$/, sendBeacon: /^navigator$/, innerHTML: /./, outerHTML: /./, insertAdjacentHTML: /./,
}
/** Reading these is fine; writing is not. */
const WRITES = new Set(['innerHTML', 'outerHTML'])

export function read(id: string): Source {
  const file = SRC + id + '.js'
  const text = readFileSync(file, 'utf8')
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS)
  const errors: string[] = []
  const at = (n: TS.Node) => sf.getLineAndCharacterOfPosition(n.getStart()).line + 1
  const fail = (n: TS.Node, message: string) => errors.push(`line ${at(n)}: ${message}`)
  const exports = new Set<string>()
  const lines: Source['lines'] = {}

  for (const d of (sf as any).parseDiagnostics as TS.Diagnostic[])
    errors.push(`line ${sf.getLineAndCharacterOfPosition(d.start!).line + 1}: ${ts.flattenDiagnosticMessageText(d.messageText, ' ')}`)

  // Names declared anywhere in the file, with what they were set to.
  const vars = collect(sf)

  let clean = text
  for (const s of [...sf.statements].reverse()) {
    if (ts.isExportAssignment(s)) exports.add('default')
    else if (ts.isImportDeclaration(s) || ts.isExportDeclaration(s)) fail(s, 'extensions import and re-export nothing')
    else if (ts.canHaveModifiers(s) && ts.getModifiers(s)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) {
      const names = ts.isVariableStatement(s) ? s.declarationList.declarations.map((d) => d.name.getText()) : ['?']
      for (const name of names) {
        exports.add(name)
        if (!EXPORTS.includes(name)) fail(s, `unknown export "${name}"; only ${EXPORTS.join(', ')} are used`)
      }
      clean = clean.slice(0, s.getFullStart()) + clean.slice(s.end)
    }
  }

  const allow = new Set([...(text.match(/^export const allow = \[(.*)\]/m)?.[1] ?? '').matchAll(/['"](\w+)['"]/g)].map((m) => m[1]!))
  const used = new Set<string>()
  const avoid = (n: TS.Node, name: string) => (allow.has(name) ? used.add(name) : fail(n, `avoid ${name}: ${AVOID[name]}`))

  let fetches = false
  const visit = (n: TS.Node) => {
    // Tests and samples may contain anything.
    if (ts.isVariableDeclaration(n) && n.parent.parent.parent === sf && ['tests', 'live', 'demo'].includes(n.name.getText())) return
    if (ts.isIdentifier(n)) {
      const p = n.parent
      const isName =
        (ts.isPropertyAccessExpression(p) && p.name === n) || ((ts.isPropertyAssignment(p) || ts.isMethodDeclaration(p) || ts.isBindingElement(p)) && (p as any).name === n) ||
        (ts.isBindingElement(p) && p.propertyName === n)
      if (!isName && !vars.has(n.text)) {
        if (Object.hasOwn(AVOID, n.text) && !MEMBERS[n.text]) avoid(n, n.text)
        if (n.text === 'open' && ts.isCallExpression(p)) avoid(n, 'open')
        if (n.text === 'eval' || (n.text === 'Function' && !ts.isPropertyAccessExpression(p) && !ts.isBinaryExpression(p))) fail(n, `${n.text} is not allowed`)
        if (n.text === 'process' || n.text === 'require') fail(n, `${n.text} does not exist in browsers`)
        if (n.text === 'fetch') (fetches = true), (lines.fetch ??= at(n))
      }
    }
    if (ts.isPropertyAccessExpression(n)) {
      const name = n.name.text
      const on = n.expression.getText()
      const write = ts.isBinaryExpression(n.parent) && n.parent.left === n && n.parent.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && n.parent.operatorToken.kind <= ts.SyntaxKind.LastAssignment
      if (Object.hasOwn(MEMBERS, name) && MEMBERS[name]!.test(on) && (write || !WRITES.has(name))) avoid(n, name)
      else if (/^(window|globalThis|self)$/.test(on)) {
        if (Object.hasOwn(AVOID, name)) avoid(n, name)
        else if (write && name !== 'location') fail(n, `sets the global ${name}`)
      }
      if (write && (/(^|\.)location$/.test(on) || (name === 'location' && /^(window|document)$/.test(on))) && name !== 'hash') fail(n, 'use ctx.go instead of setting location')
    }
    if (ts.isCallExpression(n)) {
      if (n.expression.kind === ts.SyntaxKind.ImportKeyword) fail(n, 'extensions import nothing')
      if (/^(window\.)?set(Timeout|Interval)$/.test(n.expression.getText()) && n.arguments[0] && ts.isStringLiteralLike(n.arguments[0])) fail(n, 'pass a function, not code')
    }
    if (ts.isStringLiteralLike(n) || ts.isTemplateHead(n)) {
      if (/http:\/\/(?!www\.w3\.org|localhost|127\.)[\w*]/.test(n.text)) fail(n, `http: URL (${n.text.slice(0, 50)}); use https:`)
      if (/^\s*javascript:/i.test(n.text)) fail(n, 'javascript: URLs are blocked')
    }
    ts.forEachChild(n, visit)
  }
  visit(sf)
  for (const name of allow) {
    if (!AVOID[name]) errors.push(`allow: unknown name "${name}"`)
    else if (!used.has(name)) errors.push(`allow: "${name}" is not used`)
  }

  clean = dropUnused(clean).trim() + '\n'
  // Without the tests, whose sample answers name other hosts.
  const net = text.match(/^export const net = \[[^\]]*\]/m)?.[0] ?? ''
  const shipped = ts.createSourceFile(file, `${clean}\n${net}`, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS)
  return { id, file, text, clean, exports, errors, hosts: hosts(shipped, collect(shipped), errors), fetches, lines }
}

/** Every name declared in a file, with what it was set to. */
function collect(sf: TS.SourceFile) {
  const vars = new Map<string, TS.Node[]>()
  const declare = (name: string, value?: TS.Node) => vars.set(name, [...(vars.get(name) ?? []), ...(value ? [value] : [])])
  const visit = (n: TS.Node) => {
    if ((ts.isVariableDeclaration(n) || ts.isParameter(n) || ts.isBindingElement(n)) && ts.isIdentifier(n.name)) declare(n.name.text, n.initializer)
    else if (ts.isFunctionDeclaration(n) && n.name) declare(n.name.text, n)
    ts.forEachChild(n, visit)
  }
  visit(sf)
  return vars
}

/** Removes top-level constants and functions nothing refers to. Bundlers keep them when their values contain calls. */
function dropUnused(text: string): string {
  for (;;) {
    const sf = ts.createSourceFile('x.js', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS)
    const uses = new Map<string, TS.Identifier[]>()
    const count = (n: TS.Node) => {
      const p = n.parent
      if (ts.isIdentifier(n) && !(ts.isPropertyAccessExpression(p) && p.name === n) && !(ts.isPropertyAssignment(p) && p.name === n)) uses.set(n.text, [...(uses.get(n.text) ?? []), n])
      ts.forEachChild(n, count)
    }
    count(sf)
    const inside = (n: TS.Node, s: TS.Node) => n.pos >= s.pos && n.end <= s.end
    const names = (n: TS.BindingName): string[] => (ts.isIdentifier(n) ? [n.text] : n.elements.flatMap((e) => (ts.isOmittedExpression(e) ? [] : names(e.name))))
    const unused = sf.statements.filter((s) => {
      const own = ts.isVariableStatement(s) ? s.declarationList.declarations.flatMap((d) => names(d.name)) : ts.isFunctionDeclaration(s) && s.name ? [s.name.text] : []
      return own.length && own.every((name) => uses.get(name)!.every((n) => inside(n, s)))
    })
    if (!unused.length) return text
    for (const s of unused.reverse()) text = text.slice(0, s.getFullStart()) + text.slice(s.end)
  }
}

/**
 * Hosts an extension talks to: every URL that can reach `fetch`, directly, through
 * a constant or through a small helper function, plus literal icon and image URLs.
 */
function hosts(sf: TS.SourceFile, vars: Map<string, TS.Node[]>, errors: string[]): string[] {
  const found = new Set<string>()
  const senders = new Set(['fetch', 'EventSource', 'WebSocket'])
  const seen = new Set<TS.Node>()
  const literal = (text: string) => {
    for (const m of text.matchAll(/(?:https|wss):\/\/([^/?#\s"')\\]+)/g)) {
      const host = m[1]!.toLowerCase()
      if (/^(\*\.)?([\w-]+\.)+[a-z]{2,}$/.test(host)) found.add(host)
      else if (host.includes('*')) found.add('?' + host)
    }
  }
  /** The nearest named function that has `name` as a parameter. */
  const owner = (n: TS.Node, name: string): string | undefined => {
    for (let p: TS.Node = n; p; p = p.parent)
      if (ts.isFunctionLike(p) && p.parameters.some((x) => x.name.getText().split(/\W+/).includes(name))) {
        const holder = p.parent
        return (p as any).name?.text ?? (ts.isVariableDeclaration(holder) ? holder.name.getText() : undefined)
      }
  }
  const follow = (n: TS.Node) => {
    if (seen.has(n)) return
    seen.add(n)
    if (ts.isStringLiteralLike(n)) return literal(n.text)
    if (ts.isTemplateExpression(n)) literal(n.head.text + n.templateSpans.map((s) => '*' + s.literal.text).join(''))
    if (ts.isIdentifier(n) && !(ts.isPropertyAccessExpression(n.parent) && n.parent.name === n)) {
      const fn = owner(n, n.text)
      if (fn) senders.add(fn)
      vars.get(n.text)?.forEach(follow)
    }
    ts.forEachChild(n, follow)
  }
  const scan = (n: TS.Node) => {
    if (ts.isVariableDeclaration(n) && n.parent.parent.parent === sf && EXPORTS.includes(n.name.getText())) return
    if ((ts.isCallExpression(n) || ts.isNewExpression(n)) && n.arguments) {
      const name = n.expression.getText().replace(/^(window|globalThis)\./, '')
      if (senders.has(name)) (name === 'fetch' ? n.arguments.slice(0, 1) : n.arguments).forEach(follow)
    }
    if (ts.isPropertyAssignment(n) && /^(icon|image)$/.test(n.name.getText())) follow(n.initializer)
    if ((ts.isStringLiteralLike(n) || ts.isTemplateExpression(n)) && n.getText().includes('![')) follow(n)
    ts.forEachChild(n, scan)
  }
  // A helper may be used before the call inside it is seen, so repeat until nothing is added.
  for (let size = -1; size !== found.size + senders.size; ) {
    size = found.size + senders.size
    seen.clear()
    scan(sf)
  }
  const declared = [...sf.text.matchAll(/^export const net = \[([^\]]*)\]/gm)].flatMap((m) => [...m[1]!.matchAll(/['"]([^'"]+)['"]/g)].map((x) => x[1]!))
  for (const h of declared) if (!/^(\*\.)?([\w-]+\.)+[a-z]{2,}$/.test(h)) errors.push(`net: "${h}" is not a host name`)
  for (const h of found) {
    if (h[0] !== '?') continue
    found.delete(h)
    if (!declared.length) errors.push(`net: can't tell the host of https://${h.slice(1)}; add export const net = ['…']`)
  }
  return [...new Set([...found, ...declared])].sort()
}

/** What ships: the source without its tests, minified. */
export async function bundle({ id, clean }: Source): Promise<{ code: Uint8Array; errors: string[] }> {
  const esbuild: typeof import('esbuild') = fromPackage('esbuild')
  const out = await esbuild.build({
    stdin: { contents: clean, sourcefile: `${id}.js`, resolveDir: SRC },
    bundle: true, minify: true, format: 'esm', target: 'es2022', charset: 'utf8', legalComments: 'none', write: false, logLevel: 'silent',
  })
  const code = out.outputFiles[0]!.contents
  return { code, errors: code.length > MAX_BYTES ? [`${code.length} bytes minified; the limit is ${MAX_BYTES}`] : [] }
}

// ─── Module checks ──────────────────────────────────────────────────────────

export const icons = new Set(iconNames)

const EMOJI = /^\p{RGI_Emoji}$/v
const isText = (v: unknown): v is string => typeof v === 'string' && !!v.trim()

export async function check(source: Source, mod: Module): Promise<string[]> {
  const errors: string[] = []
  const x = mod.default
  if (!x || typeof x !== 'object') return ['no default export']
  const need = (ok: unknown, message: string) => ok || errors.push(message)
  const icon = (v: unknown, where: string) =>
    need(typeof v === 'string' && (icons.has(v) || EMOJI.test(v)), `${where}: icon ${JSON.stringify(v)} is neither a built-in name nor one emoji`)

  need(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(x.id ?? ''), `id "${x.id}" must be lowercase words joined by dashes`)
  need(x.id === source.id, `id "${x.id}" does not match the file name`)
  need(isText(x.title) && x.title.length <= 32, 'title must be 1 to 32 characters')
  need(isText(x.about) && x.about.endsWith('.') && x.about.length < 90, `about must end with a period and stay under 90 characters (${x.about?.length})`)
  need(CATEGORIES.includes(x.tags?.[0]!), `the first tag must be one of ${CATEGORIES.join(', ')}`)
  icon(x.icon, 'extension')
  for (const key of Object.keys(x))
    need(['id', 'title', 'about', 'icon', 'by', 'tags', 'prefs', 'items', 'sources', 'tools', 'setup'].includes(key), `unknown field "${key}"`)
  need(x.items?.length || x.sources?.length || x.tools?.length || x.setup, 'has no items, sources, tools or setup')

  const titles = new Set<string>()
  for (const it of x.items ?? []) {
    const where = `item "${it.title}"`
    need(isText(it.title), 'an item has no title')
    need(!titles.has(it.title), `${where} appears twice`)
    titles.add(it.title)
    need(it.run || it.href || it.copy || it.actions?.length, `${where} does nothing: add run, href, copy or actions`)
    need(it.run || it.href || it.copy || !it.actions?.[0]?.danger, `${where}: ↵ would run a dangerous action before the bar knows it is one; use run with ctx.confirm`)
    need(!it.when, `${where}: "when" can't work before the code loads; check inside run and show a toast`)
    if (it.icon) icon(it.icon, where)
    const args = it.args ?? []
    need(new Set(args.map((a) => a.name)).size === args.length, `${where} has two arguments with one name`)
    for (const [i, a] of args.entries()) {
      need(isText(a.name), `${where}: an argument has no name`)
      need(a.placeholder || a.options, `${where}: argument "${a.name}" needs a placeholder`)
      need(!a.optional || args.slice(i).every((b) => b.optional), `${where}: put optional arguments last`)
    }
  }
  for (const [i, s] of (x.sources ?? []).entries()) {
    const where = `source ${i}${s.title ? ` (${s.title})` : ''}`
    need(typeof s.search === 'function', `${where} has no search`)
    if (!s.match) continue
    if (!(s.match instanceof RegExp)) { errors.push(`${where}: match must be a regular expression`); continue }
    need(!/[gy]/.test(s.match.flags), `${where}: drop the g or y flag from match`)
    const hit = EVERYDAY.find((q) => s.match!.test(q))
    need(!hit, `${where}: match is too greedy, it fires for "${hit}"`)
    for (const c of ['1', 'a', ' ', '1 ', 'a ', '-', '.', '1,', '#a']) {
      const slow = () => {
        const from = performance.now()
        s.match!.test(c.repeat(3000) + '!')
        return performance.now() - from > 100
      }
      // A busy machine can pause any one run. A pattern that backtracks is slow every time.
      if (slow() && slow() && slow()) { errors.push(`${where}: match backtracks for long input such as "${c.repeat(3)}…"`); break }
    }
  }
  for (const p of x.prefs ?? []) {
    const where = `pref "${p.name}"`
    need(isText(p.name) && isText(p.label), `${where} needs a name and a label`)
    need(p.type !== 'select' || p.options?.length, `${where} needs options`)
    need(!/key|token|secret|password/i.test(p.name) || p.type === 'password', `${where} must have type "password"`)
  }
  for (const t of x.tools ?? []) need(/^[a-z][a-z0-9_]*$/.test(t.name) && isText(t.about) && typeof t.run === 'function', `tool "${t.name}" needs a snake_case name, about and run`)

  need(mod.tests?.length, 'export at least one test')
  if (!isText(mod.demo)) errors.push('export const demo = a query that shows it off')
  else {
    const words = mod.demo.toLowerCase().split(/\s+/)
    const text = [x.title, x.id, ...(x.items ?? []).flatMap((i) => [i.title, ...(i.keywords ?? [])])].join(' ').toLowerCase()
    need(x.sources?.some((s) => !s.match || s.match.test(mod.demo!)) || words.every((w) => text.includes(w)), `demo "${mod.demo}" finds nothing: use an item's words or a query a source matches`)
  }
  need(!source.fetches || mod.live, "export const live = 'https://…', a sample request for live.ts")
  for (const s of x.sources ?? []) need(!(source.fetches && !s.match && /\bfetch\(/.test(String(s.search))), 'a source that fetches needs match, so typing does not send every key to a server')
  return errors
}

/** Checks that need the whole set. */
export function checkAll(mods: Map<string, Module>): string[] {
  const errors: string[] = []
  const seen = new Map<string, string>()
  const once = (key: string, id: string, what: string) => {
    const other = seen.get(key)
    if (other && other !== id) errors.push(`${id}: ${what} is already used by ${other}`)
    else seen.set(key, id)
  }
  for (const [id, { default: x }] of mods) {
    if (!x) continue
    once('t ' + x.title?.toLowerCase(), id, `title "${x.title}"`)
    for (const it of x.items ?? []) {
      once('i ' + it.title?.toLowerCase(), id, `item title "${it.title}"`)
      if (it.shortcut) once('k ' + it.shortcut, id, `shortcut ${it.shortcut}`)
    }
  }
  return errors
}

// ─── Terms ──────────────────────────────────────────────────────────────────

/** Services whose terms limit who may use them for free. Read on 31 December 2026; the website shows this next to Add. */
const TERMS: [host: RegExp, note: string, url: string][] = [
  [/(^|\.)open-meteo\.com$/, 'Open-Meteo is free for non-commercial use only. A site with ads or subscriptions needs its paid plan.', 'https://open-meteo.com/en/terms'],
  [/(^|\.)date\.nager\.at$/, 'Nager.Date is free for private and non-profit projects. Commercial use needs a sponsorship.', 'https://nagerholidays.com/legal/termsofservice'],
  [/(^|\.)coingecko\.com$/, 'CoinGecko licenses commercial use with its paid plans only.', 'https://www.coingecko.com/en/api_terms'],
  [/^itunes\.apple\.com$/, 'Apple allows this data only to promote what its stores sell.', 'https://developer.apple.com/library/archive/documentation/AudioVideo/Conceptual/iTuneSearchAPI/index.html'],
]
export const terms = (net: string[] = []) => TERMS.filter(([host]) => net.some((n) => host.test(n))).map(([, note, url]) => ({ note, url }))

// ─── Manifest ───────────────────────────────────────────────────────────────

const pick = (o: any, keys: string[]) => {
  const out: any = {}
  for (const k of keys) if (o[k] !== undefined && o[k] !== false && typeof o[k] !== 'function') out[k] = o[k]
  return out
}
const each = (list: any[] | undefined, keys: string[]) => (list?.length ? list.map((o) => pick(o, keys)) : undefined)

export function manifest(source: Source, mod: Module, v: string, size: number): Manifest {
  const x = mod.default
  const m: Manifest = {
    id: x.id,
    title: x.title,
    about: x.about,
    icon: x.icon,
    by: x.by,
    tags: x.tags!,
    v,
    size,
    net: source.hosts.length ? source.hosts : undefined,
    prefs: x.prefs?.length ? x.prefs : undefined,
    items: each(x.items, ['title', 'subtitle', 'icon', 'copy', 'keywords', 'shortcut', 'args', 'quiet']),
    sources: x.sources?.length
      ? x.sources.map((s) => {
          const o = pick(s, ['title', 'match', 'min', 'wait', 'limit', 'top'])
          if (s.match) o.match = [s.match.source, s.match.flags]
          return o
        })
      : undefined,
    // `confirm` can be a function; that it is there is enough to ask before the code loads.
    tools: each(x.tools?.map((tool) => ({ ...tool, confirm: !!tool.confirm })), ['name', 'about', 'input', 'confirm']),
    setup: x.setup ? true : undefined,
    try: mod.demo,
  }
  return JSON.parse(JSON.stringify(m))
}

export function report(problems: Map<string, string[]>, extra: string[] = []) {
  for (const [id, list] of problems) if (list.length) console.error(`✗ extensions/src/${id}.js\n${list.map((e) => `    ${e}`).join('\n')}`)
  for (const e of extra) console.error(`✗ ${e}`)
  return [...problems.values()].reduce((n, l) => n + l.length, 0) + extra.length
}
