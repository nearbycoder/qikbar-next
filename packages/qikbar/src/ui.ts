/** The interface: one dialog and a stack of views. `ui-act.ts` runs commands, `ui-ext.ts` adds list views and extensions. */
import type { MountUI } from './boot.js'
import type { Frame, Mount, Owner, UI, ViewHandle } from './internal.js'
import type {
  Action, BarEvent, Context, Extension, GridView, Item, Labels, ListView, Manifest, Source, Store, Theme, Tool, View,
} from './types.js'
import type { Act } from './ui-act.js'
import type { Ext } from './ui-ext.js'
import { h } from './dom.js'
import { engine, ready } from './engine.js'
import { mac } from './hotkeys.js'
import { icon } from './icons.js'
import { core as english } from './labels/en/core.js'
import { css } from './styles.js'
import { label } from './ui-keys.js'
import { rows, touch, type Group, type Rows } from './ui-rows.js'

// Names that end in `_` are shortened by the build, because only the ui files use them.

/** A source, item or tool set that came from an extension. */
export interface Entry {
  owner_: Owner
  items_: Item[]
  sources_: Source[]
  tools_: Tool[]
  /** Set while only the manifest is known. */
  load_?: () => Promise<unknown>
  stop_(): void
}

export interface Level extends Frame {
  host_: HTMLElement
  /** Aborts when the level closes, or when the query of a list changes. */
  gone_: AbortController
  busy_: number
  /** Which kind of view: `list` for the main list too. */
  kind_: string
  handle?: ViewHandle & { rows_?: Rows; show_?(keep?: boolean): void; moved_?(): void }
}

/** The actions panel or the arguments of a command: it takes the keyboard while it is there. */
export interface Over {
  el_: HTMLElement
  key_(e: KeyboardEvent): unknown
  /** Replaces the search box. */
  submit_?(): void
}

export interface Task {
  item?: Item
  act?: Action
  via: Extract<BarEvent, { type: 'run' }>['via']
  args?: Record<string, string>
}

export type Core = ReturnType<typeof core>

const key = (item: Item) => item.id || `${item.section || ''}:${item.title}`
const message = (error: any): string => error?.message || `${error}`
const pause = (ms: number, signal: AbortSignal) => new Promise((done) => {
  setTimeout(done, ms)
  signal.addEventListener('abort', done)
})

/** Collect items under their headings, in order of first appearance. */
const grouper = () => {
  const groups = new Map<string, Group>()
  return {
    list_: groups,
    put_(title: string, item: Item, at?: number[]) {
      let g = groups.get(title)
      if (!g) groups.set(title, (g = { title, items: [], at: [] }))
      g.items.push(item)
      g.at!.push(at)
    },
  }
}

function core(...[target, config, pressed, gone]: Parameters<MountUI>) {
  const bar = target as UI
  const html = document.documentElement

  // ─── Saved data ───────────────────────────────────────────────────────────

  const memory: any = { getItem: (k: string) => memory[k], setItem: (k: string, v: string) => { memory[k] = v } }
  const disk = (): Pick<Storage, 'getItem' | 'setItem'> => (config.storage === null ? memory : config.storage || localStorage)
  const prefix = `${config.id || 'qik'}:`
  /** Values under a prefix. Storage can be full, blocked or edited by hand, so nothing here throws. */
  const store = (name: string): Store => ({
    get(k) {
      try { return JSON.parse(disk().getItem(prefix + name + k)!) ?? undefined } catch {}
    },
    set(k, value) {
      try { disk().setItem(prefix + name + k, JSON.stringify(value ?? null)) } catch {}
    },
  })
  const saved = store('')
  const app: Owner = { prefs: {}, store: store('app:') }
  const pins = () => [config.pins != false && saved.get<string[]>('pins') || []].flat()
  /** Without a prototype, because an item's id may be `constructor`. */
  const table = <T>(on: boolean | undefined, name: string): Record<string, T> => ({ __proto__: null as any, ...(on != false && saved.get<object>(name)) })
  const aliases = () => table<string>(config.pins, 'aliases')
  const uses = () => table<[number, number]>(config.recents, 'used')

  // ─── State ────────────────────────────────────────────────────────────────

  /** English, and what the page's language or the app says instead. */
  const words: Partial<Labels> = { ...english }
  let labels: Partial<Labels> = {}
  let stack: Level[] = []
  let isOpen = false
  /** What was selected on the page when the bar opened. */
  let selection = ''
  /** Counts everything that moves the user, so a finished command knows whether to close the bar. */
  let moves = 0
  let cache: Item[] | undefined
  let page: Item[] | undefined
  let boosts: Float32Array | undefined
  let stale = true
  let queued = false
  let over: Over | undefined
  let searchTimer: any
  let unlock: (() => void) | undefined
  let actor: Act | undefined
  let extra: Ext | undefined
  let footer: string
  let theme: Theme = {}
  let shades: Promise<typeof import('./shader.js')> | undefined
  const added = new Set<Item[]>()
  const sources = new Set<Source>()
  const entries = new Map<string, Entry>()
  const entryOf = new WeakMap<Item | Source, Entry>()
  const levelOf = new WeakMap<Context, Level>()
  const listeners = new Set<(event: BarEvent) => void>()
  const search = engine()

  const top = () => stack.at(-1)!
  const t: UI['t'] = (k, values) => (labels[k] ?? words[k])!.replace('{x}', () => `${values?.x}`)
  const aiName = () => (config.ai as any)?.name || 'AI'
  const emit = (event: BarEvent) => [config.on, ...listeners].forEach((listen) => {
    try { listen?.(event) } catch (error) { console.error(error) }
  })
  /** While the bar is closed, the visitor didn't ask for what went wrong, so they aren't told. */
  const fail = (error: unknown) => {
    console.error(error)
    emit({ type: 'error', message: message(error) })
    if (isOpen) bar.toast({ title: message(error), kind: 'error' })
  }
  /** One promise for everyone who waits: several imports of a file may resolve in any order. */
  const once = (load: () => Promise<void>) => {
    let loading: Promise<void> | undefined
    return () => (loading ||= load().catch((error) => {
      loading = undefined
      throw error
    }))
  }
  const loadAct = once(async () => { actor = (await import('./ui-act.js')).act(self) })
  const loadExt = once(async () => { extra = (await import('./ui-ext.js')).ext(self) })
  // The other two halves. Once loaded they answer at once, so a key press can't overtake the one before it.
  const act = async <T>(run: (m: Act) => T | Promise<T>) => {
    if (!actor) await loadAct()
    return run(actor!)
  }
  const ext = async <T>(run: (m: Ext) => T | Promise<T>) => {
    if (!extra) await loadExt()
    return run(extra!)
  }

  // ─── Elements ─────────────────────────────────────────────────────────────

  const host = document.createElement('qik-ui')
  const root = host.attachShadow({ mode: 'open' })
  const sheets = new Map<string, CSSStyleSheet>()
  /** The site's own CSS stays last. */
  const own = new CSSStyleSheet()
  const style = (name: string, text: string) => {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(text)
    root.adoptedStyleSheets = [...sheets.set(name, sheet).values(), own]
  }
  style('ui', css)

  const button = (text: string, run: () => void, hint?: string) =>
    h('button', { type: 'button', onclick: run, onmousedown: (e: Event) => e.preventDefault() }, text, hint && h('span', null, hint))
  const back = button('', () => pop())
  back.append(icon('back'))
  const crumb = h('div', { class: 'c' })
  const lens = icon('search')
  const input = h('input', {
    role: 'combobox', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'go',
    'aria-expanded': 'true', 'aria-autocomplete': 'list', oninput: () => typed(input.value),
  })
  const ask = button('', () => bar.ask(input.value))
  const header = h('header', { role: 'none' }, lens as any, back, crumb, input, ask)
  const main = h('section')
  const left = h('div')
  const buttons = h('span')
  const foot = h('footer', { role: 'none' }, left, buttons)
  const quiet = (e: Event) => e.stopPropagation()
  // A click on the backdrop hits the dialog itself. The press must start there too, so selecting text can't close the bar.
  let outside = false
  const dialog = h('dialog', {
    class: 'd',
    tabindex: '-1',
    // The event arrives late: by then the bar may be open again.
    onclose: () => { if (!dialog.open) close() },
    // Android's back gesture.
    oncancel(e: Event) {
      e.preventDefault()
      escape()
    },
    onkeydown: (e: KeyboardEvent) => onKey(e),
    // Shortcut libraries listen to these too, and don't see that it is a field.
    onkeypress: quiet,
    onkeyup: quiet,
    onpointerdown: (e: Event) => { outside = e.target == dialog },
    onclick(e: Event) {
      if (e.target == dialog && outside && !config.inline) close()
      else if (over && !over.submit_ && !over.el_.contains(e.target as Node) && !foot.contains(e.target as Node)) lift()
    },
  }, header, main, foot)
  root.append(dialog)

  const announce = (text: string) => { act((m) => m.announce_(text)) }

  const attach = () => {
    const { inline } = config
    const place = (typeof inline == 'string' ? document.querySelector(inline) : inline) || document.body
    dialog.classList.toggle('in', !!inline)
    if (host.parentNode != place) place.append(host)
    for (const el of [html, document.body]) watch.observe(el, { attributes: true, childList: true })
    paint()
  }

  // ─── Look ─────────────────────────────────────────────────────────────────

  const dark = matchMedia('(prefers-color-scheme:dark)')
  const mode = (): 'dark' | 'light' => {
    if (/k|l/.test(config.mode!)) return config.mode as 'dark'
    // A class, `data-theme="dark"` or any of its cousins, and then the page's color-scheme.
    const tags = [html, document.body].flatMap((el) => [...el.attributes]).map((a) => a.name != 'style' && a.value).join(' ').match(/(?:^|\s)(dark|light)(?!\S)/)
    const scheme = tags ? tags[1] : getComputedStyle(html).colorScheme
    return /^(dark|light)$/.test(scheme!) ? scheme as 'dark' : dark.matches ? 'dark' : 'light'
  }
  const paint = () => {
    const now = mode()
    const values: Record<string, string> = { ...theme, ...theme[now] } as any
    values.mode ||= now
    for (const name of ['mode', 'accent', 'onAccent', 'bg', 'fg', 'danger', 'font', 'radius', 'width'])
      host.style.setProperty('--qik-' + name.replace('A', '-a'), values[name] ?? '')
    if (values.shader || shades) (shades ||= import('./shader.js')).then((m) => m.shader(bar, gone.aborted ? {} : values)).catch(fail)
  }
  const restyle = () => {
    const name = config.theme
    if (typeof name == 'object') theme = name
    else if (!name || name == 'crimson') theme = {}
    // The old one stays until the new one is here.
    else
      import('./themes.js').then((m) => {
        if (config.theme == name) theme = m.themes[name] ?? {}
        paint()
      }).catch(fail)
    own.replaceSync(config.css || '')
    paint()
  }

  const translate = () => {
    const use = (found?: Labels) => {
      labels = { ...found, ...config.labels }
      for (const [el, k] of [[dialog, 'commands'], [input, 'search'], [back, 'back']] as const) el.ariaLabel = t(k)
      footer = ''
      dirty()
      refresh()
    }
    const tag = config.lang || html.lang
    use()
    if (tag && !/^en/i.test(tag)) import('./labels/index.js').then((m) => m.labels(tag)).then(use).then(extend).catch(fail)
  }

  // ─── Items ────────────────────────────────────────────────────────────────

  /** Something in the main list changed: read it again before the next paint. */
  const dirty = () => {
    cache = undefined
    stale = true
    if (!queued) queueMicrotask(() => {
      queued = false
      stack[0]?.handle?.show_?.(true)
    })
    queued = true
  }

  const store_ = <T>(run: (m: typeof import('./store.js')) => T) => import('./store.js').then(run)

  const items = () => {
    if (cache) return cache
    if (config.index && !page) {
      page = []
      ext((m) => {
        page = m.page_()
        dirty()
      }).catch(fail)
    }
    const all = (config.items || []).concat(...added, ...[...entries.values()].map((e) => e.items_), page || [])
    if (config.store) all.push({ id: 'qik:store', title: t('store'), icon: 'puzzle', section: t('settings'), run: () => store_((m) => m.store(bar)) })
    return (cache = all.filter((item) => {
      try { return !item.when || item.when() } catch {}
    }))
  }

  /** How often and how recently an item ran, from 0 to 1. Halves every three days. */
  const frecency = (use?: [number, number]) => {
    const [count = 0, time = 0] = [use].flat() as number[]
    const raw = Math.log2(1 + count) * 0.5 ** ((Date.now() - time) / 2592e5)
    return raw / (1 + raw)
  }
  const byKey = (keys: string[]) => {
    const found = new Map(keys.map((k) => [k, undefined as Item | undefined]))
    if (keys[0]) for (const item of items()) if (found.has(key(item))) found.set(key(item), item)
    return [...found.values()].filter(Boolean) as Item[]
  }
  const matches = (query: string, limit: number) => {
    const all = items()
    if (stale) {
      const used = uses()
      const pinned = pins()
      search.load(all)
      boosts = pinned[0] || Object.keys(used)[0] ? Float32Array.from(all, (item) => frecency(used[key(item)]) * 0.3 + +pinned.includes(key(item)) * 0.15) : undefined
      stale = false
    }
    return search.search(query, limit, boosts)
  }

  // ─── Sources ──────────────────────────────────────────────────────────────

  // Sums and conversions: a number, then an operator or a unit, or `sqrt 2`.
  const answers: Source = { match: /^([-(.\d][\d.,\s)]*[-+*×÷−/%^°!a-z]|[a-z]+[( ]+[-(\d])/i, top: true, search: (query) => ext((m) => m.answer_(query)) }
  /** Every source that has something to say about this query. */
  const asked = (query: string) =>
    [answers, ...(config.sources || []), ...[...entries.values()].flatMap((e) => e.sources_), ...sources]
      .filter((s) => query.length >= (s.min ?? 1) && (!s.match || query.search(s.match) >= 0))
  const askSource = async (source: Source, query: string, signal: AbortSignal) => {
    const entry = entryOf.get(source)
    const found = (await source.search(query, context(entry?.owner_, {}, signal)) || []).filter(Boolean).slice(0, source.limit ?? 8)
    if (entry) for (const item of found) entryOf.set(item, entry)
    return found
  }

  // ─── Levels ───────────────────────────────────────────────────────────────

  const context = (owner: Owner = app, args: Record<string, string> = {}, signal?: AbortSignal, level = top()): Context => {
    const ctx: Context = {
      bar,
      get query() { return level?.query ?? '' },
      get signal() { return signal || level?.gone_.signal || gone },
      args,
      get prefs() { return owner.prefs },
      get marked() { return level?.handle?.marked?.() || [] },
      get selection() { return isOpen ? selection : `${getSelection()}` },
      store: owner.store,
      push: (view) => push(view, owner),
      pop,
      render: (view) => (stack.includes(level) ? render(level, view) : push(view, owner)),
      close,
      go: (href) => act((m) => m.go_(href)),
      copy: (text) => act((m) => m.copy_(text)),
      toast: bar.toast,
      confirm: bar.confirm,
      setQuery: (query) => typed(query, level),
      ask: async (prompt, options) => {
        if (!config.ai) throw new Error(t('noAI'))
        return (await import('./ask.js')).ask(bar, prompt, options)
      },
    }
    levelOf.set(ctx, level)
    return ctx
  }

  const enter = (view?: View, owner = app) => {
    const at = { view, owner, query: (view as ListView)?.query || '', host_: h('div', { class: 'f' }), busy_: 0 } as unknown as Level
    at.ctx = context(owner, {}, undefined, at)
    main.append(at.host_)
    stack.push(at)
    start(at)
    settled()
  }
  const kindOf = (view?: View) => (view ? ['list', 'grid', 'form', 'chat', 'detail'].find((k) => k in view)! : 'list')
  const start = (at: Level) => {
    const { view, host_ } = at
    const kind = (at.kind_ = kindOf(view))
    const { signal } = (at.gone_ = new AbortController())
    host_.replaceChildren()
    if (/list|grid/.test(kind)) return view ? ext((m) => { if (!signal.aborted) m.list_(at), settled() }).catch(fail) : mainList(at)
    const chunk: Promise<{ mount: Mount<any> }> = kind == 'form' ? import('./form.js') : kind == 'chat' ? import('./chat.js') : import('./md.js')
    // `ui-act.ts` first: views use its labels.
    busy(at, act(() => chunk).then((m) => {
      if (signal.aborted) return
      at.handle = m.mount(host_, view!, at, bar)
      if (at == top()) settled()
    })).catch(fail)
  }
  const stop = (at: Level) => {
    at.gone_.abort()
    at.handle?.destroy?.()
    at.handle = undefined
  }
  const leave = (at: Level) => {
    stop(at)
    at.host_.remove()
    try { at.view?.onClose?.() } catch (error) { fail(error) }
  }
  /** The top level changed. */
  const settled = () => {
    stack.forEach((at) => { at.host_.hidden = at != top() })
    refresh()
    focus()
  }
  const busy = async <T>(at: Level | undefined, work: Promise<T>) => {
    if (!at) return work
    at.busy_++
    refresh()
    try { return await work } finally {
      at.busy_--
      refresh()
    }
  }
  const push = (view: View, owner?: Owner) => {
    if (!isOpen) bar.open()
    moves++
    lift()
    enter(view, owner || top().owner)
    // The focus stays in the search box, so nothing else says where one is now.
    if (view.title) announce(view.title)
  }
  const pop = () => {
    if (!stack[1]) return
    moves++
    lift()
    leave(stack.pop()!)
    settled()
  }
  const render = (at: Level, view: View) => {
    const same = at.view && at.kind_ == kindOf(view) && at.handle?.update
    moves++
    at.view = view
    if (same) at.handle!.update!(view)
    else {
      stop(at)
      start(at)
    }
    settled()
  }

  /** The search text changed, by the user or by code. */
  const typed = (query: string, at = top()) => {
    if (!at) return
    moves++
    at.query = query
    if (at == top()) input.value = query
    at.handle?.input?.(query)
    clearTimeout(searchTimer)
    if (query.trim() && at.handle?.rows_)
      searchTimer = setTimeout(() => {
        const results = at.handle?.rows_!.size_ || 0
        // What someone types into an extension is not the site's business.
        if (at.owner == app) emit({ type: 'search', query: query.trim(), results })
        // Not "1 results", in any language.
        announce(`${t('results')}: ${results}`)
      }, 800)
  }

  /** What the main list and list views share. `show` draws the rows for the query, `ask` gets them. */
  const listLevel = (at: Level, view: Partial<ListView & GridView>, show: (keep?: boolean) => Iterable<Group>, input: (signal: AbortSignal) => void) => {
    let problem: string | undefined
    const list = rows(at.host_, {
      title_: view.title || t('results'),
      columns_: view.grid && (view.columns || 5),
      multi_: view.multi,
      icon_: (item) => (at.view ? undefined : entryOf.get(item)?.owner_.ext!.icon || item.href ? 'file' : 'command'),
      extra_: (item) => {
        const names = at.view ? {} : aliases()
        return [Object.keys(names).find((name) => names[name] == key(item)), !at.view && pins().includes(key(item)) && icon('pin')]
      },
      key_: key,
      run_: (second) => act((m) => m.run_(second ? 1 : 0, 'click')),
      menu_: () => { act((m) => m.panel_()) },
      change_() {
        refresh()
        at.handle?.moved_?.()
      },
    })
    const note = h('div', { class: 'z' })
    at.host_.append(note)
    const show_ = (keep?: boolean) => {
      list.set_(show(), keep)
      note.textContent = problem || (at.view as ListView)?.empty || t('empty')
      note.hidden = !!list.size_ || (!!at.busy_ && !problem)
      list.box_.hidden = !note.hidden
    }
    at.handle = {
      rows_: list,
      show_,
      key: list.key_,
      item: list.item_,
      marked: () => [...list.marked_.values()],
      input() {
        problem = undefined
        // Cancel what the previous query asked for.
        at.gone_.abort()
        input((at.gone_ = new AbortController()).signal)
        show_()
      },
    }
    return {
      list_: list,
      /** Fetch in the background. Results for an older query are dropped. */
      fetch_(ms: number, signal: AbortSignal, work: () => Promise<unknown>) {
        problem = undefined
        busy(at, (async () => {
          if (ms) await pause(ms, signal)
          if (signal.aborted) return
          try { await work() } catch (error) {
            if (signal.aborted) return
            console.error(error)
            problem = message(error)
          }
        })()).then(() => { if (!signal.aborted) show_(true) })
      },
    }
  }

  const mainList = (at: Level) => {
    const results = new Map<Source, Item[]>()
    const { fetch_ } = listLevel(at, {}, () => {
      const q = at.query.trim()
      const { list_, put_ } = grouper()
      const seen = new Set<Item>()
      /** Each item once: pins, recents, an alias and related items also come up by themselves. */
      const put = (title: string, item: Item, at?: number[]) => {
        if (!seen.has(item)) put_(title, item, at)
        seen.add(item)
      }
      const place = (item: Item, at?: number[]) => put(item.section || t('commands'), item, at)
      const live = (top: boolean) => {
        for (const source of asked(q)) if (!!source.top == top) for (const item of results.get(source) || []) put(source.title || item.section || (top ? '' : t('results')), item)
      }
      if (q) {
        const all = items()
        const [jump] = byKey([aliases()[q.toLowerCase()]!])
        if (jump) place(jump)
        live(true)
        for (const { i, at } of matches(q, 200)) place(all[i]!, at)
        live(false)
        if (config.ai) put_(aiName(), { id: 'qik:ask', title: t('ask', { x: aiName() }), subtitle: `“${q}”`, icon: 'sparkles', hint: 'Tab', run: () => ({ chat: q }) })
      } else {
        const used = uses()
        for (const item of byKey(pins())) put(t('pinned'), item)
        for (const item of byKey(Object.keys(used).sort((a, b) => frecency(used[b]) - frecency(used[a]))).filter((item) => !seen.has(item)).slice(0, 4)) put(t('recent'), item)
        for (const item of items()) if (!item.quiet) place(item)
      }
      return list_.values()
    }, (signal) => {
      const q = at.query.trim()
      for (const source of asked(q)) {
        // An old answer is wrong for a new question, but old search results may stay until the new ones arrive.
        if (source.match) results.delete(source)
        fetch_(source.wait ?? (source.match ? 0 : 150), signal, async () => {
          let found: Item[] = []
          try { found = await askSource(source, q, signal) } finally {
            if (!signal.aborted) results.set(source, found)
          }
        })
      }
    })
    at.handle!.show_!()
  }

  // ─── Keyboard ─────────────────────────────────────────────────────────────

  const escape = () => {
    const list = top().handle?.rows_
    if (over) lift()
    else if (list?.marked_.size) list.unmark_()
    else if (stack[1]) pop()
    else close()
  }

  const onKey = (e: KeyboardEvent) => {
    // What is typed here is not for the page's own shortcuts.
    e.stopPropagation()
    // Safari leaves the focus in a closed bar for a moment.
    if (!isOpen || e.isComposing || e.keyCode == 229) return
    const mod = mac ? e.metaKey : e.ctrlKey
    const el = e.target as HTMLInputElement
    const plain = !e.shiftKey && !e.altKey
    const menu = pressed('mod+.')
    const { handle, view } = top()
    const item = handle?.item?.()
    if (over) {
      if (menu || e.key == 'Escape') lift()
      else if (!over.key_(e)) return
    } else if (menu) act((m) => m.panel_())
    else if (handle?.key?.(e)) {}
    else if (e.key == 'Escape') escape()
    // The search box gives up its own undo while a toast offers one.
    else if (pressed('mod+z') && (el == input || !el.value) && actor?.undo_()) {}
    else if (e.key == 'Enter' && plain && (mod || el == input || (el as Element) == dialog)) act((m) => m.run_(mod ? 1 : 0, 'enter'))
    else if (e.key == 'Backspace' && el == input && !el.value && stack[1] && !e.repeat && !mod) pop()
    else if (e.key == 'Tab' && plain && el == input && (item?.args?.[0] || (!view && config.ai))) item?.args?.[0] ? act((m) => m.run_(0, 'enter')) : bar.ask(el.value)
    else {
      const found = actor?.tasks_().find((task) => task.shortcut && pressed(task.shortcut))
      if (!found) return
      actor!.perform_({ act: found, item, via: 'action' })
    }
    e.preventDefault()
  }

  // ─── Drawing ──────────────────────────────────────────────────────────────

  const refresh = () => {
    const at = top()
    if (!at) return
    const { view, handle } = at
    const deep = !!stack[1]
    const args = !!over?.submit_
    const chat = at.kind_ == 'chat'
    const list = handle?.rows_
    back.hidden = !deep || args
    lens.toggleAttribute('hidden', deep || args)
    crumb.hidden = back.hidden
    crumb.textContent = stack.slice(1).map(({ view, kind_ }) => view!.title ?? (kind_ == 'chat' && aiName())).filter(Boolean).join(' / ')
    // Forms and documents take the keyboard themselves; the title stands where the search box was.
    input.hidden = args || /form|detail/.test(at.kind_)
    ask.hidden = !config.ai || deep || args
    ask.firstChild!.nodeValue = t('ask', { x: aiName() })
    input.placeholder = view?.placeholder || (chat ? t('reply') : deep ? t('search') : config.placeholder || t('placeholder'))
    if (input.value != at.query) input.value = at.query
    header.classList.toggle('w', at.busy_ > 0)
    input.setAttribute('aria-controls', list?.box_.id || '')
    input.setAttribute('aria-activedescendant', list?.active_ || '')

    const all = actor?.tasks_() || []
    const item = handle?.item?.()
    const marked = list?.marked_.size
    const first = args ? t('run') : actor ? all[0]?.title : item && t(item.href ? 'open' : 'run')
    const several = all[1] && !args
    const next = [first, !!several, marked].join()
    if (next == footer) return
    footer = next
    left.textContent = marked ? t('marked', { x: marked }) : ''
    foot.classList.toggle('no', !first)
    buttons.replaceChildren(
      first ? button(first, () => (over?.submit_ ? over.submit_() : act((m) => m.run_(0, 'click'))), '↵') : '',
      several ? button(t('actions'), () => (over ? lift() : act((m) => m.panel_())), label('mod+.')) : '',
    )
  }
  const focus = () => {
    if (!isOpen || over || (config.inline && !root.activeElement)) return
    const { handle } = top()
    if (handle?.focus) handle.focus()
    else (input.hidden ? dialog : input).focus({ preventScroll: true })
  }
  /** Close the panel or the arguments. */
  const lift = () => {
    if (!over) return
    over.el_.remove()
    over = undefined
    refresh()
    focus()
  }

  const close = () => {
    if (!isOpen) return
    moves++
    lift()
    clearTimeout(searchTimer)
    // Last, because `onClose` may open the bar again.
    const old = stack.splice(0).reverse()
    if (config.inline && !gone.aborted) enter()
    else {
      isOpen = false
      // Without this, WebKit goes on typing into the closed field.
      ;(root.activeElement as HTMLElement)?.blur()
      dialog.close()
      unlock?.()
      actor?.place_()
      emit({ type: 'close' })
    }
    old.forEach(leave)
  }

  // ─── Extensions ───────────────────────────────────────────────────────────

  /** Do something soon. What it returns undoes it, even before it happened. */
  const soon = (work: Promise<() => void>) => {
    work.catch(fail)
    return () => { work.then((undo) => undo(), () => {}) }
  }

  // ─── The bar ──────────────────────────────────────────────────────────────

  const api: Omit<UI, 'preload' | 'destroy'> = {
    root,
    config,
    saved,
    get isOpen() { return isOpen },
    get frame() { return top() },
    open({ query, view } = {}) {
      if (gone.aborted) return
      if (!isOpen) {
        selection = `${getSelection()}`
        isOpen = true
        moves++
        page = undefined
        dirty()
        attach()
        enter()
        if (config.inline) dialog.setAttribute('open', '')
        else {
          // Stop the page from scrolling, but keep the space of its scrollbar.
          const { overflow, scrollbarGutter } = html.style
          if (innerWidth > html.clientWidth) html.style.scrollbarGutter = 'stable'
          html.style.overflow = 'hidden'
          unlock = () => Object.assign(html.style, { overflow, scrollbarGutter })
          dialog.showModal()
        }
        emit({ type: 'open' })
        act((m) => {
          m.place_()
          refresh()
        })
      }
      else if (config.inline) input.focus()
      if (view) push(view)
      if (query) typed(query)
      focus()
    },
    close,
    toggle: () => (isOpen && !config.inline ? close() : bar.open()),
    push,
    pop,
    items,
    settle: (result, ctx) => act((m) => m.settle_(result, ctx)),
    context,
    actions: (item) => actor?.actions_(item) || [],
    refresh,
    announce,
    emit,
    style,
    words: (more) => { Object.assign(words, more) },
    icon,
    t,
    set(next) {
      Object.assign(config, next)
      if ('index' in next) page = undefined
      restyle()
      translate()
      extend()
    },
    add(what, prefs) {
      // In plain JavaScript a missing `about` must not turn an extension into an item.
      if (typeof what == 'string' || /about|items|sources|tools|setup/.test(`${Object.keys(what)}`)) return soon(ext((m) => m.install_(what as Extension, prefs)))
      if ('search' in what) {
        sources.add(what)
        return () => sources.delete(what)
      }
      const list = [what].flat()
      added.add(list)
      dirty()
      return () => {
        added.delete(list)
        dirty()
      }
    },
    addManifest: (m) => soon(ext((more) => more.manifest_(m))),
    toast(next) {
      const shown = act((m) => m.toast_(next))
      return { update: (change) => { shown.then((it) => it.update(change)) }, hide: () => { shown.then((it) => it.hide()) } }
    },
    confirm: (question) => act((m) => m.confirm_(question)),
    ask(prompt) {
      if (config.ai) push({ chat: prompt?.trim() || true })
      else bar.toast({ title: t('noAI'), kind: 'error' })
    },
    on(listen) {
      listeners.add(listen)
      return () => listeners.delete(listen)
    },
    run: (item, via, args) => act((m) => m.perform_({ item, via, args })),
    find: (query, signal, limit) => ext((m) => m.find_(query, signal, limit)),
    tools: () => [
      ...(config.tools || []).map((tool) => ({ tool, owner: app })),
      ...[...entries.values()].flatMap((e) => e.tools_.map((tool) => ({ tool, owner: e.owner_ }))),
    ],
    settings: (id) => { ext((m) => push(m.settings_(entries.get(id)!))) },
    link: (ids) => { store_((m) => m.link(bar, ids)) },
  }

  const self = {
    bar_: bar, gone_: gone, dialog_: dialog, header_: header, foot_: foot, app_: app, fail_: fail,
    entries_: entries, sources_: sources, entryOf_: entryOf, levelOf_: levelOf, store_: store, ext_: ext, h_: h,
    pins_: pins, aliases_: aliases, uses_: uses, key_: key, dirty_: dirty, attach_: attach, lift_: lift, push_: push, context_: context, busy_: busy,
    listLevel_: listLevel, engine_: engine, grouper_: grouper, rows_: rows, label_: label, touch_: touch, pressed_: pressed, message_: message,
    asked_: asked, askSource_: askSource, matches_: matches,
    stack_: () => stack,
    moves_: () => moves,
    /** Something changed that the ranking depends on. */
    stale_() { stale = true },
    /** Put something over the view that takes the keyboard. */
    over_(next: Over) {
      over = next
      refresh()
    },
  }

  // ─── Start ────────────────────────────────────────────────────────────────

  const extend = () => {
    if (extra || config.use?.[0] || config.webmcp || config.semantic || config.launcher || (config.store && saved.get('ext'))) ext((m) => {
      m.sync_()
      m.launch_()
    }).catch(fail)
  }
  Object.defineProperties(bar, Object.getOwnPropertyDescriptors(api))
  dark.addEventListener('change', paint, { signal: gone })
  const watch = new MutationObserver((changes) => {
    if (changes.find((change) => change.attributeName)) paint()
    if (host.isConnected || config.inline) return
    // Turbo, htmx and routers swap the body, and the bar goes with it.
    close()
    attach()
    actor?.place_()
  })
  gone.addEventListener('abort', () => {
    close()
    watch.disconnect()
    host.remove()
    // Stops the shader.
    paint()
  })

  restyle()
  translate()
  extend()
  ready.then(dirty)
  // So shortcuts of the page's own buttons work before the bar was ever open.
  if (config.index) items()
  if (config.inline) bar.open()
  return self
}

export const mount: MountUI = core
