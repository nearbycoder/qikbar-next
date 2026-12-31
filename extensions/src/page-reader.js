const JUNK = 'script,style,noscript,template,nav,aside,form,button,input,select,iframe,dialog,svg,footer,[hidden],[aria-hidden=true],[role=navigation],[role=complementary],link,meta'
const KEEP = /^(href|src|srcset|alt|colspan|rowspan|start|datetime|lang|dir|controls|open)$/
const CSS = `dialog{width:100%;height:100%;max-width:none;max-height:none;margin:0;border:0;padding:0;overflow:auto;background:light-dark(#fbf8f1,#1b1a18);color:light-dark(#2b2824,#d8d3c8)}
div{max-width:34em;margin:auto;padding:3em 1.25em 6em;font:1.2rem/1.65 Georgia,serif;overflow-wrap:break-word}
:host{color-scheme:light dark}h1,h2,h3{line-height:1.25}a{color:inherit}img,video{max-width:100%;height:auto}pre{overflow:auto;font-size:.8em}table{font-size:.85em}
blockquote{margin-inline:0;padding-inline-start:1em;border-inline-start:3px solid}
button{position:fixed;inset:12px 12px auto auto;font:14px system-ui;padding:6px 12px}`

const weight = (el) => [...el.querySelectorAll('p')].reduce((sum, p) => sum + p.textContent.trim().length, 0)

function close() {
  host?.remove()
  host = undefined
}

/** The smallest element that still has nearly all of the page’s paragraphs. */
function content() {
  let best = document.querySelector('main, [role=main]') ?? document.body
  for (let next = best; next; ) {
    best = next
    next = [...best.children].find((el) => weight(el) > weight(best) * 0.8)
    if (best.matches('article')) break
  }
  return best
}

let host

function open() {
  const from = content()
  if (from.textContent.trim().length < 200) throw new Error('This page has too little text for a reader view')
  const copy = from.cloneNode(true)
  for (const el of copy.querySelectorAll(JUNK)) el.remove()
  for (const el of copy.querySelectorAll('*')) for (const name of el.getAttributeNames()) if (!KEEP.test(name)) el.removeAttribute(name)
  const make = (tag, props) => Object.assign(document.createElement(tag), props)
  host = make('div')
  const dialog = make('dialog', { onclose: close })
  const page = make('div', { lang: document.documentElement.lang })
  if (!copy.querySelector('h1')) page.append(make('h1', { textContent: document.querySelector('h1')?.textContent ?? document.title }))
  page.append(...copy.childNodes)
  dialog.append(make('button', { textContent: 'Close', onclick: close }), page)
  // Pages with a strict policy block <style> elements, but not this.
  const sheet = new CSSStyleSheet()
  sheet.replaceSync(CSS)
  const root = host.attachShadow({ mode: 'open' })
  root.adoptedStyleSheets = [sheet]
  root.append(dialog)
  document.body.append(host)
  dialog.showModal()
}

export default {
  id: 'page-reader',
  title: 'Reader View',
  about: 'Read the page’s text without menus, ads and distractions. Esc brings the page back.',
  icon: 'book',
  tags: ['Page'],
  items: [
    {
      title: 'Reader View',
      keywords: ['read mode', 'distraction free', 'clean', 'article', 'focus', 'simplify'],
      run(ctx) {
        if (host) return close()
        open()
        ctx.close()
      },
    },
  ],
}

export const demo = 'reader view'

const long = 'Bees sleep at night. They rest for hours, hold still and let their feelers hang down.'
const html = `<nav>Menu</nav><h1>Bees</h1><main><div class="wrap" onclick="x()"><p style="color:red">${long}</p><p>${long}</p><p>${long} <a href="/more" onclick="x()">More</a></p><aside>Buy now</aside></div><p>Tags</p></main>`
const reader = ({ document }) => document.body.lastElementChild.shadowRoot
export const tests = [
  {
    html,
    item: 0,
    closed: true,
    check(page) {
      const text = reader(page).querySelector('div').textContent
      return text.startsWith('BeesBees sleep') && !/Buy|Menu|Tags/.test(text) && !reader(page).querySelector('[onclick], [style]') && !!reader(page).querySelector('a[href="/more"]') && reader(page).adoptedStyleSheets[0].cssRules.length > 5
    },
    then: { item: 0, check: (page) => !reader(page) },
  },
  {
    html,
    item: 0,
    then: {
      check(page) {
        reader(page).querySelector('button').click()
        return !reader(page)
      },
    },
  },
  { html: '<p>Short</p>', item: 0, fails: 'too little text' },
]
