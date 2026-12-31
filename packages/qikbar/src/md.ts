import { h, safe } from './dom.js'
import type { Mount, UI } from './internal.js'
import type { DetailView } from './types.js'

/** Set by the chat: an image in an answer is a link, because loading it could send what the model has read to anyone. */
export type Untrusted = UI & { links_?: true } | undefined

type Block = [source: string, make: () => Node]

/** Deeper nesting than this is shown as plain text, so hostile input can't exhaust the stack. */
const DEEP = 16

const START = /^(\s*)(?:(#{1,6})\s+(.*)|(```+|~~~+)([^`]*)|(>).*|([-*_])(?:\s*\7){2,}\s*|(?:[-*+]|(\d+)[.)])(?:\s.*)?)$/
const ITEM = /^(\s*)(?:[-*+]|(\d+)[.)])(?:\s+|$)/

// Escape, code, image or link, URL, strong or strike, emphasis, emphasis or strong with _, line break.
const INLINE =
  /\\([!-/:-@[-`{-~])|(?<!`)(`+)(?!`)([^]*?[^`])\2(?!`)|(!?)\[((?:\[[^[\]]*\]|[^[\]])*)\]\(\s*((?:\([^\s()]*\)|[^\s()])+)(?:\s+["'][^)]*)?\)|<?(\bhttps?:\/\/[^\s<>]*[^\s<>.,;:!?'")\]*_~])>?|(\*\*|~~)(?=\S)([^]*?\S)\8(?!\*)|\*(?=[^\s*])((?:\*\*|[^*])+?)(?<=\S)\*(?!\*)|\b(__?)(?=[^\s_])([^]*?[^\s_])\11\b|(?: {2,}|\\)\n|<br ?\/?>/g

function inline(text: string, ui?: UI, depth = 0, linked = false): (Node | string)[] {
  if (depth > DEEP) return [text]
  const out: (Node | string)[] = []
  const more = (s: string, link = linked) => inline(s, ui, depth + 1, link)
  let end = 0
  for (const m of text.matchAll(INLINE)) {
    out.push(text.slice(end, m.index))
    end = m.index + m[0].length
    const url = m[6] || m[7]
    if (m[1]) out.push(m[1])
    else if (m[2]) out.push(h('code', null, m[3]!.trim()))
    else if (url) {
      if (m[4] && !(ui as Untrusted)?.links_) out.push(safe(url) ? h('img', { src: url, alt: m[5], loading: 'lazy', referrerpolicy: 'no-referrer' }) : m[5]!)
      else {
        const label = m[7] ? [url] : more(m[5] || url, true)
        if (linked || !safe(url)) out.push(...label)
        else out.push(link(url, ui, ...label))
      }
    } else if (m[8]) out.push(h(m[8] === '~~' ? 'del' : 'strong', null, ...more(m[9]!)))
    else if (m[10]) out.push(h('em', null, ...more(m[10])))
    else if (m[11]) out.push(h(m[11][1] ? 'strong' : 'em', null, ...more(m[12]!)))
    else out.push(h('br'))
  }
  out.push(text.slice(end))
  return out
}

/** Pages of this site open in place, through the app's router; anything else in a new tab. */
function link(href: string, ui?: UI, ...label: (Node | string)[]) {
  const a = h('a', { href, rel: 'noopener noreferrer' }, ...label)
  if (a.origin !== location.origin) a.target = '_blank'
  else if (ui) {
    a.onclick = (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return
      e.preventDefault()
      ui.frame.ctx.go(href)
    }
  }
  return a
}

function code(text: string, language: string, ui?: UI) {
  const button = h('button', {
    type: 'button',
    async onclick() {
      if (ui) button.textContent = ui.t((await ui.frame.ctx.copy(text)) ? 'copied' : 'copyFailed')
      else navigator.clipboard.writeText(text)
    },
  }, ui ? ui.t('copy') : 'Copy')
  return h('figure', null, h('figcaption', null, h('span', null, language), button), h('pre', null, h('code', null, text)))
}

const cells = (line: string) => line.trim().replace(/^\||(?<!\\)\|$/g, '').split(/(?<!\\)\|/)

/** Split the text into top-level blocks. Nothing is rendered until `make` is called. */
function blocks(lines: string[], ui?: UI, depth = 0): Block[] {
  const out: Block[] = []
  const at = (n: number) => lines[n] ?? ''
  const table = (n: number) => at(n).includes('|') && /^(?=.*-)(?=.*\|)[\s|:-]+$/.test(at(n + 1))
  const nest = (inner: string[]) => blocks(inner, ui, depth + 1)
  let i = 0
  while (i < lines.length) {
    const from = i
    const line = at(i++)
    if (!line.trim()) continue
    const m = depth > DEEP ? null : START.exec(line)
    let make: Block[1]
    if (m?.[2]) make = () => h(`h${m[2]!.length}` as 'h1', null, ...inline(m[3]!.replace(/\s#+\s*$/, ''), ui))
    else if (m?.[4]) {
      while (i < lines.length && !at(i).trim().startsWith(m[4])) i++
      const text = lines.slice(from + 1, i++).join('\n')
      make = () => code(text, m[5]!.trim(), ui)
    } else if (m?.[6]) {
      while (/^\s*>/.test(at(i))) i++
      const inner = lines.slice(from, i).map((l) => l.replace(/^\s*> ?/, ''))
      make = () => h('blockquote', null, ...nest(inner).map(([, b]) => b()))
    } else if (m?.[7]) make = () => h('hr')
    else if (m) {
      const start = m[8]
      const items: string[][] = []
      let width = 0
      let base = 0
      for (i = from; i < lines.length; i++) {
        const l = at(i).replace(/^\t+/, (t) => '    '.repeat(t.length))
        const indent = l.search(/\S/)
        if (i === from) base = indent
        const item = START.exec(l)?.[7] ? null : ITEM.exec(l)
        if (item && indent < base + 2) {
          if (!item[2] !== !start) break
          width = item[0].length
          items.push([l.slice(width)])
        } else if (indent > 0) items.at(-1)!.push(l.slice(Math.min(width, indent)))
        else if (indent < 0 && (/^\s+\S/.test(at(i + 1)) || ITEM.test(at(i + 1)))) items.at(-1)!.push('')
        else break
      }
      make = () => h(start ? 'ol' : 'ul', { start: start !== '1' && start }, ...items.map(([first, ...rest]) => {
        const task = /^\[([ xX])\]\s/.exec(first!)
        const li = h('li', null, task && h('input', { type: 'checkbox', disabled: true, checked: task[1] !== ' ' }))
        nest([task ? first!.slice(4) : first!, ...rest]).forEach(([, b], n) => {
          const node = b()
          if (n || node.nodeName !== 'P') li.append(node)
          else li.append(...node.childNodes)
        })
        return li
      }))
    } else if (table(from)) {
      const align = cells(at(i++)).map((c) => /^\s*:.*:\s*$/.test(c) ? 'center' : /:\s*$/.test(c) && 'right')
      while (at(i).includes('|')) i++
      const rows = lines.slice(from + 2, i)
      const row = (tag: 'th' | 'td', l: string) => h('tr', null, ...cells(l).map((c, n) => h(tag, { align: align[n] }, ...inline(c.trim(), ui))))
      make = () => h('div', null, h('table', null, h('thead', null, row('th', line)), h('tbody', null, ...rows.map((r) => row('td', r)))))
    } else {
      while (at(i).trim() && !START.test(at(i)) && !table(i)) i++
      const text = lines.slice(from, i).join('\n').trim()
      make = () => h('p', null, ...inline(text, ui))
    }
    out.push([lines.slice(from, i).join('\n'), make])
  }
  return out
}

const parse = (source: string, ui?: UI) => blocks(source.replace(/\r\n?/g, '\n').split('\n'), ui)

/** Markdown as a `<div class="md">`. Text is never parsed as HTML. */
export function md(source: string, ui?: UI): HTMLElement {
  ui?.style('md', css)
  return h('div', { class: 'md' }, ...parse(source, ui).map(([, make]) => make()))
}

/**
 * Render text that grows, such as an AI answer. Call the result with the whole text so far:
 * blocks that did not change keep their nodes, so a selection survives.
 */
export function live(el: HTMLElement, ui?: UI): (source: string) => void {
  let old: string[] = []
  return (source) => {
    const next = parse(source, ui)
    next.forEach(([text, make], i) => {
      if (old[i] === text) return
      const now = el.childNodes[i]
      if (now) now.replaceWith(make())
      else el.append(make())
    })
    while (el.childNodes.length > next.length) el.lastChild!.remove()
    old = next.map(([text]) => text)
  }
}

/** Styles for an element with the class `md`. */
export const css = /* css */ `.md{line-height:1.6;overflow-wrap:anywhere;
>:first-child{margin-top:0}>:last-child{margin-bottom:0}
p,ul,ol,blockquote,figure,div{margin:0 0 .8em}
h1,h2,h3,h4,h5,h6{margin:1.3em 0 .4em;font-size:1em;line-height:1.3}h1{font-size:1.4em}h2{font-size:1.2em}
ul,ol{padding-inline-start:1.5em}li{margin:.2em 0}li>*{margin:.4em 0}li>input{margin:0 .4em 0 0;vertical-align:-.1em}
a{text-underline-offset:.2em}a:is(:hover,:focus-visible){background:var(--a);color:var(--o)}
code{font:.9em ui-monospace,Menlo,Consolas,monospace}
:not(pre)>code{padding:.1em .35em;background:var(--e)}
figure,th,td{border:1px solid var(--e)}
figcaption{display:flex;justify-content:space-between;padding:.3em .8em 0;font-size:.85em;color:var(--m)}
pre{padding:.6em .8em;overflow:auto}
blockquote{padding-inline-start:.9em;border-inline-start:3px solid var(--a)}
hr{border:0;border-top:1px solid var(--e);margin:1.2em 0}
img{max-width:100%}
div{overflow:auto}table{border-collapse:collapse}th,td{padding:.35em .7em;text-align:start;&[align=right]{text-align:end}&[align=center]{text-align:center}}
}.md a,dd a{color:inherit}`

const page = /* css */ `.page{display:flex;width:100%;>.md{flex:1;padding:16px;overflow:auto;&:focus-visible{box-shadow:inset 3px 0 var(--a)}
&[aria-busy]::after{content:"";display:inline-block;width:.5em;height:1.1em;background:var(--a)}}
dl{flex:0 0 30%;padding:16px;overflow:auto;border-inline-start:1px solid var(--e);overflow-wrap:anywhere}
dt{font-size:.85em;color:var(--m)}dd{margin:0 0 .9em}
@media(max-width:560px){flex-direction:column;dl{flex:none;border:0;border-top:1px solid var(--e)}}}`

export const mount: Mount<DetailView> = (host, view, frame, ui) => {
  ui.style('md', css)
  ui.style('page', page)
  let text = ''
  let queued = 0
  let gone = false
  const body = h('div', { class: 'md', tabindex: 0, role: 'document', 'aria-label': view.title, 'aria-busy': 'true' })
  const render = live(body, ui)
  const draw = () => {
    cancelAnimationFrame(queued)
    queued = 0
    if (gone) return
    const stick = body.scrollTop && body.scrollTop + body.clientHeight > body.scrollHeight - 30
    render(text)
    if (stick) body.scrollTop = body.scrollHeight
  }
  host.append(h('div', { class: 'page' }, body, !!view.meta?.length && h('dl', null, ...view.meta.flatMap((m) => [
    h('dt', null, m.label),
    h('dd', null, m.href && safe(m.href) ? link(m.href, ui, m.value) : m.value),
  ]))))

  const read = async () => {
    try {
      const source = await (typeof view.detail === 'function' ? view.detail() : view.detail)
      if (typeof source === 'string') text = source
      else {
        for await (const part of source) {
          if (gone) return
          text += part
          queued ||= requestAnimationFrame(draw)
        }
      }
      draw()
    } catch (e) {
      draw()
      if (!gone) body.append(h('p', { role: 'alert' }, (e as Error)?.message || ui.t('failed')))
    }
    body.removeAttribute('aria-busy')
  }

  const result = () => ({ copy: view.copy ?? text })
  read()
  return {
    actions: () => [{ title: ui.t('copy'), icon: 'copy', run: result }],
    // The text has focus, so that it scrolls; the bar only takes ↵ from its own input.
    key: (e) => e.key === 'Enter' && !e.metaKey && !e.ctrlKey && (e.target as Element).className === 'md' && (ui.settle(result(), frame.ctx), true),
    focus: () => body.focus(),
    destroy: () => void (gone = true),
  }
}
