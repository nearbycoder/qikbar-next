/**
 * bun extensions/live.ts [id…]
 *
 * Sends each networked extension's `live` sample request the way a browser on
 * another site would, and reports whether the answer may be read. A sample is a
 * URL, or `{ url, method, headers, body }`. It only reports, and is not part of
 * the default tests.
 */

import { hostMatches, list, load, read } from './meta.ts'

const ORIGIN = 'https://example.com'
const TIMEOUT = 10_000
const agent = 'Mozilla/5.0 (compatible; api-check)'

interface Sample { url: string; method?: string; headers?: Record<string, string>; body?: string }

/** Header values that browsers send without asking first. */
const simple = (s: Sample) =>
  /^(GET|HEAD|POST)$/.test(s.method ?? 'GET') &&
  Object.entries(s.headers ?? {}).every(([k, v]) => /^accept(-language)?$/i.test(k) || (/^content-type$/i.test(k) && /^(text\/plain|application\/x-www-form-urlencoded|multipart\/form-data)/.test(v)))

async function check(s: Sample): Promise<string | undefined> {
  const allowed = (r: Response) => ['*', ORIGIN].includes(r.headers.get('access-control-allow-origin') ?? '')
  const send = (init: RequestInit) => fetch(s.url, { ...init, signal: AbortSignal.timeout(TIMEOUT) })
  try {
    if (!simple(s)) {
      const names = Object.keys(s.headers ?? {}).map((k) => k.toLowerCase())
      const r = await send({ method: 'OPTIONS', headers: { origin: ORIGIN, 'user-agent': agent, 'access-control-request-method': s.method ?? 'GET', 'access-control-request-headers': names.join(',') } })
      if (!r.ok || !allowed(r)) return `preflight refused (${r.status})`
      const ok = (r.headers.get('access-control-allow-headers') ?? '').toLowerCase()
      const missing = names.find((n) => !ok.includes(n) && ok.trim() !== '*')
      if (missing) return `preflight does not allow the header ${missing}`
    }
    const r = await send({ method: s.method, body: s.body, headers: { ...s.headers, origin: ORIGIN, 'user-agent': agent } })
    await r.arrayBuffer()
    if (!r.ok) return `answers ${r.status}`
    if (!allowed(r)) return 'sends no CORS header, so browsers can’t read the answer'
  } catch (e: any) {
    return e.name === 'TimeoutError' ? `no answer in ${TIMEOUT / 1000} s` : e.message
  }
}

const samples = new Map<string, { id: string; sample: Sample }[]>()
const silent: string[] = []
let bad = 0
for (const id of list(process.argv.slice(2))) {
  const { hosts } = read(id)
  const mod = await load(id)
  const live = [mod.live ?? []].flat().map((s) => (typeof s === 'string' ? { url: s } : s)) as Sample[]
  for (const sample of live) {
    const { host } = new URL(sample.url)
    if (!hosts.some((h) => hostMatches(host, h))) (bad++, console.log(`✗ ${id}: ${host} is not in its net`))
    samples.set(host, [...(samples.get(host) ?? []), { id, sample }])
  }
  for (const h of hosts) if (!live.some((s) => hostMatches(new URL(s.url).host, h))) silent.push(`${h} (${id})`)
}

// Hosts side by side, requests to one host one after another.
await Promise.all(
  [...samples].map(async ([host, all]) => {
    for (const { id, sample } of all) {
      const from = performance.now()
      const problem = await check(sample)
      if (problem) bad++
      console.log(`${problem ? '✗' : '✓'} ${host} (${id}): ${problem ?? `${Math.round(performance.now() - from)} ms`}`)
      await Bun.sleep(300)
    }
  }),
)
if (silent.length) console.log(`\nNo sample request, fine for hosts that only serve images:\n  ${silent.join('\n  ')}`)
console.log(`\n${bad ? `${bad} problem${bad > 1 ? 's' : ''}` : 'Every sample can be read from a browser'}`)
process.exit(bad ? 1 : 0)
