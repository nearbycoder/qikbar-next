/** Everything the site's pages do beyond HTML and CSS. */

import type { Bar, Item } from '../../packages/qikbar/src/types'
import { $, all, write } from './dom'
import { market } from './market'
import { themes } from './themes'

const root = document.documentElement
const isDark = () => (root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) == 'dark'
const flip = () => {
  write('theme', (root.dataset.theme = isDark() ? 'light' : 'dark'))
  for (const meta of all('meta[name=theme-color]')) meta.setAttribute('content', isDark() ? '#0A0A0A' : '#F2F1EF')
}

/** Copies text, or the text at an address that starts with `/`. */
function copy(text: string) {
  if (text[0] != '/') return navigator.clipboard.writeText(text)
  // The address is fetched inside the item, so Safari still sees the click that allowed it.
  const blob = fetch(text).then((r) => r.blob()).then((b) => new Blob([b], { type: 'text/plain' }))
  return navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob })])
}

if (!/Mac|iP/.test(navigator.platform)) for (const key of all('kbd, .keys dt')) key.textContent = key.textContent!.replace('⌘⇧', 'Ctrl Shift ').replace('⌘', 'Ctrl ')

type More = typeof import('./more').more
/** What few visitors need is in a file of its own. */
const more = <K extends keyof More>(what: K, ...rest: Parameters<More[K]>): Promise<any> =>
  import($('[data-more]')!.dataset.more!).then((m) => m.more[what](...rest)).catch(() => {})
const clicks: number[] = []

document.addEventListener('click', async (e) => {
  const button = (e.target as Element).closest<HTMLButtonElement>('button')
  if (!button) return
  if (button.dataset.mode != null) {
    flip()
    if (clicks.push(e.timeStamp) > 6 && e.timeStamp - clicks.at(-7)! < 4000) clicks.length = 0, more('mode')
  }
  if (button.dataset.copy != null) {
    const label = button.textContent
    button.ariaLive = 'polite'
    try {
      await copy(button.dataset.copy || button.previousElementSibling!.textContent!)
      button.textContent = 'Copied'
    } catch {
      button.textContent = 'Copy failed'
    }
    setTimeout(() => { button.textContent = label }, 1400)
  }
})

/** Tabs: a click or an arrow key shows another panel. */
function pick(tab: HTMLElement) {
  for (const other of all('[role=tab]', tab.parentElement!)) {
    const on = other == tab
    other.ariaSelected = String(on)
    other.tabIndex = on ? 0 : -1
    $('#' + other.id + '-panel')!.hidden = !on
  }
}
document.addEventListener('click', (e) => {
  const tab = (e.target as Element).closest<HTMLElement>('[role=tab]')
  if (tab) pick(tab)
})
document.addEventListener('keydown', (e) => {
  const tab = (e.target as Element).closest?.<HTMLElement>('[role=tab]')
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
  if (!tab || !step) return
  const tabs = all('[role=tab]', tab.parentElement!)
  const next = tabs.at((tabs.indexOf(tab) + step) % tabs.length)!
  pick(next)
  next.focus()
})

let keys: number[] = []
document.addEventListener('keydown', (e) => {
  keys = [...keys, e.keyCode].slice(-10)
  if (`${keys}` == '38,38,40,40,37,39,37,39,66,65' && !(e.composedPath()[0] as Element).matches('input,textarea')) more('keys')
})
let pause: ReturnType<typeof setTimeout>
$('#q')?.addEventListener('input', (e) => {
  const box = e.target as HTMLInputElement
  clearTimeout(pause)
  if (/^(cat|kitty|meow)$/i.test(box.value.trim())) pause = setTimeout(() => more('search', box), 700)
})
$('.lost')?.addEventListener('pointerdown', (e) => {
  const up = new AbortController()
  addEventListener('pointerup', () => up.abort(), { once: true })
  more('lost', e, up.signal)
}, { once: true })
if ($('.landing') && / (Dec 31|Jan 01|Oct 31)|^Fri \w+ 13/.test(Date())) setTimeout(() => more('day'), 2500)
Object.assign(window, { dig: () => void more('console') })
console.log('%c Q ', 'background:#C8142F;color:#fff;font:700 24px monospace')

const tag = '<script src="https://qikbar.com/q.js" async></script>'
/** A row that types for you, to show what the bar can do. */
const show = (title: string, query: string, icon: string): Item => ({ title, hint: query, icon, section: 'Try one', run: (ctx) => { ctx.setQuery(query); return false } })
const samples = ['currency', 'emoji', 'world-clock', 'timer']
const items: Item[] = [
  { title: 'Copy the script tag', icon: 'copy', keywords: ['install', 'add', 'setup'], section: 'Add Qikbar to your site', run: () => ({ copy: tag, toast: 'Script tag copied' }) },
  { title: 'Copy the setup command', icon: 'terminal', keywords: ['install', 'npm', 'npx'], hint: 'npx', section: 'Add Qikbar to your site', run: () => ({ copy: 'npx @qikbar/qikbar', toast: 'Command copied' }) },
  { title: 'Read the docs', icon: 'book', href: '/docs', keywords: ['documentation', 'guide', 'help'], section: 'Go to' },
  { title: 'Browse extensions', icon: 'puzzle', href: '/extensions', keywords: ['marketplace', 'store'], section: 'Go to' },
  { title: 'Build a theme', icon: 'palette', href: '/themes', keywords: ['colors', 'style'], section: 'Go to' },
  { title: 'GitHub', icon: 'code', href: 'https://github.com/nearbycoder/qikbar-next', keywords: ['source', 'code', 'issues'], section: 'Go to' },
  { title: 'Switch between light and dark', icon: 'moon', keywords: ['mode', 'theme', 'night'], section: 'This page', run: flip },
]

function start(bar: Bar) {
  const inline = $('#bar')
  bar.set({
    items: inline ? [show('Do the math', '15% of 240', 'calculator'), show('Convert money', '20 usd to eur', 'dollar'), show('Ask for the time', 'time in tokyo', 'clock'), ...items] : items,
    index: false,
    placeholder: inline ? 'Type here' : 'Search Qikbar',
    // In the theme builder it looks as it does on top of a page. On the landing page it is a panel. `site.css` sets the colors.
    ...(inline && { inline, recents: false, css: '.d.in:focus-within header{box-shadow:inset 0 -2px var(--a)}' + ($('#knobs') ? '.d.in{width:min(var(--qik-width,640px),100%);height:420px}' : '.d.in{border:0;min-height:430px}.d.in .l{height:334px;scrollbar-width:none}') }),
  })
  bar.add({ match: /^(xyzzy|good ?night|aurora|happy new year)$/i, top: true, search: (query: string) => more('bar', query, bar as any).then((rows) => rows ?? []) })
  market(bar, inline ? samples : [])
  themes(bar)
  // The index of docs and extensions is only worth its bytes once someone types.
  addEventListener('input', () => fetch('/search.json').then((r) => r.json()).then((list) => bar.add(list)).catch(() => {}), { once: true })
}

const bar = (window as any).qikbar as Bar | undefined
if (bar?.set) start(bar)
else addEventListener('qikbar', (e) => start((e as CustomEvent<Bar>).detail), { once: true })
