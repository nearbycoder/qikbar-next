/** A short selector for people to read: "ul#menu.wide". */
// Not el.id: in a form with a field called “id” that is the field.
const name = (el, safe = String) => el.localName + (el.getAttribute('id') ? '#' + safe(el.getAttribute('id')) : '') + [...el.classList].slice(0, 2).map((c) => '.' + safe(c)).join('')

function rows() {
  // The bar itself doesn't count.
  const all = [...document.querySelectorAll(':not(qik-ui)')]
  const size = new Map(all.map((el) => [el, el.querySelectorAll('*').length + 1]))
  const depth = new Map()
  for (const el of all) depth.set(el, (depth.get(el.parentElement) ?? 0) + 1)
  const widest = all.reduce((a, b) => (b.children.length > a.children.length ? b : a))
  const row = (title, value, limit) => ({
    title,
    subtitle: value > limit ? `Over ${limit} can make a page slow` : 'Fine',
    hint: value.toLocaleString(),
    icon: value > limit ? 'alert' : 'check',
    section: 'Page',
    copy: `${title}: ${value}`,
  })
  // An element whose only large child holds nearly everything is just a wrapper.
  const blocks = all.filter((el) => el.closest('body') && size.get(el) > 5 && ![...el.children].some((c) => size.get(c) > size.get(el) * 0.7))
  return [
    row('Elements', all.length, 1500),
    row('Deepest nesting', all.reduce((n, el) => Math.max(n, depth.get(el)), 0), 32),
    row(`Most children, in ${name(widest)}`, widest.children.length, 60),
    ...blocks.sort((a, b) => size.get(b) - size.get(a)).slice(0, 10).map((el, i) => ({
      id: String(i),
      title: name(el),
      subtitle: el.textContent.replace(/\s+/g, ' ').trim().slice(0, 60),
      hint: `${size.get(el).toLocaleString()} elements`,
      icon: 'layers',
      section: 'Largest parts',
      run: () => el.scrollIntoView({ block: 'center' }),
      actions: [{ title: 'Copy Selector', icon: 'copy', run: () => ({ copy: name(el, CSS.escape) }) }],
    })),
  ]
}

export default {
  id: 'page-dom-stats',
  title: 'DOM Stats',
  about: 'Count the elements of the page and find its largest parts.',
  icon: 'layers',
  tags: ['Page'],
  items: [
    { title: 'DOM Stats', keywords: ['nodes', 'elements', 'depth', 'html'], run: () => ({ title: 'DOM Stats', list: rows() }) },
  ],
}

export const demo = 'dom stats'

const html = '<div><main><ul id="menu" class="a b c"><li>1</li><li>2</li><li>3</li><li>4</li><li>5 <b>x</b></li></ul><p>Hi</p></main></div>'
export const tests = [
  // html, head, body, div, main, ul, 5 li, b, p
  { html, item: 0, rows: 4, shows: ['Elements', '13', 'Deepest nesting', '7', 'Most children, in ul#menu.a.b', '5', 'Fine', '7 elements', '1234'], then: { pick: 'ul#menu.a.b', closed: true } },
  { html, item: 0, select: 3, action: 'Copy Selector', copies: 'ul#menu.a.b' },
  { html: '<p class="md:flex"><i></i><i></i><i></i><i></i><i></i></p>', item: 0, select: 'p.md:flex', action: 'Copy Selector', copies: 'p.md\\:flex' },
  { html: '<form id="f"><input name="id"><input><input><input><input></form>', item: 0, shows: 'Most children, in form#f' },
  { html, item: 0, pick: 'Elements', copies: 'Elements: 13' },
  {
    html: `<header id="top"><nav>${'<a href="/">Shop</a> '.repeat(6)}</nav></header><main><section id="products" class="grid">${'<article><img><h3>Oak table</h3> <p>In stock</p> <b>€249</b> <button>Add to cart</button></article> '.repeat(24)}</section><ul class="reviews">${'<li><b>5 stars</b> Easy to assemble</li> '.repeat(18)}</ul></main><footer>${'<a href="/">Help</a> '.repeat(9)}</footer>`,
    item: 0,
    shows: ['section#products.grid', '145 elements', 'ul.reviews'],
    preview: true,
  },
]
