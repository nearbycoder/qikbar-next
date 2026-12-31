/** Search by meaning. Vectors are normalized, stored as one signed byte per number and kept between visits. */

import type { UI } from './internal.js'
import type { Item } from './types.js'

const BATCH = 96
/** Characters of saved vectors. `localStorage` holds about 5 million for the whole site. */
const ROOM = 1e6

type Vectors = Map<string, Int8Array>

const indexes = new WeakMap<UI, { vectors: Vectors; busy?: Promise<void>; retry: number }>()

const textOf = (i: Item) => [i.title, i.subtitle, i.keywords?.join(', '), i.section].filter(Boolean).join(' · ')

/** 64 bits, so two texts practically never share a key. */
function hash(text: string) {
  let a = 0xdeadbeef
  let b = 0x41c6ce57
  for (let i = 0; i < text.length; i++) {
    a = Math.imul(a ^ text.charCodeAt(i), 2654435761)
    b = Math.imul(b ^ text.charCodeAt(i), 1597334677)
  }
  a ^= b >>> 16
  b ^= a >>> 15
  return (a >>> 0).toString(36) + (b >>> 0).toString(36)
}

const pack = (v: number[]) => {
  const size = Math.hypot(...v) || 1
  return Int8Array.from(v, (x) => Math.round((x / size) * 127))
}

const encode = (v: Int8Array) => btoa(String.fromCharCode(...new Uint8Array(v.buffer)))
const decode = (s: string) => Int8Array.from(atob(s), (c) => c.charCodeAt(0))

/** The items closest in meaning to the query, best first. The caller leaves out the ones it already shows. */
export async function related(ui: UI, query: string, signal: AbortSignal): Promise<Item[]> {
  const { embed, threshold = 0.35 } = ui.config.semantic!
  query = query.trim()
  if (query.length < 3) return []
  const id = (embed as { id?: string }).id ?? ''
  let index = indexes.get(ui)
  if (!index) {
    const saved = ui.saved.get<Record<string, string>>('vec') ?? {}
    indexes.set(ui, (index = { retry: 0, vectors: new Map(Object.entries(saved).map(([k, v]) => [k, decode(v)])) }))
  }
  const { vectors } = index
  const items = ui.items().map((item) => ({ item, key: hash(id + textOf(item)) }))

  // Indexing is shared by all queries and outlives them: typing must not restart it.
  if (!index.busy && Date.now() > index.retry && items.some((i) => !vectors.has(i.key))) {
    index.busy = fill(ui, vectors, items).catch((err) => {
      index.retry = Date.now() + 3e4
      console.warn('[qikbar] Semantic search:', err)
    }).finally(() => { index.busy = undefined })
  }
  const [[raw]] = await Promise.all([embed([query], signal), index.busy])
  if (signal.aborted || !raw) return []
  const q = pack(raw)
  const scored: [number, Item][] = []
  for (const { item, key } of items) {
    const v = vectors.get(key)
    if (v?.length !== q.length) {
      // The model behind `embed` changed. Ask for this one again next time.
      if (v?.length) vectors.delete(key)
      continue
    }
    let dot = 0
    for (let i = 0; i < q.length; i++) dot += q[i]! * v[i]!
    if (dot / 16129 >= threshold) scored.push([dot, item])
  }
  return scored.sort((a, b) => b[0] - a[0]).slice(0, 12).map(([, item]) => item)
}

async function fill(ui: UI, vectors: Vectors, items: { item: Item; key: string }[]) {
  const missing = new Map(items.filter((i) => !vectors.has(i.key)).map((i) => [i.key, textOf(i.item)]))
  const keys = [...missing.keys()]
  try {
    for (let i = 0; i < keys.length; i += BATCH) {
      const batch = keys.slice(i, i + BATCH)
      const found = await ui.config.semantic!.embed(batch.map((k) => missing.get(k)!), new AbortController().signal)
      // A text without an answer gets an empty vector, or every query would pay for it again.
      batch.forEach((k, n) => vectors.set(k, pack(found[n] ?? [])))
    }
  } finally {
    // Only what is in use now, so vectors of renamed and removed items don't pile up.
    const saved: Record<string, string> = {}
    let size = 0
    for (const { key } of items) {
      const v = vectors.get(key)
      if (v?.length && (size += v.length * 1.4) < ROOM) saved[key] = encode(v)
    }
    ui.saved.set('vec', saved)
  }
}
