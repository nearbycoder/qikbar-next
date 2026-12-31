/**
 * 24px stroke icons as path data. `o4` stands for a circle of radius 4 from its leftmost point.
 */
import type { Icon } from './types.js'

export const common: Record<string, string> = {
  search: 'M3 11o8M21 21l-4.3-4.3',
  settings: 'M4 8h7M17 8h3M11 8o3M4 16h3M13 16h7M7 16o3',
  home: 'M4 10.5 12 4l8 6.5V20H4zM10 20v-6h4v6',
  user: 'M8 8o4M4 21c0-4 3.5-6 8-6s8 2 8 6',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  globe: 'M3 12o9M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18',
  file: 'M5 3h9l5 5v13H5zM14 3v5h5',
  back: 'M19 12H5M11 6l-6 6 6 6',
  pin: 'M9 3h6l-1 7 4 4H6l4-4zM12 14v7',
  command: 'M9 9h6v6H9zM9 9H6.5A2.5 2.5 0 1 1 9 6.5zM15 9V6.5A2.5 2.5 0 1 1 17.5 9zM15 15h2.5a2.5 2.5 0 1 1-2.5 2.5zM9 15v2.5A2.5 2.5 0 1 1 6.5 15z',
  bolt: 'M13 3 5 14h6l-1 7 8-11h-6z',
}

const svg = (tag: string, attrs: Record<string, string>) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const k in attrs) el.setAttribute(k, attrs[k]!)
  return el
}

/** Path data with its circles written out. */
export const circles = (d: string) => d.replace(/o([\d.]+)/g, (_, r) => `a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0-${r * 2} 0`)

const known = { ...common }
/** Set when the less common ones are here. */
let all: unknown

/** Turn an `Icon` into an element. Less common names load on first use. */
export function icon(name: Icon = 'dot'): Element {
  if (/^(https?:|\.{0,2}\/|data:image)/.test(name)) return Object.assign(document.createElement('img'), { src: name, alt: '', className: 'i' })
  if (/^[a-z][a-z\d-]*$/.test(name)) {
    const el = svg('svg', { viewBox: '0 0 24 24', class: 'i', 'aria-hidden': 'true' })
    const path = svg('path', {})
    el.append(path)
    const fill = () => path.setAttribute('d', circles(Object.hasOwn(known, name) ? known[name]! : 'M12 12h.01'))
    // At once when it can be, so icons don't blink while rows scroll by.
    if (all || Object.hasOwn(known, name)) fill()
    else import('./icons-more.js').then((m) => { all = Object.assign(known, m.more) }, () => {}).then(fill)
    return el
  }
  const el = document.createElement('span')
  el.className = 'i'
  if (/^\s*<svg[\s>]/i.test(name)) try { el.innerHTML = name } catch { return icon() } // Trusted Types
  else el.textContent = name
  return el
}
