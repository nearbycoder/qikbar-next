/** Rows of a list or grid. Only the visible ones exist, and an item keeps its element while it stays in view. */
import type { Item } from './types.js'
import { h } from './dom.js'
import { icon } from './icons.js'
import { label } from './ui-keys.js'

export interface Group {
  title?: string
  items: Item[]
  /** Matched characters in each title. */
  at?: (number[] | undefined)[]
  /** Set by `rows`: index of the first item, top of the heading, top of the first row. */
  n?: number
  y?: number
  top?: number
}

export interface RowsOptions {
  title_: string
  columns_?: number
  multi_?: boolean
  /** Icon for items without one. */
  icon_?(item: Item): string | undefined
  /** What to show at the end of a row before its hint. */
  extra_?(item: Item): unknown[]
  /** Draw this row as dangerous. */
  bad_?(item: Item): boolean | undefined
  /** Identity across reloads. */
  key_(item: Item): string
  run_(second: boolean): void
  menu_(): void
  /** The selection or the marks changed. */
  change_(): void
}

export type Rows = ReturnType<typeof rows>
type Row = HTMLElement & { i?: number; hit?: string }

const HEAD = 32
let count = 0
export const touch = () => matchMedia('(pointer:coarse)').matches

/** Matched characters become `<b>`; text stays text. */
function* letters(text: string, at: number[] = []) {
  let from = 0
  for (let k = 0; k < at.length; k++) {
    const start = at[k]!
    while (at[k + 1] == at[k]! + 1) k++
    yield text.slice(from, start)
    yield h('b', null, text.slice(start, (from = at[k]! + 1)))
  }
  yield text.slice(from)
}

export function rows(host: HTMLElement, o: RowsOptions) {
  const id = `q${++count}-`
  const cols = o.columns_ || 1
  const inner = h('div')
  const box = h('div', { class: o.columns_ ? 'l g' : 'l', role: 'listbox', id, 'aria-label': o.title_, 'aria-multiselectable': o.multi_ && 'true', tabindex: '-1' }, inner)
  const small = !touch()
  const view = small ? 440 : 640
  const marked = new Map<string, Item>()
  let live = new Map<Item, Row>()
  let groups: Group[] = []
  let total = 0
  let selected = 0
  let moved = false
  let anchor = 0
  let top = 0
  let height = small ? 40 : 48
  let hold: ReturnType<typeof setTimeout> | undefined
  let held = false
  host.append(box)

  const groupOf = (i: number) => groups.find((g) => i < g.n! + g.items.length)!
  const item = (i = selected): Item | undefined => groups[0] && groupOf(i)?.items[i - groupOf(i).n!]

  const build = (it: Item): Row => {
    const glyph = it.icon ?? o.icon_?.(it)
    return h('div', { class: o.bad_?.(it) ? 'r bad' : 'r', role: 'option' },
      o.multi_ && h('i', { class: 'k' }, icon('check')),
      o.columns_ && it.image ? h('img', { src: it.image, alt: '', loading: 'lazy' }) : glyph && icon(glyph),
      h('span', { class: 't' }),
      it.subtitle && h('span', { class: 's' }, it.subtitle),
      h('span', { class: 'e' }, ...(o.extra_?.(it) ?? []) as Node[], h('span', null, it.hint ?? (it.shortcut && small ? label(it.shortcut) : ''))),
    )
  }

  const draw = () => {
    const next = new Map<Item, Row>()
    const els: HTMLElement[] = []
    const from = top - height * 5
    const to = top + view + height * 5
    for (const g of groups) {
      if (g.y! > to || g.top! + g.items.length / cols * height < from) continue
      if (g.title) {
        const head = h('div', { class: 'h', role: 'presentation' }, g.title)
        head.style.top = g.y + 'px'
        els.push(head)
      }
      const end = Math.min(g.items.length, Math.ceil((to - g.top!) / height) * cols)
      for (let k = Math.max(0, Math.floor((from - g.top!) / height)) * cols; k < end; k++) {
        const it = g.items[k]!
        const i = g.n! + k
        // The same item twice in one list gets a second element.
        const el: Row = (!next.has(it) && live.get(it)) || build(it)
        if (!next.has(it)) next.set(it, el)
        const at = g.at?.[k]
        if (el.hit !== `${at}`) {
          el.hit = `${at}`
          el.querySelector('.t')!.replaceChildren(...letters(`${it.title}`, at))
        }
        el.i = i
        el.id = id + i
        el.ariaSelected = `${i == selected}`
        el.ariaPosInSet = `${i + 1}`
        el.ariaSetSize = `${total}`
        if (o.multi_) el.ariaChecked = `${marked.has(o.key_(it))}`
        el.style.top = g.top! + Math.floor(k / cols) * height + 'px'
        if (o.columns_) el.style.insetInlineStart = (k % cols) * 100 / cols + '%'
        els.push(el)
      }
    }
    live = next
    const keep = new Set<Element>(els)
    for (const el of [...inner.children]) if (!keep.has(el)) el.remove()
    els.forEach((el, i) => inner.children[i] != el && inner.insertBefore(el, inner.children[i] ?? null))
  }

  const select = (i: number, scroll = true) => {
    selected = i
    moved = true
    if (scroll && total) {
      const g = groupOf(i)
      const y = g.top! + Math.floor((i - g.n!) / cols) * height
      const space = box.clientHeight || view
      // Bring the heading along with the first row.
      const lead = i - g.n! < cols ? g.y! : y
      if (lead < top) top = lead
      else if (y + height > top + space) top = y + height - space
      if (box.scrollTop != top) box.scrollTop = top
    }
    draw()
    o.change_()
  }

  /** The row above or below, by column in grids, wrapping around. */
  const beside = (by: 1 | -1) => {
    const g = groupOf(selected)
    const k = selected - g.n!
    const row = Math.floor(k / cols) + by
    const last = g.items.length - 1
    if (row >= 0 && row <= Math.floor(last / cols)) return g.n! + Math.min(row * cols + k % cols, last)
    const to = groups.at((groups.indexOf(g) + by) % groups.length)!
    const end = to.items.length - 1
    return to.n! + Math.min((by > 0 ? 0 : Math.floor(end / cols) * cols) + k % cols, end)
  }

  const mark = (i: number, on?: boolean) => {
    const it = item(i)
    if (!it) return
    const key = o.key_(it)
    if (on ?? !marked.has(key)) marked.set(key, it)
    else marked.delete(key)
    anchor = i
  }
  const marks = (change: () => void) => {
    change()
    draw()
    o.change_()
  }

  const target = (e: Event) => (e.target as Element).closest<Row>('.r')?.i
  Object.assign(box, {
    onscroll() {
      if (top != box.scrollTop) {
        top = box.scrollTop
        draw()
      }
    },
    // Keep focus in the search box.
    onmousedown: (e: Event) => e.preventDefault(),
    onpointermove(e: PointerEvent) {
      const i = target(e)
      if (e.pointerType != 'mouse') Math.abs(e.movementX) + Math.abs(e.movementY) > 3 && clearTimeout(hold)
      else if (i != null && i != selected && (e.movementX || e.movementY)) select(i, false)
    },
    onpointerdown(e: PointerEvent) {
      const i = target(e)
      held = false
      if (e.pointerType != 'mouse' && i != null)
        hold = setTimeout(() => {
          held = true
          select(i, false)
          o.menu_()
        }, 480)
    },
    onpointerup: () => clearTimeout(hold),
    onpointercancel: () => clearTimeout(hold),
    // No click after a long press: the actions may be under the finger by now.
    ontouchend: (e: Event) => { held && e.preventDefault() },
    oncontextmenu(e: Event) {
      const i = target(e)
      if (i == null) return
      e.preventDefault()
      if (held) return
      clearTimeout(hold)
      held = true
      select(i, false)
      o.menu_()
    },
    onclick(e: MouseEvent) {
      const i = target(e)
      if (i == null) return e.stopPropagation()
      const mod = e.metaKey || e.ctrlKey
      if (o.multi_ && (e.shiftKey || mod || marked.size)) {
        const from = anchor
        marks(() => {
          if (e.shiftKey) for (let k = Math.min(from, i); k <= Math.max(from, i); k++) mark(k, true)
          else mark(i)
        })
        return select(i, false)
      }
      select(i, false)
      o.run_(mod)
    },
  })

  return {
    box_: box,
    item_: () => item(),
    marked_: marked,
    get size_() { return total },
    get active_() { return total ? id + selected : '' },
    /** Show other rows. With `keep`, the row the user moved to stays selected. */
    set_(next: Iterable<Group>, keep?: boolean) {
      const was = keep && moved && item()
      groups = [...next].filter((g) => g.items.length)
      if (o.columns_) height = Math.round(Math.min((box.clientWidth || 640) / cols, 180))
      let y = total = 0
      for (const g of groups) {
        g.n = total
        g.y = y
        g.top = y += g.title ? HEAD : 0
        y += Math.ceil(g.items.length / cols) * height
        total += g.items.length
      }
      inner.style.height = y + 'px'
      inner.style.setProperty('--r', height + 'px')
      inner.style.setProperty('--w', 100 / cols + '%')
      let i = -1
      if (was) for (const g of groups) if (i < 0 && (i = g.items.findIndex((it) => o.key_(it) == o.key_(was))) >= 0) i += g.n!
      selected = Math.max(i, 0)
      moved = i >= 0
      if (!keep) box.scrollTop = top = 0
      draw()
      o.change_()
    },
    /** Build the rows again after pins or labels changed. */
    fresh_() {
      live.clear()
      draw()
    },
    mark_: (all?: boolean) => marks(() => { all ? groups.forEach((g) => g.items.forEach((_, k) => mark(g.n! + k, true))) : mark(selected) }),
    unmark_: () => marks(() => marked.clear()),
    key_(e: KeyboardEvent): boolean {
      const { key } = e
      const mod = e.metaKey || e.ctrlKey
      const letter = e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && key
      const down = key == 'ArrowDown' || letter == 'n' || letter == 'j'
      if (e.altKey || !total) return false
      if (down || key == 'ArrowUp' || letter == 'p') {
        const by = down ? 1 : -1
        if (o.multi_ && e.shiftKey) {
          marks(() => {
            mark(selected, true)
            mark(beside(by), true)
          })
        }
        select(mod && key[1] ? (down ? total - 1 : 0) : beside(by))
      } else if (key == 'PageDown' || key == 'PageUp') select(Math.max(0, Math.min(total - 1, selected + (key == 'PageDown' ? 8 : -8) * cols)))
      else if (o.columns_ && /^Arrow[LR]/.test(key) && !mod && !e.shiftKey)
        select((selected + (key == 'ArrowRight' == (getComputedStyle(box).direction != 'rtl') ? 1 : total - 1)) % total)
      else return false
      return true
    },
  }
}
