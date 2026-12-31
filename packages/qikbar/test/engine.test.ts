import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { Item } from '../src/types'
import rankings from './rankings.json'

type Module = typeof import('../src/engine')

const load = async (webAssembly: boolean): Promise<Module> => {
  vi.resetModules()
  if (!webAssembly) vi.stubGlobal('WebAssembly', undefined)
  const module = await import('../src/engine')
  expect(await module.ready).toBe(webAssembly)
  vi.unstubAllGlobals()
  return module
}

const titles = (count: number) => Array.from({ length: count }, (_, i): Item => ({ title: `Project ${i} ${['Alpha', 'Beta', 'Gamma', 'Delta'][i % 4]}`, keywords: ['team', `id-${i}`] }))

describe.each([
  ['WebAssembly', true, 0.985],
  ['JavaScript', false, 0.97],
] as const)('%s', (_, webAssembly, quality) => {
  let engine: Module['engine']
  beforeAll(async () => ({ engine } = await load(webAssembly)))

  const search = (items: Item[], query: string, limit = 10, boost?: Float32Array) => {
    const e = engine()
    e.load(items)
    return e.search(query, limit, boost)
  }
  const found = (items: Item[], query: string, limit?: number) => search(items, query, limit).map((hit) => items[hit.i]!.title)
  /** The title with its matches in brackets. */
  const marked = (title: string, query: string) => {
    const at = search([{ title }], query)[0]?.at
    return at && [...title.split('').map((c, i) => (at.includes(i) ? `[${c}]` : c))].join('').replaceAll('][', '')
  }

  // The 0.2.2 matcher scores 0.9725 and 0.9835 on these.
  it.each(rankings.map((set) => [set.about, set] as const))('puts the expected item first: %s', (_, { items, queries }) => {
    const e = engine()
    e.load(items)
    let sum = 0
    const wrong: string[] = []
    const all = Object.entries(queries)
    for (const [query, want] of all) {
      const got = e.search(query, 8).map((hit) => items[hit.i]!.title)
      const place = got.findIndex((title) => [want].flat().includes(title))
      if (place) wrong.push(`${query}: ${got.slice(0, 3).join(', ')}`)
      if (place >= 0) sum += 1 / (place + 1)
    }
    expect(sum / all.length, wrong.join('\n')).toBeGreaterThan(quality)
  })

  it('marks the characters that matched', () => {
    expect(marked('Git Status', 'gs')).toBe('[G]it [S]tatus')
    expect(marked('Open Billing', 'bil')).toBe('Open [Bil]ling')
    expect(marked('getUserAccount', 'gua')).toBe('[g]et[U]ser[A]ccount')
    expect(marked('Account Settings', 'set acc')).toBe('[Acc]ount [Set]tings')
    expect(marked('Settings', 'settings')).toBe('[Settings]')
  })

  it('leaves the title alone when something else matched', () => {
    expect(search([{ title: 'Settings', keywords: ['profile'] }], 'profile')[0]!.at).toEqual([])
    expect(search([{ title: 'Settings', keywords: ['profile'] }], 'profile set')[0]!.at).toEqual([0, 1, 2])
  })

  it('searches titles, keywords, subtitles, sections and details, in this order', () => {
    const items: Item[] = [
      { title: 'e', detail: 'All about **invoices**.' },
      { title: 'd', section: 'Invoices' },
      { title: 'c', subtitle: 'Invoices' },
      { title: 'b', keywords: ['x', 'Invoices'] },
      { title: 'Invoices' },
    ]
    const hits = items.map((item) => search([item], 'invoices')[0]!.score)
    expect([...hits].sort((a, b) => a - b)).toEqual(hits)
    expect(new Set(hits).size).toBe(5)
  })

  it('finds words in different fields', () => {
    const items: Item[] = [{ title: 'New invoice', section: 'Billing' }, { title: 'New project' }]
    expect(found(items, 'billing new')).toEqual(['New invoice'])
    expect(found(items, 'new nothing')).toEqual([])
  })

  it('takes curly and straight apostrophes for the same', () => {
    const e = engine()
    e.load([{ title: 'What’s new' }, { title: "Editor's picks" }])
    expect(e.search("what's", 9).map((r) => r.i)).toEqual([0])
    expect(e.search('editor’s', 9).map((r) => r.i)).toEqual([1])
  })

  it('ignores accents and case, and marks the original text', () => {
    expect(marked('Crème Brûlée', 'creme')).toBe('[Crème] Brûlée')
    expect(marked('Crème Brûlée', 'BRÛLÉE')).toBe('Crème [Brûlée]')
    expect(marked('Creme', 'crème')).toBe('[Creme]')
    // Accents as separate characters, letters that become two, and ligatures.
    expect(marked('Cre\u0300me bru\u0302le\u0301e', 'brulee')).toBe('Cre\u0300me [bru]\u0302[le]\u0301[e]')
    expect(marked('Große Straße', 'strasse')).toBe('Große [Straße]')
    expect(marked('Große Straße', 'straße')).toBe('Große [Straße]')
    expect(marked('ﬁnd ﬁles', 'files')).toBe('ﬁnd [ﬁles]')
    expect(marked('Łódź Główna', 'glowna')).toBe('Łódź [Główna]')
    expect(marked('ＡＢＣ', 'abc')).toBe('[ＡＢＣ]')
  })

  it('finds parts of Chinese, Japanese and Korean words', () => {
    expect(marked('システム設定', '設定')).toBe('システム[設定]')
    expect(marked('東京駅', '京')).toBe('東[京]駅')
    expect(marked('환경 설정', '설정')).toBe('환경 [설정]')
    // 한 and 하 start with the same letter, but are different characters.
    expect(marked('하나', '한')).toBeUndefined()
    // ガ is not カ.
    expect(marked('ガス', 'カス')).toBeUndefined()
    expect(marked('👩‍🚀 Launch', 'launch')).toBe('👩‍🚀 [Launch]')
    // Both halves of a character outside the basic plane.
    expect(marked('Launch 🚀', '🚀')).toBe('Launch [🚀]')
  })

  it('adds boosts', () => {
    const items: Item[] = [{ title: 'Sales' }, { title: 'Search' }, { title: 'Share', boost: 1 }]
    expect(found(items, 's')[0]).toBe('Share')
    expect(search(items, 's', 3, new Float32Array([0, 1, 0]))[0]!.i).toBe(1)
    // Boosts of one search don't stay.
    const e = engine()
    e.load(items)
    const before = e.search('s', 3)
    e.search('s', 3, new Float32Array([0, 1, 0]))
    expect(e.search('s', 3)).toEqual(before)
  })

  it('returns everything for an empty query', () => {
    const items: Item[] = [{ title: 'a' }, { title: 'b' }, { title: 'c' }]
    expect(search(items, ' ').map((hit) => hit.i)).toEqual([0, 1, 2])
    expect(search(items, '', 2).map((hit) => hit.i)).toEqual([0, 1])
  })

  it('keeps the order of equal items, whatever the limit', () => {
    const items = titles(500)
    const all = found(items, 'gamma', 1000)
    expect(all.length).toBe(125)
    expect(found(items, 'gamma', 7)).toEqual(all.slice(0, 7))
    expect(all[0]).toBe('Project 2 Gamma')
    expect(search(items, 'gamma', 0)).toEqual([])
    expect(search([], 'gamma')).toEqual([])
  })

  it('drops weak matches once something fits well', () => {
    expect(found([{ title: 'Settings' }, { title: 'Sales Department List' }], 'set')).toEqual(['Settings'])
  })

  it('takes keywords that are not a list', () => {
    expect(found([{ title: 'Settings', keywords: 'profile' as any }, { title: 'Home', keywords: [null, 5] as any }, { title: 7 as any }], 'set')).toEqual(['Settings'])
  })

  it('takes any text', () => {
    const odd = ['', ' ', '*.?+^${}()|[]\\', '\ud800', '\u0000', '<img src=x onerror=alert(1)>', 'a'.repeat(5000)]
    const items = odd.map((title): Item => ({ title, subtitle: title, keywords: [title], section: title, detail: title }))
    const e = engine()
    e.load(items)
    for (const query of [...odd, 'a a a a a a a a a a a a a a a a a a a a a a a a a a a a a a a a a a a']) {
      for (const hit of e.search(query, 10)) for (const at of hit.at) expect(at).toBeLessThan(items[hit.i]!.title.length)
    }
    expect(e.search('aaa', 10).length).toBeGreaterThan(0)
  })

  it('can load again, larger and smaller', () => {
    const e = engine()
    for (const count of [10, 20_000, 3, 0, 500]) {
      const items = titles(count)
      e.load(items)
      expect(e.search('project', 1e9).length).toBe(count)
      if (count) expect(items[e.search(`id-${count - 1}`, 1)[0]!.i]!.title).toBe(items[count - 1]!.title)
    }
  })
})

describe('switching', () => {
  it('finds titles that contain the query until WebAssembly is ready', async () => {
    vi.resetModules()
    const { engine, ready } = await import('../src/engine')
    const instance = vi.spyOn(WebAssembly, 'Instance')
    const e = engine()
    e.load([{ title: 'Home' }, { title: 'Settings' }])
    expect(e.search('set', 5).map((hit) => hit.i)).toEqual([1])
    expect(instance).not.toHaveBeenCalled()
    await ready
    expect(e.search('set', 5)[0]!.at).toEqual([0, 1, 2])
    expect(instance).toHaveBeenCalledOnce()
    instance.mockRestore()
  })

  it('switches to JavaScript for good when WebAssembly traps', async () => {
    const { engine } = await load(true)
    const memory = new WebAssembly.Memory({ initial: 1 })
    const search = vi.fn(() => {
      throw new WebAssembly.RuntimeError('unreachable')
    })
    const instance = vi.spyOn(WebAssembly, 'Instance').mockImplementation(function () {
      return { exports: { memory, search } } as any
    })
    const e = engine()
    e.load([{ title: 'Settings' }])
    expect(e.search('set', 5)).toHaveLength(1)
    await vi.waitFor(() => expect(e.search('tin', 5)[0]!.at).toEqual([3, 4, 5]))
    expect(search).toHaveBeenCalledOnce()
    instance.mockRestore()
  })

  it('gives the same items either way', async () => {
    const [wasm, js] = [await load(true), await load(false)].map((module) => {
      const e = module.engine()
      e.load(titles(200))
      return e
    })
    for (const query of ['gam', 'project', 'team', 'beta'])
      expect(wasm!.search(query, 500).map((hit) => hit.i).sort()).toEqual(js!.search(query, 500).map((hit) => hit.i).sort())
  })
})
