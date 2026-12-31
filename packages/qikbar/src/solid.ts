/** SolidJS 1 and 2. Pass accessors for values that change; functions always see the latest state. */

import { createEffect, createSignal, onCleanup, type Accessor } from 'solid-js'
import { current, isOpen, keep, live, mount, watch, watchOpen, type What } from './bind.js'
import type { Bar, Config, Extension, Item, Source } from './types.js'

export { qikbar } from './bind.js'
export type * from './types.js'

export interface QikbarProps extends Omit<Config, 'inline'> {
  /** Render in place instead of as a dialog. */
  inline?: boolean
}

/**
 * Solid 2 splits an effect in two functions. Solid 1 takes the second for the previous value and hands it back,
 * which tells them apart without an import that one of them lacks.
 */
const effect = <T>(read: () => T, run: (value: T) => void) =>
  createEffect((prev: any) => {
    const v = read()
    return prev == run ? (run(v), run) : v
  }, run)

/** Start with `read()` and update whenever a signal or store it reads changes, however deep. */
function follow(read: () => any, start: (value: any) => { update(value: any): void; stop(): void }) {
  let on: ReturnType<typeof start> | undefined
  // Copying reads everything, so Solid tracks everything.
  effect(() => live(read(), read), v => {
    if (v) on ? on.update(v) : (on = start(v))
  })
  onCleanup(() => on?.stop())
}

/** The bar: `<Qikbar items={items} navigate={navigate} />`. Put it once near the root of your app. */
export function Qikbar(props: QikbarProps): any {
  const [el, setEl] = createSignal<HTMLElement>()
  // Made after mounting, so the server's HTML and the first render match.
  effect(() => props.inline, inline => {
    if (inline) setEl(el => el ?? document.createElement('div'))
  })
  follow(() => (!props.inline || el()) && { ...props, inline: props.inline ? el() : undefined }, mount)
  return el
}

const signal = <T>(read: () => T, sub: (f: () => void) => () => void): Accessor<T> => {
  // Solid 2 must be told that a component may write it: `sub` can report at once.
  const [get, set] = createSignal(read(), { ownedWrite: true } as {})
  onCleanup(sub(() => set(read as any)))
  return get
}

/** The mounted bar, or undefined until it is there. */
export const useQikbar = (): Accessor<Bar | undefined> => signal(current, watch)

/** Whether the bar is open. */
export const useIsOpen = (): Accessor<boolean> => signal(isOpen, watchOpen)

const useKeep = (what: What | Accessor<What>, prefs?: Record<string, any>) =>
  follow(() => typeof what == 'function' ? what() : what, w => keep(w, prefs))

/** Items that are in the bar while the owner is alive: an array, or an accessor that is followed. */
export const useItems = (items: Item[] | Accessor<Item[]>) => useKeep(items)

/** A source for as long as the owner is alive. */
export const useSource = (source: Source) => useKeep(source)

/** An extension, or its registry id, for as long as the owner is alive. */
export const useExtension = (extension: Extension | string, prefs?: Record<string, any>) => useKeep(extension, prefs)
