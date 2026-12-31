import type { UI } from './internal.js'
import { store as words } from './labels/en/store.js'
import type { Action, Item, ListView, Manifest } from './types.js'

const base = (ui: UI) => (ui.config.registry ?? 'https://qikbar.com/x').replace(/\/$/, '')
const installed = (ui: UI) => ui.saved.get<Manifest[]>('ext') ?? []

/** Install or uninstall, with an Undo that leaves no toast of its own. */
function change(ui: UI, list: Manifest[], on: boolean, done?: () => void, quiet?: boolean) {
  ui.saved.set('ext', [...installed(ui).filter((old) => !list.some((m) => m.id === old.id)), ...(on ? list : [])])
  for (const m of list) {
    // Adding replaces what is there, so this also gives the function that removes it.
    const remove = ui.addManifest(m)
    if (!on) remove()
    ui.emit({ type: on ? 'install' : 'uninstall', id: m.id })
  }
  done?.()
  if (!quiet) ui.toast({ title: ui.t(on ? 'installed' : 'uninstalled'), kind: 'ok', undo: () => change(ui, list, !on, done, true) })
}

/** The registry's list. Installed extensions with a newer version there are updated on the way. */
async function load(ui: UI): Promise<Manifest[]> {
  let list: Manifest[]
  try {
    const response = await fetch(base(ui) + '/index.json')
    list = (await response.json()).extensions.filter((m: Manifest) => m && /^[a-z0-9-]+$/.test(m.id) && typeof m.title === 'string')
  } catch {
    throw new Error(navigator.onLine === false ? ui.t('offline') : ui.t('storeFailed', { x: new URL(base(ui), location.href).host }))
  }
  const old = installed(ui)
  const fresh = old.map((m) => list.find((n) => n.id === m.id && n.v !== m.v) ?? m)
  const changed = fresh.filter((m) => !old.includes(m))
  if (changed.length) {
    ui.saved.set('ext', fresh)
    for (const m of changed) ui.addManifest(m)
  }
  return list
}

/** Registry text goes into Markdown, so its punctuation is escaped. */
const text = (s = '') => s.replace(/[!-/:-@[-`{-~]/g, '\\$&')

function about(ui: UI, m: Manifest) {
  const part = (title: string, rows: (string | undefined)[] = []) =>
    rows.length ? `### ${title}\n${rows.map((row) => '- ' + text(row)).join('\n')}\n` : ''
  return `## ${text(m.title)}
${text(m.about)}

${text([m.by, (m.size / 1000).toFixed(1) + ' KB'].filter(Boolean).join(' · '))}${m.net?.length ? '\\\n' + text(ui.t('hosts', { x: m.net.join(', ') })) : ''}
${part(ui.t('commands'), [...(m.items ?? []), ...(m.sources ?? [])].flatMap((i) => i.title ?? []))}
${part(ui.t('settings'), m.prefs?.map((p) => p.label ?? p.name))}
${part(ui.t('tryIt'), m.try ? [m.try] : [])}`
}

/** The marketplace. */
export function store(ui: UI): ListView {
  ui.words(words)
  let loading: Promise<Manifest[]> | undefined
  const redraw = () => ui.frame.view === view && ui.frame.ctx.render(view)

  const row = (m: Manifest): Item => {
    const mine = installed(ui).some(({ id }) => id === m.id)
    // Added by the site itself, so not the user's to remove.
    const fixed = ui.config.use?.some((e) => (typeof e === 'string' ? e : e.id) === m.id)
    const actions: Action[] = []
    if (!fixed) actions.push({ title: ui.t(mine ? 'uninstall' : 'install'), icon: mine ? 'trash' : 'download', run: () => (change(ui, [m], !mine, redraw), false) })
    actions.push({
      title: ui.t('tryIt'),
      icon: 'bolt',
      run() {
        const trial = !mine && !fixed
        if (trial) ui.addManifest(m)
        // The query is for the main list, not for this one.
        while (ui.frame.view) ui.pop()
        ui.open({ query: m.try ?? m.title })
        if (trial) ui.toast({ title: m.title, action: { title: ui.t('install'), run: () => change(ui, [m], true) } })
        return false
      },
    })
    if ((mine || fixed) && m.prefs?.length) actions.push({ title: ui.t('settings'), icon: 'settings', run: () => (ui.settings(m.id), false) })
    return {
      id: 'store:' + m.id,
      title: m.title,
      icon: m.icon,
      section: m.tags?.[0],
      keywords: [m.id, m.about, ...(m.tags ?? [])],
      hint: mine || fixed ? ui.t('installed') : undefined,
      detail: () => about(ui, m),
      actions,
    }
  }

  const view: ListView = {
    title: ui.t('store'),
    placeholder: ui.t('search'),
    split: true,
    filter: true,
    async list() {
      try {
        const list = await (loading ??= load(ui))
        view.empty = undefined
        return list.flatMap((m) => { try { return row(m) } catch { return [] } }).sort((a, b) => (a.section ?? '~').localeCompare(b.section ?? '~'))
      } catch (e) {
        loading = undefined
        view.empty = (e as Error).message
        ui.announce(view.empty)
        return []
      }
    },
  }
  return view
}

/** Install from a `#qik+a,b` link. Only ids in the registry count, and the user is asked once. */
export async function link(ui: UI, ids: string[]): Promise<void> {
  if (!ui.config.store) return
  ui.words(words)
  try {
    const list = await load(ui)
    const old = installed(ui)
    const known = list.filter((m) => ids.includes(m.id))
    const wanted = known.filter((m) => !old.some(({ id }) => id === m.id))
    if (!wanted.length) {
      ui.toast(ui.t(known.length ? 'installed' : 'empty'))
      return
    }
    const hosts = [...new Set(wanted.flatMap((m) => m.net ?? []))].join(', ')
    if (await ui.confirm({
      title: ui.t('installAsk', { x: wanted.map((m) => m.title).join(', ') }),
      message: (hosts && ui.t('hosts', { x: hosts }) + '\n') + ui.t('installNote'),
      yes: ui.t('install'),
      // It came from a link, so ↵ alone must not install it.
      danger: true,
    })) change(ui, wanted, true)
  } catch (e) {
    ui.toast({ title: (e as Error).message, kind: 'error' })
  }
}
