/** Doing things: running commands, actions, arguments, toasts and questions. Loads when the bar first opens or something runs. */
import type { Core, Task } from './ui.js'
import type { Action, Arg, Confirm, Context, Item, ListView, Result, Toast, ToastHandle, View } from './types.js'
import type { Group } from './ui-rows.js'
import { act as words } from './labels/en/act.js'

const css = /* css */ `
.v{display:flex;align-items:center;gap:8px;flex:1;min-width:0}
.v :is(input,select){flex:1;min-width:20%;height:32px;padding:0 10px;background:var(--b);border:var(--g);border-radius:var(--c)}
.v :focus{border-color:var(--f);box-shadow:0 0 0 2px var(--a)}
.a{position:absolute;inset:auto 8px 48px auto;inset-inline:auto 8px;width:min(320px,100% - 16px);overflow:hidden;display:flex;flex-direction:column;max-height:calc(100% - 64px)}
.a input{height:44px;flex:none;padding:0 16px;border-top:1px solid var(--e)}
.a .l{max-height:280px}
.q{margin:auto;padding:20px;width:min(400px,100vw - 24px)}
.q h2{font-size:16px;font-weight:650}
.q p{margin-top:6px;color:var(--m);white-space:pre-line}
.q div{display:flex;justify-content:flex-end;gap:8px;margin-top:20px}
.q button{padding:8px 14px;border-radius:var(--c);border:var(--g);background:none;color:inherit}
.q button:hover{color:inherit}
.q button:last-child{background:var(--a);color:var(--o);border-color:var(--a);font-weight:600}
.q button:focus-visible{outline:2px solid var(--f);outline-offset:2px}
.q form .bad{background:repeating-linear-gradient(135deg,#0003 0 2px,#0000 0 7px) var(--d);color:oklch(from var(--d) clamp(.145,(.6 - l)*99,1) 0 0);border-color:#0000}
.bad{--m:currentColor}
.r.bad:not([aria-selected=true]){color:var(--d)}
@media(pointer:coarse){.v :is(input,select){height:40px}}
.o{display:flex;align-items:center;gap:8px;color:var(--f)}
footer .o{background:none;border:0;font-size:13px}
.o[popover]{position:fixed;inset:auto 0 24px;margin:0 auto;width:fit-content;max-width:calc(100vw - 24px);padding:10px 16px;border-radius:var(--qik-radius,3px);animation:i .12s ease-out}
.o button{flex:none;font-weight:600;padding:2px 8px;margin:0 -4px;border-radius:var(--c);text-decoration:underline;text-underline-offset:3px}
.o.busy .i{animation:s 1s linear infinite}
@keyframes s{to{rotate:1turn}}
footer.to>div:not(.o){display:none}
@media print{:host{display:none!important}}
@media(forced-colors:active){.r[aria-selected=true],button:focus-visible{background:Highlight;color:HighlightText;forced-color-adjust:none}.w::after{background:Highlight}}
`

/** What ↵ does with a row is `main_`; what the bar itself adds, such as Pin, is `own_`. */
type Mine = Action & { main_?: boolean; own_?: boolean }

export interface Act {
  actions_(item: Item): Action[]
  /** What can be done right now, for ↵, the footer and the panel. */
  tasks_(): Action[]
  /** Run one of `tasks_`, or the first. */
  run_(index: number, via: Task['via']): void
  perform_(task: Task): Promise<Result>
  settle_(result: Result, ctx: Context): Promise<void>
  go_(href: string): void
  copy_(text: string): Promise<boolean>
  panel_(): void
  confirm_(question: Confirm | string): Promise<boolean>
  toast_(toast: Toast | string): ToastHandle
  /** Move the toast between the footer and the page. */
  place_(): void
  announce_(text: string): void
  /** Press Undo, if there is one. */
  undo_(): boolean
}

export const act = (c: Core): Act => {
  const { bar_: bar, dialog_: dialog, foot_: foot, key_: key, gone_: gone, h_: h } = c
  const { t, icon, config, root, saved } = bar
  const top = () => c.stack_().at(-1)!
  bar.style('act', css)
  bar.words(words)

  /** Someone ran it, so they are told even while the bar is closed. */
  const fail = (error: unknown) => {
    c.fail_(error)
    if (!bar.isOpen) bar.toast({ title: c.message_(error), kind: 'error' })
  }

  const clean = (alias: string) => alias.trim().toLowerCase()
  const button = (text: string, run: () => void, hint?: string) => h('button', { type: 'button', onclick: run }, text, hint && h('span', null, hint))
  /** Save something that changes the main list, and stay open. */
  const keep = (name: string, value: unknown): false => {
    saved.set(name, value)
    c.stack_()[0]?.handle?.rows_?.fresh_()
    c.dirty_()
    return false
  }

  // ─── Actions that every row has ───────────────────────────────────────────

  /** Actions that rows get on top of their own: select, pin, alias, settings, forget. */
  const own = (item: Item): Action[] => {
    const at = top()
    const list = at?.handle?.rows_
    if (at?.view) return list && (at.view as ListView).multi ? [
      { title: t('mark'), icon: 'check', shortcut: 'mod+shift+x', run: () => (list.mark_(), false) },
      { title: t('markAll'), icon: 'check', shortcut: 'mod+shift+a', run: () => (list.mark_(true), false) },
    ] : []
    const all: Action[] = []
    const entry = c.entryOf_.get(item)
    const id = key(item)
    if (entry?.owner_.ext!.prefs?.length) all.push({ title: t('settings'), icon: 'settings', run: () => c.ext_((m) => c.push_(m.settings_(entry), entry.owner_)).then(() => false as const) })
    if (id.startsWith('qik:') || !bar.items().includes(item)) return all
    if (config.pins != false) {
      const pins = c.pins_()
      const names = c.aliases_()
      const alias = Object.keys(names).find((name) => names[name] == id)
      const pinned = pins.includes(id)
      all.push(
        { title: t(pinned ? 'unpin' : 'pin'), icon: 'pin', shortcut: 'mod+shift+p', run: () => keep('pins', pinned ? pins.filter((p) => p != id) : [id, ...pins]) },
        {
          title: t('alias'), icon: 'edit', run: () => ({
            title: item.title,
            form: [{
              name: 'alias', label: t('alias'), help: t('aliasHelp', { x: item.title }), value: alias,
              check: (value: string) => ((names[clean(value)] ?? id) == id ? undefined : t('aliasTaken', { x: clean(value) })),
            }],
            button: t('save'),
            submit(values) {
              delete names[alias!]
              keep('aliases', { ...names, [clean(values.alias)]: id })
              bar.pop()
              return false
            },
          }),
        },
      )
      if (alias) all.push({ title: t('removeAlias'), icon: 'x', run: () => (delete names[alias], keep('aliases', names)) })
    }
    const used = c.uses_()
    if (used[id]) all.push({ title: t('forget'), icon: 'clock', run: () => (delete used[id], keep('used', used)) })
    return all
  }

  // ─── Running things ───────────────────────────────────────────────────────

  const primary = (item: Item): Mine[] => {
    const { run, href, copy } = item
    if (!href) {
      if (!run && copy != null) return [{ title: t('copy'), icon: 'copy', run: () => ({ copy }), main_: true }]
      // A manifest doesn't say what an item does, only that it is there.
      return run || c.entryOf_.get(item)?.load_ ? [{ title: t('run'), icon: 'bolt', run: (ctx) => run!(ctx), main_: true }] : []
    }
    return [
      { title: t('open'), icon: 'file', run: (ctx) => (run ? run(ctx) : go(href)), main_: true },
      { title: t('openTab'), icon: 'external', run: () => { open(safe(href), '_blank', 'noopener') } },
      { title: t('copyLink'), icon: 'link', shortcut: 'mod+shift+c', run: () => ({ copy: safe(href) }) },
    ]
  }
  const actions = (item: Item): Action[] => [...primary(item), ...(item.actions || []), ...(top()?.view?.actions || []), ...own(item).map((act) => ({ ...act, own_: true }))]

  /** What can be done right now, for ↵, the footer and the panel. */
  const tasks = (): Action[] => {
    const at = top()
    const { handle, view } = at
    const item = handle?.item?.()
    const all = item ? actions(item) : [...(handle?.actions?.() || []), ...(view?.actions || [])]
    return handle?.rows_?.marked_.size ? all.filter((act) => act.many || act.shortcut == 'mod+shift+a') : all
  }
  const run = (index: number, via: Task['via']) => {
    const all = tasks()
    const act = all[index] || all[0]
    if (act) perform({ act, item: top().handle?.item?.(), via })
  }

  const perform = async (task: Task): Promise<Result> => {
    let { item, act, via, args } = task as Task & { act?: Mine }
    const agent = via == 'ai' || via == 'agent'
    let entry = item && c.entryOf_.get(item)
    try {
      if (entry?.load_ && (!act || act.main_)) {
        const mine = entry.items_.includes(item!)
        await c.busy_(top(), entry.load_())
        // The manifest's item becomes the real one. A newer version may have moved it, or have none.
        if (mine) {
          item = entry.items_.find((it) => key(it) == key(item!))
          act = undefined
          if (!item) throw new Error(t('failed'))
        }
      }
      if (item && !act) act = [...primary(item), ...(item.actions || [])][0]
      if (!act) return
      const at = top()
      const owner = entry?.owner_ || at?.owner || c.app_
      entry ||= owner.ext && c.entries_.get(owner.ext.id)
      const again = { ...task, item, act }
      if (item?.args?.[0] && !args && act.main_) return args_(again), false
      if (item && !act.own_ && entry?.owner_.ext!.prefs?.some((p) => !p.optional && p.type != 'checkbox' && (owner.prefs[p.name] ?? '') === ''))
        return c.ext_((m) => c.push_(m.settings_(entry!, () => perform(again)), owner)), false
      if (item && !act.own_) {
        const id = key(item)
        if (bar.items().includes(item) && config.recents != false) {
          const used = c.uses_()
          used[id] = [(used[id]?.[0] || 0) + 1, Date.now()]
          // Keep the 200 most recent.
          saved.set('used', Object.fromEntries(Object.entries(used).sort(([, a], [, b]) => b[1] - a[1]).slice(0, 200)))
          c.stale_()
        }
        bar.emit({ type: 'run', id, title: item.title, via })
      }
      // An agent stays in the conversation while the page behind it changes.
      if (agent && item?.href && !item.run) return go(item.href, true)
      const many = at?.handle?.marked?.()
      const ctx = bar.context(owner, args)
      const before = c.moves_()
      const typed = at?.query
      const result = await c.busy_(at, Promise.resolve(many?.[0] && act.many ? act.many(many, ctx) : act.run(ctx, item!)))
      if (!agent) {
        if (many?.[0]) at.handle?.rows_?.unmark_()
        // What was typed while the command ran is for the list it opens.
        const more = at && at == top() && /list|grid/.test(`${Object.keys(Object(result))}`) && at.query.startsWith(typed!) && at.query.slice(typed!.length)
        if (more) at.ctx.setQuery(typed!)
        if (result != null || before == c.moves_()) await settle(result, ctx)
        if (more) top().ctx.setQuery(more)
      }
      return result
    } catch (error) {
      if (agent) throw error
      fail(error)
    }
  }

  const settle = async (result: Result, ctx: Context) => {
    if (result === false) return
    // `run: () => fetch(…)` or `() => count++`: what comes back is not meant for the bar.
    if (typeof result != 'string' && !/\b(toast|copy|list|grid|form|chat|detail)\b/.test(`${Object.keys(Object(result))}`)) result = undefined
    // A command that already moved on, for example with ctx.push, keeps the bar open.
    if (result == null) return c.levelOf_.get(ctx) == top() ? bar.close() : undefined
    if (typeof result == 'string') result = { detail: result }
    if ('toast' in result || ('copy' in result && !('detail' in result))) {
      const { copy: text, toast } = result as { copy?: string; toast?: string }
      const ok = text == null || await copy(text)
      bar.close()
      bar.toast({ title: ok ? toast ?? t('copied') : t('copyFailed'), kind: ok ? 'ok' : 'error' })
    } else if (bar.isOpen || !ctx.signal.aborted) ctx.push(result as View)
  }

  const copy = async (text: string): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      return copyOld(text)
    }
  }

  /** The full URL. Links can come from anywhere, so ones that run code are dropped. */
  const safe = (href: string) => {
    const url = new URL(href, location.href)
    if (/^(javascript|data|vbscript|blob):/.test(url.protocol)) throw new Error(t('failed'))
    return url.href
  }
  const go = (href: string, stay?: boolean) => {
    const url = safe(href)
    if (!stay) bar.close()
    if (!/^http/.test(url)) location.assign(url)
    else if (new URL(url).origin != location.origin) open(url, '_blank', 'noopener')
    else if (config.navigate) config.navigate(href)
    else {
      // Clicking the page's own link lets its router handle it.
      const link = [...document.querySelectorAll<HTMLAnchorElement>('a[href]')].find((a) => a.href == url && /^(_self)?$/.test(a.target) && !a.download)
      link ? link.click() : location.assign(url)
    }
  }

  // ─── Actions panel ────────────────────────────────────────────────────────

  const panel = () => {
    const at = top()
    const list = tasks()
    if (!at || !list[0]) return
    c.lift_()
    const item = at.handle?.item?.()
    const touch = c.touch_()
    const acts = new Map<Item, Action>(list.map((act, i) => [
      { title: act.title, icon: act.icon || 'chevron', hint: touch ? '' : act.shortcut ? c.label_(act.shortcut) : ['↵', c.label_('mod+enter')][i] },
      act,
    ]))
    const filter = (query: string): Group[] => {
      const group: Group = { items: [], at: [] }
      for (const it of acts.keys()) {
        const from = it.title.toLowerCase().indexOf(query)
        if (from >= 0) group.at!.push([...query].map((_, k) => from + k)) && group.items.push(it)
      }
      return [group]
    }
    const props = { 'aria-label': t('actions'), role: 'dialog', class: 'a' }
    const el = h('div', props)
    const box = h('input', { ...props, role: 'combobox', class: null, placeholder: t('actions'), 'aria-expanded': 'true', autocomplete: 'off', spellcheck: 'false', oninput: () => rows.set_(filter(box.value.trim().toLowerCase())) })
    const run = () => {
      const act = acts.get(rows.item_()!)
      c.lift_()
      if (act) perform({ act, item, via: 'action' })
    }
    const rows = c.rows_(el, {
      title_: t('actions'),
      key_: key,
      run_: run,
      menu_() {},
      change_: () => box.setAttribute('aria-activedescendant', rows?.active_),
      bad_: (it) => acts.get(it)?.danger,
    })
    box.setAttribute('aria-controls', rows.box_.id)
    el.append(box)
    dialog.append(el)
    rows.set_(filter(''))
    c.over_({ el_: el, key_: (e) => (e.key == 'Enter' ? (run(), true) : rows.key_(e)) })
    // On touch screens focus would bring up the keyboard over the actions.
    if (!touch) box.focus()
  }

  // ─── Arguments ────────────────────────────────────────────────────────────

  const args_ = (task: Task) => {
    const item = task.item!
    const field = (a: Arg) => {
      const props = { name: a.name, 'aria-label': a.placeholder || a.name, placeholder: a.placeholder || a.name, required: !a.optional, autocomplete: 'off' }
      return a.options
        ? h('select', props, ...a.options.map((o) => (typeof o == 'string' ? h('option', null, o) : h('option', { value: o.value }, o.title))))
        : h('input', { ...props, type: a.type || 'text', step: a.type == 'number' && 'any' })
    }
    const form = h('form', {
      class: 'v',
      onsubmit(e: Event) {
        e.preventDefault()
        const args = Object.fromEntries(new FormData(form)) as Record<string, string>
        c.lift_()
        perform({ ...task, args })
      },
    }, icon(item.icon || 'command'), h('div', { class: 'c' }, item.title), ...item.args!.map(field))
    if (!bar.isOpen) bar.open()
    c.lift_()
    c.header_.append(form)
    c.over_({
      el_: form,
      key_: (e) => {
        const el = e.target as HTMLInputElement
        if (e.key == 'Enter') form.requestSubmit()
        else if (e.key == 'Backspace' && el == form[0] && !el.value) c.lift_()
        else return
        return true
      },
      submit_: () => form.requestSubmit(),
    })
    ;(form[0] as HTMLElement).focus()
  }

  // ─── Questions ────────────────────────────────────────────────────────────

  const quiet = (e: Event) => e.stopPropagation()
  const confirm = (question: Confirm | string) => new Promise<boolean>((done) => {
    const { title, message, yes, no, danger }: Confirm = typeof question == 'string' ? { title: question } : question
    const box = h('dialog', {
      class: 'q', role: 'alertdialog', 'aria-label': title, 'aria-describedby': 'why',
      onkeydown: quiet, onkeypress: quiet, onkeyup: quiet,
      onclose() {
        box.remove()
        // Chrome gives the focus back after a click, but not the keyboard.
        const el = root.activeElement as HTMLElement | null
        el?.blur()
        el?.focus()
        done(!!box.returnValue)
      },
    }, h('form', { method: 'dialog' }, h('h2', null, title), message && h('p', { id: 'why' }, message), h('div', null,
      // ↵ does nothing dangerous.
      h('button', { value: '', autofocus: danger }, no || t('cancel')),
      h('button', { value: 'yes', autofocus: !danger, class: danger && 'bad' }, yes || t('confirm')),
    )))
    c.attach_()
    root.append(box)
    box.showModal()
  })

  /** Plain http pages have no clipboard API. */
  const copyOld = (text: string) => {
    const area = h('textarea', { class: 'u' })
    const back = root.activeElement as HTMLElement | null
    area.value = text
    ;(bar.isOpen ? dialog : root).append(area)
    area.select()
    const ok = document.execCommand?.('copy')
    area.remove()
    back?.focus()
    return ok
  }

  const live = h('div', { class: 'u', role: 'status' })
  /** Dialogs make everything outside them inert, so status messages must live inside while one is open. */
  const announce = (text: string) => {
    ;(bar.isOpen ? dialog : root).append(live)
    live.textContent = ''
    setTimeout(() => { live.textContent = text }, 50)
  }

  // ─── Toasts ───────────────────────────────────────────────────────────────

  let toast: Toast | undefined
  let el: HTMLElement | undefined
  let timer: ReturnType<typeof setTimeout>

  const place = () => {
    const mine = toast
    clearTimeout(timer)
    el?.remove()
    foot.classList.toggle('to', !!mine)
    if (!mine) return
    const { title, kind, undo, action, time = undo || action ? 6000 : kind == 'busy' ? 0 : 2600 } = mine
    const act = (text: string, work: () => unknown, hint?: string) => button(text, async () => {
      show()
      try { await work() } catch (error) { fail(error) }
    }, hint)
    el = h('div', { class: 'o ' + kind, popover: !bar.isOpen && 'manual' },
      kind && icon({ ok: 'check', error: 'alert', busy: 'refresh', info: 'info' }[kind]),
      h('span', { class: 't' }, title),
      undo && act(t('undo'), undo, c.touch_() ? '' : c.label_('mod+z')),
      action && act(action.title, action.run),
    )
    if (time) timer = setTimeout(show, time)
    if (bar.isOpen) return foot.prepend(el)
    c.attach_()
    root.append(el)
    el.showPopover?.()
  }
  const show = (next?: Toast) => {
    toast = next
    place()
  }
  const undo = () => {
    if (toast?.undo) el!.querySelector('button')!.click()
    return !!toast?.undo
  }
  document.addEventListener('keydown', (e) => {
    const field = e.composedPath()[0] as HTMLInputElement
    if (!bar.isOpen && c.pressed_('mod+z') && !field.isContentEditable && !field.value && undo()) e.preventDefault()
  }, { signal: gone })
  gone.addEventListener('abort', () => show())
  // Stay above the on-screen keyboard.
  const { visualViewport: view } = window
  const fit = () => dialog.style.setProperty('--v', view!.height + 'px')
  view?.addEventListener('resize', fit, { signal: gone })
  if (view) fit()

  return {
    actions_: actions, tasks_: tasks, run_: run, perform_: perform, settle_: settle, go_: go, copy_: copy, panel_: panel, confirm_: confirm, place_: place, undo_: undo, announce_: announce,
    toast_(next) {
      const mine: Toast = typeof next == 'string' ? { title: next } : { ...next }
      show(mine)
      announce(mine.title)
      return {
        update: (change) => { if (toast == mine) show(Object.assign(mine, change)) },
        hide: () => { if (toast == mine) show() },
      }
    },
  }
}
