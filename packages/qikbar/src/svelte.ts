/**
 * Svelte 4 and 5.
 *
 *     <svelte:body use:qikbar={{ items, navigate: goto }} />   the bar
 *     <div use:qikbar={{ inline: true, items }}></div>         a bar in place
 *     <main use:items={[{ title: 'Archive', run: archive }]}>  items while the element exists
 *     $effect(() => add(source))                               the same without an element
 *     <button onclick={() => $bar?.open()}>                    the mounted bar
 */

import { current, isOpen as open, keep, mount, watch, watchOpen, type What } from './bind.js'
import type { Bar, Config } from './types.js'

/** Start a bar from a module, such as `hooks.client.ts`. Components still find it. */
export { qikbar as start } from './bind.js'
export type * from './types.js'

interface Handle<T> {
  update(value: T): void
  destroy(): void
}
interface Readable<T> {
  subscribe(run: (value: T) => void): () => void
}

/** Action that starts a bar. With `inline: true` it renders inside the element. */
export function qikbar(node: Element, config: Omit<Config, 'inline'> & { inline?: boolean } = {}): Handle<typeof config> {
  const read = (c: typeof config): Config => ({ ...c, inline: c.inline ? node : undefined })
  const { update, stop } = mount(read(config))
  return { update: c => update(read(c)), destroy: stop }
}

/** Action that keeps items, a source or an extension in the bar while the element exists. */
export function items(_node: Element, what: What): Handle<What> {
  const { update, stop } = keep(what)
  return { update, destroy: stop }
}

/** Add items, a source, an extension or a registry id. Returns a function that removes it. */
export const add = (what: What, prefs?: Record<string, any>): (() => void) => keep(what, prefs).stop

const store = <T>(read: () => T, sub: (f: () => void) => () => void): Readable<T> => ({
  subscribe(run) {
    run(read())
    return sub(() => run(read()))
  },
})

/** Store with the mounted bar, or undefined until it is there. */
export const bar: Readable<Bar | undefined> = store(current, watch)
/** Store that tells whether the bar is open. */
export const isOpen: Readable<boolean> = store(open, watchOpen)
