/** `q.js`: a bar from one script tag. Options come from its `data-*` attributes. */
import type { Bar, Config } from './types.js'
import { boot } from './boot.js'

/** The interface chunk, relative to this script. Set by the build. */
declare const UI_CHUNK: string

// From the prototype: `<img name=currentScript>` on the page would hide the real one.
const { src, dataset } = Reflect.get(Document.prototype, 'currentScript', document) as HTMLScriptElement
const { use, accent, ai, theme, shader, mode, hotkey, placeholder, lang } = dataset
/** `""` and `"true"` are on, `"false"` is off, anything else is a value. */
const flag = (value?: string): any => value && value != 'true' ? value != 'false' && value : value != null

const bar: Bar = boot({
  use: use?.split(/[\s,]+/).filter(Boolean),
  theme: shader ? { shader } : theme as Config['theme'],
  // Over a named theme too, whose text colour for the accent no longer fits.
  css: accent && `:host{--qik-accent:${accent}!important;--qik-on-accent:initial!important}`,
  mode: mode as Config['mode'],
  hotkey: hotkey == 'false' ? false : hotkey,
  placeholder,
  lang,
  ai,
  store: flag(dataset.store),
  launcher: flag(dataset.launcher),
  index: flag(dataset.index ?? ''),
  registry: dataset.registry || new URL('x', src).href,
}, () => import(new URL(UI_CHUNK, src).href))

;(window as any).qikbar = bar
dispatchEvent(new CustomEvent('qikbar', { detail: bar }))
