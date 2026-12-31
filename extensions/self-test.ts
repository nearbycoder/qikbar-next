/** Checks the checker: each broken extension must fail with the right message. Run with `bun extensions/self-test.ts`. */

import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const ok = { item: "{ title: 'Go', run: () => ({ copy: 'x' }) }", tests: "[{ item: 0, copies: 'x' }]", more: '', body: '', about: 'Does a thing.', demo: 'go' }
type Parts = Partial<typeof ok>

const extension = (id: string, p: Parts) => {
  const { item, tests, more, body, about, demo } = { ...ok, ...p }
  return `${body}
export default { id: '${id}', title: '${id}', about: '${about}', icon: 'bolt', tags: ['Fun'], items: [${item}], ${more} }
export const demo = '${demo}'
export const tests = ${tests}
`
}
const run = (code: string) => `{ title: 'Go', run: ${code} }`
const source = (match: string, search = "() => [{ title: 'A', run: () => ({ copy: 'a' }) }]") => `sources: [{ match: ${match}, search: ${search} }]`

const cases: [message: string, parts: Parts][] = [
  // Source
  ['extensions import', { body: "import x from 'y'" }],
  ['eval is not allowed', { item: run("() => ({ copy: String(eval('1')) })") }],
  ['Function is not allowed', { item: run("() => new Function('')()") }],
  ['http: URL', { item: run("(ctx) => ctx.go('http://a.example/')") }],
  ['avoid innerHTML', { item: run("() => { document.body.innerHTML = '' }") }],
  ['avoid localStorage', { item: run("() => ({ copy: localStorage.x })") }],
  ['sets the global foo', { item: run('() => { window.foo = 1 }') }],
  ['unknown export', { body: 'export const helper = 1' }],
  ['"cookie" is not used', { body: "export const allow = ['cookie']" }],
  ['is not a host name', { body: "export const net = ['https://a.example']" }],
  ["can't tell the host", { item: run('async ({ query }) => { await fetch(`https://${query}/`) }') }],
  ["does not load without a page: document is not defined", { body: 'document.title' }],
  // Shape
  ['about must end with a period', { about: 'Does a thing' }],
  ['neither a built-in name', { item: "{ title: 'Go', icon: 'nope', run() {} }" }],
  ['does nothing: add run', { item: "{ title: 'Go' }" }],
  ['finds nothing', { demo: 'zebra' }],
  ['too greedy, it fires for "a"', { more: source('/^[a-z]+$/') }],
  ['match backtracks', { more: source('/^(\\d+,?)+$/') }],
  ['needs match', { more: "sources: [{ search: async () => (await fetch('https://a.example/')).json() }]" }],
  // Running
  ['copies: expected "y", got "x"', { tests: "[{ item: 0, copies: 'y' }]" }],
  ['unknown key "copy"', { tests: "[{ item: 0, copy: 'x' }]" }],
  ['no test runs the item "Two"', { item: `${ok.item}, { title: 'Two', run() {} }` }],
  ['no test shows a query that source 0 ignores', { more: source('/^\\d+ km$/'), tests: "[{ item: 0, copies: 'x' }, { query: '5 km', rows: 1 }]" }],
  ['contains "undefined"', { item: run('({ args }) => ({ copy: `${args.nope}` })'), tests: '[{ item: 0 }]' }],
  ['contains "NaN"', { item: run("({ args }) => ({ detail: `${args.n * 2}` })").replace('run', "args: [{ name: 'n', placeholder: 'n' }], run"), tests: '[{ item: 0, args: { n: 2 }, shows: 4 }]' }],
  ['TypeError', { item: run('() => null.x') }],
  ['is not declared', { item: run("async ({ query }) => { const u = 'a.exa' + 'mple'; await fetch('https:' + '//' + u) }"), tests: '[{ item: 0 }]', body: "export const live = 'x'" }],
  ['which no mock answers', { item: run("async () => { await fetch('https://a.example/') }"), tests: '[{ item: 0 }]', body: "export const live = 'x'" }],
  ['no test covers a failed request', { item: run("async () => { await fetch('https://a.example/') }"), tests: "[{ item: 0, mock: { 'https:': {} } }]", body: "export const live = 'x'" }],
  ['two rows share the id', { item: run("() => ({ list: [{ title: 'A', href: '/' }, { title: 'A', href: '/' }] })"), tests: '[{ item: 0 }]' }],
  ['is not a safe link', { item: run("() => ({ list: [{ title: 'A', href: 'java' + 'script:1' }] })"), tests: '[{ item: 0 }]' }],
  ['row "A" does nothing', { item: run("() => ({ list: [{ title: 'A' }] })"), tests: '[{ item: 0 }]' }],
  ['no test runs the item "Two"', { item: `${ok.item}, { title: 'Two', actions: [{ title: 'B', run() {} }] }` }],
  ['has no `empty` text', { item: run('() => ({ list: () => [] })'), tests: '[{ item: 0 }]' }],
  ['needs exactly one of', { item: run('() => ({ title: 1 })'), tests: '[{ item: 0 }]' }],
  ['an interval is still running', { item: run('() => { setInterval(() => {}, 9) }'), tests: '[{ item: 0 }]' }],
  ['never settled', { item: run('() => new Promise(() => {})'), tests: '[{ item: 0 }]' }],
  ['did not finish', { item: run('() => { for (;;); }'), tests: '[{ item: 0 }]' }],
  ['the busy toast', { item: run("(ctx) => { ctx.toast({ title: 'Wait', kind: 'busy' }) }"), tests: '[{ item: 0 }]' }],
]

const dir = mkdtempSync(join(tmpdir(), 'qik-ext-'))
for (const [i, [, parts]] of cases.entries()) writeFileSync(`${dir}/case-${i}.js`, extension(`case-${i}`, parts))
writeFileSync(`${dir}/good.js`, extension('good', {}).replace("title: 'Go'", "title: 'Go Well'"))
// A second file with the same title.
writeFileSync(`${dir}/twin.js`, extension('twin', {}).replace("title: 'twin'", "title: 'Good'"))

const child = Bun.spawnSync(['bun', new URL('./test.ts', import.meta.url).pathname], { env: { ...process.env, EXT_SRC: dir, EXT_TIMEOUT: '2500' } })
rmSync(dir, { recursive: true })
const output = child.stderr.toString() + child.stdout.toString()
const sections = new Map(output.split('✗ extensions/src/').slice(1).map((s) => [s.split('.js')[0], s]))
let failed = 0
const expect = (ok: unknown, message: string) => ok || (failed++, console.error('✗ ' + message))
for (const [i, [message]] of cases.entries()) expect(sections.get(`case-${i}`)?.includes(message), `case ${i} should say "${message}", got:\n${sections.get(`case-${i}`)?.slice(0, 600) ?? 'nothing'}`)
expect(!sections.has('good'), `the good extension fails:\n${sections.get('good')}`)
expect(output.includes('title "Good" is already used by good'), 'duplicate titles are not reported')
expect(child.exitCode === 1, 'the exit code is not 1')
console.log(failed ? `${failed} of ${cases.length + 3} checks failed` : `✓ ${cases.length + 3} checks`)
process.exit(failed ? 1 : 0)
