/** Contracts between the interface core (`ui.ts`) and the chunks it loads on demand. Not public. */

import type {
  Action, Awaitable, Bar, BarEvent, Config, Context, Extension, Icon, Item, Labels, Manifest, Result, Store, Tool, View,
} from './types.js'

/** Who an item, source or view belongs to. The app itself has no `ext`. */
export interface Owner {
  ext?: Extension
  prefs: Record<string, any>
  store: Store
}

/** One level of the navigation stack. */
export interface Frame {
  view?: View
  owner: Owner
  query: string
  ctx: Context
  handle?: ViewHandle
}

/** What a mounted view gives back to the core. */
export interface ViewHandle {
  /** The view was replaced through `ctx.render`. */
  update?(view: View): void
  /** The search text changed. */
  input?(query: string): void
  /** Handle a key before the core does. Return true to stop there. */
  key?(event: KeyboardEvent): boolean
  /** Actions for the footer and the actions panel. The first is ↵. */
  actions?(): Action[]
  /** Take focus. Without it the search input keeps focus. */
  focus?(): void
  destroy?(): void
  /** The selected row, and the rows marked in a `multi` list. */
  item?(): Item | undefined
  marked?(): Item[]
}

/** Lazy view chunks export `mount`. `host` is empty and fills the body of the bar. */
export type Mount<V extends View = View> = (host: HTMLElement, view: V, frame: Frame, ui: UI) => ViewHandle

/** The loaded interface, as the lazy chunks see it. */
export interface UI extends Bar {
  readonly root: ShadowRoot
  readonly config: Config
  readonly frame: Frame
  /** Labels take at most one value, named `x`: `t('ask', { x: name })`. */
  t(key: keyof Labels, values?: Record<string, string | number>): string
  /** Add the English labels of a lazy chunk. */
  words(labels: Partial<Labels>): void
  icon(icon?: Icon): Element
  context(owner?: Owner, args?: Record<string, string>, signal?: AbortSignal): Context
  /** Apply what a `run` returned: push, copy, toast or close. */
  settle(result: Result, ctx: Context): Awaitable<void>
  /** Run an item. `via` `"ai"` and `"agent"` never close the bar or apply the result: `agent.ts` does that and describes it to the model. */
  run(item: Item, via: Extract<BarEvent, { type: 'run' }>['via'], args?: Record<string, string>): Promise<Result>
  actions(item: Item): Action[]
  /** Items and source results for a query, for AI tools and agents. */
  find(query: string, signal: AbortSignal, limit?: number): Promise<Item[]>
  /** Tools from the config and from extensions. */
  tools(): { tool: Tool; owner: Owner }[]
  /** Add an extension known only by its manifest; its code loads on first use. An id that was added before is replaced. */
  addManifest(manifest: Manifest): () => void
  /** Push the settings form of an added extension. */
  settings(id: string): void
  /** Offer to install extensions from a `#qik+a,b` link. */
  link(ids: string[]): void
  /** Redraw the header, footer and actions after a view's state changed. */
  refresh(): void
  /** Tell screen readers. */
  announce(text: string): void
  emit(event: BarEvent): void
  /** Add CSS for a lazy chunk, once per key. */
  style(key: string, css: string): void
  /** Saved data under the bar's prefix. */
  readonly saved: Store
}
