// @vitest-environment happy-dom
import { act, createElement as h, StrictMode, useState } from 'react'
import { createRoot as reactRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { createRoot as solidRoot, createSignal } from 'solid-js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, defineComponent, h as v, nextTick, reactive, ref } from 'vue'
import { keep, live, qikbar, same } from '../src/bind'
import * as React from '../src/react'
import * as Solid from '../src/solid'
import * as Svelte from '../src/svelte'
import * as Vue from '../src/vue'
import { bars, type FakeBar } from './fake-bar'

vi.mock('../src/index', () => import('./fake-bar'))
// Under Node, `solid-js` is its server build, where nothing is reactive.
vi.mock('solid-js', () => vi.importActual('solid-js/dist/solid.js'))
;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true

const titles = (bar = bars[0]!) => bar.items().map(i => i.title)
const host = () => document.body.appendChild(document.createElement('div'))
let cleanup: (() => void) | undefined

afterEach(async () => {
  cleanup?.()
  cleanup = undefined
  expect(bars).toEqual([])
  document.body.innerHTML = ''
})

describe('same and live', () => {
  it('compares data, not references', () => {
    expect(same([{ a: 1, run() {} }], [{ a: 1, run() {} }])).toBe(true)
    expect(same([{ a: 1 }], [{ a: 2 }])).toBe(false)
    expect(same([1], [1, 2])).toBe(false)
    expect(same({ a: 1 }, { b: 1 })).toBe(false)
    expect(same({ a: 1 }, null)).toBe(false)
    expect(same(/a/i, /a/i)).toBe(true)
    expect(same(/a/i, /a/)).toBe(false)
    expect(same(document.body, document.createElement('p'))).toBe(false)
  })

  it('calls the latest function and keeps `this`', () => {
    let now: any = { n: 1, get() { return this.n } }
    const copy = live(now, () => now)
    expect(copy.get()).toBe(1)
    now = { get: () => 'new' }
    expect(copy.get()).toBe('new')
    now = {}
    expect(copy.get()).toBe(1)
  })
})

it('replaces the bar of a module that runs again', () => {
  const items = keep([{ title: 'Kept' }])
  qikbar({ items: [{ title: 'Old' }] })
  const other = qikbar({ hotkey: 'mod+p' })
  const bar = qikbar({ items: [{ title: 'New' }] })
  expect(bars.map(b => titles(b))).toEqual([[], ['New', 'Kept']])
  other.destroy()
  bar.destroy()
  items.stop()
})

describe('react', () => {
  async function render(el: any) {
    const root = reactRoot(host())
    cleanup = () => act(() => root.unmount())
    await act(async () => root.render(el))
    return (next: any) => act(async () => root.render(next))
  }

  it('mounts one bar in StrictMode and removes a component\'s items with it', async () => {
    let hide!: () => void
    const Page = () => (React.useItems([{ title: 'Archive' }]), null)
    const App = () => {
      const [show, set] = useState(true)
      hide = () => set(false)
      // The page comes first, so its items wait for the bar.
      return h('div', null, show && h(Page), h(React.Qikbar, { items: [{ title: 'Home' }] }))
    }
    await render(h(StrictMode, null, h(App)))
    expect(bars.length).toBe(1)
    expect(titles()).toEqual(['Home', 'Archive'])
    await act(async () => hide())
    expect(titles()).toEqual(['Home'])
  })

  it('sets only what changed, and callbacks see the latest state', async () => {
    const seen: any[] = []
    const App = ({ n, label = 'One' }: { n: number; label?: string }) => {
      React.useItems([{ title: label, run: () => void seen.push(n) }])
      React.useSource({ match: /x/, search: () => (seen.push(n), []) })
      return h(React.Qikbar, { items: [{ title: 'Home' }], navigate: () => void seen.push(n), placeholder: label })
    }
    const update = await render(h(App, { n: 1 }))
    const bar = bars[0]!
    for (let n = 2; n < 6; n++) await update(h(App, { n }))
    expect(bar.log).toEqual(['add', 'add'])
    bar.config.navigate('/')
    bar.added[0][0].run()
    bar.added[1].search()
    expect(seen).toEqual([5, 5, 5])
    await update(h(App, { n: 6, label: 'Two' }))
    expect(bar.log.slice(2).sort()).toEqual(['add', 'remove', 'set placeholder'])
    expect(titles()).toContain('Two')
    await update(h('p'))
    expect(bars).toEqual([])
  })

  it('unsets a removed prop', async () => {
    const update = await render(h(React.Qikbar, { hotkey: 'mod+j' }))
    await update(h(React.Qikbar))
    expect(bars[0]!.config).toEqual({ hotkey: undefined })
  })

  it('follows deps when given', async () => {
    const App = ({ title, dep }: any) => (React.useItems([{ title }], [dep]), h(React.Qikbar))
    const update = await render(h(App, { title: 'a', dep: 1 }))
    await update(h(App, { title: 'b', dep: 1 }))
    expect(titles()).toEqual(['a'])
    await update(h(App, { title: 'b', dep: 2 }))
    expect(titles()).toEqual(['b'])
  })

  it('reports the bar and whether it is open', async () => {
    let bar: any, open: any
    const App = () => {
      bar = React.useQikbar()
      open = React.useIsOpen()
      return h(React.Qikbar)
    }
    await render(h(App))
    expect(bar).toBe(bars[0])
    expect(open).toBe(false)
    await act(async () => bar.open())
    expect(open).toBe(true)
  })

  it('renders inline, and adds items to the main bar when there are two', async () => {
    const App = () => (React.useItems([{ title: 'X' }]), h('main', null, h(React.Qikbar, {}), h(React.Qikbar, { inline: true, className: 'here' })))
    await render(h(App))
    const [main, inline] = bars as [FakeBar, FakeBar]
    expect(inline.config.inline).toBe(document.querySelector('.here'))
    expect(titles(main)).toEqual(['X'])
    expect(titles(inline)).toEqual([])
  })

  it('renders on the server', () => {
    const App = () => (React.useItems([]), React.useQikbar(), React.useIsOpen(), h(React.Qikbar, { inline: true, className: 'q' }))
    expect(renderToString(h(App))).toBe('<div class="q"></div>')
  })

  it('finds a bar started outside React', async () => {
    const bar = React.qikbar({ items: [{ title: 'Home' }] })
    const App = () => (React.useItems([{ title: 'X' }]), null)
    await render(h(App))
    expect(titles()).toEqual(['Home', 'X'])
    cleanup!()
    cleanup = undefined
    bar.destroy()
  })
})

describe('vue', () => {
  const render = async (setup: () => () => any) => {
    const app = createApp(defineComponent({ setup }))
    app.mount(host())
    cleanup = () => app.unmount()
    await nextTick()
  }

  it('follows refs, reactive objects and props', async () => {
    const show = ref(true)
    const label = ref('One')
    const rows = reactive([{ title: 'A' }])
    const seen: string[] = []
    const Page = defineComponent({
      setup() {
        Vue.useItems(() => rows.map(r => ({ ...r, run: () => void seen.push(label.value) })))
        return () => null
      },
    })
    await render(() => () => [show.value && v(Page), v(Vue.Qikbar, { placeholder: label.value, store: '', items: [{ title: 'Home' }] } as any)])
    const bar = bars[0]!
    expect(bar.config).toMatchObject({ placeholder: 'One', store: true })
    expect(titles()).toEqual(['Home', 'A'])
    rows.push({ title: 'B' })
    label.value = 'Two'
    await nextTick()
    expect(titles()).toEqual(['Home', 'A', 'B'])
    expect(bar.config.placeholder).toBe('Two')
    expect(bar.log.slice(1).sort()).toEqual(['add', 'remove', 'set placeholder'])
    rows[1]!.title = 'C'
    await nextTick()
    expect(titles()).toEqual(['Home', 'A', 'C'])
    bar.added[0][0].run()
    expect(seen).toEqual(['Two'])
    show.value = false
    await nextTick()
    expect(titles()).toEqual(['Home'])
  })

  it('renders inline and reports state', async () => {
    let bar: any, open: any
    await render(() => {
      bar = Vue.useQikbar()
      open = Vue.useIsOpen()
      return () => v(Vue.Qikbar, { inline: true, class: 'here' } as any)
    })
    expect(bar.value).toBe(bars[0])
    expect(bars[0]!.config.inline).toBe(document.querySelector('.here'))
    bar.value.open()
    expect(open.value).toBe(true)
  })
})

describe('svelte', () => {
  it('has actions, stores and add()', () => {
    const seen: any[] = []
    const stops = [Svelte.bar.subscribe(b => seen.push(b)), Svelte.isOpen.subscribe(o => seen.push(o))]
    const rows = [{ title: 'Page' }]
    const page = Svelte.items(host(), rows)
    const node = host()
    const action = Svelte.qikbar(node, { items: [{ title: 'Home' }] })
    const bar = bars[0]!
    const off = Svelte.add({ search: () => [] })
    expect(titles()).toEqual(['Home', 'Page', undefined])
    off()
    // Svelte 5 state is mutated in place.
    rows.push({ title: 'More' })
    page.update(rows)
    expect(titles()).toEqual(['Home', 'Page', 'More'])
    action.update({ items: [{ title: 'Home' }], placeholder: 'Find' })
    expect(bar.log.at(-1)).toBe('set placeholder')
    bar.open()
    expect(seen.at(-1)).toBe(true)
    expect(seen).toContain(bar)
    page.destroy()
    expect(titles()).toEqual(['Home'])
    action.destroy()
    expect(seen.at(-1)).toBe(false)
    stops.forEach(s => s())
    const inline = Svelte.qikbar(node, { inline: true })
    expect(bars[0]!.config.inline).toBe(node)
    inline.destroy()
  })
})

describe('solid', () => {
  it('follows signals and cleans up with its owner', async () => {
    const [rows, setRows] = createSignal([{ title: 'A' }])
    const [label, setLabel] = createSignal('One')
    let open!: () => boolean, view: any
    cleanup = solidRoot(dispose => {
      Solid.useItems(rows)
      Solid.useItems([{ title: 'Fixed' }])
      open = Solid.useIsOpen()
      view = Solid.Qikbar({ get placeholder() { return label() }, items: [{ title: 'Home' }] })
      return dispose
    })
    const bar = bars[0]!
    expect(view()).toBeUndefined()
    expect(titles()).toEqual(['Home', 'A', 'Fixed'])
    setRows([{ title: 'A' }, { title: 'B' }])
    setLabel('Two')
    expect(titles().sort()).toEqual(['A', 'B', 'Fixed', 'Home'])
    expect(bar.config.placeholder).toBe('Two')
    bar.open()
    expect(open()).toBe(true)
  })

  it('renders inline', () => {
    let view: any
    cleanup = solidRoot(dispose => ((view = Solid.Qikbar({ inline: true })), dispose))
    expect(view()).toBeInstanceOf(HTMLDivElement)
    expect(bars[0]!.config.inline).toBe(view())
  })
})
