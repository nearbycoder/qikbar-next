import { afterEach, describe, expect, it, vi } from 'vitest'
import type { UI } from '../src/internal'
import { related } from '../src/semantic'
import type { Item } from '../src/types'

const topics: Record<string, number[]> = { money: [1, 0, 0], invoice: [0.9, 0.1, 0], theme: [0, 1, 0], colour: [0.1, 0.9, 0] }
const vector = (t: string) => Object.entries(topics).find(([k]) => t.toLowerCase().includes(k))?.[1] ?? [0, 0, 1]

function setup(items: Item[], data = new Map<string, any>(), threshold?: number) {
  const embed = Object.assign(vi.fn(async (texts: string[], _signal?: AbortSignal) => texts.map(vector)), { id: 'm' })
  const ui = {
    config: { semantic: { embed, threshold } }, items: () => items,
    saved: { get: (k: string) => data.get(k), set: (k: string, v: any) => data.set(k, JSON.parse(JSON.stringify(v))) },
  } as unknown as UI
  return { ui, embed, data }
}
const { signal } = new AbortController()
const list: Item[] = [{ title: 'Invoice list' }, { title: 'Theme' }, { title: 'Help' }]

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('related', () => {
  it('finds items by meaning and reuses saved vectors', async () => {
    const a = setup(list)
    expect(await related(a.ui, 'money', signal)).toEqual([list[0]])
    expect(await related(a.ui, 'colour', signal)).toEqual([list[1]])
    expect(a.embed.mock.calls.map((c) => c[0].length).sort()).toEqual([1, 1, 3])
    const b = setup([...list, { title: 'Colour picker' }], a.data)
    expect((await related(b.ui, 'colour', signal)).map((i) => i.title)).toEqual(['Colour picker', 'Theme'])
    expect(b.embed.mock.calls.map((c) => c[0])).toContainEqual(['Colour picker'])
    expect(Object.keys(a.data.get('vec'))).toHaveLength(4)
  })

  it('drops vectors of another model and of removed items', async () => {
    const a = setup(list)
    await related(a.ui, 'money', signal)
    const b = setup([list[0]!], a.data)
    b.embed.id = 'other'
    expect(await related(b.ui, 'money', signal)).toEqual([list[0]])
    expect(Object.keys(a.data.get('vec'))).toHaveLength(1)
  })

  it('honours the threshold and skips short queries', async () => {
    const a = setup(list, undefined, 0.999)
    expect(await related(a.ui, 'money', signal)).toEqual([])
    a.embed.mockClear()
    expect(await related(a.ui, ' m ', signal)).toEqual([])
    expect(a.embed).not.toHaveBeenCalled()
  })

  it('embeds in batches, once, however fast the user types', async () => {
    const a = setup(Array.from({ length: 200 }, (_, i) => ({ title: `Invoice ${i}` })))
    const first = new AbortController()
    const one = related(a.ui, 'mon', first.signal)
    first.abort()
    const two = related(a.ui, 'money', signal)
    expect(await one).toEqual([])
    expect(await two).toHaveLength(12)
    expect(a.embed.mock.calls.map((c) => c[0].length).sort((x, y) => x - y)).toEqual([1, 1, 8, 96, 96])
  })

  it('asks once for a text without an answer, and again when the model behind the endpoint changed', async () => {
    const a = setup(list)
    a.embed.mockImplementation(async (texts) => (texts.length > 1 ? [vector(texts[0]!)] : texts.map(vector)))
    for (const q of ['money', 'money 2', 'money 3']) await related(a.ui, q, signal)
    expect(a.embed.mock.calls.filter((c) => c[0].length > 1)).toHaveLength(1)
    expect(Object.keys(a.data.get('vec'))).toHaveLength(1)
    a.embed.mockImplementation(async (texts) => texts.map((t) => [...vector(t), 0]))
    await related(a.ui, 'money', signal)
    expect(await related(a.ui, 'money', signal)).toEqual([list[0]])
  })

  it('waits before trying again after a failure', async () => {
    vi.useFakeTimers()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const a = setup(list)
    a.embed.mockImplementation(async (texts) => { if (texts.length > 1) throw new Error('down'); return texts.map(vector) })
    expect(await related(a.ui, 'money', signal)).toEqual([])
    await related(a.ui, 'money', signal)
    expect(warn).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(31000)
    a.embed.mockImplementation(async (texts) => texts.map(vector))
    expect(await related(a.ui, 'money', signal)).toEqual([list[0]])
  })
})
