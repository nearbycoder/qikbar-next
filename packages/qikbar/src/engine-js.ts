/** The matcher for pages where WebAssembly can't run, for example under a strict Content-Security-Policy. */

import type { Hit, Search } from './engine.js'
import type { Item } from './types.js'

// Passed in, not imported, so that they stay in the interface's own chunk.
type Engine = Pick<typeof import('./engine.js'), 'fields' | 'boosted'>

/** Whether a word starts between two characters. */
const edges: Record<string, boolean> = {}

/** Score `word` in `text`: the start of a word beats its middle, and both beat letters spread over the text. */
function find(text: string, low: string, word: string, at?: number[]) {
  // Most texts fail here, before anything costly.
  let p = -1
  for (const c of word) if ((p = low.indexOf(c, p + 1)) < 0) return 0
  const starts = (p: number) => !p || (edges[text.slice(p - 1, p + 1)] ??= /[^\p{L}\p{N}]|[a-z][A-Z]/u.test(text.slice(p - 1, p + 1)))
  /** The next place, or the next that starts a word. */
  const pick = (part: string, from: number) => {
    const first = low.indexOf(part, from)
    let p = first
    while (p > from && !starts(p)) p = low.indexOf(part, p + 1)
    return p < 0 ? first : p
  }
  p = pick(word, 0)
  let score = (p < 0 ? 0.7 : low === word ? 1 : !p ? 0.9 : starts(p) ? 0.8 : 0.5) - Math.min(text.length, 99) / 1000
  p = Math.max(p, 0)
  // By code unit, so that both halves of an emoji are marked.
  for (const c of word.split('')) {
    const next = pick(c, p)
    if (next < 0) return 0
    if (next > p && !starts(next)) score -= 0.2
    at?.push(next)
    p = next + 1
  }
  return score
}

export function plain(items: Item[], fields: Engine['fields'], boosted: Engine['boosted']): Search {
  const maps: number[][] = []
  /** Text, the same in lowercase, and how much a match in it counts. The title comes first, and nothing counts more. */
  const all: [string, string, number][][] = []
  fields(items, maps, (text, kind, i) => (all[i] ??= []).push([text, text.toLowerCase(), 1 - kind / 6]))
  return (q, limit, boost) => {
    const hits: Hit[] = []
    const words = q.split(' ')
    const rate = (i: number, at?: number[]) => {
      let score = 0
      for (const word of words) {
        let best = 0
        for (const [text, low, weight] of all[i]!) {
          if (weight <= best) break
          const marks: number[] | undefined = at && []
          const s = find(text, low, word, marks) * weight
          if (s > best) {
            best = s
            if (weight == 1) at?.push(...marks!)
          }
        }
        if (!best) return 0
        score += best / words.length
      }
      return score
    }
    for (let i = 0; i < items.length; i++) {
      const score = rate(i)
      if (score) hits.push({ i, score: score + boosted(items, i, boost), at: [] })
    }
    // Once something fits well, drop what barely fits.
    return hits.sort((a, b) => b.score - a.score).slice(0, limit).filter((hit, _, [top]) => q.length < 3 || hit.score > top!.score * 0.55).map((hit) => {
      const at: number[] = []
      rate(hit.i, at)
      return { ...hit, at: [...new Set(at.map((k) => maps[hit.i]?.[k] ?? k))].sort((a, b) => a - b) }
    })
  }
}
