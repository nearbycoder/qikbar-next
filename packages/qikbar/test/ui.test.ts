// @vitest-environment happy-dom
/** The interface in happy-dom, which has no layout: what it shows and does. `test/browser` covers the rest in Chrome. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { qikbar } from '../src/index'
import type { UI } from '../src/internal'
import type { Config, Context, Extension, Item } from '../src/types'

let bar: UI
const events: any[] = []
/** Parts of the bar load on first use, which takes longer on a slow machine. */
const wait = async (ms = 0) => {
  await new Promise((done) => setTimeout(done, ms))
  await vi.dynamicImportSettled()
}
const all = (selector: string) => [...bar.root.querySelectorAll<HTMLElement>(selector)]
const rows = () => all('.f:not([hidden]) .r .t').map((el) => el.textContent)
const heads = () => all('.f:not([hidden]) .h').map((el) => el.textContent)
const input = () => bar.root.querySelector<HTMLInputElement>('header > input')!
const footer = () => bar.root.querySelector('footer')!.textContent

const make = async (config: Config) => {
  bar = qikbar({ index: false, on: (e) => events.push(e), ...config }) as UI
  await bar.preload()
  bar.open()
  await wait(5)
}
const type = (query: string) => {
  input().value = query
  input().dispatchEvent(new Event('input', { bubbles: true }))
}
const press = (key: string, init: KeyboardEventInit = {}) =>
  (bar.root.activeElement || input()).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }))
const run = async (query: string) => {
  type(query)
  press('Enter')
  await wait(5)
}

beforeEach(() => {
  events.length = 0
  localStorage.clear()
})
afterEach(() => bar?.destroy())

const items: Item[] = [
  { title: 'Create invoice', section: 'Billing', run: () => ({ toast: 'Done' }) },
  { title: 'Refund', section: 'Billing', run: () => false },
  { title: 'Invite', section: 'Team', keywords: ['add'], run() {} },
  { title: 'Hidden', section: 'Team', when: () => false, run() {} },
  { title: 'Quiet one', section: 'Team', quiet: true, run() {} },
]

describe('main list', () => {
  it('groups items, and leaves out hidden and quiet ones', async () => {
    await make({ items })
    expect(heads()).toEqual(['Billing', 'Team'])
    expect(rows()).toEqual(['Create invoice', 'Refund', 'Invite'])
    type('quiet')
    expect(rows()).toEqual(['Quiet one'])
    type('hidden')
    expect(rows()).toEqual([])
    expect(all('.f .z:not([hidden])')[0]!.textContent).toBe('No results')
  })

  it('ranks what was used before higher, and shows it first', async () => {
    await make({ items })
    await run('invite')
    expect(bar.isOpen).toBe(false)
    expect(events.find((e) => e.type == 'run')).toMatchObject({ title: 'Invite', via: 'enter' })
    bar.open()
    expect(heads()).toEqual(['Recent', 'Billing'])
    expect(rows()[0]).toBe('Invite')
  })

  it('remembers nothing with recents and pins off', async () => {
    await make({ items, recents: false, pins: false })
    await run('invite')
    bar.open()
    expect(heads()).toEqual(['Billing', 'Team'])
    expect(bar.actions(items[0]!).map((a) => a.title)).toEqual(['Run'])
    expect(localStorage.length).toBe(0)
  })

  it('pins and unpins', async () => {
    await make({ items })
    const act = (title: string) => bar.actions(items[1]!).find((a) => a.title == title)!.run(bar.context(), items[1]!)
    act('Pin')
    await wait()
    expect(heads()[0]).toBe('Pinned')
    expect(rows()[0]).toBe('Refund')
    act('Unpin')
    await wait()
    expect(heads()[0]).toBe('Billing')
  })

  it('works without storage', async () => {
    await make({ items, storage: null })
    await run('invite')
    bar.open()
    expect(heads()[0]).toBe('Recent')
    expect(localStorage.length).toBe(0)
  })

  it('survives broken storage and items', async () => {
    const storage = { getItem() { throw new Error('no') }, setItem() { throw new Error('no') } } as any
    await make({ items: [...items, { title: 'Bad', when() { throw new Error('no') } }], storage })
    await run('invite')
    bar.open()
    expect(rows()).toHaveLength(3)
  })

  it('adds and removes items while open', async () => {
    await make({ items })
    const remove = bar.add({ title: 'Later', section: 'Team', run() {} })
    await wait()
    expect(rows()).toContain('Later')
    remove()
    await wait()
    expect(rows()).not.toContain('Later')
    bar.set({ items: [{ title: 'Only' }] })
    await wait()
    expect(rows()).toEqual(['Only'])
  })

  it('merges sources by query, and drops answers to old ones', async () => {
    const search = vi.fn(async (q: string) => {
      await wait(q == 'ab' ? 40 : 5)
      return [{ title: `for ${q}` }]
    })
    await make({ items, sources: [{ title: 'Remote', min: 2, wait: 0, search }] })
    type('a')
    type('ab')
    type('abc')
    await wait(60)
    expect(search.mock.calls.map(([q]) => q)).toEqual(['ab', 'abc'])
    expect(rows()).toEqual(['for abc'])
    expect(heads()).toEqual(['Remote'])
  })

  it('ranks items named like parts of an object', async () => {
    await make({ items: [{ id: 'constructor', title: 'Constructor', run() {} }, { id: '__proto__', title: 'Prototype', run() {} }, ...items] })
    await run('refund')
    await run('prototype')
    bar.open()
    await run('constr')
    bar.open()
    expect(rows().slice(0, 3)).toEqual(['Constructor', 'Prototype', 'Refund'])
  })

  it('shows odd items, and leaves the rest alone', async () => {
    const odd = [null, { title: 5, subtitle: 6, hint: 7, shortcut: 8, keywords: 'x' }, { title: null }, { title: 'Zoom', shortcut: 'mod++' }] as any[]
    await make({ items: [...odd, ...items], sources: [{ wait: 0, search: () => [null, { title: 'Found' }] as any }] })
    expect(rows()).toEqual(['5', 'null', 'Zoom', 'Create invoice', 'Refund', 'Invite'])
    type('zoom')
    await wait(5)
    expect(rows()).toEqual(['Zoom', 'Found'])
  })

  it('takes saved data that was edited by hand', async () => {
    for (const [key, value] of Object.entries({ pins: 5, used: { ':Go': 3 }, aliases: [1], ext: 7 })) localStorage.setItem('qik:' + key, JSON.stringify(value))
    await make({ store: true, items: [{ title: 'Go', run() {} }] })
    type('go')
    expect(rows()).toEqual(['Go'])
  })

  it('searches a list again when a view on top of it changes the query', async () => {
    await make({ items })
    const { ctx } = bar.frame
    bar.push({ list: [{ title: 'A' }] })
    await wait(5)
    ctx.setQuery('invite')
    expect(rows()).toEqual(['A'])
    bar.pop()
    expect(rows()).toEqual(['Invite'])
    expect(input().value).toBe('invite')
  })

  it('leaves Enter to an input method', async () => {
    await make({ items })
    press('Enter', { isComposing: true })
    // Safari ends the composition first, and marks the key with this code only.
    press('Enter', { keyCode: 229 } as KeyboardEventInit)
    await wait(5)
    expect(events.filter((e) => e.type == 'run')).toEqual([])
    expect(bar.isOpen).toBe(true)
  })

  it('answers sums', async () => {
    await make({ items })
    type('6*7')
    await vi.waitFor(() => expect(rows()).toEqual(['42']))
  })
})

describe('running', () => {
  const act = async (item: Partial<Item>) => {
    await make({ items: [{ title: 'Go', ...item }] })
    press('Enter')
    await wait(10)
  }

  it.each<[string, Item['run'], (ctx?: any) => void]>([
    ['nothing closes', () => {}, () => expect(bar.isOpen).toBe(false)],
    ['false stays', () => false, () => expect(bar.isOpen).toBe(true)],
    ['a toast closes', () => ({ toast: 'Saved' }), () => { expect(bar.isOpen).toBe(false); expect(all('.o')[0]!.textContent).toBe('Saved') }],
    ['a view opens', () => ({ title: 'More', list: [{ title: 'A' }, { title: 'B' }] }), () => { expect(rows()).toEqual(['A', 'B']); expect(all('header .c')[0]!.textContent).toBe('More') }],
    ['ctx.push stays open', (ctx: Context) => ctx.push({ list: [{ title: 'C' }] }), () => expect(rows()).toEqual(['C'])],
    ['an error shows and stays', () => { throw new Error('Broke') }, () => { expect(footer()).toContain('Broke'); expect(events).toContainEqual({ type: 'error', message: 'Broke' }) }],
  ])('%s', async (_, run, check) => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await act({ run })
    check()
    vi.restoreAllMocks()
  })

  it('asks for arguments', async () => {
    const run = vi.fn()
    await act({ args: [{ name: 'id' }], run })
    expect(run).not.toHaveBeenCalled()
    const field = all('header form input')[0] as HTMLInputElement
    field.value = '7'
    field.form!.dispatchEvent(new Event('submit', { cancelable: true }))
    await wait(5)
    expect(run.mock.calls[0]![0].args).toEqual({ id: '7' })
  })

  it('hands links to the router', async () => {
    const navigate = vi.fn()
    await make({ navigate, items: [{ title: 'Page', href: '/page?a#b' }, { title: 'Bad', href: ' java\nscript:alert(1)' }] })
    press('Enter')
    await wait(5)
    expect(navigate).toHaveBeenCalledWith('/page?a#b')
    vi.spyOn(console, 'error').mockImplementation(() => {})
    bar.open()
    await run('bad')
    expect(navigate).toHaveBeenCalledTimes(1)
    expect(events.at(-1).type).toBe('error')
    vi.restoreAllMocks()
  })

  it('opens what a command returns, unless the user has closed the bar', async () => {
    const run = async () => {
      await wait(20)
      return { list: [{ title: 'A' }] }
    }
    await make({ items: [{ title: 'Go', run }] })
    press('Enter')
    await wait(5)
    press('Escape')
    await wait(30)
    expect(bar.isOpen).toBe(false)
    // By its shortcut it runs while the bar is closed.
    await bar.run(bar.items()[0]!, 'shortcut')
    await wait(5)
    expect(rows()).toEqual(['A'])
  })

  it('may open the bar again from onClose', async () => {
    let closed = 0
    await act({ run: () => ({ title: 'More', list: [{ title: 'A' }], onClose: () => { closed++; bar.open({ query: 'go' }) } }) })
    bar.close()
    expect(closed).toBe(1)
    expect(bar.isOpen).toBe(true)
    expect(rows()).toEqual(['Go'])
  })

  it('goes back one step at a time', async () => {
    await act({ run: () => ({ title: 'More', list: [{ title: 'A' }] }) })
    press('Escape')
    expect(rows()).toEqual(['Go'])
    press('Escape')
    expect(bar.isOpen).toBe(false)
  })
})

describe('extensions', () => {
  const ext = (extra: Partial<Extension> = {}): Extension => ({ id: 'x', title: 'Ex', about: 'Test', items: [{ title: 'Ping', run: (ctx) => { log.push(ctx.prefs) } }], ...extra })
  const log: any[] = []
  beforeEach(() => { log.length = 0 })

  it('adds, replaces and removes', async () => {
    const stop = vi.fn()
    await make({ use: [ext({ setup: () => stop })] })
    expect(rows()).toEqual(['Ping'])
    expect(heads()).toEqual(['Ex'])
    bar.set({ use: [ext({ items: [{ title: 'Pong' }] })] })
    await wait(5)
    expect(rows()).toEqual(['Pong'])
    expect(stop).toHaveBeenCalledTimes(1)
    bar.set({ use: [] })
    await wait(5)
    expect(rows()).toEqual([])
  })

  it('goes on without a broken one', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    localStorage.setItem('qik:ext', JSON.stringify([{ id: 'a', title: 'A', v: '1', sources: [{ match: ['(', ''] }] }, { id: 'b', title: 'B', v: '1', items: [{ title: 'Saved' }] }]))
    bar = qikbar({ store: true, index: false, on: (e) => events.push(e), use: [ext({ items: 'oops' as any }), ext({ id: 'y', sources: {} as any }), ext({ id: 'z' })] }) as UI
    await bar.preload()
    await wait(20)
    // A visitor who asked for nothing isn't told.
    expect(events.filter((e) => e.type == 'error')).toHaveLength(2)
    expect(all('.o')).toHaveLength(0)
    bar.open()
    expect(rows()).toEqual(['Ping', 'Saved', 'Extensions'])
    type('ping')
    expect(rows()).toEqual(['Ping'])
    vi.restoreAllMocks()
  })

  it('asks for required settings, keeps them, and continues', async () => {
    await make({ use: [ext({ prefs: [{ name: 'key', label: 'Key' }, { name: 'size', label: 'Size', value: 'm' }], tools: [{ name: 'a', about: 'A', run() {} }] })] })
    press('Enter')
    await vi.waitFor(() => expect(all('.f form')).toHaveLength(1))
    const field = all('.f form [name=key]')[0] as HTMLInputElement
    field.value = 'k'
    field.dispatchEvent(new Event('input', { bubbles: true }))
    field.form!.requestSubmit()
    await vi.waitFor(() => expect(log).toEqual([{ key: 'k', size: 'm' }]))
    expect(bar.tools()[0]!.owner.prefs).toEqual({ key: 'k', size: 'm' })
  })

  it('loads the code of a manifest at first use', async () => {
    // `/m.js?v=1` ends up in a comment.
    const registry = `data:text/javascript,globalThis.loaded=(globalThis.loaded||0)+1;export default{id:'m',title:'M',prefs:[{name:'a',optional:true}],items:[{title:'Real',run:()=>({toast:'ran'})}],sources:[{match:/^ask/,search:(q)=>[{title:'Answer '+q}]}]};//x`
    await make({ registry })
    const remove = bar.addManifest({ id: 'm', title: 'M', v: '1', prefs: [{ name: 'a', optional: true }], items: [{ title: 'Real' }], sources: [{ match: ['^ask', ''] }] } as any)
    await wait(5)
    expect(rows()).toEqual(['Real'])
    // Enter runs it. Its settings come after.
    expect(footer()).toContain('Run')
    expect(bar.actions(bar.items()[0]!).map((a) => a.title)).toEqual(['Run', 'Settings', 'Pin', 'Alias'])
    expect((globalThis as any).loaded).toBeUndefined()
    // The first answer comes from code that was not there when the question was asked.
    type('ask 1')
    await vi.waitFor(() => expect(rows()).toEqual(['Answer ask 1']))
    type('')
    press('Enter')
    await vi.waitFor(() => expect(bar.isOpen).toBe(false))
    expect((globalThis as any).loaded).toBe(1)
    expect(all('.o')[0]!.textContent).toBe('ran')
    remove()
    await wait()
    expect(bar.items()).toEqual([])
  })

  it('runs the command that was chosen after an update moved it', async () => {
    const registry = `data:text/javascript,export default{id:'n',title:'N',items:[{title:'New',run:()=>({toast:'new'})},{title:'Old',run:()=>({toast:'old'})}]};//x`
    await make({ registry })
    bar.addManifest({ id: 'n', title: 'N', v: '1', items: [{ title: 'Old' }, { title: 'Gone' }] } as any)
    await wait(5)
    await run('old')
    await vi.waitFor(() => expect(all('.o')[0]!.textContent).toBe('old'))
    bar.addManifest({ id: 'n', title: 'N', v: '1', items: [{ title: 'Old' }, { title: 'Gone' }] } as any)
    bar.open()
    await wait(5)
    await run('gone')
    await vi.waitFor(() => expect(events.at(-1)).toMatchObject({ type: 'error' }))
  })
})

describe('safety and access', () => {
  it('never turns text into markup', async () => {
    const evil = '<img src=x onerror=alert(1)>'
    await make({ items: [{ title: evil, subtitle: evil, hint: evil, section: evil, icon: evil, run: () => ({ toast: evil }) }] })
    expect(all('img')).toHaveLength(0)
    expect(rows()).toEqual([evil])
    press('Enter')
    await wait(5)
    expect(all('img')).toHaveLength(0)
  })

  it('describes the list to screen readers', async () => {
    await make({ items })
    expect(input().getAttribute('role')).toBe('combobox')
    const list = bar.root.getElementById(input().getAttribute('aria-controls')!)!
    expect(list.getAttribute('role')).toBe('listbox')
    const active = bar.root.getElementById(input().getAttribute('aria-activedescendant')!)!
    expect(active.querySelector('.t')!.textContent).toBe('Create invoice')
    press('ArrowDown')
    expect(input().getAttribute('aria-activedescendant')).not.toBe(active.id)
  })

  it('comes back when the page swaps its body', async () => {
    await make({ items, launcher: true })
    await wait(5)
    const body = document.createElement('body')
    document.documentElement.replaceChild(body, document.body)
    await wait(5)
    expect(bar.isOpen).toBe(false)
    expect(document.documentElement.style.overflow).toBe('')
    expect(body.querySelector('qik-ui')).toBe(bar.root.host)
    expect(all('.n')).toHaveLength(1)
    body.innerHTML = ''
    await wait(5)
    expect(body.querySelector('qik-ui')).toBe(bar.root.host)
    bar.destroy()
    await wait(5)
    expect(body.querySelector('qik-ui')).toBeNull()
  })

  it('leaves nothing behind', async () => {
    await make({ items, launcher: true })
    bar.destroy()
    expect(document.querySelector('qik-ui')).toBeNull()
    bar.open()
    expect(bar.isOpen).toBe(false)
  })
})

describe('details that went wrong once', () => {
  it('takes only views, text and toasts as the answer of a command', async () => {
    for (const value of [5, true, new Date(), { status: 200 }, { platform: 'x' }, []]) {
      await make({ items: [{ title: 'Go', run: () => value as any }] })
      await run('go')
      expect(bar.isOpen).toBe(false)
      expect(all('.o')).toEqual([])
      expect(events.filter((e) => e.type == 'error')).toEqual([])
      bar.destroy()
    }
  })

  it('goes back with Backspace, but not while it deletes a word', async () => {
    await make({ items })
    bar.push({ title: 'Deep', list: [{ title: 'One' }] })
    await vi.waitFor(() => expect(rows()).toEqual(['One']))
    press('Backspace', { ctrlKey: true })
    expect(rows()).toEqual(['One'])
    press('Backspace')
    expect(rows()).toContain('Refund')
  })

  it('jumps to the last and first row with the modifier', async () => {
    await make({ items })
    const at = () => bar.root.querySelector(`#${input().getAttribute('aria-activedescendant')} .t`)!.textContent
    press('ArrowDown', { ctrlKey: true })
    expect(at()).toBe('Invite')
    press('ArrowUp', { ctrlKey: true })
    expect(at()).toBe('Create invoice')
    press('n', { ctrlKey: true })
    expect(at()).toBe('Refund')
  })

  it('says what a list says when it is drawn again', async () => {
    await make({ items })
    bar.push({ title: 'Deep', list: [], empty: 'Nothing yet' })
    const note = () => all('.f:not([hidden]) .z:not([hidden])')[0]?.textContent
    await vi.waitFor(() => expect(note()).toBe('Nothing yet'))
    bar.frame.ctx.render({ title: 'Deep', list: [], empty: 'All gone' })
    expect(note()).toBe('All gone')
  })

  it('shows what went wrong instead of old rows', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await make({ items })
    let ask = 0
    bar.push({ wait: 0, list: async function* () { if (ask++) throw new Error('Too many requests'); yield [{ title: 'Old' }] } as any })
    await vi.waitFor(() => expect(rows()).toEqual(['Old']))
    type('x')
    await vi.waitFor(() => expect(all('.f:not([hidden]) .z:not([hidden])')[0]?.textContent).toBe('Too many requests'))
    expect(rows()).toEqual([])
    vi.restoreAllMocks()
  })

  it('tells the site what was searched in its own lists, not in an extension', async () => {
    await make({ items })
    bar.add({ id: 'x', title: 'X', about: 'X.', items: [{ title: 'Secret', run: () => ({ list: [{ title: 'Mine' }] }) }] })
    await wait(5)
    type('refund')
    await wait(850)
    await run('secret')
    type('password')
    await wait(950)
    expect(events.filter((e) => e.type == 'search').map((e) => e.query)).toEqual(['refund'])
    expect(all('[role=status]')[0]!.textContent).toMatch(/^Results: \d$/)
  })

  it('lists a page of the site once', async () => {
    document.body.innerHTML = '<nav><a href="/docs">Docs</a><a href="/team">Team page</a></nav><button data-qikbar="Press me" data-qikbar-shortcut="g p">x</button>'
    let pressed = 0
    document.querySelector('button')!.onclick = () => { pressed++ }
    bar = qikbar({ index: true, items: [{ title: 'Documentation', href: '/docs' }] }) as UI
    await bar.preload()
    // The shortcut of a button works before the bar was open.
    await vi.waitFor(() => expect(bar.items().map((i) => i.title)).toEqual(['Documentation', 'Team page', 'Press me']))
    for (const key of ['g', 'p']) document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, composed: true }))
    await vi.waitFor(() => expect(pressed).toBe(1))
    document.body.innerHTML = ''
  })

  it('asks the question of a tool whose code is not here yet', async () => {
    const registry = `data:text/javascript,export default{id:'t',title:'T',tools:[{name:'a',about:'A.',confirm:(i)=>'Delete '+i.n+'?',run:(i)=>'gone '+i.n},{name:'b',about:'B.',confirm:true,run(){}}]};//x`
    await make({ registry })
    bar.addManifest({ id: 't', title: 'T', v: '1', tools: [{ name: 'a', about: 'A.', confirm: true }, { name: 'b', about: 'B.', confirm: true }] } as any)
    await vi.waitFor(() => expect(bar.tools()).toHaveLength(2))
    const [a, b] = bar.tools().map((t) => t.tool)
    expect(await (a!.confirm as any)({ n: 5 })).toBe('Delete 5?')
    expect(await a!.run({ n: 5 }, {} as any)).toBe('gone 5')
    expect(await (b!.confirm as any)({})).toMatch(/B\.$/)
  })
})
