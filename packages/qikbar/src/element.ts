/**
 * `<qik-bar>`: the bar as a custom element, for plain HTML, Angular, Rails, htmx and the like.
 *
 *     <qik-bar placeholder="Search Acme" launcher="touch" use="weather uuid">
 *       <a href="/billing" data-icon="card" data-section="Account">Billing</a>
 *       <button onclick="toggleTheme()">Toggle theme</button>
 *     </qik-bar>
 *
 * Links and buttons inside become items and are not shown. Every option of
 * `qikbar()` is also a property: `el.navigate = router.push`. Events are fired
 * as `qik-open`, `qik-run` and so on, with the details in `event.detail`.
 */

import { mount } from './bind.js'
import type { Bar, Config } from './types.js'

const OPTIONS = 'items sources use tools navigate index hotkey shortcuts placeholder recents pins ai webmcp semantic store registry theme mode css labels inline launcher storage on'.split(' ')

export interface QikbarElement extends Omit<Config, 'id' | 'lang' | 'inline'> {}

// Importing this file on a server must not fail.
const Base = (globalThis.HTMLElement ?? class {}) as typeof HTMLElement

export class QikbarElement extends Base {
  declare inline?: boolean
  #props: any = {}
  #bar?: ReturnType<typeof mount>
  #seen?: MutationObserver

  /** The bar, while the element is in the document. */
  get bar(): Bar | undefined {
    return this.#bar?.bar
  }

  open(options?: Parameters<Bar['open']>[0]) {
    this.bar?.open(options)
  }

  close() {
    this.bar?.close()
  }

  connectedCallback() {
    // Properties set before the element was defined.
    for (const k of OPTIONS)
      if (Object.hasOwn(this, k)) {
        const v = (this as any)[k]
        delete (this as any)[k]
        ;(this as any)[k] = v
      }
    // A shadow root without a slot hides the links and buttons.
    const root = this.shadowRoot ?? this.attachShadow({ mode: 'open' })
    root.replaceChildren(document.createElement('div'))
    this.#bar = mount(this.#config())
    this.#bar.bar.on(e => this.dispatchEvent(new CustomEvent('qik-' + e.type, { detail: e })))
    this.#seen = new MutationObserver(() => this.#update())
    this.#seen.observe(this, { childList: true, subtree: true, characterData: true, attributes: true })
  }

  disconnectedCallback() {
    this.#seen!.disconnect()
    this.#bar!.stop()
    this.#bar = undefined
  }

  #update() {
    this.#bar?.update(this.#config())
  }

  #config(): Config {
    const c: any = { id: this.getAttribute('name') ?? undefined }
    for (const { name, value } of this.attributes)
      if (OPTIONS.includes(name) || name == 'lang')
        c[name] = name == 'use' ? value.split(/[\s,]+/).filter(Boolean) : value == 'false' ? false : value == 'true' || value || true
    Object.assign(c, this.#props)
    c.inline = c.inline ? this.shadowRoot!.firstElementChild : undefined
    c.items = [...(c.items ?? []), ...[...this.querySelectorAll<HTMLElement>('a, button')].map(el => {
      const { icon, section, subtitle, hint, shortcut, keywords } = el.dataset
      return {
        id: el.id || undefined,
        title: el.textContent!.replace(/\s+/g, ' ').trim(),
        icon, section, subtitle, hint, shortcut,
        keywords: keywords?.split(','),
        ...(el.matches('a[href]') ? { href: el.getAttribute('href')! } : { run: () => el.click() }),
      }
    })]
    return c
  }

  static {
    for (const k of OPTIONS)
      Object.defineProperty(this.prototype, k, {
        configurable: true,
        get() { return this.#props[k] },
        set(v) {
          this.#props[k] = v
          this.#update()
        },
      })
    globalThis.customElements?.get('qik-bar') ?? globalThis.customElements?.define('qik-bar', this)
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'qik-bar': QikbarElement
  }
}
