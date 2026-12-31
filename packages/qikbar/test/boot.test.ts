// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { boot, type MountUI } from '../src/boot'
import { hit } from '../src/hotkeys'
import type { Bar, Config } from '../src/types'

let bar: Bar
const calls: any[] = []
/** An interface that writes down what it is asked. */
const mount: MountUI = (bar) => {
  const methods = ['open', 'toggle', 'push', 'ask', 'close', 'run', 'link', 'set'].map((name) => [name, (...args: any[]) => { calls.push([name, ...args]) }])
  const root = document.createElement('div')
  const input = document.createElement('input')
  root.append(input)
  input.onkeydown = (e) => { calls.push(['key', e.key]) }
  Object.assign(bar, Object.fromEntries(methods), {
    // As much of an open bar as replaying keys needs.
    root: { activeElement: input },
    frame: { query: '', ctx: { setQuery(query: string) { (bar as any).frame.query = query } } },
    add: (what: any) => (calls.push(['add', what]), () => calls.push(['remove', what])),
    on: () => () => {},
    confirm: async () => true,
    toast: (t: any) => (calls.push(['toast', t]), { update: (t: any) => calls.push(['update', t]), hide: () => calls.push(['hide']) }),
  })
}
const start = (config: Config = {}) => {
  const load = vi.fn(async () => ({ mount }))
  bar = boot(config, load)
  return load
}
const key = (key: string, init: KeyboardEventInit = {}, target: EventTarget = document.body) => {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, composed: true, ...init })
  target.dispatchEvent(e)
  return e
}

afterEach(() => {
  bar?.destroy()
  calls.length = 0
  document.body.innerHTML = ''
  history.replaceState(null, '', '/')
})

describe('boot', () => {
  it('queues calls until the interface arrives, in order', async () => {
    start()
    bar.open({ query: 'a' })
    const handle = bar.toast('Hi')
    handle.update({ title: 'Bye' })
    const undo = bar.add({ title: 'One' })
    bar.add({ title: 'Two' })
    undo()
    expect(calls).toEqual([])
    await bar.preload()
    expect(calls).toEqual([['open', { query: 'a' }], ['toast', 'Hi'], ['update', { title: 'Bye' }], ['add', { title: 'Two' }]])
    expect(await bar.confirm('Sure?')).toBe(true)
  })

  it('opens with the hotkey, and only once per press', async () => {
    const load = start()
    expect(key('k', { ctrlKey: true }).defaultPrevented).toBe(true)
    // Held down, or pressed again because nothing happened yet: still one press.
    key('k', { ctrlKey: true, repeat: true })
    key('k', { ctrlKey: true })
    await bar.preload()
    expect(new Set(calls.map(([name]) => name))).toEqual(new Set(['open']))
    expect(load).toHaveBeenCalledTimes(1)
    calls.length = 0
    key('k', { ctrlKey: true })
    expect(key('k', { ctrlKey: true, repeat: true }).defaultPrevented).toBe(true)
    expect(calls).toEqual([['toggle']])
    expect(key('k').defaultPrevented).toBe(false)
  })

  it('keeps what is typed until the interface arrives', async () => {
    start()
    expect(key('a').defaultPrevented).toBe(false)
    key('k', { ctrlKey: true })
    for (const k of ['p', 'r', 'x', 'Backspace', 'i']) expect(key(k).defaultPrevented).toBe(true)
    // These are the browser's.
    expect(key('F5').defaultPrevented).toBe(false)
    expect(key('r', { ctrlKey: true }).defaultPrevented).toBe(false)
    key('Enter')
    key('z')
    await bar.preload()
    expect((bar as any).frame.query).toBe('pri')
    expect(calls).toEqual([['open'], ['key', 'Enter']])
    expect(key('a').defaultPrevented).toBe(false)
  })

  it('stops keeping keys when the load fails or the user goes elsewhere', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    bar = boot({}, async () => { throw new Error('offline') })
    bar.open()
    expect(key('a').defaultPrevented).toBe(true)
    await new Promise((done) => setTimeout(done))
    expect(key('a').defaultPrevented).toBe(false)
    bar.destroy()
    vi.restoreAllMocks()
    start()
    document.body.innerHTML = '<input>'
    bar.open()
    document.querySelector('input')!.focus()
    expect(key('a').defaultPrevented).toBe(false)
  })

  it('works beside another bar', async () => {
    const item = { title: 'Go', shortcut: 'g s' }
    const other = boot({ items: [{ title: 'Other', shortcut: 'a b' }] }, async () => ({ mount }))
    start({ items: [{ title: 'Odd', shortcut: 5 as any }, item] })
    key('g')
    key('s')
    await bar.preload()
    other.destroy()
    expect(calls).toEqual([['run', item, 'shortcut']])
  })

  it('takes other hotkeys, or none', async () => {
    start({ hotkey: ['mod+j', '/'] })
    expect(key('k', { ctrlKey: true }).defaultPrevented).toBe(false)
    expect(key('j', { ctrlKey: true }).defaultPrevented).toBe(true)
    expect(key('/').defaultPrevented).toBe(true)
    bar.destroy()
    start({ hotkey: false })
    expect(key('k', { ctrlKey: true }).defaultPrevented).toBe(false)
  })

  it('runs item shortcuts, but not while typing', async () => {
    const item = { title: 'Go', shortcut: 'g s' }
    start({ items: [item] })
    document.body.innerHTML = '<input>'
    const input = document.querySelector('input')!
    key('g', {}, input)
    expect(key('s', {}, input).defaultPrevented).toBe(false)
    key('g')
    expect(key('s').defaultPrevented).toBe(true)
    await bar.preload()
    expect(calls).toEqual([['run', item, 'shortcut']])
  })

  it('opens from an element, with its query', async () => {
    start()
    document.body.innerHTML = '<button data-qikbar-open="invoices"><b>Find</b></button>'
    document.querySelector('b')!.click()
    await bar.preload()
    expect(calls).toEqual([['open', { query: 'invoices' }]])
  })

  it('follows install links only when there is a store, once', async () => {
    history.replaceState(null, '', '/a?b#qik+uuid,colors')
    start()
    await bar.preload()
    expect(calls).toEqual([])
    bar.destroy()
    start({ store: true })
    await bar.preload()
    expect(calls).toEqual([['link', ['uuid', 'colors']]])
    expect(location.href).toMatch(/\/a\?b$/)
  })

  it('tries again after a failed load', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ mount })
    bar = boot({}, load)
    await expect(bar.preload()).rejects.toThrow('offline')
    await bar.preload()
    expect(load).toHaveBeenCalledTimes(2)
  })

  it('stops after destroy', () => {
    const load = start()
    bar.destroy()
    expect(key('k', { ctrlKey: true }).defaultPrevented).toBe(false)
    expect(load).not.toHaveBeenCalled()
  })
})

describe('shortcuts', () => {
  const event = (key: string, code = '', init = {}) => new KeyboardEvent('keydown', { key, code, ...init })
  it.each<[string, KeyboardEvent, boolean]>([
    ['shift+?', event('?', 'Slash', { shiftKey: true }), true],
    ['?', event('?', 'Slash', { shiftKey: true }), true],
    ['mod+shift+p', event('P', 'KeyP', { ctrlKey: true, shiftKey: true }), true],
    ['mod+p', event('P', 'KeyP', { ctrlKey: true, shiftKey: true }), false],
    ['alt+t', event('†', 'KeyT', { altKey: true }), true],
    // Cyrillic keyboard: the physical key. Dvorak: the letter, not the key.
    ['mod+k', event('л', 'KeyK', { ctrlKey: true }), true],
    ['mod+k', event('t', 'KeyK', { ctrlKey: true }), false],
    ['esc', event('Escape'), true],
    ['up', event('ArrowUp'), true],
    ['mod++', event('+', '', { ctrlKey: true }), true],
  ])('%s', (combo, e, expected) => expect(hit(e, combo)).toBe(expected))
})
