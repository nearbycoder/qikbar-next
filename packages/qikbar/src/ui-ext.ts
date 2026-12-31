/** List and grid views, extensions, and items from the page. Loads when one of them is used. */
import type { Core, Entry, Level } from './ui.js'
import type { Owner } from './internal.js'
import type { Extension, FormView, GridView, Item, ListView, Manifest, Pref, Source } from './types.js'

const css = /* css */ `
.k{width:16px;height:16px;border:1.5px solid var(--m);border-radius:var(--c);flex:none}
.k svg{width:13px;height:13px;stroke-width:3;visibility:hidden;display:block}
[aria-checked=true]>.k{background:var(--f);color:var(--b);border-color:var(--f)}
[aria-checked=true]>.k svg{visibility:visible}
.g .r{inset-inline-end:auto;width:var(--w);flex-direction:column;justify-content:center;gap:8px;padding:8px;font-size:13px;text-align:center}
.g .r>.i{font-size:32px;width:40px;height:36px}
.g .r>svg{width:26px;height:26px}
.g .r>img{flex:1;min-height:0;max-width:100%;object-fit:contain;border-radius:var(--c)}
.g :is(.t,.s){max-width:100%;flex:none}
.g :is(.s,.e){display:none}
.g .k{position:absolute;inset:8px 8px auto auto}
.p{flex:1 1 55%;min-height:260px;overflow:auto;padding:16px;border-inline-start:1px solid var(--e);max-height:440px;overflow-wrap:anywhere}
.p~*,.l:has(~.p){flex-basis:45%}
.n{position:fixed;inset:auto 20px 20px auto;inset-inline:auto 20px;z-index:2147483647;width:52px;height:52px;display:grid;place-items:center;background:var(--a);color:var(--o);border-color:var(--o)}
@media(max-width:480px){.l:has(~.p){flex-basis:100%}.p{display:none}}
`

export interface Ext {
  list_(at: Level): void
  /** The settings of an extension. `then` continues what needed them. */
  settings_(entry: Entry, then?: () => void): FormView
  page_(): Item[]
  /** The answer to a sum or a conversion. */
  answer_(query: string): Promise<Item[]>
  find_(query: string, signal: AbortSignal, limit?: number): Promise<Item[]>
  /** Add an extension, or one from the registry by its id. */
  install_(ext: Extension | string, given?: Record<string, any>): Promise<() => void>
  manifest_(m: Manifest): () => void
  /** Match `config.use` and what the user installed: add what is new, remove what is gone. */
  sync_(): void
  /** Start or stop what the configuration asks for: the launcher, WebMCP and search by meaning. */
  launch_(): void
}

export const ext = (c: Core): Ext => {
  const { bar_: bar, entries_: entries, h_: h } = c
  const { t, icon, config, root } = bar
  bar.style('ext', css)

  // ─── Lists and grids ──────────────────────────────────────────────────────

  /** Items by section, searched when there is a query. */
  const filterer = (items: Item[]) => {
    let search: ReturnType<typeof c.engine_> | undefined
    return (query: string) => {
      const { list_, put_ } = c.grouper_()
      if (query) {
        if (!search) (search = c.engine_()).load(items)
        for (const { i, at } of search.search(query, 1000)) put_(items[i]!.section || '', items[i]!, at)
      } else for (const item of items) put_(item.section || '', item)
      return list_.values()
    }
  }

  const listView = (at: Level) => {
    let view = at.view as ListView & GridView
    let filter = filterer([])
    const from = () => view.list || view.grid
    const load = (signal: AbortSignal, ms: number) => {
      const rows = from()
      if (typeof rows != 'function') filter = filterer(rows)
      else fetch_(ms, signal, async () => { try {
        const found = rows(at.query, c.context_(at.owner, {}, signal, at))
        const take = (some: Item[]) => {
          if (signal.aborted) return
          filter = filterer(some || [])
          at.handle!.show_!(true)
        }
        if (Symbol.asyncIterator in found) for await (const some of found) {
          take(some)
          if (signal.aborted) return
        } else take(await found)
      } catch (error) {
        // Rows of an older query would hide what went wrong.
        if (!signal.aborted) filter = filterer([])
        throw error
      } })
    }
    const { fetch_ } = c.listLevel_(at, view, () => filter((view.filter ?? Array.isArray(from())) ? at.query.trim() : ''), (signal) => {
      if (typeof from() == 'function') load(signal, view.wait ?? 120)
    })
    at.handle!.update = (next) => {
      view = next as typeof view
      load(at.gone_.signal, 0)
      at.handle!.show_!(true)
    }
    at.handle!.update(view)
    if (view.split) split(at)
  }

  // ─── Split lists ──────────────────────────────────────────────────────────

  /** The pane beside a list, with the `detail` of the selected row. */
  const split = (at: Level) => {
    const pane = h('div', { class: 'p' })
    let shown: Item | undefined
    const show = async () => {
      const item = at.handle!.item!()
      if (item == shown) return
      shown = item
      try {
        const text = typeof item?.detail == 'function' ? await item.detail() : item?.detail
        const { md } = await import('./md.js')
        if (item == shown) pane.replaceChildren(text ? md(text, bar) : '')
      } catch (error) {
        if (item == shown) pane.textContent = c.message_(error)
      }
    }
    at.host_.append(pane)
    at.handle!.moved_ = show
    show()
  }

  // ─── Items from the page ──────────────────────────────────────────────────

  const text = (el: Element) => (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80)

  /** The page's own links and headings, and elements marked with `data-qikbar`. */
  let before: Item[] = []
  const page = (): Item[] => {
    const { index } = config
    const found = new Map<string, Item>()
    // A page that the site lists itself needs no second row.
    const listed = new Set(bar.items().filter((item) => !before.includes(item)).map((item) => item.href))
    for (const a of document.querySelectorAll<HTMLAnchorElement>(index === true ? 'nav a[href],header a[href],aside a[href]' : index as string)) {
      const raw = a.getAttribute('href')!
      const title = text(a)
      // In-page anchors are not pages, but hash routes are.
      if (!title || !/^http/.test(a.protocol) || /^#(?!\/)/.test(raw) || a.closest('[data-qikbar-ignore]')) continue
      const away = a.host != location.host
      const href = away ? a.href : a.pathname + a.search + a.hash
      if (!found.has(href) && !listed.has(href)) found.set(href, {
        id: href, title, href, subtitle: away ? a.host : href, icon: away ? 'globe' : 'file',
        section: a.closest('nav[aria-label],aside[aria-label]')?.getAttribute('aria-label') || t('pages'),
      })
    }
    if (index === true)
      for (const el of document.querySelectorAll('h1[id],h2[id],h3[id]'))
        if (text(el)) found.set('#' + el.id, { id: '#' + el.id, title: text(el), href: '#' + encodeURIComponent(el.id), icon: 'file', section: document.title || t('pages'), quiet: true })
    for (const el of document.querySelectorAll<HTMLElement>('[data-qikbar]')) {
      const { qikbar, qikbarIcon, qikbarSection, qikbarShortcut } = el.dataset
      const title = qikbar || text(el)
      if (title) found.set(title, {
        // Never markup: the element may come from a visitor's comment.
        id: `el:${title}`, title, icon: qikbarIcon && !qikbarIcon.includes('<') ? qikbarIcon : 'bolt', shortcut: qikbarShortcut, section: qikbarSection || t('actions'), run: () => el.click(),
      })
    }
    return (before = [...found.values()])
  }

  // ─── Extensions ───────────────────────────────────────────────────────────

  const install = (ext: Extension, given: Record<string, any> = {}): Entry => {
    entries.get(ext.id)?.stop_()
    const own = c.store_(ext.id + ':')
    const entry = {
      owner_: {
        ext,
        store: own,
        get prefs() {
          const defaults = Object.fromEntries((this.ext!.prefs || []).flatMap((p: Pref) => (p.value == null ? [] : [[p.name, p.value]])))
          return { ...defaults, ...own.get<object>('prefs'), ...given }
        },
      } as Owner,
    } as Entry
    // Not before it is filled: a broken one must not stay.
    fill(entry, ext)
    entries.set(ext.id, entry)
    return entry
  }
  const fill = (entry: Entry, ext: Extension) => {
    let undo: void | (() => void)
    entry.owner_.ext = ext
    entry.items_ = (ext.items || []).map((item) => ({ section: ext.title, icon: ext.icon, ...item }))
    entry.sources_ = ext.sources || []
    entry.tools_ = [...ext.tools || []]
    for (const it of [...entry.items_, ...entry.sources_]) c.entryOf_.set(it, entry)
    try { undo = ext.setup?.(bar.context(entry.owner_)) } catch (error) { console.error(error) }
    entry.stop_ = () => {
      if (entries.get(ext.id) == entry) entries.delete(ext.id)
      undo?.()
      undo = undefined
      c.dirty_()
    }
    c.dirty_()
  }

  const used = new Map<Extension | string, () => void>()
  const sync = () => {
    const next = new Set(config.use)
    for (const [ext, remove] of used) if (!next.has(ext)) {
      remove()
      used.delete(ext)
    }
    for (const ext of next) if (!used.has(ext)) used.set(ext, bar.add(ext))
    if (config.store) for (const m of [bar.saved.get<Manifest[]>('ext') || []].flat())
      try { if (!entries.has(m.id)) manifest(m) } catch (error) { console.error(error) }
  }

  const fetchExt = async (file: string): Promise<Extension> =>
    (await import(/* @vite-ignore */ `${(config.registry || 'https://qikbar.com/x').replace(/\/$/, '')}/${file}`)).default

  const manifest = (m: Manifest) => {
    let loading: Promise<Extension> | undefined
    const load = () => (loading ||= fetchExt(`${m.id}.js?v=${m.v}`).then((ext) => {
      entry.load_ = undefined
      // The sources stay the same objects, because the list knows their results by them.
      if (entries.get(m.id) == entry) fill(entry, { ...ext, sources })
      return ext
    }, (error) => {
      loading = undefined
      throw error
    }))
    const sources = m.sources?.map((s, i): Source => ({
      ...s,
      match: s.match && new RegExp(...s.match),
      // By its title, because a newer version may have another order.
      search: (query, ctx) => load().then((ext) => (s.title ? ext.sources?.find((it) => it.title == s.title) : ext.sources?.[i])?.search(query, ctx) ?? []),
    }))
    const entry = install({
      ...m,
      sources,
      tools: m.tools?.map((tool) => ({
        ...tool,
        confirm: tool.confirm && (async (input) => {
          const { confirm } = (await load()).tools!.find((it) => it.name == tool.name)!
          return typeof confirm == 'function' ? confirm(input) : `${t('allow')}: ${tool.about}`
        }),
        run: async (input, ctx) => (await load()).tools!.find((it) => it.name == tool.name)!.run(input, ctx),
      })),
      setup: undefined,
    } as Extension)
    entry.load_ = load
    if (m.setup) load().catch(c.fail_)
    return () => entry.stop_()
  }

  const settings = ({ owner_: { ext, prefs, store } }: Entry, then?: () => void): FormView => ({
    title: ext!.title,
    form: ext!.prefs!.map((p) => ({ ...p, value: prefs[p.name] })),
    button: t('save'),
    submit(values) {
      store.set('prefs', { ...store.get<object>('prefs'), ...values })
      bar.pop()
      then ? then() : bar.toast({ title: t('saved'), kind: 'ok' })
      return false
    },
  })

  // ─── Launcher, WebMCP and search by meaning ───────────────────────────────

  const related: Source = { min: 3, wait: 250, limit: 5, search: async (query, ctx) => (await import('./semantic.js')).related(bar, query, ctx.signal) }

  const button = h('button', { class: 'n', type: 'button', onclick: () => bar.open() })
  button.append(icon('search'))
  let stop: (() => void) | undefined
  const launch = () => {
    const { launcher, webmcp, semantic } = config
    c.sources_.delete(related)
    related.title = t('related')
    if (semantic) c.sources_.add(related)
    button.remove()
    button.ariaLabel = t('launcher')
    if (launcher == 'touch' ? c.touch_() : launcher) {
      c.attach_()
      root.append(button)
    }
    stop?.()
    stop = undefined
    if (webmcp) import('./webmcp.js').then((m) => { if (config.webmcp && !c.gone_.aborted) stop = m.webmcp(bar) }).catch(c.fail_)
  }
  c.gone_.addEventListener('abort', () => {
    stop?.()
    for (const entry of [...entries.values()]) entry.stop_()
  })

  return {
    list_: listView, settings_: settings, page_: page,
    async answer_(query) {
      const answer = (await import('./calc.js')).calc(query)
      return answer ? [{ id: 'qik:calc', title: answer.value, subtitle: answer.label ?? query, icon: 'calculator', run: () => ({ copy: answer.raw }) }] : []
    },
    async find_(query, signal, limit = 20) {
      const live = (await Promise.all(c.asked_(query).map((s) => c.askSource_(s, query, signal).catch(() => [])))).flat()
      const all = bar.items()
      return [...c.matches_(query, limit).map(({ i }) => all[i]!).slice(0, Math.max(limit - live.length, limit / 2)), ...live].slice(0, limit)
    },
    install_: async (ext, given) => install(typeof ext == 'string' ? await fetchExt(encodeURIComponent(ext) + '.js') : ext, given).stop_,
    manifest_: manifest, launch_: launch, sync_: sync,
  }
}
