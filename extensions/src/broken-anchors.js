/** Scroll to an element and outline it for a moment. */
const show = (el) => {
  el.scrollIntoView({ block: 'center', behavior: 'smooth' })
  el.animate?.([{ outline: '4px solid #f43f5e', outlineOffset: '4px' }, { outline: '4px solid #f43f5e00', outlineOffset: '4px' }], 3000)
}

/** Links to a place on this page that does not exist. */
function broken() {
  const here = location.href.split('#')[0]
  return [...document.querySelectorAll('a[href*="#"]')].filter((a) => {
    // The address of a link in a drawing (SVG) is no text, so they are left out.
    const [page, hash] = String(a.href).split('#')
    // Routers use #/ and #!, and “:~:” marks a piece of text.
    if (page !== here || !hash || /^([/!]|top$)|:~:/i.test(hash)) return false
    let id = hash
    try {
      id = decodeURIComponent(hash)
    } catch {}
    return ![id, hash].some((name) => document.getElementById(name) || document.getElementsByName(name)[0])
  })
}

export default {
  id: 'broken-anchors',
  title: 'Broken Anchors',
  about: 'Find links that jump to a place this page does not have.',
  icon: 'link',
  tags: ['Page'],
  items: [
    {
      title: 'Check Anchor Links',
      keywords: ['broken', 'in-page', 'hash', 'fragment', 'jump', 'missing id', 'audit', 'dead links'],
      run() {
        const all = broken()
        if (!all.length) return { toast: 'Every link within this page works' }
        return {
          title: 'Broken Anchors',
          empty: 'No broken link matches',
          list: all.map((a, i) => ({
            id: String(i),
            title: a.textContent.replace(/\s+/g, ' ').trim().slice(0, 120) || a.getAttribute('aria-label') || 'Link without text',
            subtitle: 'No element with id ' + a.hash.slice(1),
            hint: a.hash,
            icon: 'alert',
            run: () => show(a),
          })),
        }
      },
    },
  ],
}

export const demo = 'check anchor links'

const html = `<a href="#ok">Fine</a><a href="#old">Old   name</a><a href="/page#gone"></a><a href="/other#x">Other page</a><a href="#">Top</a><a href="#top">Top</a><a href="#/route">App</a>
<a href="#%C3%BCber">Umlaut</a><a href="#named">Named</a><a href="#:~:text=x">Text</a><h2 id="ok"></h2><h2 id="über"></h2><a name="named"></a>`
export const tests = [
  {
    html,
    before: ({ window }) => void (window.Element.prototype.scrollIntoView = function () { this.seen = true }),
    item: 0,
    rows: 2,
    first: 'Old name',
    shows: ['No element with id old', 'Link without text', '#gone'],
    then: { pick: 0, closed: true, check: ({ document }) => document.querySelector('[href="#old"]').seen },
  },
  { html: '<svg><a href="#x"><text>x</text></a></svg><a href="#ok">Fine</a><p id="ok"></p>', item: 0, shows: 'Every link within this page works' },
  {
    html: '<nav><a href="#install">Installation</a><a href="#config">Configuration</a><a href="#faq">Common questions</a><a href="#license">License</a></nav><h2 id="install">Installation</h2><h2 id="configuration">Configuration</h2>',
    item: 0, rows: 3, first: 'Configuration', shows: 'No element with id faq', preview: true,
  },
]
