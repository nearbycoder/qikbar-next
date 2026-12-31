// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { BarEvent, Item, Tool } from '../src/types'
import { webmcp } from '../src/webmcp'
import { fakeUI } from './fake-ui'

const items: Item[] = [{ title: 'Billing', href: '/billing' }, { title: 'Delete all', run: () => 'gone' }]

function setup(tools: Tool[] = []) {
  const f = fakeUI()
  const listeners = new Set<(e: BarEvent) => void>()
  const run = vi.fn(async (item: Item) => (item.run as any)?.())
  Object.assign(f.ui, {
    items: () => items, find: async (q: string) => items.filter((i) => i.title.includes(q)), run,
    actions: (i: Item) => [{ title: 'Run', danger: i.title.startsWith('Delete'), run() {} }],
    tools: () => tools.map((tool) => ({ tool, owner: f.frame.owner })), isOpen: false,
    on: (fn: any) => (listeners.add(fn), () => listeners.delete(fn)),
  })
  return { ...f, run, tools, listeners, fire: (e: BarEvent) => listeners.forEach((l) => l(e)) }
}

/** A registry that rejects duplicates and drops a tool when its signal aborts, as browsers do. */
function registry() {
  const live = new Map<string, any>()
  const add = (name: string, tool: any, signal: AbortSignal) => {
    if (live.has(name)) throw new DOMException('Duplicate', 'InvalidStateError')
    live.set(name, tool)
    signal.addEventListener('abort', () => live.delete(name))
  }
  return {
    live,
    chrome: { registerTool: async (tool: any, { signal }: any) => add(tool.name, tool, signal) },
    spec: { registerTool: async (tool: any) => add(tool.name, tool, tool.signal) },
  }
}

afterEach(() => {
  delete (document as any).modelContext
  delete (window as any).toolManager
})

const textIn = (r: any) => (typeof r === 'string' ? r : r.content[0].text)

describe('webmcp', () => {
  it('does nothing where the browser has no support', () => {
    expect(() => webmcp(setup().ui)()).not.toThrow()
  })

  it('knows what is dangerous before the bar was ever opened', async () => {
    const r = registry()
    ;(window as any).toolManager = r.spec
    const s = setup()
    // The interface can tell only once its code for actions is loaded.
    const { actions } = s.ui
    s.ui.actions = () => []
    s.ui.settle.mockImplementation(async () => { s.ui.actions = actions })
    s.ui.confirm.mockResolvedValue(false)
    webmcp(s.ui)
    await vi.waitFor(() => expect(r.live.has('qikbar_run')).toBe(true))
    await r.live.get('qikbar_find').execute({ query: '' })
    expect(await r.live.get('qikbar_run').execute({ id: 1 })).toBe('Error: The user said no.')
    expect(s.run).not.toHaveBeenCalled()
  })

  it.each(['chrome', 'spec'] as const)('registers find, run and tools (%s), and takes them back', async (kind) => {
    const r = registry()
    if (kind === 'chrome') (document as any).modelContext = r.chrome
    else (window as any).toolManager = r.spec
    const s = setup([{ name: 'pay', about: 'Pay', confirm: true, run: () => 'paid' }])
    const off = webmcp(s.ui)
    await vi.waitFor(() => expect([...r.live.keys()]).toEqual(['qikbar_find', 'qikbar_run', 'qikbar_pay']))
    const find = r.live.get('qikbar_find')
    if (kind === 'chrome') {
      expect(find).toMatchObject({ description: expect.any(String), inputSchema: { type: 'object' }, annotations: { readOnlyHint: true, untrustedContentHint: true } })
      expect(r.live.get('qikbar_pay').annotations).toMatchObject({ readOnlyHint: false, consequentialHint: true })
    } else {
      expect(find.naturalLanguageProperties).toMatchObject({ description: expect.any(String), inputSchema: { type: 'object' } })
      expect(r.live.get('qikbar_pay').naturalLanguageProperties.annotations.effectHint).toBe('consequential')
    }
    expect(textIn(await find.execute({ query: 'Bill' }))).toContain('0 Billing')
    s.ui.confirm.mockResolvedValue(false)
    await find.execute({ query: 'Delete' })
    expect(textIn(await r.live.get('qikbar_run').execute({ id: 1 }))).toBe('Error: The user said no.')
    expect(textIn(await r.live.get('qikbar_run').execute({ id: 99 }))).toContain('No item has this id')
    expect(s.run).not.toHaveBeenCalled()
    await r.live.get('qikbar_run').execute({ id: 0 })
    expect(s.run).toHaveBeenCalledWith(items[0], 'agent', {})

    s.tools.push({ name: 'more', about: 'More', run: () => 1 })
    s.fire({ type: 'install', id: 'x' } as BarEvent)
    await vi.waitFor(() => expect(r.live.has('qikbar_more')).toBe(true))
    expect(r.live.size).toBe(4)
    off()
    expect(r.live.size).toBe(0)
    expect(s.listeners.size).toBe(0)
  })
})
