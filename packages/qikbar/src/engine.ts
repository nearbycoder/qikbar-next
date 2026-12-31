/** Search and ranking: the Blood engine (`engine/`) in WebAssembly, or `engine-js.ts` where that can't run. */

import type { plain } from './engine-js.js'
import { wasm } from './generated/engine.js'
import type { Item } from './types.js'

export interface Hit {
  /** Index in the loaded items. */
  i: number
  /** 0 to 1, plus boosts. */
  score: number
  /** UTF-16 offsets of the matched characters in the title, ascending. */
  at: number[]
}

export interface Engine {
  /** Replace the items. Cheap: their text is prepared by the first search. */
  load(items: Item[]): void
  /**
   * Best matches first; equal ones keep the order of the items. `boost[i]` is added to the score of
   * item `i`. An empty query returns the items as they are.
   */
  search(query: string, limit: number, boost?: Float32Array): Hit[]
}

export type Search = Engine['search']

/** Letters that don't decompose, and later every other one seen. */
const folded: Record<string, string> = { ß: 'ss', æ: 'ae', œ: 'oe', ø: 'o', ł: 'l', đ: 'd', ı: 'i', '’': "'" }

/**
 * Drop accents. ASCII keeps its case, which marks word starts.
 * If anything changes, `maps[i]` gets the original offset of each character.
 */
function fold(text: string, maps?: number[][], i = 0) {
  if (!/[^\0-\x7f]/.test(text)) return text
  const map: number[] = []
  let out = ''
  for (let k = 0; k < text.length; k++) {
    const c = text[k]!
    const low = c.toLowerCase()
    const f = c < '\x80' ? c : (folded[c] ??= folded[low] ?? low.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize())
    for (const _ of f) map.push(k)
    out += f
  }
  if (maps) maps[i] = map
  return out
}

/** Folded text and kind (see `WEIGHTS` in engine.blood) of everything searchable, title first. */
export function fields(items: Item[], maps: number[][], each: (text: string, kind: number, i: number) => void) {
  items.forEach(({ title, keywords, subtitle, section, detail }, i) => {
    // Memory grows with the longest field, details aside, so those are cut.
    const add = (text: unknown, kind: number) => typeof text === 'string' && each(kind < 4 ? fold(text).slice(0, 999) : fold(text), kind, i)
    each(fold(title + '', maps, i).slice(0, 999), 0, i)
    keywords?.forEach?.((k) => add(k, 1))
    add(subtitle, 2)
    add(section, 3)
    add(detail, 4)
  })
}

export const boosted = (items: Item[], i: number, boost?: Float32Array) => (items[i]!.boost ?? 0) / 10 + (boost?.[i] ?? 0)

// ─── WebAssembly ────────────────────────────────────────────────────────────

let module: WebAssembly.Module | undefined
let matcher: typeof plain | undefined

const fallback = () => import('./engine-js.js').then((m) => { matcher = m.plain }, () => {})

/** True when WebAssembly is in use. */
export const ready: Promise<boolean> = (async () => {
  try {
    const bytes = Uint8Array.from(atob(wasm), (c) => c.charCodeAt(0))
    module = await WebAssembly.compile(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())
  } catch {
    await fallback()
  }
  return !!module
})()

/** Longer queries are cut. */
const MAX = 64

/** An instance and its loader. The memory after the module's own is ours; engine.blood describes its layout. */
function native() {
  const { memory, search } = new WebAssembly.Instance(module!).exports as {
    memory: WebAssembly.Memory
    search(...args: number[]): number
  }
  const heap = memory.buffer.byteLength

  return (items: Item[]): Search => {
    const maps: number[][] = []
    const texts: string[] = []
    const kinds: number[] = []
    let widest = 0
    /** Where the next field and its text go. Those of the query come before all others. */
    let end = MAX * 2
    fields(items, maps, (text, kind) => {
      texts.push(text)
      kinds.push(kind)
      end += text.length
      if (kind < 4) widest = Math.max(widest, text.length)
    })
    const length = end
    const query = items.length * 3 + 9
    let field = query + MAX + 4
    const cells = field + texts.length * 2 + 2
    // The heap has 8 bytes per item, a character 2.
    const text = heap + items.length * 8
    const mem = (text + length * 2 + 3) & ~3
    let u16!: Uint16Array, u32!: Uint32Array, f32!: Float32Array

    /** Make sure this many words exist. Growing detaches the old views. */
    const room = (words: number) => {
      const short = mem + words * 4 - memory.buffer.byteLength
      if (short > 0) memory.grow((short >> 16) + 1)
      if (u32?.buffer !== memory.buffer) {
        u16 = new Uint16Array(memory.buffer, text)
        u32 = new Uint32Array(memory.buffer, mem)
        f32 = new Float32Array(memory.buffer, mem)
      }
    }
    const put = (text: string, kind = 0) => {
      let mask = 0
      u32[field + 1] = end * 8 + kind
      for (let i = 0; i < text.length; i++) {
        const c = text.charCodeAt(i)
        if (c > 32) mask |= 1 << c
        u16[end++] = c
      }
      u32[field] = mask
      // The start of the next field ends this one.
      u32[(field += 2) + 1] = end * 8
      return mask
    }

    room(cells)
    end = MAX * 2
    let item = 3
    texts.forEach((text, i) => {
      if (!kinds[i]) {
        u32[(item += 3)] = 0
        u32[item + 1] = field
      }
      u32[item]! |= put(text, kinds[i])
    })
    u32[item + 4] = field
    let dirty = true

    return (q, limit, boost) => {
      let at = cells + widest * q.length * 3
      room(at + widest + limit * (q.length + 3))
      field = u32[1] = query
      end = 0
      u32[0] = put(q)
      const words = q.split(' ')
      if (words[1]) words.forEach((word) => put(word))
      u32[4] = field
      if (boost || dirty) for (let i = 0; i < items.length; i++) f32[i * 3 + 8] = boosted(items, i, boost)
      dirty = !!boost

      const hits: Hit[] = []
      for (let n = search(text, length, mem, u32.length, heap, limit, items.length + 2, cells, at); n--;) {
        const i = u32[at++]!
        const score = f32[at++]!
        const marks: number[] = []
        for (let left = u32[at++]!; left--; ) {
          const k = u32[at++]!
          const p = maps[i]?.[k] ?? k
          // One character may have become several.
          if (p !== marks.at(-1)) marks.push(p)
        }
        hits.push({ i, score, at: marks })
      }
      return hits
    }
  }
}

// ─── Engine ─────────────────────────────────────────────────────────────────

export function engine(): Engine {
  let items: Item[] = []
  let load: ReturnType<typeof native> | undefined
  let search: Search | undefined
  return {
    load(next) {
      items = next
      search = undefined
    },
    search(query, limit, boost) {
      const q = fold(query).toLowerCase().trim().replace(/\s+/g, ' ').slice(0, MAX).trimEnd()
      limit = Math.min(limit, items.length)
      if (limit < 1) return []
      if (q && module)
        try {
          return (search ??= (load ??= native())(items))(q, limit, boost)
        } catch {
          // A trap leaves the instance unusable, and it would trap again.
          module = search = undefined
          fallback()
        }
      if (q && matcher) return (search ??= matcher(items, fields, boosted))(q, limit, boost)
      // Everything for an empty query, and titles that contain it in the moment before either is ready.
      return items.flatMap((item, i) => (`${item.title}`.toLowerCase().includes(q) ? { i, score: 0, at: [] } : [])).slice(0, limit)
    },
  }
}
