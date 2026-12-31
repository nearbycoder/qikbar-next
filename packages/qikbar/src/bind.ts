/** Shared by the framework bindings: one place that knows the mounted bar and keeps it up to date. */

import { qikbar as create } from './index.js'
import type { Bar, Config, Extension, Item, Source } from './types.js'

export type What = Item | Item[] | Source | Extension | string

/** Mounted bars. The last one takes what components add; inline bars only when there is no other. */
const bars: Bar[] = []
const watchers = new Set<() => void>()
const tell = () => watchers.forEach(f => f())

export const current = (): Bar | undefined => bars.at(-1)
export const watch = (f: () => void) => {
  watchers.add(f)
  return () => void watchers.delete(f)
}

const plain = (v: any) => v && (Array.isArray(v) || Object.getPrototypeOf(v) == Object.prototype)

/** Equal as data. Any two functions are equal, because `live` always calls the latest one. */
export const same = (a: any, b: any): boolean =>
  typeof a == 'function' ? typeof b == 'function'
  : plain(a) && plain(b) ? Object.keys(a).length == Object.keys(b).length && Object.keys(a).every(k => same(a[k], b[k]))
  : a instanceof RegExp ? String(a) == String(b)
  : Object.is(a, b)

/** A deep copy whose functions call whatever `get` holds by then, so closures are never stale. */
export const live = (v: any, get: () => any): any =>
  typeof v == 'function' ? function (this: any, ...args: any[]) { return (get() ?? v).apply(this, args) }
  : Array.isArray(v) ? v.map((x, i) => live(x, () => get()?.[i]))
  : plain(v) ? Object.fromEntries(Object.keys(v).map(k => [k, live(v[k], () => get()?.[k])]))
  : v

/** Start a bar. `update` applies only the keys that changed. */
export const mount = (config: Config) => {
  let now: any = config
  const copy = live(now, () => now)
  const bar = create({ ...copy })
  config.inline ? bars.unshift(bar) : bars.push(bar)
  tell()
  return {
    bar,
    /** `fast` skips values that are the same object, for frameworks that never mutate. */
    update(next: any, fast?: boolean) {
      const diff: any = {}
      const prev = now
      now = next
      for (const k in { ...copy, ...next })
        if (!(fast && prev[k] === next[k]) && !same(copy[k], next[k])) diff[k] = copy[k] = live(next[k], () => now[k])
      for (const _ in diff) return bar.set(diff)
    },
    stop() {
      const i = bars.indexOf(bar)
      if (i < 0) return
      bars.splice(i, 1)
      // What components added is taken out before the bar goes.
      tell()
      bar.destroy()
    },
  }
}

/** Keep something in the mounted bar, whenever that appears, until `stop`. */
export const keep = (what: What, prefs?: Record<string, any>) => {
  let now = what
  let copy: any
  let bar: Bar | undefined
  let off: (() => void) | undefined
  const put = () => {
    off?.()
    off = bar?.add(copy = live(now, () => now), prefs)
  }
  const check = () => {
    if (bar != current()) {
      bar = current()
      put()
    }
  }
  const stop = watch(check)
  check()
  return {
    update(next: What) {
      now = next
      if (bar && !same(copy, next)) put()
    },
    stop() {
      stop()
      off?.()
    },
  }
}

/** Bars started by `qikbar`, by id and hotkey. */
const started: Record<string, () => void> = {}

/** Start a bar outside a component, for example next to your router. Components still find it. */
export const qikbar = (config: Config = {}): Bar => {
  // Hot reloading runs a module again without a page load. The new bar takes the place of the old one.
  const key = `${config.id} ${config.hotkey}`
  if (!config.inline) started[key]?.()
  const { bar, stop } = mount(config)
  if (!config.inline) started[key] = stop
  return Object.create(bar, { destroy: { value: stop } })
}

export const isOpen = (): boolean => !!current()?.isOpen
/** Call `f` when the bar opens, closes, appears or goes away. */
export const watchOpen = (f: () => void) => {
  let off: (() => void) | undefined
  const check = () => {
    off?.()
    off = current()?.on(e => /^(open|close)$/.test(e.type) && f())
    f()
  }
  const stop = watch(check)
  check()
  return () => {
    stop()
    off?.()
  }
}
