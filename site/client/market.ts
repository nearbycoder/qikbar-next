/** The marketplace: ranked search, the jump list, and the set of extensions a visitor is putting together. */

import type { Engine } from '../../packages/qikbar/src/engine'
import type { Bar, Item, Manifest } from '../../packages/qikbar/src/types'
import { $, all, read, write } from './dom'

const parse = (text: string | null): string[] => {
  try { return JSON.parse(text || '[]').filter((id: unknown) => /^[a-z\d-]+$/.test(String(id))) } catch { return [] }
}

// ─── The set ────────────────────────────────────────────────────────────────

let chosen = parse(read('set'))
let bar: Bar | undefined
/** What is in this page's bar, and how to take it out again. */
const live = new Map<string, () => void>()
/** Added by "Try it" until the page is left, without joining the set. */
const tried = new Set<string>()

function show() {
  for (const button of all<HTMLButtonElement>('[data-add]')) {
    const on = String(chosen.includes(button.dataset.add!))
    if (button.ariaPressed == on) continue
    button.ariaPressed = on
    button.textContent = on == 'true' ? 'Added' : 'Add'
  }
  const tray = $('.tray')
  if (!tray) return
  const n = chosen.length
  tray.hidden = !n
  $('.tray strong')!.textContent = `${n} extension${n == 1 ? '' : 's'}`
  $('#tray-tag')!.textContent = `<script src="https://qikbar.com/q.js" data-use="${chosen.join(' ')}" async></script>`
  $('#tray-npx')!.textContent = `npx @qikbar/qikbar add ${chosen.join(' ')}`
  $('#tray-set')!.replaceChildren(...chosen.map((id) => {
    const button = document.createElement('button')
    button.dataset.drop = button.textContent = id
    button.ariaLabel = 'Remove ' + id
    return button
  }))
}

function save(next: string[]) {
  chosen = next
  write('set', JSON.stringify(chosen))
  show()
  sync()
}

function sync() {
  if (!bar) return
  for (const id of chosen) if (!live.has(id)) live.set(id, bar.add(id))
  for (const [id, remove] of live) if (!chosen.includes(id)) remove(), live.delete(id)
}

// ─── Search ─────────────────────────────────────────────────────────────────

/** Hits below this share letters with the query, not much more. Neither do those far below the best one. */
const GOOD = 0.58, NEAR = 0.2

/** What a row says, and what the manifest adds: the words its commands are found by. */
const describe = (li: HTMLElement, more?: Manifest): Item => ({
  title: li.querySelector('b')!.textContent!,
  subtitle: li.querySelector('span')!.textContent!,
  keywords: more && [more.tags, more.items?.map((c) => [c.title, c.keywords]), more.try].flat(3).filter(Boolean) as string[],
})

/** What the engine does, without ranking or typos. */
const plain = (): Engine => {
  let texts: string[] = []
  return {
    load(items) { texts = items.map((it) => `${it.title} ${it.subtitle} ${it.keywords ?? ''}`.toLowerCase()) },
    search: (query, limit) => texts.flatMap((text, i) => text.includes(query.toLowerCase()) ? [{ i, score: 1, at: [] }] : []).slice(0, limit),
  }
}

function finder() {
  const input = $<HTMLInputElement>('#q')
  const found = $('#found')
  if (!input || !found) return
  const list = $('#list')
  const none = $('.none')!
  const first = [...found.children]
  let rows = all('li', list ?? found)

  /** The bar's own engine and what it searches. Loaded once, when someone is about to type. */
  let matcher: Promise<Engine> | undefined
  const load = () => matcher ??= (async () => {
    const json = (path: string) => fetch(path).then((r) => r.json())
    const [{ engine, ready }, { extensions }, page] = await Promise.all([
      // Gone when this page is older than the last release. Then plain matching has to do.
      (import(input.dataset.engine!) as Promise<typeof import('./engine')>).catch(() => ({ engine: plain, ready: true })),
      json('/x/index.json').catch(() => ({ extensions: [] })) as Promise<{ extensions: Manifest[] }>,
      // The landing page has a few rows and borrows the rest.
      list ? '' : fetch('/extensions').then((r) => r.text()).catch(() => ''),
    ])
    await ready
    if (page) rows = all('#list li', new DOMParser().parseFromString(page, 'text/html'))
    const more = new Map(extensions.map((m) => [m.id, m]))
    const search = engine()
    search.load(rows.map((li) => describe(li, more.get(li.querySelector<HTMLElement>('[data-add]')!.dataset.add!))))
    return search
  })()

  let later: ReturnType<typeof setTimeout>
  const run = async () => {
    const query = input.value.trim()
    // The list stays until there is something to show instead.
    const hits = query ? (await load()).search(query, 500) : []
    if (query != input.value.trim()) return
    const good = hits.filter((hit) => hit.score >= Math.max(GOOD, hits[0]!.score - NEAR))
    const shown = good.length ? good : hits.slice(0, 3)
    found.replaceChildren(...(query ? shown.slice(0, list ? 500 : 8).map((hit) => rows[hit.i]!.cloneNode(true)) : first))
    show()
    found.hidden = !found.childElementCount
    none.hidden = !query || good.length > 0
    if (!list) point()
    none.querySelector('h2')!.textContent = `Nothing matches “${query}”`
    none.querySelector('span')!.textContent = shown.length ? 'The closest are below. ' : 'Try other words. '
    $<HTMLAnchorElement>('#wish')!.search = String(new URLSearchParams({ template: 'extension.yml', title: 'Extension: ' + query }))
    if (!list) return
    list.hidden = !!query
    point()
    $('.search output')!.textContent = good.length ? `${good.length} found` : ''
    const top = list.parentElement!.offsetTop - input.parentElement!.offsetHeight
    // Results start under the box, wherever the page was.
    if (query && scrollY > top) scrollTo(0, top)
    clearTimeout(later)
    // Safari allows 100 of these in 30 seconds.
    later = setTimeout(() => history.replaceState(history.state, '', query ? '?' + new URLSearchParams({ q: query }) : location.pathname + location.hash), 250)
  }
  input.addEventListener('input', run)
  input.addEventListener('focus', load)

  const clear = () => { input.value = ''; run() }
  $('[data-reset]')!.addEventListener('click', () => { clear(); input.focus() })
  $('.cats')?.addEventListener('click', (e) => { if (input.value && (e.target as Element).closest('a')) clear() })

  // The rows behave like those of the bar: arrows move, Enter opens the first.
  document.addEventListener('keydown', (e) => {
    const at = document.activeElement
    const row = at?.closest<HTMLElement>('#list li, #found li')
    if ((at != input && !row) || e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return
    if (e.key == 'Escape' && input.value) { clear(); input.focus() }
    else if (e.key == 'Enter' && !row) found.querySelector('a')?.click()
    else if (e.key == 'ArrowDown' || e.key == 'ArrowUp') {
      const shown = list && !list.hidden ? rows : [...found.children]
      const next = shown[(row ? shown.indexOf(row) : -1) + (e.key == 'ArrowDown' ? 1 : -1)]
      const to = next ? next.querySelector<HTMLElement>(at!.matches('[data-add]') ? '[data-add]' : 'a') : e.key == 'ArrowUp' && row ? input : undefined
      to?.focus()
    } else return
    e.preventDefault()
  })

  const query = new URLSearchParams(location.search).get('q')
  if (list && query) input.value = query
  // Also what the browser put back after "Back".
  if (input.value) run()
}

/** Marks the category that is being read. */
function follow() {
  const cats = $('.cats')
  if (!cats) return
  const seen = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue
      const link = cats.querySelector<HTMLElement>(`[href="#${target.id}"]`)!
      cats.querySelector('[aria-current]')?.removeAttribute('aria-current')
      link.ariaCurrent = 'true'
      cats.scrollTo({ left: link.offsetLeft - 20, top: link.offsetTop - cats.clientHeight / 2 })
    }
  }, { rootMargin: '-30% 0px -70%' })
  for (const section of all('#list section')) seen.observe(section)
}

/** Aims the pane at the first row that shows. */
let point = () => {}

/** The pane beside the list: what the row under the pointer, or with the focus, does. */
function look() {
  const pane = $('#look')
  if (!pane) return
  const wide = matchMedia('(min-width: 1180px)')
  const stills = new Map<string, Promise<Element[]>>()
  // The still is on the extension's page, which is also what a click opens next.
  const get = (href: string) => {
    let still = stills.get(href)
    if (!still) {
      still = fetch(href).then(async (r) => r.ok ? all('.show .look, .show .facts', new DOMParser().parseFromString(await r.text(), 'text/html')) : [])
      still.catch(() => stills.delete(href))
      stills.set(href, still)
    }
    return still
  }
  let timer: ReturnType<typeof setTimeout>
  let now = ''
  const aim = (link?: HTMLAnchorElement | null) => {
    if (!wide.matches || !link || link.pathname == now) return
    now = link.pathname
    clearTimeout(timer)
    // Not for every row the pointer crosses on its way.
    timer = setTimeout(async () => {
      const at = now
      const still = await get(at).catch(() => [])
      if (!still.length || at != now) return
      pane.querySelector('h2')!.textContent = link.querySelector('b')!.textContent
      pane.querySelector('p')!.textContent = link.querySelector(':scope > span:not(.i)')!.textContent
      pane.replaceChildren(...[...pane.children].slice(0, 2), ...still)
    }, 70)
  }
  const row = (e: Event) => aim((e.target as Element).closest?.('.list li')?.querySelector('a'))
  document.addEventListener('pointerover', row)
  document.addEventListener('focusin', row)
  point = () => {
    const first = all<HTMLAnchorElement>('.list li > a').find((a) => a.offsetParent)
    pane.style.visibility = first ? '' : 'hidden'
    aim(first)
  }
  // After the panel has changed.
  for (const type of ['click', 'keydown']) document.addEventListener(type, (e) => { if ((e.target as Element).closest?.('.beside [role=tab]')) setTimeout(point) })
}

look()
finder()
follow()
show()

document.addEventListener('click', (e) => {
  const { add, drop, clear, try: trial, query } = (e.target as Element).closest<HTMLButtonElement>('button')?.dataset ?? {}
  if (add) save(chosen.includes(add) ? chosen.filter((id) => id != add) : [...chosen, add])
  if (drop) save(chosen.filter((id) => id != drop))
  if (clear != null) save([])
  if (trial && bar) {
    if (!live.has(trial) && !tried.has(trial)) tried.add(trial), bar.add(trial)
    bar.open({ query })
  }
})
// Another tab may change the set.
addEventListener('storage', (e) => { if (e.key == 'set') save(parse(e.newValue)) })

$<HTMLFormElement>('#tray-site')?.addEventListener('submit', (e) => {
  e.preventDefault()
  const input = (e.target as HTMLFormElement).site as HTMLInputElement
  const text = input.value.trim()
  try {
    const url = new URL(/^https?:\/\//.test(text) ? text : 'https://' + text)
    url.hash = 'qik+' + chosen.join(',')
    open(url.href, '_blank', 'noopener')
  } catch {
    input.setCustomValidity('Enter an address such as example.com')
    input.reportValidity()
  }
})
$('#tray-site input')?.addEventListener('input', (e) => (e.target as HTMLInputElement).setCustomValidity(''))

/** `samples` are in the bar from the start, without being part of the visitor's set. */
export function market(to: Bar, samples: string[]) {
  bar = to
  for (const id of samples) if (!chosen.includes(id)) bar.add(id)
  sync()
}
