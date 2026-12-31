/**
 * Runs an extension's `tests` against a fake bar and a fake page.
 * The test format is described in README.md.
 *
 * Time, randomness, fetch, the clipboard and the DOM are all simulated, so a
 * test never waits, never touches the network and always gives the same result.
 */

import { createRequire } from 'node:module'

const { Window } = createRequire(new URL('../packages/qikbar/package.json', import.meta.url))('happy-dom')

const STEP = [
  'before', 'item', 'args', 'query', 'emit', 'type', 'select', 'mark', 'pick', 'enter', 'action', 'submit', 'tool', 'input', 'back', 'undo', 'wait',
  'copies', 'shows', 'hides', 'rows', 'min', 'first', 'returns', 'opens', 'stores', 'downloads', 'fails', 'closed', 'check', 'preview',
]
const TEST = [...STEP, 'name', 'then', 'prefs', 'store', 'mock', 'now', 'tz', 'seed', 'html', 'url', 'clipboard', 'selection', 'confirm', 'ask', 'site', 'raw']
const NOW = '2026-01-15T12:00:00Z'
const PAGE = 'https://site.example/page'

const performanceNow = performance.now
const real = { setImmediate, setTimeout, clearTimeout, performance: performance.now.bind(performance), Date, random: Math.random }
const tick = () => new Promise((r) => real.setImmediate(r))
const pause = (ms) => new Promise((r) => real.setTimeout(r, ms))
const show = (v) => (typeof v === 'string' ? JSON.stringify(v) : v instanceof RegExp || typeof v === 'function' ? String(v) : JSON.stringify(v, (_, x) => (typeof x === 'function' ? 'ƒ' : x)))
/** Intl puts narrow and no-break spaces in times and numbers; tests use plain ones. */
const plain = (s) => (typeof s === 'string' ? s.replace(/[\u00a0\u2009\u202f]/g, ' ') : s)
const list = (v) => (Array.isArray(v) ? v : [v])

class Failure extends Error {}
const fail = (message) => {
  throw new Failure(message)
}

/** Regex tests text, a function decides, an object may leave keys out, anything else must be equal. */
export function matches(actual, want) {
  if (want instanceof RegExp) return actual != null && want.test(plain(typeof actual === 'string' ? actual : show(actual)))
  if (typeof want === 'function') return want(actual) !== false
  if (want && typeof want === 'object') {
    if (!actual || typeof actual !== 'object' || (Array.isArray(want) && want.length !== actual.length)) return false
    return Object.keys(want).every((k) => matches(actual[k], want[k]))
  }
  return Object.is(plain(actual), plain(want))
}

// ─── Simulated world ────────────────────────────────────────────────────────

function world(test, net, onError) {
  let now = Date.parse(test.now ?? NOW)
  if (test.now != null && typeof test.now === 'number') now = test.now
  if (Number.isNaN(now)) fail(`now: ${test.now} is not a date`)
  const start = now
  process.env.TZ = test.tz ?? 'UTC'

  // Clock
  let nextId = 1
  const timers = new Map()
  const add = (fn, ms, args, every) => {
    ms = Math.max(Number(ms) || 0, every ? 1 : 0)
    timers.set(nextId, { at: now + ms, fn, args, every: every ? ms : 0 })
    return nextId++
  }
  const drop = (id) => void timers.delete(Number(id))
  const due = () => {
    let best
    for (const [id, t] of timers) if (!best || t.at < best[1].at) best = [id, t]
    return best
  }
  const step = () => {
    const [id, t] = due()
    now = Math.max(now, t.at)
    if (t.every) t.at = now + t.every
    else timers.delete(id)
    try {
      t.fn(...t.args)
    } catch (e) {
      onError(e)
    }
  }
  class FakeDate extends real.Date {
    constructor(...a) {
      if (a.length) super(...a)
      else super(now)
    }
    static now = () => now
  }
  // `Date()` without new is the only thing this loses.
  const clock = {
    Date: FakeDate,
    setTimeout: (fn, ms, ...a) => add(fn, ms, a),
    setInterval: (fn, ms, ...a) => add(fn, ms, a, true),
    clearTimeout: drop,
    clearInterval: drop,
    requestAnimationFrame: (fn) => add(() => fn(now - start), 16, []),
    cancelAnimationFrame: drop,
    requestIdleCallback: (fn) => add(() => fn({ didTimeout: false, timeRemaining: () => 50 }), 1, []),
    cancelIdleCallback: drop,
  }

  // Randomness: a small seeded generator (mulberry32).
  let seed = (test.seed ?? 1) >>> 0
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const getRandomValues = (a) => {
    const bytes = new Uint8Array(a.buffer, a.byteOffset, a.byteLength)
    if (bytes.length > 65536) throw new Error('getRandomValues: more than 65536 bytes')
    for (let i = 0; i < bytes.length; i++) bytes[i] = random() * 256
    return a
  }
  const randomUUID = () => {
    const b = getRandomValues(new Uint8Array(16))
    b[6] = (b[6] & 15) | 64
    b[8] = (b[8] & 63) | 128
    return [...b].map((x, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + x.toString(16).padStart(2, '0')).join('')
  }
  // Signing and hashing take real time, also when the clock stands still. `settle` waits for them.
  let busy = 0
  const subtle = new Proxy(globalCrypto.subtle, {
    get: (o, k) => typeof o[k] !== 'function' ? o[k] : async (...a) => {
      busy++
      try { return await o[k](...a) } finally { busy-- }
    },
  })
  const crypto = { getRandomValues, randomUUID, subtle }

  // Network
  const requests = []
  let failedRequest = false
  const fetch = async (input, init = {}) => {
    const url = new URL(typeof input === 'string' ? input : (input.url ?? String(input)), win.location.href)
    const href = url.href
    init.signal?.throwIfAborted()
    const own = url.origin === win.location.origin || /^(data|blob):/.test(href)
    if (!own && !net.some((p) => p === url.host || (p.startsWith('*.') && url.host.endsWith(p.slice(1)))))
      throw onError(new Failure(`fetches from ${url.host}, which is not declared; add it to export const net`))
    requests.push(href)
    for (const [key, answer] of Object.entries(test.mock ?? {})) {
      const re = key.match(/^\/(.+)\/([a-z]*)$/)
      if (re ? !new RegExp(re[1], re[2]).test(href) : !href.startsWith(key)) continue
      let r = typeof answer === 'function' ? await answer(href, init) : answer
      if (r instanceof Error) (failedRequest = true), (r = Promise.reject(r))
      else if (typeof r === 'number') r = new Response('', { status: r })
      else if (r instanceof Response) r = r.clone()
      else r = typeof r === 'string' ? new Response(r) : Response.json(r)
      r = await r
      if (!r.ok) failedRequest = true
      init.signal?.throwIfAborted()
      return r
    }
    throw onError(new Failure(`fetches ${href}, which no mock answers`))
  }

  // Page
  const win = new Window({
    url: test.url ?? PAGE,
    settings: {
      disableJavaScriptFileLoading: true, disableCSSFileLoading: true, disableIframePageLoading: true,
      navigation: { disableMainFrameNavigation: true, disableChildFrameNavigation: true, disableChildPageNavigation: true },
      device: { prefersColorScheme: 'light' },
    },
  })
  const { document, navigator } = win
  if (test.html) {
    if (/<(html|head|body)[\s>]/i.test(test.html)) document.write(test.html)
    else document.body.innerHTML = test.html
  }
  const downloads = []
  const blobs = new Map()
  win.HTMLAnchorElement.prototype.click = function () {
    if (this.hasAttribute('download')) downloads.push({ name: this.download, href: this.href })
    else opened.push(this.href)
  }
  const opened = []
  const clipboard = { readText: async () => test.clipboard ?? '', write: async (x) => void opened.push(x) }
  Object.defineProperty(navigator, 'clipboard', { value: clipboard, configurable: true })

  const globals = { ...clock, crypto, fetch, window: win, self: win, document, navigator, location: win.location }
  for (const k of ['fetch', 'crypto', ...Object.keys(clock)]) Object.defineProperty(win, k, { value: globals[k], configurable: true, writable: true })
  class FakeURL extends NativeURL {
    static createObjectURL(blob) {
      const url = `blob:${PAGE}#${blobs.size}`
      blobs.set(url, blob)
      return url
    }
    static revokeObjectURL() {}
  }
  globals.URL = FakeURL

  const install = (names) => {
    for (const k of names) {
      if (k in globals || natives.has(k) || k === 'constructor') continue
      Object.defineProperty(globalThis, k, {
        configurable: true,
        enumerable: false,
        get: () => {
          const v = win[k]
          return typeof v === 'function' && /^[a-z]/.test(k) ? v.bind(win) : v
        },
        set: (v) => void (win[k] = v),
      })
      added.push(k)
    }
  }
  const added = []
  // Tests may replace members of these. All windows share them, so they are put back.
  const shared = ['CSSStyleDeclaration', 'EventTarget', 'Node', 'Element', 'HTMLElement', 'Document', 'Range', 'Navigator', 'HTMLCanvasElement'].map((k) => win[k]?.prototype).filter(Boolean).concat(Intl, Math, JSON)
  const members = shared.map((p) => Object.getOwnPropertyDescriptors(p))
  const before = new Map()
  for (const k in globals) {
    before.set(k, Object.getOwnPropertyDescriptor(globalThis, k))
    Object.defineProperty(globalThis, k, { value: globals[k], configurable: true, writable: true, enumerable: false })
  }
  install(Object.getOwnPropertyNames(win))
  install(['print', 'matchMedia', 'getSelection', 'addEventListener', 'removeEventListener', 'dispatchEvent', 'scrollTo', 'scrollY', 'innerHeight', 'innerWidth'])
  Math.random = random
  performance.now = () => now - start
  const known = new Set([...Object.getOwnPropertyNames(globalThis), ...Object.getOwnPropertyNames(win)])

  const world = {
    win, document, requests, opened, downloads, blobs,
    get failedRequest() { return failedRequest },
    get now() { return now },
    intervals: () => [...timers.values()].filter((t) => t.every).length,
    /** New names set by a test's `before`, such as `window.print`. */
    adopt() {
      const names = Object.getOwnPropertyNames(win).filter((k) => !known.has(k))
      install(names)
      for (const k of names) known.add(k)
    },
    leaks: () => [...Object.getOwnPropertyNames(globalThis), ...Object.getOwnPropertyNames(win)].filter((k) => !known.has(k)),
    /** Let promises finish. Timers fire only if `promise` can't settle without them. */
    async settle(promise) {
      if (!promise) {
        for (let i = 0; i < 4; i++) {
          await tick()
          for (; busy; i = 0) await pause(1)
        }
        return
      }
      let state = 0
      let value
      promise.then((v) => ((state = 1), (value = v)), (e) => ((state = 2), (value = e)))
      const from = real.performance()
      const limit = now + 600_000
      for (let i = 0; !state; i++) {
        await tick()
        if (state) break
        const waited = real.performance() - from
        if (busy) await pause(1)
        else if (waited > 3 && due() && now < limit) step()
        else if (waited > 1500 || now >= limit) fail('a promise never settled')
        else if (i > 20) await pause(1)
      }
      if (state === 2) throw value
      return value
    },
    async advance(ms) {
      const end = now + ms
      for (let n = 0; due() && due()[1].at <= end; n++) {
        if (n > 100_000) fail('too many timers')
        step()
        await tick()
        while (busy) await pause(1)
      }
      now = end
    },
    restore() {
      for (const [k, d] of before) d ? Object.defineProperty(globalThis, k, d) : delete globalThis[k]
      for (const k of added) delete globalThis[k]
      for (const k of world.leaks()) delete globalThis[k]
      shared.forEach((p, i) => {
        for (const k of Reflect.ownKeys(p)) if (!Object.hasOwn(members[i], k)) delete p[k]
        for (const k of Reflect.ownKeys(members[i])) if (members[i][k].configurable && Object.getOwnPropertyDescriptor(p, k)?.value !== members[i][k].value) Object.defineProperty(p, k, members[i][k])
      })
      Math.random = real.random
      performance.now = performanceNow
      win.happyDOM.abort()
    },
  }
  return world
}

const globalCrypto = crypto
const NativeURL = URL
const natives = new Set(Object.getOwnPropertyNames(globalThis))
for (const k of ['window', 'document', 'navigator', 'location', 'self', 'addEventListener', 'removeEventListener', 'dispatchEvent', 'Event', 'EventTarget', 'CustomEvent', 'postMessage', 'onmessage', 'onerror', 'origin', 'name', 'alert', 'confirm', 'prompt']) natives.delete(k)

// Intl formats the real current time when it is called without a date.
for (const name of ['format', 'formatToParts']) {
  const proto = Intl.DateTimeFormat.prototype
  const d = Object.getOwnPropertyDescriptor(proto, name)
  if (d.get) Object.defineProperty(proto, name, { ...d, get() { const f = d.get.call(this); return (x) => f(x ?? Date.now()) } })
  else Object.defineProperty(proto, name, { ...d, value(x) { return d.value.call(this, x ?? Date.now()) } })
}

// ─── Structure of views and rows ────────────────────────────────────────────

const KINDS = ['list', 'grid', 'detail', 'form', 'chat']
const COMMON = ['title', 'placeholder', 'actions', 'onClose']
const ROWS = [...COMMON, 'filter', 'wait', 'empty', 'query', 'multi']
const VIEW_KEYS = { list: [...ROWS, 'list', 'split'], grid: [...ROWS, 'grid', 'columns'], detail: [...COMMON, 'detail', 'meta', 'copy'], form: [...COMMON, 'form', 'button', 'submit'], chat: [...COMMON, 'chat', 'system'] }
const ITEM_KEYS = ['id', 'title', 'subtitle', 'icon', 'keywords', 'section', 'hint', 'shortcut', 'href', 'run', 'copy', 'args', 'actions', 'detail', 'image', 'when', 'quiet', 'boost']
const FIELD_TYPES = ['text', 'textarea', 'password', 'number', 'email', 'url', 'date', 'checkbox', 'select']
const BROKEN = /\bundefined\b|\bNaN\b|\[object \w+\]|Invalid Date/

function structure({ icons, raw }) {
  const text = (v, where, required) => {
    if (v == null && !required) return
    if (typeof v !== 'string') fail(`${where} must be text, not ${show(v)}`)
    if (required && !v.trim()) fail(`${where} is empty`)
    const bad = !raw && v.match(BROKEN)
    if (bad) fail(`${where} contains "${bad[0]}": ${show(v.slice(0, 120))}`)
  }
  const url = (v, where) => {
    text(v, where)
    if (v != null && !/^(https?:\/\/[^/\s]+|mailto:|tel:|sms:|[/#?.]|blob:)/.test(v)) fail(`${where} is not a safe link: ${show(v)}`)
  }
  const icon = (v, where) => {
    if (v == null) return
    text(v, where)
    if (/^(https:\/\/|\/|\.\/|data:image\/|blob:)/.test(v) || /^<svg[\s>]/.test(v)) return
    if (!icons.includes(v) && (/^[\w-]{3,}$/.test(v) || [...v].length > 8)) fail(`${where}: unknown icon ${show(v)}`)
  }
  const keys = (o, known, where) => {
    for (const k in o) if (!known.includes(k)) fail(`${where} has an unknown field "${k}"`)
  }
  const actions = (list, where) => {
    if (list == null) return
    if (!Array.isArray(list)) fail(`${where}: actions must be an array`)
    for (const a of list) {
      text(a?.title, `${where}: action title`, true)
      keys(a, ['title', 'icon', 'shortcut', 'run', 'many', 'danger'], `${where}: action "${a.title}"`)
      if (typeof a.run !== 'function') fail(`${where}: action "${a.title}" has no run function`)
      icon(a.icon, `${where}: action "${a.title}"`)
    }
  }
  const rows = (list, view, source) => {
    if (!Array.isArray(list)) fail(`rows must be an array, not ${show(list)}`)
    const ids = new Set()
    for (const r of list) {
      if (!r || typeof r !== 'object') fail(`a row is ${show(r)}`)
      const where = `row ${show(r.title)}`
      text(r.title, view.grid && r.image ? `title of a row` : 'the title of a row', true)
      if (r.title.length > 300) fail(`${where} is ${r.title.length} characters; shorten it and put the rest in a detail view`)
      keys(r, ITEM_KEYS, where)
      for (const k of ['subtitle', 'hint', 'section']) text(r[k], `${where}: ${k}`)
      if (typeof r.detail === 'string') text(r.detail, `${where}: detail`)
      else if (r.detail != null && typeof r.detail !== 'function') fail(`${where}: detail must be text or a function`)
      if (r.keywords && !(Array.isArray(r.keywords) && r.keywords.every((k) => typeof k === 'string'))) fail(`${where}: keywords must be an array of text`)
      text(r.copy, `${where}: copy`)
      icon(r.icon, where)
      if (r.image != null) icon(r.image, `${where}: image`)
      url(r.href, `${where}: href`)
      actions(r.actions, where)
      if (r.run && typeof r.run !== 'function') fail(`${where}: run must be a function`)
      if (!r.run && !r.href && r.copy == null && !r.actions?.length && !view.actions?.length) fail(`${where} does nothing: add run, href, copy or actions`)
      const id = r.id ?? `${r.section ?? ''}/${r.title}`
      if (ids.has(id)) fail(`two rows share the id ${show(id)}; give them an id`)
      ids.add(id)
    }
    if (!source && !list.length && !view.empty && (view.filter === false || typeof (view.list ?? view.grid) === 'function')) fail('the list can be empty but has no `empty` text')
  }
  const view = (v) => {
    const kinds = KINDS.filter((k) => v?.[k] !== undefined)
    if (kinds.length !== 1) fail(`a view needs exactly one of ${KINDS.join(', ')}; got ${show(v)}`)
    const kind = kinds[0]
    keys(v, VIEW_KEYS[kind], `the ${kind} view`)
    for (const k of ['title', 'placeholder', 'empty', 'button', 'copy']) text(v[k], `view ${k}`)
    actions(v.actions, 'view')
    if (kind === 'list' || kind === 'grid') {
      if (!Array.isArray(v[kind]) && typeof v[kind] !== 'function') fail(`${kind} must be an array or a function`)
    }
    if (kind === 'detail') for (const m of v.meta ?? []) (text(m.label, 'meta label', true), text(m.value, `meta "${m.label}"`, true), url(m.href, `meta "${m.label}"`))
    if (kind === 'form') {
      if (typeof v.submit !== 'function') fail('the form has no submit function')
      const names = new Set()
      for (const f of v.form) {
        if (!f.name || names.has(f.name)) fail(`form field ${show(f.name)} is missing a name or appears twice`)
        names.add(f.name)
        for (const k of ['label', 'placeholder', 'help']) text(f[k], `field "${f.name}": ${k}`)
        if (f.type && !FIELD_TYPES.includes(f.type)) fail(`field "${f.name}": unknown type ${show(f.type)}`)
        if (f.type === 'select' && !f.options?.length) fail(`field "${f.name}" has no options`)
      }
    }
    return kind
  }
  return { text, rows, view, url }
}

// ─── The fake bar ───────────────────────────────────────────────────────────

const optionValues = (o) => o.map((x) => (typeof x === 'string' ? x : x.value))

class Bar {
  constructor(ext, test, w, options, errors) {
    this.ext = ext
    this.test = test
    this.w = w
    this.valid = structure({ ...options, raw: test.raw })
    this.errors = errors
    this.saved = new Map(Object.entries(test.store ?? {}).map(([k, v]) => [k, JSON.stringify(v)]))
    this.prefs = {}
    for (const p of ext.prefs ?? []) if (p.value !== undefined) this.prefs[p.name] = p.value
    Object.assign(this.prefs, test.prefs)
    this.root = { query: '', args: {}, ac: new AbortController(), rows: undefined, sel: 0, marked: [] }
    this.stack = []
    this.toasts = []
    this.copied = []
    this.asked = []
    this.invalid = []
    this.closed = false
    /** Closed while `setup` and a test's `before` run, open for everything else. */
    this.open = false
    /** Counts what moves the user. A command that returns nothing closes the bar only if it did none of that. */
    this.moves = 0
    this.handlers = new Set()
    this.ran = new Set()
    this.matched = new Set()
    this.missed = new Set()
    const bar = this
    this.bar = {
      get isOpen() { return bar.open },
      items: () => [...(test.site ?? []), ...(ext.items ?? [])],
      on: (fn) => (bar.handlers.add(fn), () => bar.handlers.delete(fn)),
      add: () => () => {},
      set() {}, destroy() {}, preload: async () => {},
      open: (o = {}) => ((bar.closed = false), o.view && bar.push(o.view), o.query != null && bar.setQuery(o.query)),
      toggle() {},
      close: () => bar.close(),
      push: (v) => bar.push(v), pop: () => bar.pop(),
      toast: (t) => bar.toast(t),
      confirm: (q) => bar.confirm(q),
      ask: (p) => bar.push({ chat: p ?? true }),
    }
  }

  get top() {
    return this.stack.at(-1) ?? this.root
  }

  /** `signal` is fixed for loaders; other code sees the one of the current query. */
  context(frame, args = {}, signal) {
    const bar = this
    for (const a in args) args[a] = String(args[a])
    return {
      bar: this.bar,
      get query() { return frame.query },
      get signal() { return signal ?? frame.ac.signal },
      get marked() { return frame.marked },
      selection: this.test.selection ?? '',
      args,
      prefs: this.prefs,
      store: {
        get: (k) => (bar.saved.has(k) ? JSON.parse(bar.saved.get(k)) : undefined),
        set(k, v) {
          if (k === 'prefs') fail('the store key "prefs" is taken by the settings; use another')
          v === undefined ? bar.saved.delete(k) : bar.saved.set(k, JSON.stringify(v))
        },
      },
      push: (v) => bar.push(v),
      pop: () => bar.pop(),
      render(v) {
        if (frame === bar.root) fail('ctx.render would replace the main list; return the view, or use the ctx an action gets')
        bar.stack.includes(frame) ? bar.render(v) : bar.push(v)
      },
      close: () => bar.close(),
      go: (href) => bar.go(href),
      copy: async (t) => (bar.copy(t), true),
      toast: (t) => bar.toast(t),
      confirm: (q) => bar.confirm(q),
      setQuery: (q) => bar.setQuery(q),
      ask: async (prompt) => {
        const a = bar.test.ask
        if (a == null) throw new Error('No AI is configured')
        return typeof a === 'function' ? a(prompt) : a
      },
    }
  }

  go(href) {
    this.valid.url(href, 'the link')
    this.w.opened.push(href)
    this.close()
  }
  copy(t) {
    if (typeof t !== 'string') fail(`copies ${show(t)}, which is not text`)
    this.valid.text(t, 'the copied text')
    this.copied.push(t)
  }
  toast(t, returned) {
    if (returned && typeof t !== 'string') fail('a returned `toast` is text; call ctx.toast({ … }) for undo or a kind')
    const toast = typeof t === 'string' ? { title: t } : { ...t }
    const check = () => {
      this.valid.text(toast.title, 'toast title', true)
      if (toast.kind && !['ok', 'error', 'busy', 'info'].includes(toast.kind)) fail(`unknown toast kind ${show(toast.kind)}`)
    }
    check()
    this.toasts.push(toast)
    return { update: (x) => (Object.assign(toast, x), check()), hide: () => void (toast.hidden = true) }
  }
  async confirm(q) {
    this.asked.push(typeof q === 'string' ? q : [q.title, q.message, q.yes].filter(Boolean).join('\n'))
    return this.test.confirm ?? true
  }
  push(view) {
    this.moves++
    this.valid.view(view)
    this.stack.push({ view, query: view.query ?? '', args: {}, ac: new AbortController(), sel: 0, marked: [], stale: true })
  }
  render(view) {
    this.moves++
    this.valid.view(view)
    this.top.view = view
    this.top.stale = true
  }
  drop() {
    const f = this.stack.pop()
    f.ac.abort()
    f.view.onClose?.()
  }
  pop() {
    this.moves++
    if (this.stack.length) this.drop()
  }
  close() {
    this.moves++
    while (this.stack.length) this.drop()
    this.closed = true
    this.open = false
  }
  setQuery(q) {
    const f = this.top
    this.moves++
    f.query = q
    f.sel = 0
    if (f !== this.root) f.stale ||= typeof (f.view.list ?? f.view.grid) === 'function'
    else return this.search(q)
  }

  /** Load what the open view shows. Repeats when loading it changed the view. */
  async refresh() {
    for (let n = 0; this.top.stale; n++) {
      if (n > 20) fail('the view keeps replacing itself')
      const f = this.top
      f.stale = false
      f.failed = undefined
      if (!f.view) break
      f.ac.abort()
      f.ac = new AbortController()
      const kind = this.valid.view(f.view)
      try {
        if (kind === 'list' || kind === 'grid') await this.loadRows(f, f.view[kind])
        else if (kind === 'detail') f.text = await this.read(f.view.detail, f)
        else if (kind === 'form') f.values = Object.fromEntries(f.view.form.map((x) => [x.name, x.value ?? (x.type === 'checkbox' ? false : '')]))
      } catch (e) {
        this.failView(f, e)
      }
      await this.w.settle()
    }
    const f = this.top
    if (f.view && f.rows) {
      this.valid.rows(f.failed ? [] : f.rows, f.failed ? { empty: ' ' } : f.view)
      f.shown = this.filtered(f)
      f.sel = Math.max(0, Math.min(f.sel, f.shown.length - 1))
      const row = f.shown[f.sel]
      f.side = undefined
      if (f.view.split && row?.detail)
        try {
          f.side = await this.w.settle(Promise.resolve(typeof row.detail === 'function' ? row.detail() : row.detail))
          this.valid.text(f.side, `${show(row.title)}: detail`, true)
        } catch (e) {
          this.failView(f, e)
        }
    }
    if (f.text != null) this.valid.text(f.text, 'the detail view', true)
  }
  failView(f, e) {
    if (e instanceof Failure) throw e
    f.failed = String(e?.message ?? e)
    this.errors.push(e)
  }
  async loadRows(f, from) {
    if (Array.isArray(from)) return void (f.rows = from)
    const r = from(f.query, this.context(f, {}, f.ac.signal))
    if (r?.[Symbol.asyncIterator]) f.rows = await this.stream(r, f, (rows) => (f.rows = rows))
    else f.rows = await this.w.settle(Promise.resolve(r))
  }
  async read(d, f) {
    if (typeof d === 'function') d = await this.w.settle(Promise.resolve(d()))
    if (!d?.[Symbol.asyncIterator]) return d
    f.text = ''
    await this.stream(d, f, (piece) => (f.text += piece))
    return f.text
  }
  /** Wait for the first value; later ones arrive as the clock moves. */
  async stream(it, f, take) {
    const { signal } = f.ac
    let value
    let began = false
    const first = new Promise((yes, no) => {
      ;(async () => {
        try {
          for await (const x of it) {
            if (signal.aborted) return
            began = true
            take((value = x))
            yes()
          }
          yes()
        } catch (e) {
          if (signal.aborted) return
          if (began) this.errors.push(e)
          else no(e)
        }
      })()
    })
    await this.w.settle(first)
    await this.w.settle()
    return value ?? []
  }
  filtered(f) {
    const filter = f.view.filter ?? Array.isArray(f.view.list ?? f.view.grid)
    const words = f.query.toLowerCase().split(/\s+/).filter(Boolean)
    if (!filter || !words.length) return f.rows
    return f.rows.filter((r) => {
      const hay = [r.title, r.subtitle, r.section, ...(r.keywords ?? [])].join(' ').toLowerCase()
      return words.every((w) => hay.includes(w))
    })
  }

  /** Ask every source, the way typing in the main list does. */
  async search(query) {
    const f = this.root
    f.query = query
    f.ac.abort()
    f.ac = new AbortController()
    f.rows = []
    f.sel = 0
    const q = query.trim()
    for (const [i, s] of (this.ext.sources ?? []).entries()) {
      if (q.length < (s.min ?? 1) || (s.match && !s.match.test(q))) {
        this.missed.add(i)
        continue
      }
      const before = this.w.requests.length
      let rows
      try {
        rows = await this.w.settle(Promise.resolve(s.search(q, this.context(f, {}, f.ac.signal))))
      } catch (e) {
        this.failView(f, e)
        continue
      }
      if (!s.match && this.w.requests.length > before) fail('a source without match sends every key to a server; add match')
      this.valid.rows(rows, {}, true)
      ;(rows.length ? this.matched : this.missed).add(i)
      f.rows.push(...rows.slice(0, s.limit ?? 8))
    }
    f.shown = f.rows
  }

  checkArgs(item, args = {}) {
    const known = item.args ?? []
    for (const k in args) if (!known.some((a) => a.name === k)) fail(`${show(item.title)} has no argument "${k}"`)
    // The bar's form gives '' for an empty input, and a menu always has a value.
    const out = {}
    for (const a of known) {
      const v = String(args[a.name] ?? (a.options ? optionValues(a.options)[0] : ''))
      if (!v && !a.optional) fail(`${show(item.title)} needs the argument "${a.name}"`)
      if (v && a.options && !optionValues(a.options).includes(v)) fail(`${show(v)} is not an option of "${a.name}"`)
      if (v && a.type === 'number' && Number.isNaN(Number(v))) fail(`"${a.name}" is a number input, so it can't hold ${show(v)}`)
      if (v && a.type === 'date' && !/^\d{4,6}-\d\d-\d\d$/.test(v)) fail(`"${a.name}" is a date input, so it can't hold ${show(v)}`)
      out[a.name] = v
    }
    return out
  }

  async run(item, args) {
    for (const p of this.ext.prefs ?? []) if (!p.optional && p.type !== 'checkbox' && (this.prefs[p.name] ?? '') === '') fail(`the preference "${p.name}" is required; give it a value or set optional`)
    const ctx = this.context(this.top, this.checkArgs(item, args))
    if (item.run) return this.settle(() => item.run(ctx))
    if (item.href) return this.go(item.href)
    if (item.copy != null) return this.settle(() => ({ copy: item.copy }))
    const action = item.actions?.[0] ?? this.top.view?.actions?.[0]
    if (!action) fail(`${show(item.title)} does nothing`)
    return this.settle(() => action.run(ctx, item))
  }

  /** Apply what `run` returned. */
  async settle(call) {
    let r
    const { moves } = this
    this.returned = undefined
    try {
      r = await this.w.settle((async () => call())())
    } catch (e) {
      if (e instanceof Failure) throw e
      this.errors.push(e)
      this.toasts.push({ title: String(e?.message ?? e), kind: 'error' })
      return
    }
    this.returned = r
    if (r === false) return
    if (r == null) return moves === this.moves ? this.close() : undefined
    if (typeof r === 'string') return this.push({ detail: r })
    if (typeof r !== 'object') fail(`run returned ${show(r)}`)
    // A detail view may have `copy` too.
    if (KINDS.some((k) => k in r)) return this.push(r)
    if ('copy' in r) {
      this.copy(r.copy)
      this.toast(r.toast ?? 'Copied', true)
      return this.close()
    }
    if ('toast' in r) {
      this.toast(r.toast, true)
      return this.close()
    }
    this.push(r)
  }

  /** Everything a user can read right now. */
  text() {
    const f = this.top
    const row = (r) => [r.section, r.title, r.subtitle, r.hint ?? r.shortcut]
    const view = f.view
    return [
      view?.title,
      ...(f.failed ? [f.failed] : f === this.root ? (f.rows ?? this.ext.items ?? []) : (f.shown ?? [])).flatMap((r) => (typeof r === 'string' ? [r] : row(r))),
      f.view && f.shown && !f.shown.length ? view.empty : undefined,
      f.side,
      view?.detail !== undefined ? f.text : undefined,
      ...(view?.meta ?? []).flatMap((m) => [m.label, m.value]),
      ...(view?.form ?? []).flatMap((x) => [x.label ?? x.name, x.help, x.placeholder, f.values?.[x.name] && String(f.values[x.name])]),
      ...this.invalid,
      ...this.asked,
      ...this.toasts.filter((t) => !t.hidden).map((t) => t.title),
      view?.chat !== undefined ? String(view.chat) : undefined,
    ].filter(Boolean).map(plain).join('\n')
  }
  rows() {
    const f = this.top
    return f === this.root ? (f.rows ?? this.ext.items ?? []) : (f.shown ?? [])
  }
}

// ─── Steps ──────────────────────────────────────────────────────────────────

const find = (rows, which, what) => {
  const titles = () => (rows.length ? rows.slice(0, 12).map((r) => show(r.title)).join(', ') : 'nothing')
  const by = (test) => rows.findIndex((r) => test(plain(r.title)))
  let i = which
  if (typeof which === 'number') i = which < 0 ? rows.length + which : which
  else if (which instanceof RegExp) i = by((t) => which.test(t))
  else if ((i = by((t) => t === which)) < 0) i = by((t) => t.toLowerCase().includes(which.toLowerCase()))
  if (!rows[i]) fail(`no ${what} ${show(which)} among ${titles()}`)
  return i
}

async function step(s, bar, w, errors) {
  const helpers = () => ({ window: w.win, document: w.document, bar: bar.bar, view: bar.top.view, rows: bar.rows(), text: bar.text(), requests: w.requests, store: Object.fromEntries([...bar.saved].map(([k, v]) => [k, JSON.parse(v)])) })
  bar.returned = undefined
  bar.closed = false
  bar.open = false
  bar.invalid = []
  const from = { copied: bar.copied.length, opened: w.opened.length, downloads: w.downloads.length }

  if (s.before) {
    await s.before(helpers())
    w.adopt()
  }
  bar.open = true
  if (s.emit) for (const fn of bar.handlers) fn(s.emit)
  if (s.query !== undefined) {
    while (bar.stack.length) bar.drop()
    await bar.search(s.query)
  }
  if (s.item !== undefined) {
    while (bar.stack.length) bar.drop()
    const items = bar.ext.items ?? []
    const i = find(items, s.item, 'item')
    bar.ran.add(i)
    await bar.run(items[i], s.args)
  } else if (s.args && s.pick === undefined) fail('args needs item or pick')
  if (s.input && s.tool === undefined) fail('input needs tool')
  if (s.tool !== undefined) {
    const tool = bar.ext.tools?.find((t) => t.name === s.tool) ?? fail(`no tool "${s.tool}"`)
    bar.ran.add('tool ' + tool.name)
    try {
      bar.returned = await w.settle((async () => tool.run(s.input ?? {}, bar.context(bar.root)))())
    } catch (e) {
      errors.push(e)
    }
  }
  if (s.back) bar.pop()
  await bar.refresh()

  if (s.type !== undefined) {
    if (!bar.stack.length) fail('type needs an open view; use query for the main list')
    bar.setQuery(s.type)
    await bar.refresh()
  }
  const which = s.pick ?? s.select
  if (which !== undefined) {
    bar.top.sel = find(bar.rows(), which, 'row')
    await bar.refresh()
  }
  bar.looked = screen(bar)
  if (s.mark) {
    if (!bar.top.view?.multi) fail('mark needs a list with multi: true')
    bar.top.marked = s.mark.map((m) => bar.rows()[find(bar.rows(), m, 'row')])
  }
  if (s.action !== undefined) {
    const f = bar.top
    const row = bar.rows()[f.sel]
    const all = [...(row?.actions ?? []), ...(f.view?.actions ?? [])]
    const a = all[find(all, s.action, 'action')]
    if (f.marked.length && a.many) {
      const items = f.marked
      await bar.settle(() => a.many(items, bar.context(f)))
    } else await bar.settle(() => a.run(bar.context(f), row))
    f.marked = []
  } else if (s.pick !== undefined) await bar.run(bar.rows()[bar.top.sel], s.args)
  else if (s.enter) {
    const f = bar.top
    if (f.view?.detail !== undefined) await bar.settle(() => ({ copy: f.view.copy ?? f.text }))
    else await bar.run(bar.rows()[f.sel] ?? { title: 'the view' })
  }
  if (s.submit !== undefined) {
    const f = bar.top
    if (!f.view?.form) fail(`submit needs an open form; got ${show(bar.text().slice(0, 200))}`)
    for (const k in s.submit) if (!f.view.form.some((x) => x.name === k)) fail(`the form has no field "${k}"`)
    const values = { ...f.values, ...s.submit }
    for (const x of f.view.form) {
      const v = values[x.name]
      const empty = v === '' || v == null
      const invalid =
        x.type === 'url' && !NativeURL.canParse(v) ? 'Enter a URL.'
        : x.type === 'email' && !/^\S+@\S+$/.test(v) ? 'Enter an email address.'
        : x.type === 'number' && Number.isNaN(Number(v)) ? 'Enter a number.'
        : x.options && !optionValues(x.options).includes(v) ? 'Not an option.' : ''
      if (x.type === 'number') values[x.name] = empty ? undefined : Number(v)
      const problem = (empty ? !x.optional && x.type !== 'checkbox' && 'Required' : invalid) || x.check?.(values[x.name], values) || ''
      bar.valid.text(problem, `field "${x.name}": check`)
      if (problem) bar.invalid.push(`${x.label ?? x.name}: ${problem}`)
    }
    f.values = values
    bar.looked = screen(bar)
    if (!bar.invalid.length) await bar.settle(() => f.view.submit(values, bar.context(f)))
  }
  if (s.undo) {
    const t = bar.toasts.findLast((x) => x.undo) ?? fail('no toast offers undo')
    await w.settle((async () => t.undo())())
  }
  await bar.refresh()
  if (s.wait) {
    await w.advance(s.wait)
    await w.settle()
    await bar.refresh()
  }
  await w.settle()

  // What the step should have done
  const failures = errors.splice(0)
  if (s.fails !== undefined) {
    if (!failures.length) fail(`fails: expected an error matching ${show(s.fails)}, but nothing failed`)
    const text = failures.map((e) => e.message).join('\n')
    if (!(s.fails === true || (s.fails instanceof RegExp ? s.fails.test(text) : text.includes(s.fails)))) fail(`fails: expected ${show(s.fails)}, got ${show(text)}`)
    // A bug is not an error message.
    const bug = failures.find((e) => [TypeError, ReferenceError, RangeError, SyntaxError].includes(e.constructor))
    if (bug && s.fails === true) throw bug
  } else if (failures.length) throw failures[0]

  const copied = bar.copied.slice(from.copied)
  if (s.copies !== undefined && !copied.some((c) => matches(c, s.copies))) fail(`copies: expected ${show(s.copies)}, got ${copied.length ? copied.map(show).join(', ') : 'nothing'}`)
  const text = bar.text()
  const has = (want) => (want instanceof RegExp ? want.test(text) : text.includes(plain(String(want))))
  if (s.shows !== undefined) for (const want of list(s.shows)) if (!has(want)) fail(`shows: ${show(want)} is not on screen`)
  if (s.hides !== undefined) for (const want of list(s.hides)) if (has(want)) fail(`hides: ${show(want)} is on screen`)
  const rows = bar.rows()
  if (s.rows !== undefined && rows.length !== s.rows) fail(`rows: expected ${s.rows}, got ${rows.length}`)
  if (s.min !== undefined && rows.length < s.min) fail(`min: expected at least ${s.min} rows, got ${rows.length}`)
  if (s.first !== undefined && !matches(rows[0]?.title, s.first)) fail(`first: expected ${show(s.first)}, got ${show(rows[0]?.title)}`)
  if ('returns' in s && !matches(bar.returned, s.returns)) fail(`returns: expected ${show(s.returns)}, got ${show(bar.returned)}`)
  if (s.opens !== undefined) {
    const got = w.opened.slice(from.opened)
    if (!got.some((h) => matches(h, s.opens))) fail(`opens: expected ${show(s.opens)}, got ${got.length ? got.map(show).join(', ') : 'nothing'}`)
  }
  if (s.downloads !== undefined) {
    const got = []
    for (const d of w.downloads.slice(from.downloads)) got.push({ ...d, text: w.blobs.has(d.href) ? await w.blobs.get(d.href).text() : d.href.startsWith('data:') ? await (await realFetch(d.href)).text() : undefined })
    const want = typeof s.downloads === 'string' || s.downloads instanceof RegExp ? { name: s.downloads } : s.downloads
    if (!got.some((d) => matches(d, want))) fail(`downloads: expected ${show(want)}, got ${show(got)}`)
  }
  if (s.stores !== undefined) {
    const store = helpers().store
    if (!matches(store, s.stores)) fail(`stores: expected ${show(s.stores)}, got ${show(store)}`)
  }
  if (s.closed !== undefined && bar.closed !== s.closed) fail(`closed: expected ${s.closed}, got ${bar.closed}`)
  if (s.check) {
    const r = await w.settle((async () => s.check(helpers()))())
    if (r === false || typeof r === 'string') fail(`check: ${r || String(s.check).replace(/\s+/g, ' ').slice(0, 160)}`)
  }
}

const realFetch = fetch

// ─── What is on screen, for previews ────────────────────────────────────────

/** The open list, detail view or form as data, or nothing while only the command itself is there. */
function screen(bar) {
  const f = bar.top
  const { view } = f
  if (f.failed || (!view && !f.rows?.length)) return
  const out = { typed: f.query }
  if (view) Object.assign(out, { title: view.title, placeholder: view.placeholder })
  if (view?.form) {
    const shown = (x) => x.type === 'password' ? '••••••••' : x.type === 'checkbox' ? (f.values?.[x.name] ? '✓' : '–') : (x.options?.find((o) => o.value === f.values?.[x.name])?.title ?? String(f.values?.[x.name] ?? ''))
    return { ...out, button: view.button, fields: view.form.map((x) => ({ label: x.label ?? x.name, value: shown(x), hint: x.placeholder, long: x.type === 'textarea' })) }
  }
  if (view?.detail !== undefined) return { ...out, detail: f.text, copies: view.copy ?? f.text, meta: view.meta?.map((m) => ({ label: m.label, value: m.value })) }
  if (view?.chat !== undefined) return
  const rows = bar.rows()
  if (!rows.length) return
  return { ...out, grid: !!view?.grid, side: f.side, selected: f.sel, rows: rows.map((r) => ({
    icon: r.icon ?? bar.ext.icon, image: r.image, title: r.title, subtitle: r.subtitle, hint: r.hint ?? r.shortcut, section: r.section,
    copies: r.run ? undefined : r.href ? undefined : r.copy, opens: r.run ? undefined : r.href,
  })) }
}

/**
 * What each test shows, for `preview.ts`: a list of `{ screen?, command?, args?, copies?, opens?, toast?, downloads?, chosen, test, step }`.
 * `demo` is tried too, with the answers of the tests. Tests that fail are left out: `runExtension` reports them.
 */
export async function record(url, options) {
  const mod = await import(`${url}?${++serial}`)
  const tests = mod.tests ?? []
  const mock = Object.assign({}, ...tests.map((t) => t.mock).filter(Boolean).reverse())
  const seen = []
  for (const [test, t] of [...tests, { query: mod.demo, mock }].entries()) {
    const steps = [t, ...(t.then ? list(t.then) : [])]
    const found = []
    try {
      await session(url, t, options, async (bar, w, errors) => {
        // What opened the screen, and what was filled in for it, still holds in the steps after it.
        let item, args, given
        for (const [n, s] of steps.entries()) {
          const from = { copied: bar.copied.length, opened: w.opened.length, toasts: bar.toasts.length, downloads: w.downloads.length }
          bar.looked = undefined
          if (s.query !== undefined) item = args = given = undefined
          if (s.item !== undefined) {
            item = bar.ext.items[find(bar.ext.items, s.item, 'item')]
            // A secret is typed as dots.
            args = Object.fromEntries((item.args ?? []).flatMap((a) => (s.args?.[a.name] ?? '') === '' ? [] : [[a.placeholder && !/[(…]/.test(a.placeholder) ? a.placeholder : a.name, a.type === 'password' ? '••••••••' : a.options?.find((o) => o.value === s.args[a.name])?.title ?? s.args[a.name]]]))
            given = undefined
          }
          await step(s, bar, w, errors)
          if (s.submit) given = Object.values(s.submit).filter((v) => typeof v === 'string').sort((a, b) => b.length - a.length)[0]
          if (s.fails !== undefined || s.tool !== undefined || bar.invalid.length) continue
          const did = {
            copies: bar.copied[from.copied], opens: w.opened[from.opened], downloads: w.downloads[from.downloads]?.name,
            toast: bar.toasts.slice(from.toasts).findLast((x) => !x.hidden && x.kind !== 'error')?.title,
          }
          const acted = Object.values(did).some((x) => x !== undefined)
          const at = { test: test === tests.length ? -1 : test, step: n, chosen: s.preview === true, typed: s.type ?? s.query }
          const now = bar.closed ? undefined : screen(bar)
          if (now) found.push({ ...at, screen: now, ...(acted && did), command: item?.title, args, given })
          else if (bar.looked && acted) found.push({ ...at, screen: bar.looked, ...did, command: item?.title, args })
          else if (item) found.push({ ...at, command: item.title, icon: item.icon, args, ...did })
        }
      })
      seen.push(...found)
    } catch {}
  }
  return { ext: { title: mod.default.title, icon: mod.default.icon }, demo: mod.demo, seen }
}

// ─── Running ────────────────────────────────────────────────────────────────

let serial = 0
let current

process.on('unhandledRejection', (e) => {
  if (e?.name !== 'AbortError') current?.push(e)
})

const label = (t, i) => t.name ?? (t.query !== undefined ? `query ${show(t.query)}` : t.item !== undefined ? `item ${show(t.item)}${t.args ? ' ' + show(t.args) : ''}` : t.tool ? `tool ${t.tool}` : `test ${i}`)

async function session(url, test, options, body) {
  const errors = (current = [])
  const w = world(test, options.net, (e) => (errors.push(e), e))
  let bar
  try {
    const { default: ext } = await import(`${url}?${++serial}`)
    bar = new Bar(ext, test, w, options, errors)
    const cleanup = ext.setup?.(bar.context(bar.root))
    if (cleanup != null && typeof cleanup !== 'function') fail('setup must return nothing or a cleanup function')
    await w.settle()
    await body(bar, w, errors)
    bar.close()
    cleanup?.()
    await w.settle()
    if (errors.length) throw errors[0]
    if (w.intervals()) fail('an interval is still running after the bar closed and the extension was removed; clear it in onClose, on ctx.signal or in the function setup returns')
    const leak = w.leaks()
    if (leak.length) fail(`leaves the global ${leak.join(', ')} behind`)
    const busy = bar.toasts.find((t) => t.kind === 'busy' && !t.hidden)
    if (busy) fail(`the busy toast ${show(busy.title)} never changes or hides`)
    return { bar, w }
  } catch (e) {
    e.screen = bar?.text()
    throw e
  } finally {
    w.restore()
    current = undefined
  }
}

/**
 * Run every test of one extension.
 * `options`: `net` (allowed hosts), `icons` (known names), `fetches` (whether the source calls fetch).
 * Resolves to a list of `{ name, message, screen? }`, empty when all is well.
 */
export async function runExtension(url, options) {
  const problems = []
  const mod = await import(`${url}?${++serial}`)
  const ext = mod.default
  const seen = { ran: new Set(), matched: new Set(), missed: new Set() }
  let failedRequest = false
  let count = 0

  for (const [i, t] of (mod.tests ?? []).entries()) {
    count++
    try {
      const steps = [t, ...(t.then ? list(t.then) : [])]
      for (const [n, s] of steps.entries())
        for (const k in s) if (!(n ? STEP : TEST).includes(k)) fail(`unknown key "${k}"${n && TEST.includes(k) ? ' in then; put it on the test itself' : ''}`)
      let n = 0
      const { bar, w } = await session(url, t, options, async (bar, w, errors) => {
        for (const s of steps) {
          try {
            await step(s, bar, w, errors)
          } catch (e) {
            if (n) e.step = n
            throw e
          }
          n++
        }
      })
      for (const k of ['ran', 'matched', 'missed']) for (const x of bar[k]) seen[k].add(x)
      failedRequest ||= w.failedRequest
    } catch (e) {
      const bug = !(e instanceof Failure)
      const where = bug && e.stack ? e.stack.split('\n').find((l) => l.includes(url.split('/').at(-1)))?.match(/:(\d+):\d+/)?.[1] : undefined
      problems.push({
        name: `${label(t, i)}${e.step ? `, then ${e.step}` : ''}`,
        message: bug ? `${e.name ?? 'Error'}: ${e.message ?? e}${where ? ` (line ${where})` : ''}` : e.message,
        screen: e.screen,
      })
    }
  }
  if (problems.length) return { problems, count }

  // Everything an extension offers has a test.
  const missing = (message) => problems.push({ name: 'coverage', message })
  for (const [i, it] of (ext.items ?? []).entries()) if (!seen.ran.has(i) && !it.href && it.copy == null) missing(`no test runs the item ${show(it.title)}`)
  for (const t of ext.tools ?? []) if (!seen.ran.has('tool ' + t.name)) missing(`no test runs the tool ${t.name}`)
  for (const [i] of (ext.sources ?? []).entries()) {
    if (!seen.matched.has(i)) missing(`no test gets rows from source ${i}`)
    if (!seen.missed.has(i)) missing(`no test shows a query that source ${i} ignores (add { query: '…', rows: 0 })`)
  }
  if (options.fetches && !failedRequest) missing('no test covers a failed request (mock a status such as 500 and expect fails or shows)')

  // Nonsense must not break anything: no crashes and nothing like "NaN" on screen.
  const nonsense = [['zz ¯\\_(ツ)_/¯ <b>', '-1', '0001-01-01'], ['-0', '0.5', '9999-12-31'], ['999999999999999999999', '1e21', '2024-02-29']]
  for (const [word, number, date] of nonsense) {
    for (const [i, it] of (ext.items ?? []).entries()) {
      if (!it.run) continue
      // What its tests replace, the simulated page lacks, such as drawing on a canvas.
      const { before, html, url: page, selection } = mod.tests?.find((t) => t.before && (t.item === i || t.item === it.title)) ?? {}
      const args = Object.fromEntries((it.args ?? []).map((a) => [a.name, a.options ? optionValues(a.options).at(-1) : a.type === 'number' ? number : a.type === 'date' ? date : word]))
      let offline = false
      try {
        await session(url, { html, url: page, selection, store: {}, prefs: Object.fromEntries((ext.prefs ?? []).map((p) => [p.name, p.value ?? 'x'])), ask: 'ok' }, options, async (bar, w, errors) => {
          try {
            await before?.({ window: w.win, document: w.document, bar: bar.bar })
            w.adopt()
            await bar.run(it, args)
            await bar.refresh()
            if (bar.top.rows && !bar.top.failed) {
              bar.setQuery(word)
              await bar.refresh()
            }
          } finally {
            offline = w.requests.length > 0
            // Plain errors are messages for the user.
            const own = errors.splice(0).filter((e) => e.constructor !== Error || e instanceof Failure)
            if (own.length && !offline) throw own[0]
          }
        })
      } catch (e) {
        if (offline || /no mock answers|which is not declared/.test(e.message)) continue
        problems.push({ name: `nonsense: item ${show(it.title)}, ${show(word)}`, message: `${e instanceof Failure ? '' : e.name + ': '}${e.message}`, screen: e.screen })
      }
    }
  }
  return { problems, count }
}
