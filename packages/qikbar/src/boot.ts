import type { Bar, Config, Item } from './types.js'
import type { UI } from './internal.js'
import { press, pressed } from './hotkeys.js'

/** `ui.ts` turns the boot object into the full bar, so everyone holds the same object before and after. */
export type MountUI = (bar: Bar, config: Config, pressed: (shortcut: string) => boolean, gone: AbortSignal) => void

/**
 * The part every page pays for: hotkeys, item shortcuts and `[data-qikbar-open]`.
 * The interface loads when the browser is idle or at first use; calls made before that wait in `queue`.
 */
export function boot(options: Config = {}, load: () => Promise<{ mount: MountUI }>): Bar {
  const config = { ...options }
  const queue: (() => void)[] = []
  const gone = new AbortController()
  const { signal } = gone
  let loading: Promise<void> | undefined
  let ready = false
  /** Keys pressed after the bar was asked to open and before it could. */
  let keys: KeyboardEvent[] | undefined

  const preload = () =>
    (loading ||= typeof document == 'undefined' ? Promise.resolve() : load().then((ui) => {
      if (signal.aborted) return
      ui.mount(bar, config, pressed, signal)
      ready = true
      for (const run of queue) run()
      for (const e of keys || []) {
        // Escape closed it again.
        if (!bar.frame) break
        const { ctx, query } = bar.frame
        if (e.key == 'Backspace') ctx.setQuery(query.slice(0, -1))
        else if (!e.key[1]) ctx.setQuery(query + e.key)
        else bar.root.activeElement?.dispatchEvent(new KeyboardEvent('keydown', e))
        // It runs what was typed before it.
        if (e.key == 'Enter') break
      }
    }, (error) => {
      loading = keys = undefined
      throw error
    }))
  const use = () => { preload().catch(console.error) }
  const later = (run: () => void) => { ready ? run() : queue.push(run) }

  const bar = {
    isOpen: false,
    items: () => config.items || [],
    preload,
    set: (next) => { ready ? bar.set(next) : Object.assign(config, next) },
    destroy: () => gone.abort(),
    confirm: (question) => preload().then(() => bar.confirm(question)),
    toast(toast) {
      let handle: ReturnType<Bar['toast']>
      later(() => { handle = bar.toast(toast) })
      use()
      return { update: (next) => later(() => handle.update(next)), hide: () => later(() => handle.hide()) }
    },
  } as UI
  for (const name of ['open', 'toggle', 'push', 'ask', 'close', 'pop', 'run'] as const)
    bar[name] = (...args: any[]): any => {
      if (/^[opta]/.test(name)) keys ||= []
      later(() => (bar[name] as any)(...args))
      use()
    }
  for (const name of ['add', 'on'] as const)
    bar[name] = (...args: any[]) => {
      let undo: (() => void) | undefined
      let removed: boolean
      later(() => { if (!removed) undo = (bar[name] as any)(...args) })
      return () => {
        removed = true
        undo?.()
      }
    }

  if (typeof document == 'undefined') return bar
  const listen = { signal, capture: true }

  document.addEventListener('keydown', (e) => {
    // Autofill sends key events without a key.
    if (!e.key || e.isComposing || e.defaultPrevented) return
    press(e)
    const { hotkey = 'mod+k' } = config
    let item: Item | undefined
    if (hotkey && [hotkey].flat().some(pressed)) {
      // Holding the keys, or pressing them again because nothing happened yet, is not a second press.
      if (!ready) bar.open()
      else if (!e.repeat) bar.toggle()
    } else if (keys && !ready && !e.ctrlKey && !e.metaKey && /^(.$|Ba|En|Es|Ar)/.test(e.key)) keys.push(e)
    else if (config.shortcuts != false && (!bar.isOpen || config.inline) && (item = bar.items().find((i) => i.shortcut && pressed(i.shortcut)))) e.repeat || bar.run(item, 'shortcut')
    else return
    e.preventDefault()
    e.stopPropagation()
  }, listen)

  for (const type of ['click', 'pointerover', 'focusin'])
    document.addEventListener(type, (e) => {
      const opener = (e.target as Element).closest?.('[data-qikbar-open]')
      if (!opener) {
        // The user went on with something else.
        if (type != 'pointerover' && !ready) keys = undefined
        return
      }
      if (type != 'click') return use()
      e.preventDefault()
      bar.open({ query: (opener as HTMLElement).dataset.qikbarOpen })
    }, listen)

  const link = () => {
    const ids = /^#qik\+([\w,-]+)/.exec(location.hash)
    if (!config.store || !ids) return
    // Ask once, not again on every reload.
    history.replaceState(history.state, '', location.pathname + location.search)
    later(() => bar.link(ids[1]!.split(',')))
    use()
  }
  addEventListener('hashchange', link, listen)
  link()

  // Safari has no requestIdleCallback.
  const idle = () => { 'requestIdleCallback' in window ? requestIdleCallback(use, { timeout: 2000 }) : setTimeout(use) }
  if (config.inline) use()
  else if (document.readyState == 'complete') idle()
  else addEventListener('load', idle, listen)
  return bar
}
