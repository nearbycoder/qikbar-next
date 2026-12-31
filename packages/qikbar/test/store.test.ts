// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { md } from '../src/md'
import { link, store } from '../src/store'
import type { Config, Item, ListView, Manifest, Toast } from '../src/types'
import { fakeUI } from './fake-ui'

const manifest = (id: string, more: Partial<Manifest> = {}): Manifest => ({ id, title: id.toUpperCase(), about: `About ${id}`, tags: ['Tools'], v: '1', size: 700, ...more })
const index = [
  manifest('uuid', { by: 'Ada', items: [{ title: 'Generate *UUID*' }] }),
  manifest('weather', { tags: ['Life'], net: ['api.open-meteo.com'], try: 'weather paris', prefs: [{ name: 'unit', label: 'Unit' }], sources: [{ title: 'Forecast' }] }),
  manifest('Bad/../Id'),
]

let respond: () => unknown
const fetched = vi.fn()
beforeEach(() => {
  respond = () => ({ v: 1, extensions: index })
  fetched.mockReset()
  vi.stubGlobal('fetch', async (url: string) => (fetched(url), { json: async () => respond() }))
})
afterEach(() => vi.unstubAllGlobals())

function open(config: Config = { store: true }) {
  const fake = fakeUI(config)
  const view = store(fake.ui) as ListView
  fake.frame.view = view
  const rows = () => (view.list as () => Promise<Item[]>)()
  const act = async (id: string, title: string) => {
    const item = (await rows()).find((r) => r.id === 'store:' + id)!
    return item.actions!.find((a) => a.title === title)!.run(fake.ctx, item)
  }
  const saved = () => (fake.ui.saved.get<Manifest[]>('ext') ?? []).map((m) => `${m.id}@${m.v}`)
  const toast = () => fake.ui.toast.mock.lastCall![0] as Toast
  return { ...fake, view, rows, act, saved, toast }
}

it('lists the registry by category and leaves out bad ids', async () => {
  const { rows } = open()
  const list = await rows()
  await rows()
  expect(fetched.mock.calls).toEqual([['https://qikbar.com/x/index.json']])
  expect(list.map((r) => [r.section, r.title])).toEqual([['Life', 'WEATHER'], ['Tools', 'UUID']])
  expect(list[0]!.actions!.map((a) => a.title)).toEqual(['Install', 'Try it'])
})

it('describes an extension, with its text kept literal', async () => {
  const { rows } = open()
  const [weather, uuid] = (await rows()).map((r) => md((r.detail as () => string)()))
  expect(weather!.innerHTML).toBe('<h2>WEATHER</h2><p>About weather</p><p>0.7 KB<br>Talks to api.open-meteo.com</p><h3>Commands</h3><ul><li>Forecast</li></ul><h3>Settings</h3><ul><li>Unit</li></ul><h3>Try it</h3><ul><li>weather paris</li></ul>')
  expect(uuid!.textContent).toContain('Generate *UUID*')
  expect(uuid!.textContent).toContain('Ada · 0.7 KB')
})

it('installs, uninstalls and undoes', async () => {
  const { ui, view, act, rows, saved, toast, ctx } = open({ registry: '/x/' })
  expect(await act('weather', 'Install')).toBe(false)
  expect(saved()).toEqual(['weather@1'])
  expect(ui.addManifest).toHaveBeenCalledWith(index[1])
  expect(ui.emit).toHaveBeenCalledWith({ type: 'install', id: 'weather' })
  expect(ctx.render).toHaveBeenCalledWith(view)
  expect(toast()).toMatchObject({ title: 'Installed' })
  const row = (await rows())[0]!
  expect(row.hint).toBe('Installed')
  expect(row.actions!.map((a) => a.title)).toEqual(['Uninstall', 'Try it', 'Settings'])

  await act('weather', 'Settings')
  expect(ui.settings).toHaveBeenCalledWith('weather')

  await act('weather', 'Uninstall')
  expect(saved()).toEqual([])
  expect(ui.addManifest.mock.results.at(-1)!.value).toHaveBeenCalled()
  await toast().undo!()
  expect(saved()).toEqual(['weather@1'])
  expect(ui.toast).toHaveBeenCalledTimes(2)
})

it('tries without installing', async () => {
  const { ui, act, saved, toast } = open()
  await act('weather', 'Try it')
  expect(ui.addManifest).toHaveBeenCalledTimes(1)
  expect(ui.pop).toHaveBeenCalledTimes(1)
  expect(ui.open).toHaveBeenCalledWith({ query: 'weather paris' })
  expect(saved()).toEqual([])
  await toast().action!.run()
  expect(saved()).toEqual(['weather@1'])
})

it('does not offer to remove what the site added', async () => {
  const { rows } = open({ use: ['weather'] })
  const row = (await rows())[0]!
  expect(row.hint).toBe('Installed')
  expect(row.actions!.map((a) => a.title)).toEqual(['Try it', 'Settings'])
})

it('updates installed extensions when the store opens', async () => {
  const { ui, rows, saved } = open()
  ui.saved.set('ext', [manifest('gone'), manifest('uuid', { v: '0' })])
  await rows()
  expect(saved()).toEqual(['gone@1', 'uuid@1'])
  expect(ui.addManifest.mock.calls).toEqual([[index[0]]])
})

it('explains a bad registry and being offline, then tries again', async () => {
  const { view, rows } = open({ registry: 'https://ext.example/x' })
  for (const bad of [() => { throw new SyntaxError('Unexpected <') }, () => ({}), () => null]) {
    respond = bad
    expect(await rows()).toEqual([])
    expect(view.empty).toBe('Couldn’t load extensions from ext.example')
  }
  vi.stubGlobal('navigator', { onLine: false })
  expect(await rows()).toEqual([])
  expect(view.empty).toContain('offline')
  respond = () => ({ extensions: index })
  expect(await rows()).toHaveLength(2)
  expect(view.empty).toBeUndefined()
})

it('installs from a link after asking once', async () => {
  const { ui, saved, toast } = open()
  await link(ui, ['weather', 'uuid', 'nope', 'Bad/../Id'])
  expect(ui.confirm).toHaveBeenCalledTimes(1)
  expect(ui.confirm).toHaveBeenCalledWith({
    title: 'Install UUID, WEATHER?',
    message: 'Talks to api.open-meteo.com\nExtensions can read and change this page.',
    yes: 'Install',
    danger: true,
  })
  expect(saved()).toEqual(['uuid@1', 'weather@1'])
  await toast().undo!()
  expect(saved()).toEqual([])
})

it('installs nothing from a link when refused, unknown, or not allowed by the site', async () => {
  const { ui, saved } = open()
  ui.confirm.mockResolvedValueOnce(false)
  await link(ui, ['uuid'])
  await link(ui, ['nope'])
  expect(ui.toast).toHaveBeenLastCalledWith('No results')
  expect(ui.confirm).toHaveBeenCalledTimes(1)
  expect(saved()).toEqual([])

  const off = open({})
  await link(off.ui, ['uuid'])
  expect(off.ui.confirm).not.toHaveBeenCalled()
})
