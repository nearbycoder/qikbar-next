const text = (el) => el.textContent.replace(/\s+/g, ' ').trim()

const PARTS = 'p, li, pre, dt, dd, td, blockquote'

const rows = () =>
  [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')]
    .filter((el) => text(el) && el.checkVisibility?.() !== false)
    .map((el, i, all) => ({
      id: String(i),
      title: text(el).slice(0, 200),
      hint: el.tagName,
      icon: 'hash',
      /** The text up to the next heading. */
      detail() {
        const range = document.createRange()
        range.setStartAfter(el)
        if (all[i + 1]) range.setEndBefore(all[i + 1])
        else range.setEndAfter((el.closest('main, article') ?? document.body).lastChild)
        const part = range.cloneContents()
        for (const x of part.querySelectorAll('script, style, noscript, svg')) x.remove()
        const blocks = [...part.querySelectorAll(PARTS)].filter((x) => !x.querySelector(PARTS)).map(text).filter(Boolean)
        return `## ${text(el)}\n\n${(blocks.join('\n\n') || text(part)).slice(0, 1500) || 'No text under this heading.'}`
      },
      run() {
        el.scrollIntoView({ behavior: 'smooth' })
        if (el.id) history.replaceState(history.state, '', '#' + encodeURIComponent(el.id))
      },
      actions: el.id ? [{ title: 'Copy Link', icon: 'link', run: () => ({ copy: location.href.split('#')[0] + '#' + encodeURIComponent(el.id) }) }] : [],
    }))

export default {
  id: 'page-outline',
  title: 'Page Outline',
  about: 'Jump to any heading on the page.',
  icon: 'list',
  tags: ['Page'],
  items: [
    {
      title: 'Page Outline',
      keywords: ['headings', 'sections', 'table of contents', 'toc', 'jump'],
      run: () => ({ title: 'On This Page', placeholder: 'Find a heading', empty: 'This page has no headings', split: true, list: rows() }),
    },
  ],
  sources: [
    {
      title: 'On This Page',
      min: 2,
      limit: 5,
      wait: 0,
      search: (query) => rows().filter((r) => r.title.toLowerCase().includes(query.toLowerCase())),
    },
  ],
}

export const demo = 'page outline'

const html = '<h1>Guide</h1><h2 id="install">Install   it</h2><p>Run the command.</p><p>Done.</p><h2>Use</h2><h2> </h2>'
export const tests = [
  { html, item: 0, rows: 3, shows: 'No text under this heading', then: { select: 'Install it', shows: 'Run the command.' } },
  { html, item: 0, pick: 'Install it', check: ({ window }) => window.location.hash === '#install' },
  { html, item: 0, select: 'Install it', action: 'Copy Link', copies: 'https://site.example/page#install' },
  // Headings often sit in a box of their own.
  { html: '<main><div><h3 id="a b">Deep</h3></div><div><p>One</p><ul><li><p>Two</p></li></ul></div><h6>Last</h6></main><footer>Foot</footer>', item: 0, rows: 2, shows: '## Deep\n\nOne\n\nTwo', then: { action: 'Copy Link', copies: 'https://site.example/page#a%20b' } },
  { html, query: 'instal', rows: 1 },
  { html, query: 'pricing', rows: 0 },
  {
    html: '<h1>Growing tomatoes</h1><p>Tomatoes need sun, warmth and regular water. Start indoors in March and move the plants outside after the last frost.</p><h2>Sowing</h2><p>Sow 1 cm deep.</p><h2>Planting out</h2><p>Leave 50 cm between plants.</p><h3>In pots</h3><p>Use at least 20 liters.</p><h2>Watering</h2><p>Water in the morning.</p><h2>Harvest</h2><p>From July on.</p>',
    item: 0, preview: true, rows: 6, first: 'Growing tomatoes', shows: ['after the last frost', 'In pots'],
  },
]
