/** Every link of the page once, with the text of its first use. */
function links() {
  const found = new Map()
  for (const a of document.querySelectorAll('a[href]')) {
    if (!/^(https?|mailto):/.test(a.href) || found.has(a.href)) continue
    const text = a.textContent.trim() || a.getAttribute('aria-label') || a.querySelector('img')?.alt || a.title || a.href
    const url = new URL(a.href)
    const here = url.host === location.host
    found.set(a.href, {
      id: a.href,
      title: text.replace(/\s+/g, ' ').slice(0, 120),
      subtitle: url.protocol === 'mailto:' ? url.pathname : (here ? '' : url.host) + (url.pathname + url.hash).slice(0, 100),
      hint: here ? 'internal' : url.host ? 'external' : 'email',
      keywords: [here ? 'internal' : url.host ? 'external' : 'email', a.href],
      icon: here ? 'link' : url.host ? 'external' : 'mail',
      href: a.href,
    })
  }
  return [...found.values()]
}

const markdown = (rows) => ({ copy: rows.map((r) => `- [${r.title.replace(/[[\]\\]/g, '\\$&')}](${r.href.replace(/\(/g, '%28').replace(/\)/g, '%29')})`).join('\n') })
const urls = (rows) => ({ copy: rows.map((r) => r.href).join('\n') })

export default {
  id: 'page-links',
  title: 'Page Links',
  about: 'Search all links on this page, open them or copy them as a list.',
  icon: 'link',
  tags: ['Page'],
  items: [
    {
      title: 'Links on This Page',
      keywords: ['urls', 'hyperlinks', 'extract', 'external', 'internal', 'anchors'],
      run() {
        const all = links()
        return {
          title: 'Page Links',
          placeholder: 'Text, address, internal or external',
          empty: 'No link found',
          multi: true,
          list: all,
          actions: [
            { title: 'Copy Address', icon: 'copy', run: (_, row) => urls([row]), many: urls },
            { title: 'Copy as Markdown', icon: 'code', run: (_, row) => markdown([row]), many: markdown },
            { title: 'Copy All Addresses', icon: 'list', run: () => urls(all) },
          ],
        }
      },
    },
  ],
}

export const demo = 'links on this page'

const html = `<a href="/docs">Read
  the docs</a><a href="/docs">Again</a><a href="https://other.example/a_(b)?c=1"><img alt="Other [site]"></a><a href="mailto:me@site.example">Mail</a><a href="javascript:void 0">No</a><a>No</a><a href="#top"></a>`
export const tests = [
  { html, item: 0, rows: 4, first: 'Read the docs', shows: ['/docs\ninternal', 'Other [site]\nother.example/a_(b)\nexternal', 'me@site.example\nemail', 'https://site.example/page#top'], then: { pick: 0, opens: 'https://site.example/docs' } },
  { html, item: 0, type: 'external', rows: 1, action: 'as Markdown', copies: '- [Other \\[site\\]](https://other.example/a_%28b%29?c=1)' },
  { html, item: 0, select: 0, action: 'Copy Address', copies: 'https://site.example/docs' },
  { html, item: 0, mark: [0, 'Mail'], action: 'Copy Address', copies: 'https://site.example/docs\nmailto:me@site.example' },
  { html, item: 0, action: 'All Addresses', copies: (t) => t.split('\n').length === 4 },
  { item: 0, rows: 0, shows: 'No link found' },
  {
    html: '<a href="/pricing">Pricing</a><a href="/docs">Documentation</a><a href="/blog/spring-update">What’s new this spring</a><a href="https://status.example/">System status</a><a href="https://community.example/">Community forum</a><a href="mailto:hello@site.example">Contact us</a>',
    item: 0,
    rows: 6,
    first: 'Pricing',
    preview: true,
  },
]
