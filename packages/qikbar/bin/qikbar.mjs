#!/usr/bin/env node
/**
 * The qikbar command: adds the bar to a project, adds extensions, takes both out again.
 * One file, no dependencies, Node 18 or newer. `qikbar --help` lists the commands.
 */

import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  accessSync, chmodSync, constants, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, rmdirSync, rmSync, statSync, writeFileSync,
} from 'node:fs'
import { basename, dirname, join, posix, relative, resolve, sep } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'

const PKG = '@qikbar/qikbar'
const SCRIPT = 'https://qikbar.com/q.js'
const SITE = 'https://qikbar.com/docs'
/** Ends every line this tool adds to a file. */
const MARK = 'added by qikbar'
/** Starts every file this tool creates. */
const HEADER = `// Added by qikbar. Undo with: npx ${PKG} remove\n`
const isOurs = (text) => /^\/\/ [^\n]*Added by qikbar\./.test(text)

const colors = process.stdout.isTTY && !process.env.NO_COLOR
const paint = (code) => (s) => (colors ? `\x1b[${code}m${s}\x1b[0m` : String(s))
const [bold, dim, red, green, yellow] = [1, 2, 31, 32, 33].map(paint)
const say = (s = '') => console.log(s)
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

/** A problem to explain, not a bug. */
class Stop extends Error {}
const stop = (message) => { throw new Stop(message) }

// ─── The project ────────────────────────────────────────────────────────────

const OUTPUT = new Set(['dist', 'build', 'out', 'output', 'coverage', 'target', '_site', 'tmp', 'log', 'storage'])
const CODE = /\.([cm]?[jt]sx?|vue|svelte|astro|mdx)$/
const PAGE = /\.(html?|php|erb|twig|liquid|njk|hbs|ejs|jinja2?|j2|tmpl|gohtml|cshtml|jsp|eex|heex)$/i

/** The project in one folder, with changes kept in memory until `commit`. */
function project(cwd) {
  const changes = new Map()
  const notes = []
  const pkg = json(join(cwd, 'package.json'))
  const deps = { ...pkg?.dependencies, ...pkg?.devDependencies }

  const p = {
    cwd, pkg, deps, changes, notes,
    ts: existsSync(join(cwd, 'tsconfig.json')),
    has: (file) => changes.has(file) ? changes.get(file).after != null : existsSync(join(cwd, file)),
    first: (...files) => files.find(p.has),
    /** `first` over the usual script extensions. */
    code: (...stems) => p.first(...stems.flatMap((s) => ['.ts', '.tsx', '.js', '.jsx', '.mts', '.mjs'].map((x) => s + x))),
    read: (file) => {
      if (changes.has(file)) return changes.get(file).after
      const abs = join(cwd, file)
      const stat = statSync(abs, { throwIfNoEntry: false })
      return stat?.isFile() && stat.size < 2e6 ? load(abs)[0] : null
    },
    write(file, after) {
      const before = changes.has(file) ? changes.get(file).before : p.read(file)
      before === after ? changes.delete(file) : changes.set(file, { before, after })
    },
    /** Files under `dir`, sorted, without dependencies, hidden folders and build output. */
    walk(dir, test) {
      const found = []
      const go = (at) => {
        let entries
        try {
          entries = readdirSync(join(cwd, at), { withFileTypes: true })
        } catch {
          return
        }
        for (const e of entries.sort((a, b) => (a.name < b.name ? -1 : 1))) {
          const file = posix.join(at, e.name)
          if (e.isDirectory()) {
            const hidden = e.name[0] === '.' && e.name !== '.vitepress'
            if (!hidden && !/^(node_modules|bower_components|vendor)$/.test(e.name) && !(at === '.' && OUTPUT.has(e.name))) go(file)
          } else if (e.isFile() && test.test(file)) found.push(file)
        }
      }
      go(dir)
      return found
    },
  }
  return p
}

/** A file's text and encoding. A page in an old encoding is read byte by byte, so what isn't ours stays as it is. */
function load(abs) {
  const bytes = readFileSync(abs)
  try {
    return [new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes), 'utf8']
  } catch {
    return [bytes.toString('latin1'), 'latin1']
  }
}

function json(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
  } catch {}
}

/** Follow links, and refuse a path that leaves the project. */
function safePath(cwd, file) {
  const root = realpathSync(cwd)
  let abs = resolve(cwd, file)
  let rest = ''
  while (!existsSync(abs)) {
    // A dangling link would be written through to wherever it points.
    if (lstatSync(abs, { throwIfNoEntry: false })) stop(`${file} is a broken link.`)
    rest = join(basename(abs), rest)
    abs = dirname(abs)
  }
  abs = join(realpathSync(abs), rest).replace(/[\\/]$/, '')
  if (abs !== root && !abs.startsWith(root.endsWith(sep) ? root : root + sep)) stop(`${file} is outside this project. Nothing was changed.`)
  return abs
}

/** Refuse before anything runs when one of the files can't be written. */
function writable(p) {
  for (const file of p.changes.keys()) {
    const abs = safePath(p.cwd, file)
    let at = abs
    while (!existsSync(at)) at = dirname(at)
    try {
      for (const path of at === abs ? [abs, dirname(abs)] : [at]) accessSync(path, constants.W_OK)
    } catch {
      stop(`${file} is read-only. Nothing was changed.`)
    }
  }
}

/** Write every change, or none: a failure puts back what was already written. */
function commit(p) {
  const work = [...p.changes].map(([file, c]) => ({ ...c, file, abs: safePath(p.cwd, file) }))
  const put = (abs, text) => {
    if (text == null) return rmSync(abs, { force: true })
    mkdirSync(dirname(abs), { recursive: true })
    const temp = `${abs}.${process.pid}.qikbar`
    try {
      writeFileSync(temp, text, { flag: 'wx', encoding: existsSync(abs) ? load(abs)[1] : 'utf8' })
      if (existsSync(abs)) chmodSync(temp, statSync(abs).mode)
      renameSync(temp, abs)
    } finally {
      rmSync(temp, { force: true })
    }
  }
  for (const { file, abs, before } of work)
    if ((existsSync(abs) ? load(abs)[0] : null) !== before) stop(`${file} changed in the meantime. Nothing was written; run this again.`)
  const done = []
  try {
    for (const w of work) {
      done.push(w)
      put(w.abs, w.after)
    }
  } catch (e) {
    for (const w of done.reverse()) put(w.abs, w.before)
    throw e
  }
  for (const w of work)
    if (w.after == null)
      for (let dir = dirname(w.abs); dir.startsWith(realpathSync(p.cwd) + sep) && !(existsSync(dir) && readdirSync(dir).length); dir = dirname(dir)) if (existsSync(dir)) rmdirSync(dir)
}

// ─── Editing text ───────────────────────────────────────────────────────────

const newline = (text) => (/\r\n/.test(text) ? '\r\n' : '\n')

/** Rewrite template code the way `sample` is written: quotes, semicolons, indentation, line endings. */
function format(code, sample = '') {
  const imports = sample.match(/^import\b.*$/gm)?.join('\n') ?? sample
  if (!/;\s*$/m.test(imports)) code = code.replace(/;$/gm, '')
  if ((imports.match(/"/g)?.length ?? 0) > (imports.match(/'/g)?.length ?? 0)) code = code.replace(/\/\/.*|"(?:[^"\\]|\\.)*"|'([^'"\\\n]*)'/g, (all, s) => (s == null ? all : `"${s}"`))
  const unit = /^(\t|  +)[^\s*]/m.exec(sample)?.[1] ?? '  '
  if (unit === '\t' || unit.length === 4) code = code.replace(/^(  )+/gm, (s) => unit.repeat(s.length / 2))
  return code.replace(/\n/g, newline(sample))
}

/** Add one import line after the others. */
function addImport(text, line, mark = ` // ${MARK}`) {
  const eol = newline(text)
  if (/\bexports\b/.test(text) && !/^(import|export)\b/m.test(text)) line = line.replace(/^import /, 'require(').replace(/;$/, ');')
  line = format(line, text) + mark
  const last = [...text.matchAll(/^import\b[^;'"]*(['"])[^'"\n]+\1.*$/gm)].pop()
  if (last) {
    const end = last.index + last[0].length
    // The match leaves the \r of a \r\n outside, because `.` stops at it.
    const next = text.startsWith(eol, end) ? end + eol.length : last.index
    return text.slice(0, next) + line + eol + text.slice(next)
  }
  // Directives and leading comments stay first.
  const top = /^\uFEFF?(?:#!.*\r?\n)?(?:\s*(?:\/\/.*|\/\*[^]*?\*\/|(['"])use [\w ]+\1;?)[ \t]*\r?\n)*/.exec(text)[0].length
  return text.slice(0, top) + line + eol + text.slice(top)
}

/** Where a tag really is: not in a comment, script or style. */
function indexOfTag(text, tag) {
  const visible = text.replace(/<!--[^]*?-->|\{\/\*[^]*?\*\/\}|<(script|style)\b[^]*?<\/\1>/gi, (s) => ' '.repeat(s.length))
  return visible.toLowerCase().lastIndexOf(tag)
}

/** Put `snippet` before a closing tag, on its own line when the tag has one. */
function insertBefore(text, tag, snippet) {
  const at = indexOfTag(text, tag)
  if (at < 0) return
  const start = text.lastIndexOf('\n', at - 1) + 1
  const indent = text.slice(start, at)
  if (/\S/.test(indent)) return text.slice(0, at) + snippet + text.slice(at)
  // Line up with the content above when that is deeper than the tag.
  const above = /(?:^|\n)([ \t]*)\S[^\n]*\s*$/.exec(text.slice(0, start))?.[1] ?? ''
  const pad = above.length > indent.length && above.startsWith(indent) ? above : indent + (/^\t/m.test(text) ? '\t' : '  ')
  return text.slice(0, start) + pad + snippet + newline(text) + text.slice(start)
}

/** Only our own tags: the site's scripts may stand right before them. A formatter may have put each on its own line. */
const SNIPPET = String.raw`(?:(?:<script\s[^>]*\bsrc="[^"]*qikbar[^"/]*\.js"\s+defer[^>]*><\/script\s*>\s*)?<script\s[^>]*\/q\.js"[^>]*><\/script\s*>|<script>\s*import ['"][^'"]*qikbar['"];?\s*<\/script\s*>|<CommandBar\s*\/>)\s*(?:<!-- ${MARK} -->|\{\/\* ${MARK} \*\/\})`

/** Take out everything `addImport` and `insertBefore` put in. */
const clean = (text) => text
  .replace(new RegExp(`^[ \\t]*${SNIPPET}[ \\t]*\\r?\\n`, 'gm'), '')
  .replace(new RegExp(SNIPPET, 'g'), '')
  .replace(new RegExp(`^.*(?://|#) ${MARK}[ \\t]*(?:\\r?\\n|$)`, 'gm'), '')

/** The changed lines between two texts. */
function diff(before, after) {
  const a = before == null ? [] : before.split(/\r?\n/)
  const b = after == null ? [] : (before == null ? after.trimEnd() : after).split(/\r?\n/)
  let start = 0
  while (start < a.length && start < b.length && a[start] === b[start]) start++
  let end = 0
  while (end < a.length - start && end < b.length - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++
  const x = a.slice(start, a.length - end)
  const y = b.slice(start, b.length - end)
  if (x.length * y.length > 4e6) return [`~ ${plural(y.length, 'line')}`]
  const lcs = Array.from({ length: x.length + 1 }, () => new Uint16Array(y.length + 1))
  for (let i = x.length; i--;) for (let j = y.length; j--;) lcs[i][j] = x[i] === y[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1])
  const out = []
  for (let i = 0, j = 0; i < x.length || j < y.length;) {
    if (i < x.length && j < y.length && x[i] === y[j]) i++, j++
    else if (j < y.length && (i === x.length || lcs[i][j + 1] > lcs[i + 1][j])) out.push('+ ' + y[j++])
    else out.push('- ' + x[i++])
  }
  return out
}

// ─── Pages ──────────────────────────────────────────────────────────────────

const ICONS = {
  __proto__: null,
  settings: 'settings', account: 'user', profile: 'user', team: 'users', users: 'users', docs: 'book', blog: 'news', contact: 'mail',
  login: 'lock', dashboard: 'chart', pricing: 'tag', about: 'info', help: 'help', search: 'search', projects: 'folder', calendar: 'calendar',
}
const title = (segment) => {
  const words = segment.replace(/\.html?$/, '').replace(/[-_]+/g, ' ').trim().replace(/\b(ai|api|cli|css|faq|html|rss|sdk|seo|ui)\b/gi, (s) => s.toUpperCase())
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/**
 * Pages that exist as files. `map` turns a path in `dir`, without its extension, into a route;
 * route groups are dropped, and anything with a parameter in it is skipped.
 */
function routes(p, dir, test, map = (s) => s, prefix = '') {
  const found = new Set()
  for (const file of p.walk(dir, test)) {
    const raw = map((dir === '.' ? file : file.slice(dir.length + 1)).replace(/\.\w+$/, ''))
    if (raw == null) continue
    const path = raw.split('/').filter((s) => s && !/^\([^)]*\)$/.test(s))
    if (path.at(-1) === 'index') path.pop()
    if (path.some((s) => !/^[a-z0-9][\w~-]*$/i.test(s)) || /^(api|404|500)$/.test(path[0])) continue
    found.add(prefix + '/' + path.join('/'))
  }
  return [...found].sort((a, b) => a.split('/').length - b.split('/').length || (a < b ? -1 : 1))
}

/** The folder of a path, or an empty string at the top. */
const folder = (file) => (file.includes('/') ? posix.dirname(file) : '')
const str = (s) => (/['\\\n]/.test(s) ? JSON.stringify(s) : `'${s}'`)

/** The options every starter file has, as the lines of an object. */
function options({ pages = [], navigate, ai, server }) {
  const items = pages.slice(0, 50).map((page) => {
    const { href, name } = typeof page === 'string' ? { href: page } : page
    const path = href.replace(/^\/|\/$/g, '').split('/')
    const last = path.at(-1)
    const icon = last ? ICONS[last] : 'home'
    return `    { title: ${str(name ?? (last ? title(last) : 'Home'))}, href: ${str(href)}${icon ? `, icon: '${icon}'` : ''}${path.length > 1 ? `, section: ${str(title(path.at(-2)))}` : ''} },`
  })
  return [
    ...(items.length ? [] : ['  // Turns the links in your header and navigation into items.', '  index: true,']),
    '  items: [',
    ...items,
    ...(pages.length > 50 ? [`    // ${pages.length - 50} more pages are not listed. A source can search them: ${SITE}/sources`] : []),
    '    // An item can also run code.',
    "    { title: 'Copy link to this page', icon: 'link', run: () => ({ copy: location.href }) },",
    '  ],',
    `  // Extensions. Add one with: npx ${PKG} add uuid`,
    '  use: [],',
    "  // Takes your site's font, colors and corners. Or pick a theme: https://qikbar.com/themes",
    "  theme: 'auto',",
    ...(server ? [ai ? "  ai: '/api/qikbar'," : `  // Answers from an AI model. Set it up with: npx ${PKG} init --ai`, ...(ai ? [] : ["  // ai: '/api/qikbar',"])] : []),
    ...(navigate ? navigate.split('\n').map((l) => '  ' + l) : []),
  ].join('\n')
}

const INTRO = `${HEADER}// Your command bar. Open it with Cmd+K or Ctrl+K. All options: ${SITE}\n`

/** A module that starts the bar when it is imported. */
const moduleFile = (from, opts, imports = [], name = 'qikbar') =>
  `${INTRO}\nimport { ${name} } from '${PKG}${from}';\n${imports.map((i) => i + ';\n').join('')}\nexport const bar = ${name}({\n${options(opts)}\n});\n`

/** A React component, for frameworks whose router is only available in one. */
const reactFile = (ts, opts, imports, body, client) =>
  `${INTRO}${client ? "'use client';\n" : ''}\nimport { Qikbar${ts ? ', type QikbarProps' : ''} } from '${PKG}/react';\n${imports.map((i) => i + ';\n').join('')}\nconst options${ts ? ': QikbarProps' : ''} = {\n${options(opts)}\n};\n\n${body}\n`

/** Tells routers that listen to history, without a reload. */
const POPSTATE = `// Changes the page through your router, without a reload.
navigate: (href) => {
  history.pushState({}, '', href);
  dispatchEvent(new PopStateEvent('popstate', { state: {} }));
},`

// ─── Frameworks ─────────────────────────────────────────────────────────────

/** Create a file of ours, or keep the one that is there. */
function create(p, file, code, sample) {
  const now = p.read(file)
  if (now == null) p.write(file, format(code, sample))
  else if (!isOurs(now)) stop(`${file} exists and was not made by qikbar. Rename it and run this again.`)
}

const importPath = (from, to) => {
  const path = posix.relative(posix.dirname(from), to).replace(/\.\w+$/, '')
  return path[0] === '.' ? path : './' + path
}

/** Import our module from a file that runs in the browser. */
function importFrom(p, entry, file) {
  const text = p.read(entry) ?? ''
  if (!text.includes(MARK)) p.write(entry, addImport(text, `import '${importPath(entry, file)}';`))
}

/** Render `<CommandBar />` before `</body>`. */
function renderIn(p, layout, file) {
  const text = p.read(layout)
  if (text.includes(MARK)) return
  const line = `import { CommandBar } from '${importPath(layout, file)}';`
  p.write(layout, addImport(insertBefore(text, '</body>', `<CommandBar />{/* ${MARK} */}`), line))
}

/** The server route for `--ai`. `route` wraps the handler the way the framework wants it. */
function server(p, file, sample, route, { imports = [], key = 'process.env.ANTHROPIC_API_KEY', dev = "process.env.NODE_ENV === 'development'" } = {}) {
  create(p, file, `${HEADER}// Answers questions typed into the bar. Set ANTHROPIC_API_KEY in your environment; the key stays on the server.

import { claude, handler } from '${PKG}/server';
${imports.map((i) => i + ';\n').join('')}
const answer = handler({
  provider: claude({ key: ${key} }),
  // Whoever can call this spends your credit. Check the session here before you go live.
  authorize: () => ${dev},
});

${route}
`, sample)
}

const request = (p, name) => `export const ${name} = ({ request }${p.ts ? ': { request: Request }' : ''}) => answer(request);`

/** A script entry named by index.html, or one of the usual places. */
function entry(p) {
  const html = p.read('index.html') ?? ''
  for (const [, src] of html.matchAll(/<script\b[^>]*\bsrc=["']?\.?\/?([^"'\s>]+)/gi)) if (CODE.test(src) && p.has(src)) return src
  return p.code('src/main', 'src/index', 'src/client', 'main', 'index.web')
}

const FRAMEWORKS = [
  {
    name: 'Next.js',
    is: (p) => p.deps.next,
    plan(p, { ai }) {
      const app = p.first('src/app', 'app')
      const layouts = app ? p.walk(app, /(^|\/)layout\.[jt]sx?$/).filter((f) => indexOfTag(p.read(f), '</body>') >= 0) : []
      const found = [
        ...(app ? routes(p, app, /(^|\/)page\.([jt]sx?|mdx?)$/, folder) : []),
        ...['pages', 'src/pages'].flatMap((d) => routes(p, d, /\.([jt]sx?|mdx?)$/)),
      ]
      const opts = { pages: [...new Set(found)], ai, server: true }
      if (layouts.length) {
        const file = `${app}/qikbar.${p.ts ? 'tsx' : 'jsx'}`
        const sample = p.read(layouts[0])
        create(p, file, reactFile(p.ts, opts, ["import { useRouter } from 'next/navigation'"],
          'export function CommandBar() {\n  const router = useRouter();\n  return <Qikbar {...options} navigate={(href) => router.push(href)} />;\n}', true), sample)
        for (const l of layouts) renderIn(p, l, file)
        if (ai) server(p, `${app}/api/qikbar/route.${p.ts ? 'ts' : 'js'}`, sample, 'export const POST = answer;')
        return
      }
      const pages = p.first('src/pages', 'pages') ?? stop('Next.js is installed, but there is no app/layout with a </body> and no pages folder.')
      const file = posix.join(folder(pages), `qikbar.${p.ts ? 'ts' : 'js'}`)
      let shell = p.code(`${pages}/_app`)
      const sample = shell ? p.read(shell) : ''
      create(p, file, moduleFile('/react', { ...opts, navigate: 'navigate: (href) => void Router.push(href),' }, ["import Router from 'next/router'"]), sample)
      if (!shell) p.write(shell = `${pages}/_app.${p.ts ? 'tsx' : 'jsx'}`, nextApp(p.ts))
      importFrom(p, shell, file)
      if (ai) server(p, `${pages}/api/qikbar.${p.ts ? 'ts' : 'js'}`, sample, "export const config = { runtime: 'edge' };\nexport default answer;")
    },
  },
  {
    name: 'Nuxt',
    is: (p) => p.deps.nuxt,
    plan(p, { ai }) {
      const dir = ['app', 'src'].find((d) => ['app.vue', 'pages', 'layouts', 'components'].some((f) => p.has(`${d}/${f}`))) ?? '.'
      const sample = p.read(p.code('nuxt.config') ?? '') ?? ''
      const opts = { pages: routes(p, posix.join(dir, 'pages'), /\.vue$/), ai, server: true, navigate: 'navigate: (href) => void router.push(href),' }
      create(p, posix.join(dir, `plugins/qikbar.client.${p.ts ? 'ts' : 'js'}`),
        `${INTRO}\nimport { qikbar } from '${PKG}/vue';\n\nexport default defineNuxtPlugin(() => {\n  const router = useRouter();\n  qikbar({\n${options(opts).replace(/^(?=.)/gm, '  ')}\n  });\n});\n`, sample)
      if (ai) server(p, `server/api/qikbar.post.${p.ts ? 'ts' : 'js'}`, sample, 'export default defineEventHandler((event) => answer(toWebRequest(event)));')
    },
  },
  {
    name: 'SvelteKit',
    is: (p) => p.deps['@sveltejs/kit'],
    plan(p, { ai }) {
      const x = p.ts ? 'ts' : 'js'
      const hooks = p.code('src/hooks.client') ?? `src/hooks.client.${x}`
      const sample = p.read(hooks) ?? p.read(p.first('src/routes/+layout.svelte', 'src/routes/+page.svelte', 'svelte.config.js') ?? '') ?? ''
      const opts = { pages: routes(p, 'src/routes', /(^|\/)\+page\.(svelte|md|svx)$/, folder), ai, server: true, navigate: 'navigate: (href) => void goto(href),' }
      create(p, `src/lib/qikbar.${x}`, moduleFile('/svelte', opts, ["import { goto } from '$app/navigation'"], 'start'), sample)
      importFrom(p, hooks, `src/lib/qikbar.${x}`)
      if (!ai) return
      const old = /^\D*[12]\b/.test(p.deps['@sveltejs/kit'])
      server(p, `src/routes/api/qikbar/+server.${x}`, sample, request(p, 'POST'), old
        ? { imports: ["import { dev } from '$app/environment'", "import { env } from '$env/dynamic/private'"], key: 'env.ANTHROPIC_API_KEY', dev: 'dev' }
        : { imports: ["import { dev } from '$app/env'", "import { ANTHROPIC_API_KEY } from '$app/env/private'"], key: 'ANTHROPIC_API_KEY', dev: 'dev' })
      // SvelteKit 3 hides variables that this file does not name.
      const vars = p.code('src/env')
      if (old || (vars && /ANTHROPIC_API_KEY/.test(p.read(vars)))) return
      if (vars) p.notes.push(`Add this to the variables in ${vars}: ANTHROPIC_API_KEY: { schema: (value) => value }`)
      else create(p, `src/env.${x}`, `${HEADER}
import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
  // The function makes it optional, so your site also starts without it.
  ANTHROPIC_API_KEY: { schema: (value) => value },
});
`, sample)
    },
  },
  {
    name: 'Astro',
    is: (p) => p.deps.astro,
    plan(p, { ai }) {
      const all = p.walk('src', /\.astro$/)
      const layouts = all.filter((f) => indexOfTag(p.read(f), '</body>') >= 0)
      if (!layouts.length) stop(`No .astro file here has a </body>. Import this in a component that every page uses:\n\n  <script>\n    import { qikbar } from '${PKG}'\n    qikbar({ index: true })\n  </script>`)
      const soft = all.some((f) => /<(ClientRouter|ViewTransitions)\b/.test(p.read(f)))
      const base = config(p, 'base', 'astro.config')
      const file = `src/qikbar.${p.ts ? 'ts' : 'js'}`
      const sample = p.read(layouts[0])
      create(p, file, moduleFile('', { pages: routes(p, 'src/pages', /\.(astro|mdx?|html)$/, undefined, base), ai, server: true, ...(soft && { navigate: 'navigate: (href) => void navigate(href),' }) },
        soft ? ["import { navigate } from 'astro:transitions/client'"] : []), sample)
      for (const l of layouts) {
        const text = p.read(l)
        if (!text.includes(MARK)) p.write(l, insertBefore(text, '</body>', `<script>import '${importPath(l, file)}'</script>{/* ${MARK} */}`))
      }
      if (ai) {
        server(p, `src/pages/api/qikbar.${p.ts ? 'ts' : 'js'}`, sample, `export const prerender = false;\n${request(p, 'POST')}`, { key: 'import.meta.env.ANTHROPIC_API_KEY', dev: 'import.meta.env.DEV' })
        if (!/\badapter\b/.test(p.read(p.code('astro.config') ?? '') ?? '')) p.notes.push('The AI route needs a server adapter, such as: npx astro add node')
      }
    },
  },
  {
    name: 'React Router',
    is: (p) => (p.deps['@remix-run/react'] || p.deps['@react-router/dev']) && p.first('app/root.tsx', 'app/root.jsx', 'app/root.js'),
    plan(p, { ai }) {
      const root = p.first('app/root.tsx', 'app/root.jsx', 'app/root.js')
      const sample = p.read(root)
      if (indexOfTag(sample, '</body>') < 0) stop(`${root} has no </body> to put the bar before.`)
      const file = `app/qikbar.${p.ts ? 'tsx' : 'jsx'}`
      const list = p.read(p.code('app/routes') ?? '')
      const listed = list && !/flatRoutes/.test(list)
      // A nested or prefixed list can't be read reliably.
      const pages = !listed ? routes(p, 'app/routes', /\.([jt]sx?|mdx?)$/, remixPath)
        : /\b(layout|prefix)\(|\.\.\./.test(list) ? [] : [...(/\bindex\(/.test(list) ? ['/'] : []), ...[...list.matchAll(/\broute\(\s*['"]\/?([\w/-]+)['"]/g)].map((m) => '/' + m[1])]
      create(p, file, reactFile(p.ts, { pages, ai, server: true }, [`import { useNavigate } from '${p.deps['@remix-run/react'] ? '@remix-run/react' : 'react-router'}'`],
        'export function CommandBar() {\n  const navigate = useNavigate();\n  return <Qikbar {...options} navigate={(href) => void navigate(href)} />;\n}'), sample)
      renderIn(p, root, file)
      if (ai) {
        const route = `api.qikbar.${p.ts ? 'ts' : 'js'}`
        server(p, `app/routes/${route}`, sample, request(p, 'action'))
        if (listed && !list.includes(route)) p.notes.push(`Add the AI route to app/routes: route('api/qikbar', 'routes/${route}')`)
      }
    },
  },
  {
    name: 'TanStack Start',
    is: (p) => p.deps['@tanstack/react-start'] && p.code('src/routes/__root', 'app/routes/__root'),
    plan(p, { ai }) {
      const root = p.code('src/routes/__root', 'app/routes/__root')
      const sample = p.read(root)
      if (indexOfTag(sample, '</body>') < 0) stop(`${root} has no </body> to put the bar before.`)
      const dir = posix.dirname(root)
      const file = posix.join(dir, `../qikbar.${p.ts ? 'tsx' : 'jsx'}`)
      const pages = routes(p, dir, /\.([jt]sx?|mdx?)$/, (f) => remixPath(f.replace(/\([^)]*\)\//g, '')))
      create(p, file, reactFile(p.ts, { pages, ai, server: true }, ["import { useRouter } from '@tanstack/react-router'"],
        'export function CommandBar() {\n  const router = useRouter();\n  return <Qikbar {...options} navigate={(href) => router.history.push(href)} />;\n}'), sample)
      renderIn(p, root, file)
      if (ai) server(p, `${dir}/api/qikbar.${p.ts ? 'ts' : 'js'}`, sample, "export const Route = createFileRoute('/api/qikbar')({\n  server: { handlers: { POST: ({ request }) => answer(request) } },\n});",
        { imports: ["import { createFileRoute } from '@tanstack/react-router'"] })
    },
  },
  {
    name: 'SolidStart',
    is: (p) => p.deps['@solidjs/start'] && p.code('src/entry-client'),
    plan(p, { ai }) {
      const main = p.code('src/entry-client')
      const file = `src/qikbar.${p.ts ? 'ts' : 'js'}`
      create(p, file, moduleFile('/solid', { pages: routes(p, 'src/routes', /\.([jt]sx|mdx?)$/), ai, server: true, navigate: POPSTATE }), p.read(main))
      importFrom(p, main, file)
      if (ai) server(p, `src/routes/api/qikbar.${p.ts ? 'ts' : 'js'}`, p.read(main), request(p, 'POST'))
    },
  },
  {
    name: 'Docusaurus',
    is: (p) => p.deps['@docusaurus/core'],
    plan(p) {
      const taken = p.code('src/theme/Root', 'src/theme/Root/index')
      if (taken && !isOurs(p.read(taken))) stop(`${taken} exists. Add this inside it:\n\n  import { Qikbar } from '${PKG}/react'\n  <Qikbar index />`)
      const base = config(p, 'baseUrl', 'docusaurus.config')
      const file = taken ?? `src/theme/Root.${p.ts ? 'tsx' : 'js'}`
      const pages = [
        ...routes(p, 'src/pages', /\.([jt]sx?|mdx?)$/, undefined, base),
        ...(p.first('docs/intro.md', 'docs/intro.mdx') ? [base + '/docs/intro'] : []),
        ...(p.has('blog') ? [base + '/blog'] : []),
      ]
      create(p, file, reactFile(p.ts, { pages }, ["import { useHistory } from '@docusaurus/router'", ...(p.ts ? ["import type { ReactNode } from 'react'"] : [])],
        `/** Docusaurus renders this around every page. */\nexport default function Root({ children }${p.ts ? ': { children: ReactNode }' : ''}) {\n  const history = useHistory();\n  return (\n    <>\n      {children}\n      <Qikbar {...options} navigate={(href) => history.push(href)} />\n    </>\n  );\n}`),
      p.read(p.code('docusaurus.config') ?? '') ?? '')
    },
  },
  {
    name: 'VitePress',
    is: (p) => p.deps.vitepress && vitepress(p),
    plan(p) {
      const dir = vitepress(p)
      const root = posix.dirname(dir)
      const x = p.ts ? 'ts' : 'js'
      const theme = p.code(`${dir}/theme/index`) ?? `${dir}/theme/index.${x}`
      const conf = p.read(p.code(`${dir}/config`) ?? '') ?? ''
      const html = /cleanUrls:\s*true/.test(conf) ? '' : '.html'
      const pages = routes(p, root, /\.md$/, (f) => (/(^|\/)(readme|changelog|contributing|license)$/i.test(f) ? null : f), config(p, 'base', `${dir}/config`))
        .map((r) => (r.endsWith('/') ? r : r + html))
      create(p, `${dir}/qikbar.${x}`, moduleFile('', { pages, navigate: POPSTATE }), p.read(theme) ?? conf)
      if (!p.has(theme)) p.write(theme, VITEPRESS_THEME)
      importFrom(p, theme, `${dir}/qikbar.${x}`)
    },
  },
  {
    name: 'Gatsby',
    is: (p) => p.deps.gatsby,
    plan(p) {
      const main = p.code('gatsby-browser') ?? `gatsby-browser.${p.ts ? 'ts' : 'js'}`
      const file = `src/qikbar.${p.ts ? 'ts' : 'js'}`
      create(p, file, moduleFile('/react', { pages: routes(p, 'src/pages', /\.([jt]sx?|mdx?)$/), navigate: 'navigate: (href) => void navigate(href),' }, ["import { navigate } from 'gatsby'"]), p.read(main) ?? '')
      importFrom(p, main, file)
    },
  },
  { name: 'Eleventy', is: (p) => p.deps['@11ty/eleventy'], dirs: ['_includes', 'src/_includes', '_layouts', 'src/_layouts', 'src', '.'] },
  { name: 'Laravel', is: (p) => p.has('artisan'), dirs: ['resources/views'] },
  { name: 'Rails', is: (p) => p.first('bin/rails', 'config/application.rb'), dirs: ['app/views/layouts', 'app/views'] },
  { name: 'Django', is: (p) => p.has('manage.py'), dirs: ['templates', '.'] },
  {
    name: 'WordPress theme',
    is: (p) => /^[ \t*]*Theme Name:/m.test(p.read('style.css') ?? ''),
    plan(p) {
      const text = p.read('functions.php') ?? '<?php\n'
      // PHP wants `declare` and `namespace` before everything else.
      const open = (/^<\?php\b[^]*^[ \t]*(declare\s*\([^)]*\)|namespace\s+[\w\\]+)\s*[;{][^\n]*\n/m.exec(text) ?? /^<\?php[^\n]*\n/.exec(text))?.[0]
      if (!open) return tags(p, ['.'])
      const line = `add_action( 'wp_footer', function () { echo '<script src="${SCRIPT}" async></script>'; } ); // ${MARK}`
      if (!text.includes(MARK)) p.write('functions.php', open + line + newline(text) + text.slice(open.length))
    },
    script: true,
  },
  { name: 'Hugo', is: (p) => p.first('hugo.toml', 'hugo.yaml', 'hugo.yml', 'hugo.json') || (p.first('config.toml', 'config.yaml') && p.has('archetypes')), dirs: ['layouts', 'themes'] },
  { name: 'Jekyll', is: (p) => p.first('_config.yml', '_config.yaml'), dirs: ['_includes', '_layouts', '.'] },
  {
    name: 'Angular',
    is: (p) => p.deps['@angular/core'] && p.has('src/main.ts'),
    plan(p) {
      create(p, 'src/qikbar.ts', moduleFile('', { navigate: POPSTATE }), p.read('src/main.ts'))
      importFrom(p, 'src/main.ts', 'src/qikbar.ts')
    },
  },
  {
    name: 'app with a bundler',
    is: (p) => ['vite', 'react-scripts', '@vue/cli-service', '@rsbuild/core', 'webpack', 'parcel', 'rollup', 'esbuild'].some((d) => p.deps[d]) && entry(p),
    title: (p) => {
      const ui = { react: 'React', vue: 'Vue', svelte: 'Svelte', 'solid-js': 'Solid', preact: 'Preact' }
      const tool = { vite: 'Vite', 'react-scripts': 'Create React App', '@vue/cli-service': 'Vue CLI' }
      return [tool, ui].map((map) => map[Object.keys(map).find((d) => p.deps[d])]).filter(Boolean).join(' + ') || 'A bundled app'
    },
    plan(p) {
      const main = entry(p)
      const dir = posix.dirname(main)
      const vue3 = p.deps.vue && !/^\D*2\b/.test(p.deps.vue)
      const from = vue3 ? '/vue' : p.deps.react ? '/react' : p.deps['solid-js'] ? '/solid' : p.deps.svelte ? '/svelte' : ''
      const router = p.deps['vue-router'] && p.code(`${dir}/router/index`, `${dir}/router`)
      const exported = router && /export default/.test(p.read(router))
      const routed = Object.keys(p.deps).some((d) => /router|routing|wouter|navaid/.test(d) && !/^@types/.test(d))
      const file = posix.join(dir, `qikbar.${p.ts ? 'ts' : 'js'}`)
      create(p, file, moduleFile(from, { navigate: exported ? 'navigate: (href) => void router.push(href),' : routed ? POPSTATE : undefined },
        exported ? [`import router from '${importPath(file, router).replace(/\/index$/, '')}'`] : [], from === '/svelte' ? 'start' : 'qikbar'), p.read(main))
      importFrom(p, main, file)
    },
  },
  {
    name: 'HTML pages',
    is: (p) => p.walk('.', PAGE).some((f) => taggable(p, f)),
    plan(p) {
      const pages = p.walk('.', /\.html?$/).filter((f) => taggable(p, f) && !/^(404|500)\./.test(f))
      if (pages.length < 2 || p.pkg) return tags(p, ['.'])
      const names = pages.map((f) => /<title>\s*([^<]*?)\s*<\/title>/i.exec(p.read(f))?.[1].replace(/&amp;/g, '&').split(/ [|–—·-] /)[0])
      const unique = new Set(names).size === names.length && names.every((n) => n && !/[&{<]/.test(n))
      // The folder that is served, such as public/.
      const root = pages.map(folder).reduce((a, b) => {
        while (a && !`${b}/`.startsWith(a + '/')) a = folder(a)
        return a
      })
      const file = posix.join(root, 'qikbar.js')
      const items = pages.map((f, i) => {
        const href = posix.relative(root, f)
        const home = /^index\./.test(href)
        return { href, name: home ? 'Home' : unique ? names[i] : title(basename(f) === 'index.html' ? basename(dirname(f)) : basename(f)) }
      }).sort((a, b) => (b.name === 'Home') - (a.name === 'Home'))
      create(p, file, `${INTRO}
(() => {
  // Paths are relative to this file, so the site also works in a subfolder.
  const page = (path) => new URL(path, document.currentScript.src).href;
  const options = {
    items: [
${items.map((i) => `      { title: ${str(i.name)}, href: page(${str(i.href)})${i.name === 'Home' ? ", icon: 'home'" : ''} },`).join('\n')}
      // An item can also run code.
      { title: 'Copy link to this page', icon: 'link', run: () => ({ copy: location.href }) },
    ],
    // The pages are listed above. Use \`true\` to add the links and headings of the page you are on.
    index: false,
  };
  // The script that makes the bar may arrive before or after this one.
  if (window.qikbar?.set) qikbar.set(options);
  else addEventListener('qikbar', (e) => e.detail.set(options));
})();
`, p.read(pages[0]))
      tags(p, ['.'], (f) => `<script src="${posix.relative(posix.dirname(f), file)}" defer></script>`)
    },
    script: true,
  },
]

const nextApp = (ts) => `${ts ? "import type { AppProps } from 'next/app'\n\n" : ''}export default function App({ Component, pageProps }${ts ? ': AppProps' : ''}) {\n  return <Component {...pageProps} />\n}\n`
const VITEPRESS_THEME = "import DefaultTheme from 'vitepress/theme'\n\nexport default DefaultTheme\n"
const vitepress = (p) => p.first('.vitepress', 'docs/.vitepress', 'src/.vitepress', 'site/.vitepress', 'website/.vitepress')

/** A path prefix from a config file, without its last slash. */
const config = (p, key, file) => (new RegExp(`^\\s*${key}:\\s*['"](/[\\w/-]*)['"]`, 'm').exec(p.read(p.code(file) ?? '') ?? '')?.[1] ?? '').replace(/\/$/, '')

/** File-name routes of Remix: `blog.new`, `_auth.login`, `folder/route`. */
function remixPath(file) {
  const parts = file.replace(/\/(route|index)$/, '').split(/[./]/)
  if (parts.some((s) => /[$()]/.test(s)) || (parts.at(-1)[0] === '_' && parts.at(-1) !== '_index')) return null
  return parts.filter((s) => s[0] !== '_').map((s) => s.replace(/_$/, '')).join('/')
}

/** Whole pages, and templates that hold a closing tag. Mail templates are not pages. */
function taggable(p, file) {
  if (/mail/i.test(file)) return
  const text = p.read(file)
  return !text ? undefined : indexOfTag(text, '</head>') >= 0 ? '</head>' : indexOfTag(text, '</body>') >= 0 ? '</body>' : undefined
}

/** Put the script tag in every page or layout of the first folder that has one. */
function tags(p, dirs, extra = () => '', test = PAGE) {
  for (const dir of dirs) {
    let files = p.walk(dir, test).map((file) => ({ file, tag: taggable(p, file) })).filter((f) => f.tag)
    // A header partial has </head> and its footer has </body>; the bar goes in once.
    if (files.some((f) => f.tag === '</head>')) files = files.filter((f) => f.tag === '</head>' || /<body\b/i.test(p.read(f.file)))
    for (const { file, tag } of files) {
      const text = p.read(file)
      if (text.includes('/q.js')) continue
      const mark = CODE.test(file) ? `{/* ${MARK} */}` : `<!-- ${MARK} -->`
      p.write(file, insertBefore(text, tag, `${extra(file)}<script src="${SCRIPT}" async></script>${mark}`))
    }
    if (files.length) return
  }
  stop(`No page or layout with a </head> was found. Add this line to the one your pages share:\n\n  <script src="${SCRIPT}" async></script>`)
}

// ─── Packages ───────────────────────────────────────────────────────────────

const LOCKS = { 'bun.lock': 'bun', 'bun.lockb': 'bun', 'pnpm-lock.yaml': 'pnpm', 'yarn.lock': 'yarn', 'package-lock.json': 'npm', 'npm-shrinkwrap.json': 'npm' }

/** From the nearest lockfile, then package.json, then whatever ran this. */
function manager(p) {
  for (let dir = p.cwd; ; dir = dirname(dir)) {
    const lock = Object.keys(LOCKS).find((f) => existsSync(join(dir, f)))
    const name = lock ? LOCKS[lock] : /^(npm|pnpm|yarn|bun)@/.exec(json(join(dir, 'package.json'))?.packageManager)?.[1]
    if (name) return name
    if (existsSync(join(dir, '.git')) || dir === dirname(dir)) return /^(pnpm|yarn|bun)\b/.exec(process.env.npm_config_user_agent)?.[1] ?? 'npm'
  }
}

/** `QIKBAR_PACKAGE` installs something else in its place, such as a tarball to try before a release. */
function packageCommand(p, add) {
  const name = manager(p)
  const root = name === 'pnpm' && existsSync(join(p.cwd, 'pnpm-workspace.yaml')) ? ['-w'] : []
  return [name, add ? (name === 'npm' ? 'install' : 'add') : name === 'npm' ? 'uninstall' : 'remove', ...root, add && process.env.QIKBAR_PACKAGE || PKG]
}

function runPackageCommand(p, [cmd, ...args]) {
  // Windows needs a shell to find npm.cmd. The arguments are constants.
  // Errors are shown; npm's advice about other packages and funding is not ours to repeat.
  const env = { npm_config_loglevel: 'error', npm_config_fund: 'false', npm_config_audit: 'false', ...process.env }
  const file = join(p.cwd, 'package.json')
  const ended = /\n$/.test(readFileSync(file, 'utf8'))
  const { status, error } = spawnSync(cmd, args, { cwd: p.cwd, env, stdio: 'inherit', shell: process.platform === 'win32' })
  if (status) stop(`"${[cmd, ...args].join(' ')}" failed. No other file was changed.`)
  if (error) stop(`Could not run ${cmd}: ${error.message}. No other file was changed.`)
  // npm adds a final newline, which `remove` could not take out again.
  if (!ended) writeFileSync(file, readFileSync(file, 'utf8').trimEnd())
}

// ─── Showing and applying a plan ────────────────────────────────────────────

/** Untrusted text on a terminal must not carry escape codes. */
const printable = (s) => String(s ?? '').replace(/[\x00-\x1f\x7f-\x9f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ')

async function apply(p, flags, command) {
  if (!p.changes.size && !command) return false
  if (command) say(`${bold('run')}     ${command.join(' ')}`)
  // A folder of pages can have hundreds, all changed the same way.
  const shown = flags['dry-run'] || p.changes.size <= 12 ? p.changes.size : 10
  for (const [file, { before, after }] of [...p.changes].slice(0, shown)) {
    // A whole new file is long. `--dry-run` shows it.
    const brief = before == null && !flags['dry-run']
    say(`${bold(before == null ? 'create ' : after == null ? 'delete ' : 'edit   ')} ${file}${brief ? dim(` (${plural(after.trimEnd().split('\n').length, 'line')})`) : ''}`)
    if (after == null || brief) continue
    const lines = diff(before, after)
    for (const l of lines.slice(0, 60)) say('  ' + (l[0] === '-' ? red : green)(printable(l.length > 160 ? l.slice(0, 159) + '…' : l)))
    if (lines.length > 60) say(dim(`  … ${lines.length - 60} more lines`))
  }
  if (p.changes.size > shown) say(dim(`…and ${p.changes.size - shown} more files. See them with --dry-run.`))
  writable(p)
  say()
  if (flags['dry-run']) return say('Dry run: nothing was changed.'), false
  if (!flags.yes) {
    if (!process.stdin.isTTY || !process.stdout.isTTY) stop('Nothing was changed: there is no terminal to ask on. Run it again with --yes.')
    const ui = createInterface({ input: process.stdin, output: process.stdout })
    const answer = await new Promise((done) => {
      ui.question('Go ahead? [Y/n] ', done)
      ui.on('close', () => done('n'))
    })
    ui.close()
    if (!/^(y|yes|)$/i.test(answer.trim())) return say('Nothing was changed.'), false
  }
  if (command) runPackageCommand(p, command)
  commit(p)
  return true
}

const framework = (p) => FRAMEWORKS.find((f) => f.is(p))

// ─── Commands ───────────────────────────────────────────────────────────────

async function init(p, _, flags) {
  const fw = framework(p)
  if (!fw) {
    if (p.pkg?.workspaces || p.has('pnpm-workspace.yaml')) {
      const apps = p.walk('.', /(^|\/)package\.json$/).map(posix.dirname).filter((d) => d !== '.' && framework(project(join(p.cwd, d))))
      stop(`This is the root of a monorepo. Run it in the folder of an app${apps.length ? `, such as:\n\n${apps.slice(0, 5).map((d) => `  cd ${d} && npx ${PKG}`).join('\n')}` : '.'}`)
    }
    stop(`No website was found here. Run it in your project's folder, or add this line to your pages:\n\n  <script src="${SCRIPT}" async></script>`)
  }
  const files = p.walk('.', new RegExp(CODE.source + '|' + PAGE.source, 'i'))
  const marked = files.some((f) => p.read(f)?.includes(MARK) || isOurs(p.read(f) ?? ''))
  const mine = !marked && files.find((f) => new RegExp(`['"]${PKG}[/'"]|qikbar\\.com/q\\.js`).test(p.read(f) ?? ''))
  if (mine) return say(`Qikbar is already used in ${mine}. Nothing was changed.`)

  const script = flags.script || !fw.plan || fw.script
  if (flags.script) tags(p, fw.dirs ?? ['app', 'src', 'public', '.'], undefined, new RegExp(`${PAGE.source}|\\.([jt]sx|astro)$`, 'i'))
  else if (fw.plan) fw.plan(p, flags)
  else tags(p, fw.dirs)
  if (flags.ai) {
    const file = files.concat([...p.changes.keys()]).find((f) => /^\s*\/\/ ai: '\/api\/qikbar',/m.test((p.read(f) ?? '').replace(/"/g, "'")))
    const route = [...p.changes.keys(), ...files].find((f) => /\bapi\W.*qikbar/.test(f))
    if (!route) p.notes.push(`--ai was ignored: ${fw.title?.(p) ?? fw.name} has no server routes that this tool knows. See ${SITE}/ai`)
    else if (p.changes.has(route)) p.notes.push(`Set ANTHROPIC_API_KEY in your environment. AI answers work while you develop. To let visitors in, change authorize in ${route}.`)
    if (route && file) p.write(file, p.read(file).replace(/^\s*\/\/ Answers from an AI model.*\r?\n/m, '').replace(/^(\s*)\/\/ (ai: ['"])/m, '$1$2'))
  }

  const command = script || p.deps[PKG] || flags['no-install'] ? undefined : packageCommand(p, true)
  if (!p.changes.size && !command) return say(`${green('Qikbar is already set up')} for ${fw.title?.(p) ?? fw.name}. Nothing was changed.`), p.notes.forEach((n) => say(yellow(n)))
  // `remove` leaves a package alone that was there before.
  if (p.deps[PKG]) for (const [file, c] of p.changes) if (c.before == null && isOurs(c.after)) p.write(file, c.after.replace(`${PKG} remove`, `${PKG} remove --keep-package`))

  say(`${bold('Qikbar')} for ${fw.title?.(p) ?? fw.name}\n`)
  const ok = await apply(p, flags, command)
  if (!ok && !flags['dry-run']) return
  if (flags['no-install'] && !script && !p.deps[PKG]) p.notes.push(`Install the package: ${packageCommand(p, true).join(' ')}`)
  if (ok) {
    const starter = [...p.changes].find(([, c]) => c.before == null && /^\s*items: \[/m.test(c.after))?.[0]
    say(`${green('Done.')} Start your site and press Cmd+K or Ctrl+K.${starter ? `\nPut your own commands in ${starter}.` : ''}\nUndo with: npx ${PKG} remove`)
  }
  if (p.notes.length) say(['', ...p.notes.map(yellow)].join('\n'))
}

/** Take out what `init` and `add` put in, or only the named extensions. */
async function remove(p, ids, flags) {
  if (ids.length) return removeExtensions(p, ids, flags)
  let keep = flags['keep-package']
  const files = p.walk('.', new RegExp(CODE.source + '|' + PAGE.source, 'i'))
  for (const file of files) {
    const text = p.read(file)
    if (!text) continue
    if (isOurs(text)) {
      keep ||= text.slice(0, 200).includes('--keep-package')
      p.write(file, null)
    } else if (text.includes(MARK)) {
      const rest = clean(text)
      if (new RegExp(`(?:<!--|/\\*|//|#) ${MARK}`).test(rest)) stop(`What qikbar added to ${file} was edited, so it can't be taken out safely. Nothing was changed. Remove the parts near "${MARK}" there, then run this again.`)
      const squash = (s) => s.replace(/[\s;'"]/g, '')
      p.write(file, [VITEPRESS_THEME, nextApp(true), nextApp(false), '<?php', ''].some((s) => squash(s) === squash(rest)) ? null : rest)
    }
  }
  if (!p.changes.size) return say('Nothing here was added by qikbar.')
  const used = files.find((f) => new RegExp(`['"]${PKG}[/'"]`).test(p.read(f) ?? ''))
  if (used) say(yellow(`${used} still uses ${PKG}, so the package stays.\n`))
  const ok = await apply(p, flags, p.deps[PKG] && !keep && !used && !flags['no-install'] ? packageCommand(p, false) : undefined)
  if (ok) say(green('Removed.'))
}

// ─── Extensions ─────────────────────────────────────────────────────────────

const ID = /^[a-z0-9][a-z0-9-]{0,63}$/
const local = (url) => /^(localhost|127\.0\.0\.1|\[::1\])$/.test(url.hostname)

function registry(flags) {
  const base = flags.registry ?? process.env.QIKBAR_REGISTRY ?? 'https://qikbar.com/x'
  let url
  try {
    url = new URL(base)
  } catch {
    stop(`"${printable(base)}" is not a URL.`)
  }
  // The code from here goes into your site, so it must not be readable or changeable on the way.
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local(url))) stop('The registry must use https.')
  if (url.username || url.search || url.hash) stop('The registry URL must not have a user, a query or a #hash.')
  return url.href.replace(/\/+$/, '')
}

/** Text from the registry, or undefined for a 404. */
async function get(url, max) {
  let res
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(15000) })
  } catch (e) {
    stop(`Could not reach ${url} (${e.cause?.code ?? e.message}).`)
  }
  const end = new URL(res.url)
  if (end.protocol !== 'https:' && !local(end)) stop(`${url} redirects to an address without https.`)
  if (res.status === 404) return
  if (!res.ok) stop(`${url} answered ${res.status}.`)
  const chunks = []
  let size = 0
  for await (const chunk of res.body) {
    if ((size += chunk.length) > max) stop(`${url} is larger than ${max >> 10} KB.`)
    chunks.push(chunk)
  }
  const text = Buffer.concat(chunks).toString('utf8')
  // Some hosts answer a missing file with a page.
  return /^\s*</.test(text) ? undefined : text
}

async function catalog(base) {
  let data
  try {
    data = JSON.parse(await get(`${base}/index.json`, 8 << 20) ?? '')
  } catch (e) {
    if (e instanceof Stop) throw e
  }
  if (!Array.isArray(data?.extensions)) stop(`${base}/index.json is not an extension registry.`)
  return data.extensions.filter((e) => e && ID.test(e.id) && typeof e.title === 'string')
}

/** Edit distance, for "did you mean". */
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  return row[b.length]
}

async function pick(base, ids) {
  if (!ids.length) stop(`Name an extension, such as: npx ${PKG} add uuid\nSee them all with: npx ${PKG} list`)
  for (const id of ids) if (!ID.test(id)) stop(`"${printable(id)}" is not an extension id.`)
  const all = await catalog(base)
  return [...new Set(ids)].map((id) => all.find((e) => e.id === id) ?? stop((() => {
    const near = all.map((e) => [distance(id, e.id), e.id]).sort((a, b) => a[0] - b[0])[0]
    return `There is no extension "${id}".${near && near[0] <= Math.max(2, id.length / 3) ? ` Did you mean "${near[1]}"?` : ''}`
  })()))
}

/** Our starter file, and pages with the script tag. */
function installs(p) {
  const starter = p.walk('.', CODE).find((f) => isOurs(p.read(f)) && /^\s*use: \[.*\],/m.test(p.read(f)))
  const pages = starter ? [] : p.walk('.', new RegExp(`${PAGE.source}|\\.([jt]sx|astro)$`, 'i')).filter((f) => (p.read(f) ?? '').search(TAG) >= 0)
  return { starter, pages }
}
const TAG = /<script\b[^>]*\bsrc="[^"]*\/q\.js"[^>]*>/g
const dataUse = (tag) => /\sdata-use="([^"]*)"/.exec(tag)?.[1].split(/[\s,]+/).filter(Boolean) ?? []
const setDataUse = (p, file, change) => p.write(file, p.read(file).replace(TAG, (tag) => {
  const ids = change(dataUse(tag))
  const bare = tag.replace(/\sdata-use="[^"]*"/, '')
  return ids.length ? bare.replace(/>$/, ` data-use="${ids.join(' ')}">`) : bare
}))

/** A name for the import: `json-format` becomes `jsonFormat`. */
function identifier(id, text) {
  const name = id.replace(/-(.)/g, (_, c) => c.toUpperCase())
  try {
    new Function(`'use strict'; let ${name}`)
    if (!new RegExp(`\\b(import|const|let|function)\\b[^'"\\n]*\\b${name}\\b`).test(text)) return name
  } catch {}
  return `${/^\d/.test(name) ? 'x' : ''}${name}Extension`
}

/** Make the source fit the project: types for TypeScript, a header, its line endings. */
function sourceFile(p, e, source, url) {
  let code = source.replace(/\r\n/g, '\n').trimEnd() + '\n'
  if (p.ts) {
    const type = `import('${PKG}').Extension`
    code = /^export default /m.test(code)
      ? code.replace(/^export default /m, `const extension: ${type} = `) + '\nexport default extension\n'
      : code.replace(/export\s*\{\s*([\w$]+) as default\s*\};?\s*$/, `\nconst extension: ${type} = $1\nexport default extension\n`)
  }
  // It is not written for the project's lint rules or compiler settings.
  return `// ${printable(e.title)}, from ${url}. Added by qikbar.\n/* eslint-disable */\n${p.ts ? '// @ts-nocheck\n' : ''}${code}`
}

async function add(p, ids, flags) {
  const base = registry(flags)
  const { starter, pages } = installs(p)
  if (!starter && !pages.length && !p.deps[PKG] && !flags.dir) stop(`Qikbar is not set up here yet. Run this first: npx ${PKG}`)
  const wanted = await pick(base, ids)
  const demo = wanted.find((e) => e.try)
  const done = `${green('Added')} ${wanted.map((e) => printable(e.title)).join(', ')}.${demo ? ` Open the bar and try "${printable(demo.try)}".` : ''}`

  if (pages.length && !flags.dir) {
    for (const f of pages) setDataUse(p, f, (now) => [...new Set([...now, ...wanted.map((e) => e.id)])])
    if (!p.changes.size) return say('Already added. Nothing was changed.')
    if (await apply(p, flags)) say(done)
    return
  }

  const dir = flags.dir ? posix.normalize(String(flags.dir).replace(/\\/g, '/')) : posix.join(starter ? posix.dirname(starter) : p.has('src') ? 'src/qikbar' : 'qikbar', 'extensions')
  const imports = []
  for (const e of wanted) {
    const file = posix.join(dir, `${e.id}.${p.ts ? 'ts' : 'js'}`)
    safePath(p.cwd, file)
    if (p.has(file) && !flags.force) say(dim(`${file} is already there. Use --force to replace it.`))
    else {
      // The readable source, or the minified module that browsers load.
      let url = `${base}/src/${e.id}.js`
      let source = await get(url, 64 << 10)
      if (source == null) {
        url = `${base}/${e.id}.js`
        source = await get(url, 64 << 10) ?? stop(`${url} is missing.`)
        if (e.v && createHash('sha256').update(source).digest('hex').slice(0, e.v.length) !== e.v) stop(`${url} does not match the registry's checksum.`)
      }
      if (!/\bexport\b/.test(source)) stop(`${url} is not an extension.`)
      p.write(file, sourceFile(p, e, source, url))
    }
    imports.push(file)
  }
  const lines = []
  for (const file of imports) {
    const id = basename(file).replace(/\.\w+$/, '')
    const path = importPath(starter ?? 'x', file) + (p.ts ? '' : '.js')
    const text = starter ? p.read(starter) : ''
    const name = identifier(id, text)
    if (!starter) lines.push(`import ${name} from '${path}'`, name)
    else if (!new RegExp(`from ['"]${path.replace(/\./g, '\\.')}['"]`).test(text))
      p.write(starter, addImport(text, `import ${name} from '${path}';`, '').replace(/^(\s*use: \[)(.*)(\],)/m, (_, a, now, z) => a + (now.trim() ? `${now}, ` : '') + name + z))
  }
  if (!p.changes.size) return say('Nothing was changed.')
  if (!await apply(p, flags)) return
  say(done)
  if (lines.length) say(`Use it:\n\n  ${lines.filter((_, i) => i % 2 === 0).join('\n  ')}\n\n  qikbar({ use: [${lines.filter((_, i) => i % 2).join(', ')}] })`)
}

async function removeExtensions(p, ids, flags) {
  for (const id of ids) if (!ID.test(id)) stop(`"${printable(id)}" is not an extension id.`)
  const { starter, pages } = installs(p)
  for (const f of pages) setDataUse(p, f, (now) => now.filter((id) => !ids.includes(id)))
  for (const file of p.walk('.', /\.[jt]s$/)) {
    const id = basename(file).replace(/\.\w+$/, '')
    if (!ids.includes(id) || file === starter || !isOurs(p.read(file))) continue
    p.write(file, null)
    if (!starter) continue
    const path = importPath(starter, file).replace(/\./g, '\\.')
    const text = p.read(starter)
    const line = new RegExp(`^import (\\w+) from ['"]${path}(\\.js)?['"];?\\r?\\n`, 'm')
    const name = line.exec(text)?.[1]
    if (name) p.write(starter, text.replace(line, '').replace(/^(\s*use: \[)(.*)(\],)/m, (_, a, now, z) => a + now.split(/,\s*/).filter((n) => n && n !== name).join(', ') + z))
  }
  if (!p.changes.size) return say('Not installed. Nothing was changed.')
  if (await apply(p, flags)) say(green('Removed.'))
}

async function list(_, words, flags) {
  const all = await catalog(registry(flags))
  const found = all.filter((e) => words.every((w) => `${e.id} ${e.title} ${e.about} ${e.tags}`.toLowerCase().includes(w.toLowerCase())))
  if (flags.json) return say(JSON.stringify(found, null, 2))
  const width = Math.max(0, ...found.map((e) => e.id.length))
  for (const e of found) say(`${bold(e.id.padEnd(width))}  ${printable(e.about ?? e.title)}`)
  say(dim(`\n${plural(found.length, 'extension')}. Add one with: npx ${PKG} add <id>`))
}

async function info(_, ids, flags) {
  const base = registry(flags)
  const found = await pick(base, ids)
  if (flags.json) return say(JSON.stringify(found, null, 2))
  for (const e of found) {
    say(`${bold(printable(e.title))} (${e.id})\n${printable(e.about)}`)
    const row = (name, value) => value && value.length !== 0 && say(`${dim(name.padEnd(9))}${printable([value].flat().join(', '))}`)
    row('By', e.by)
    row('Tags', e.tags)
    row('Size', e.size && `${e.size} bytes`)
    row('Contacts', e.net)
    row('Settings', e.prefs?.map((s) => s.label ?? s.name))
    row('Try', e.try)
    row('Code', `${base}/${e.id}.js`)
    say()
  }
}

/** Say what is set up and what is wrong. Changes nothing. */
async function doctor(p, _, flags) {
  let bad = 0
  const check = (ok, good, fix) => {
    if (!ok) bad++
    say(`${ok ? green('ok ') : red('bad')} ${ok ? good : fix}`)
  }
  const fw = framework(p)
  say(`${dim('Project')}  ${fw ? (fw.title?.(p) ?? fw.name) : 'not recognized'}`)
  const files = p.walk('.', new RegExp(CODE.source + '|' + PAGE.source, 'i'))
  const { starter } = installs(p)
  const tagged = files.filter((f) => /src=["'][^"']*\/q\.js["']/.test(p.read(f) ?? ''))
  const importers = files.filter((f) => new RegExp(`['"]${PKG}[/'"]`).test(p.read(f) ?? ''))
  check(tagged.length || importers.length, `Used in ${[...importers, ...tagged].slice(0, 4).join(', ')}`, `Not set up here. Run: npx ${PKG}`)
  if (importers.length) {
    check(p.deps[PKG], 'In package.json', `Not in package.json. Run: ${packageCommand(p, true).join(' ')}`)
    let dir = p.cwd
    while (!existsSync(join(dir, 'node_modules', PKG)) && dir !== dirname(dir)) dir = dirname(dir)
    const version = json(join(dir, 'node_modules', PKG, 'package.json'))?.version
    check(version, `Version ${version} is installed`, `Not installed. Run: ${manager(p)} install`)
  }
  if (starter) {
    const wired = files.some((f) => p.read(f)?.includes(MARK)) || /plugins\/|theme\/Root/.test(starter)
    check(wired, `${starter} is loaded`, `Nothing loads ${starter}. Run: npx ${PKG} init`)
  }
  if (tagged.length && importers.length) check(false, '', 'There is both a script tag and an import, so pages may get two bars. Keep one.')
  const twice = tagged.find((f) => p.read(f).match(/\/q\.js["']/g).length > 1)
  if (twice) check(false, '', `${twice} has the script tag twice.`)
  for (const f of files) {
    const csp = /http-equiv=["']?Content-Security-Policy["']?[^>]*content="([^"]*)"/i.exec(p.read(f) ?? '')?.[1]
    if (csp && tagged.length && /script-src|default-src/.test(csp)) check(csp.includes('qikbar.com'), `The security policy in ${f} allows the script`, `The security policy in ${f} blocks the script. Add https://qikbar.com to script-src and connect-src.`)
  }
  const base = registry(flags)
  try {
    check(true, `${plural((await catalog(base)).length, 'extension')} at ${base}`)
  } catch (e) {
    check(false, '', e.message)
  }
  if (bad) process.exitCode = 1
}

// ─── Command line ───────────────────────────────────────────────────────────

const HELP = `${bold('qikbar')}  A command bar for your website

  npx ${PKG}                 Set it up in this folder
  npx ${PKG} add <id...>     Add extensions
  npx ${PKG} remove [id...]  Remove extensions, or everything that was set up
  npx ${PKG} list [words]    List extensions
  npx ${PKG} info <id...>    Show what an extension is
  npx ${PKG} doctor          Check the setup

  -y, --yes          Do not ask
      --dry-run      Show the changes and stop
      --script       init: use a script tag instead of the package
      --ai           init: also add the server route for AI answers
      --no-install   Do not run the package manager
      --keep-package remove: leave the package installed
  -d, --dir <path>   add: where to put extensions
  -f, --force        add: replace files that are already there
      --json         list, info: print JSON
      --cwd <path>   Work in another folder
      --registry <url>  Also QIKBAR_REGISTRY. Default: https://qikbar.com/x
`

const COMMANDS = { init, add, remove, list, info, doctor, install: add, uninstall: remove, ls: list }
const SHORT = { y: 'yes', d: 'dir', f: 'force', h: 'help', v: 'version' }
const VALUES = ['dir', 'cwd', 'registry']
const FLAGS = [...VALUES, 'yes', 'dry-run', 'script', 'ai', 'no-install', 'keep-package', 'force', 'json', 'help', 'version', 'remove']

function parse(argv) {
  const words = []
  const flags = {}
  for (let i = 0; i < argv.length; i++) {
    const [, dashes, body, value] = /^(--?)([^=]+)(?:=([^]*))?$/.exec(argv[i]) ?? []
    if (!dashes) {
      words.push(argv[i])
      continue
    }
    const name = dashes === '-' ? SHORT[body] : body
    if (!FLAGS.includes(name)) stop(`There is no option ${printable(argv[i])}. See: npx ${PKG} --help`)
    flags[name] = VALUES.includes(name) ? value ?? argv[++i] ?? stop(`${argv[i - 1]} needs a value.`) : true
  }
  return { words, flags }
}

async function main() {
  const { words, flags } = parse(process.argv.slice(2))
  if (flags.version) return say(json(join(dirname(fileURLToPath(import.meta.url)), '../package.json'))?.version)
  if (flags.help || words[0] === 'help') return say(HELP)
  const [name = flags.remove ? 'remove' : 'init', ...rest] = words
  if (!Object.hasOwn(COMMANDS, name)) stop(`There is no command "${printable(name)}". See: npx ${PKG} --help`)
  const cwd = resolve(flags.cwd ?? '.')
  if (!existsSync(cwd)) stop(`${cwd} does not exist.`)
  await COMMANDS[name](project(cwd), rest, flags)
}

main().catch((e) => {
  console.error(e instanceof Stop ? `${red('Error:')} ${e.message}` : e)
  process.exitCode = 1
})
