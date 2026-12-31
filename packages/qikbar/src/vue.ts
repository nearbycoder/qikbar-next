/** Vue 3. Reactive state inside items and configuration is followed, functions included. */

import { defineComponent, h, onBeforeUnmount, onMounted, shallowRef, toValue, watch as observe, type DefineComponent, type MaybeRefOrGetter, type ShallowRef } from 'vue'
import { current, isOpen, keep, live, mount, watch, watchOpen, type What } from './bind.js'
import type { Bar, Config, Extension, Item, Source } from './types.js'

export { qikbar } from './bind.js'
export type * from './types.js'

export interface QikbarProps extends Omit<Config, 'inline'> {
  /** Render in place instead of as a dialog. */
  inline?: boolean
}

/** Run while mounted, and again whenever reactive state in `read()` changes, however deep. */
function follow(read: () => any, start: (value: any) => { update(value: any): void; stop(): void }) {
  let on: ReturnType<typeof start> | undefined
  // Copying reads everything, so Vue tracks everything.
  onMounted(() => observe(() => live(read(), read), v => on ? on.update(v) : (on = start(v)), { immediate: true }))
  onBeforeUnmount(() => on?.stop())
}

/** The bar: `<Qikbar :items="items" :navigate="router.push" />`. Put it once in your root component. */
export const Qikbar = defineComponent({
  inheritAttrs: false,
  setup(_, { attrs }) {
    const el = shallowRef<HTMLElement>()
    const inline = () => attrs.inline != null && attrs.inline !== false
    follow(() => {
      const c: any = {}
      // `<Qikbar store>` arrives as an empty string.
      for (const k in attrs) c[k] = attrs[k] === '' && !/^(placeholder|css)$/.test(k) ? true : attrs[k]
      delete c.class
      delete c.style
      c.inline = inline() ? el.value : undefined
      return c
    }, mount)
    return () => inline() ? h('div', { ref: el, class: attrs.class, style: attrs.style as any }) : null
  },
}) as unknown as DefineComponent<QikbarProps>

const ref = <T>(read: () => T, sub: (f: () => void) => () => void) => {
  const r = shallowRef(read())
  onBeforeUnmount(sub(() => (r.value = read())))
  return r
}

/** The mounted bar, or undefined until it is there. */
export const useQikbar = (): Readonly<ShallowRef<Bar | undefined>> => ref(current, watch)

/** Whether the bar is open. */
export const useIsOpen = (): Readonly<ShallowRef<boolean>> => ref(isOpen, watchOpen)

const useKeep = (what: MaybeRefOrGetter<What>, prefs?: Record<string, any>) => follow(() => toValue(what), w => keep(w, prefs))

/** Items that are in the bar while this component is mounted: an array, a ref or a getter. */
export const useItems = (items: MaybeRefOrGetter<Item[]>) => useKeep(items)

/** A source for as long as this component is mounted. */
export const useSource = (source: Source) => useKeep(source)

/** An extension, or its registry id, for as long as this component is mounted. */
export const useExtension = (extension: Extension | string, prefs?: Record<string, any>) => useKeep(extension, prefs)
