/**
 * bun extensions/preview.ts           write previews.json: one screen of each extension, for the website
 * bun extensions/preview.ts --check   fail if it is out of date
 * bun extensions/preview.ts <id…>     only print these
 *
 * The screens are real: they are what the extension shows in one of its tests. The best one is picked here,
 * unless a step says `preview: true`. The result is kept in the repository, so a deployment only reads it.
 */

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { fromPackage, icons, list, read, SRC } from './meta.ts'

const FILE = new URL('previews/previews.json', import.meta.url).pathname
const SHOTS = new URL('previews/', import.meta.url).pathname
const ROWS = 6
const TILES = 8
/** Text beyond this is out of sight. */
const LONG = 1000

export interface Row { icon?: string; image?: string; title: string; subtitle?: string; hint?: string; section?: string; on?: true }
export interface Preview {
  /** What is in the input. `ghost` is its placeholder. */
  typed?: string
  ghost?: string
  /** The open command, in front of the input. */
  crumb?: string
  args?: { label: string; value: string }[]
  rows?: Row[]
  grid?: true
  more?: number
  /** Text that was put in, above what came out. */
  given?: string
  fields?: { label: string; value: string }[]
  button?: string
  /** HTML made by the bar's own Markdown code. */
  html?: string
  meta?: { label: string; value: string }[]
  /** What ↵ does: a verb and what it is done to. */
  does?: string
  what?: string
  /** The page before and after, for extensions that change it: `previews/<id>.webp`. */
  shot?: true
}

// ─── Picking ────────────────────────────────────────────────────────────────

const score = (c: any, demo: string) => {
  if (c.chosen) return 1e6
  const s = c.screen
  const typed = String(s?.typed ?? '')
  let n = !s ? 20 : s.detail !== undefined ? 62 + Math.min(s.detail.length / 40, 14) : s.fields ? 28 : s.grid ? 50 + Math.min(s.rows.length, TILES) * 3 : 44 + Math.min(s.rows.length, ROWS) * 4
  if (s?.side) n += 10
  if (typed && typed === demo) n += 14
  else if (typed) n += 5
  if (c.copies || c.opens || c.downloads) n += 3
  // A row in the middle was picked to test it, not because it is what people want.
  if (s?.rows && s.selected > 0) n -= 6
  return n - Math.max(c.test, 0) - c.step * 2
}

// ─── Text ───────────────────────────────────────────────────────────────────

const plain = (s: string) => s.replace(/[\u00a0\u2009\u202f]/g, ' ')
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s)
/** One line, for places that show one. */
const line = (s: string | undefined, n = 90) => (s ? cut(plain(s).replace(/\s+/g, ' ').trim(), n) : undefined)

/** A few lines, for text that has them. */
const lines = (s: string, n = 6, long = 320) => {
  const all = plain(s).trim().split('\n')
  return cut(all.slice(0, n).join('\n') + (all.length > n ? '\n…' : ''), long)
}

/** Ends at a line, and ends an open code block. */
const shorten = (text: string) => {
  if (text.length <= LONG || text.includes('](data:')) return text
  const short = text.slice(0, text.lastIndexOf('\n', LONG) > 200 ? text.lastIndexOf('\n', LONG) : LONG)
  return short + ((short.match(/^```/gm)?.length ?? 0) % 2 ? '\n```' : '')
}

let parse: ((text: string) => string) | undefined
/** The bar's own Markdown, without what would be live in a picture: links, buttons, headings and remote images. */
async function markdown(text: string) {
  if (!parse) {
    const { Window } = fromPackage('happy-dom')
    const win = new Window({ url: 'https://site.example/' })
    Object.assign(globalThis, { document: win.document, location: win.location, Node: win.Node })
    const { md } = await import('../packages/qikbar/src/md.ts')
    parse = (source) => {
      const el = md(source) as HTMLElement
      for (const x of [...el.querySelectorAll('button, input')]) x.replaceWith(...(x.matches('input') ? [(x as HTMLInputElement).hasAttribute('checked') || (x as HTMLInputElement).checked ? '☑ ' : '☐ '] : []))
      for (const x of [...el.querySelectorAll('img')]) if (!/^data:image\//.test(x.getAttribute('src') ?? '')) {
        const box = win.document.createElement('span') as unknown as HTMLElement
        box.className = 'pic'
        box.textContent = x.getAttribute('alt') ?? ''
        x.replaceWith(box)
      }
      for (const x of [...el.querySelectorAll('figcaption')]) if (!x.textContent) x.remove()
      const swap = (selector: string, tag: string, name?: string) => {
        for (const x of [...el.querySelectorAll(selector)]) {
          const to = win.document.createElement(tag) as unknown as HTMLElement
          if (name) to.className = name
          to.append(...x.childNodes)
          x.replaceWith(to)
        }
      }
      swap('a', 'u')
      swap('h1', 'p', 'h1')
      swap('h2, h3, h4, h5, h6', 'p', 'h2')
      return el.innerHTML
    }
  }
  // A new key each time, and no place for one.
  const safe = plain(text).replace(/(-----BEGIN [A-Z ]*KEY-----\n)[^-]+/g, '$1MII…\n')
  return parse(shorten(safe))
}

/** A name of the sprite, a character, or a small picture that is part of the row. Nothing from another site. */
const picture = (icon: string | undefined, fallback: string): Pick<Row, 'icon' | 'image'> => {
  if (!icon) return { icon: fallback }
  // A picture of its own needs the namespace, unlike one inside a page.
  if (icon.startsWith('<svg')) icon = 'data:image/svg+xml,' + encodeURIComponent(icon.includes('xmlns=') ? icon : icon.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'))
  if (icon.startsWith('data:image/') && icon.length < 3000) return { image: icon }
  return icons.has(icon) || !/^[\w:/.<]{3,}/.test(icon) ? { icon } : { icon: fallback }
}

// ─── One extension ──────────────────────────────────────────────────────────

async function preview(id: string, record: (url: string, options: object) => Promise<any>): Promise<Preview> {
  const { ext, demo, seen } = await record(SRC + id + '.js', { net: read(id).hosts, icons: [...icons], fetches: false })
  const shot = existsSync(`${SHOTS}${id}.webp`) ? { shot: true as const } : {}
  const best = seen.map((c: any) => [score(c, demo), c]).sort((a: any, b: any) => b[0] - a[0])[0]?.[1]
  if (!best) return { typed: demo, rows: [{ icon: ext.icon, title: ext.title, on: true }], ...shot }
  const s = best.screen
  const out: Preview = {}
  const args = Object.entries(best.args ?? {}).filter(([, v]) => v !== '').map(([label, value]) => ({ label, value: line(String(value), 60)! }))
  if (args.length && !s?.typed) out.args = args
  if (!s) {
    out.typed = best.command.toLowerCase()
    out.rows = [{ ...picture(best.icon, ext.icon), title: best.command, on: true }]
  } else {
    out.typed = line(s.typed, 70)
    out.crumb = line(s.title ?? best.command, 40)
    if (best.given && !s.fields && best.given.length > 12) out.given = lines(best.given)
    if (!out.typed && s.placeholder) out.ghost = line(s.placeholder, 60)
    if (s.fields) {
      out.fields = s.fields.slice(0, 5).map((f: any) => ({ label: line(f.label, 40), value: f.long ? lines(f.value || f.hint || '', 5, 220) : line(f.value || f.hint, 60) ?? '' }))
      out.button = s.button ?? 'Save'
    } else if (s.detail !== undefined) {
      out.html = await markdown(s.detail)
      best.copies ??= best.opens || best.downloads ? undefined : s.copies
      if (s.meta?.length) out.meta = s.meta.slice(0, 5).map((m: any) => ({ label: line(m.label, 30), value: line(m.value, 60) }))
    } else {
      const max = s.grid ? TILES : s.side ? 5 : ROWS
      const from = Math.max(0, Math.min(s.selected - 1, s.rows.length - max))
      out.rows = s.rows.slice(from, from + max).map((r: any, i: number) => ({
        ...picture(r.image ?? r.icon, ext.icon), title: line(r.title), subtitle: line(r.subtitle), hint: line(r.hint, 40), section: line(r.section, 40), on: from + i === s.selected || undefined,
      }))
      if (s.grid) out.grid = true
      if (s.rows.length > max) out.more = s.rows.length - max
      if (s.side) out.html = await markdown(s.side)
      const row = s.rows[s.selected]
      best.copies ??= best.opens || best.toast || best.downloads ? undefined : row.copies
      best.opens ??= best.copies || best.toast || best.downloads ? undefined : row.opens
    }
  }
  const did: [string, string | undefined] = best.copies != null ? ['Copies', best.copies] : best.opens ? ['Opens', best.opens.replace(/^https?:\/\/(www\.)?/, '')] : best.downloads ? ['Downloads', best.downloads] : ['Says', best.toast]
  // The picture is above, and its code says nothing.
  if (did[1]?.startsWith('<svg')) did[1] = best.toast && best.toast !== 'Copied' && s?.fields ? 'it as SVG. ' + best.toast : 'the picture as SVG'
  // It is on screen already.
  if (s?.detail !== undefined && did[0] === 'Copies' && did[1]!.trim().includes('\n')) did[1] = 'all of this'
  if (did[1]) [out.does, out.what] = [did[0], (!s || s.fields) && did[0] === 'Copies' ? lines(did[1], 6, 400) : line(did[1], 110)]
  return { ...out, ...shot }
}

// ─── All ────────────────────────────────────────────────────────────────────

if (process.argv[2] === '--worker') {
  const { record } = await import('./harness.js')
  process.on('message', async (id: string) => process.send!([id, await preview(id, record)]))
  process.send!('ready')
} else {
  const only = process.argv.slice(2).filter((a) => !a.startsWith('--'))
  const ids = list(only)
  const queue = [...ids]
  const all = new Map<string, Preview>()
  await Promise.all(Array.from({ length: Math.min(availableParallelism(), 12) }, () => new Promise<void>((done, failed) => {
    let at: string | undefined
    const child = Bun.spawn(['bun', import.meta.path, '--worker'], {
      env: { ...process.env, TZ: 'UTC', LC_ALL: 'en_US.UTF-8', LANG: 'en_US.UTF-8' },
      stdio: ['ignore', 'inherit', 'inherit'],
      ipc(m: any) {
        if (Array.isArray(m)) all.set(m[0], m[1])
        at = queue.shift()
        if (at) child.send(at)
        else child.kill(), done()
      },
      onExit: () => at && failed(new Error(`${at}: the preview crashed`)),
    })
  })))
  if (only.length) {
    for (const id of ids) console.log(id, JSON.stringify(all.get(id), null, 1))
    process.exit(0)
  }
  for (const file of readdirSync(SHOTS)) if (file.endsWith('.webp') && !all.has(file.slice(0, -5))) throw new Error(`previews/${file} belongs to no extension`)
  // A line for each, so that a change is easy to see.
  const text = `{\n${ids.sort().map((id) => `${JSON.stringify(id)}: ${JSON.stringify(all.get(id))}`).join(',\n')}\n}\n`
  if (process.argv[2] === '--check') {
    if (existsSync(FILE) && readFileSync(FILE, 'utf8') === text) process.exit(0)
    console.error('extensions/previews/previews.json is out of date: run bun extensions/preview.ts')
    process.exit(1)
  }
  writeFileSync(FILE, text)
  console.log(`${ids.length} previews, ${(text.length / 1000).toFixed(0)} KB, ${[...all.values()].filter((p) => p.shot).length} with a picture of the page`)
}
