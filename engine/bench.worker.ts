/** Runs in Node, started by bench.ts. */
import type { Item } from '../packages/qikbar/src/types.ts'

const VERBS = 'Open Create Delete Edit Share Export Import Archive Restore Rename Duplicate Move Search Filter Invite Assign Review Merge Deploy Preview'.split(' ')
const NOUNS = 'Project Invoice Customer Report Branch Dashboard Team Member Account Setting Theme Token Webhook Domain Order Product Comment Label Release Backup'.split(' ')
const QUERIES = ['s', 'se', 'set', 'settings', 'deploy', 'inv exp', 'crpr', 'rename theme', 'account 12', 'zzz']

/** The same list every time. */
function list(count: number): Item[] {
  let seed = 7
  const pick = <T>(from: T[]) => from[(seed = (seed * 1103515245 + 12345) & 0x7fffffff) % from.length]!
  return Array.from({ length: count }, (_, i) => ({
    title: `${pick(VERBS)} ${pick(NOUNS)} ${pick(NOUNS)} ${i}`,
    subtitle: i % 2 ? `${pick(NOUNS)} of the ${pick(NOUNS)} ${pick(NOUNS)}` : undefined,
    keywords: [pick(VERBS), pick(NOUNS)],
    section: pick(NOUNS),
  }))
}

const time = (run: () => unknown) => {
  const start = performance.now()
  run()
  return performance.now() - start
}
const median = (times: number[]) => times.sort((a, b) => a - b)[times.length >> 1]!
const round = (ms: number) => +ms.toPrecision(3)

const dir = process.argv[2]
const { rank } = await import(`${dir}/old.mjs`)
const started = performance.now()
const wasm = await import(`${dir}/engine.mjs`)
if (!(await wasm.ready)) throw new Error('WebAssembly did not start')
const startup = performance.now() - started

// The same module, as it is where WebAssembly is blocked.
const native = globalThis.WebAssembly
globalThis.WebAssembly = undefined as any
const js = await import(`${dir}/engine.mjs?js`)
await js.ready
globalThis.WebAssembly = native

const sizes = []
for (const count of [100, 1_000, 10_000, 100_000]) {
  const loads: Record<string, number[]> = { old: [], new: [] }
  for (let i = 0; i < (count > 10_000 ? 5 : 21); i++) {
    // Both prepare items once, so each round needs new ones.
    const [a, b] = [list(count), list(count)]
    loads.old!.push(time(() => rank(a, 'zq', { limit: 50 })))
    loads.new!.push(time(() => {
      const e = wasm.engine()
      e.load(b)
      e.search('zq', 50)
    }))
  }

  const items = list(count)
  const [engine, fallback] = [wasm.engine(), js.engine()]
  engine.load(items)
  fallback.load(items)
  const run: Record<string, (query: string) => unknown> = {
    old: (query) => rank(items, query, { limit: 50 }),
    new: (query) => engine.search(query, 50),
    fallback: (query) => fallback.search(query, 50),
  }
  const queries = QUERIES.map((query) => {
    const times: Record<string, number[]> = {}
    const rounds = count > 10_000 ? 15 : count > 1_000 ? 60 : 400
    for (let i = 0; i < rounds; i++) for (const name in run) {
      const ms = time(() => run[name]!(query))
      // The first third warms up.
      if (i > rounds / 3) (times[name] ??= []).push(ms)
    }
    return { query, ...Object.fromEntries(Object.entries(times).map(([name, t]) => [name, round(median(t))])) } as Record<string, any>
  })
  // The median of the queries, so that neither the cheapest nor the most expensive decides.
  const query = Object.fromEntries(Object.keys(run).map((name) => [name, round(median(queries.map((q) => q[name])))]))
  sizes.push({ items: count, query, load: { old: round(median(loads.old!)), new: round(median(loads.new!)) }, queries })
}
console.log(JSON.stringify({ startup: round(startup), sizes }))
