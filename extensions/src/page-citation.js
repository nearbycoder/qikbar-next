const MONTHS = 'January February March April May June July August September October November December'.split(' ')
const meta = (...names) => names.flatMap((n) => [...document.querySelectorAll(`meta[name="${n}" i],meta[property="${n}" i]`)].map((m) => m.content.trim())).filter(Boolean)

/** What the page says about itself, in structured data and meta tags. */
function facts() {
  let data = {}
  for (const script of document.querySelectorAll('script[type="application/ld+json"]'))
    try {
      const json = JSON.parse(script.textContent)
      data = [json, json['@graph'] ?? []].flat(2).find((d) => d.headline && d.author) ?? data
    } catch {}
  const people = [data.author ?? []].flat().map((a) => (a?.name && /Organi[sz]ation/.test(a['@type']) ? [a.name] : (a?.name ?? a))).filter((n) => typeof (n?.[0]) === 'string')
  const named = people[0] ? people : meta('citation_author', 'author', 'article:author').filter((n) => !/^https?:/.test(n)).flatMap((n) => n.split(/\s*;\s*|\s+and\s+/))
  // Only the day, as written, so that time zones can't move it.
  const date = [data.datePublished, ...meta('citation_publication_date', 'article:published_time', 'date'), document.querySelector('article time[datetime]')?.dateTime].find((d) => /^\d{4}[-/](0[1-9]|1[0-2])[-/]\d\d/.test(d))
  return {
    title: (data.headline ?? meta('citation_title', 'og:title')[0] ?? document.title) || location.hostname,
    site: meta('og:site_name')[0] ?? location.hostname.replace(/^www\./, ''),
    url: document.querySelector('link[rel=canonical]')?.href || location.href.split('#')[0],
    // "Jane Q. Doe" and "Doe, Jane Q." as [family, given]. One word is an organization.
    authors: [...new Set(named)].map((n) => (Array.isArray(n) ? n : n.includes(',') ? n.split(/,\s*/) : n.match(/^(.+)\s(\S+)$/)?.slice(1).reverse() ?? [n])),
    date: date?.split(/[-/T ]/).slice(0, 3).map(Number),
  }
}

function rows() {
  const { title, site, url, authors, date } = facts()
  const [y, m, d] = date ?? []
  const now = new Date()
  const short = (month) => MONTHS[month - 1].replace(/^(Sept|...)..+/, '$1.')
  const dot = (text) => (/[.?!]$/.test(text) ? text : text + '.')
  const list = (names, and) => (names[1] ? names.slice(0, -1).join(', ') + and + names.at(-1) : names[0])
  const apa = list(authors.map(([f, g]) => (g ? `${f}, ${g.split(/[\s.]+/).filter(Boolean).map((w) => w[0] + '.').join(' ')}` : f)), ', & ')
  // Only the first name is turned around.
  const full = authors.map(([f, g], i) => (g ? (i ? `${g} ${f}` : `${f}, ${g}`) : f))
  const quote = `“${/[?!]$/.test(title) ? title : title + '.'}”`
  const day = `(${date ? `${y}, ${MONTHS[m - 1]} ${d}` : 'n.d.'}).`
  const from = authors[0]?.join(' ') === site ? '' : dot(site) + ' '
  const tex = (text) => text.replace(/[&%$#_]/g, '\\$&')
  const styles = {
    'APA 7': apa ? `${dot(apa)} ${day} ${dot(title)} ${from}${url}` : `${dot(title)} ${day} ${from}${url}`,
    'MLA 9': `${full[0] ? dot(full[2] ? full[0] + ', et al' : list(full, ', and ')) + ' ' : ''}${quote} ${site}, ${date ? `${d} ${short(m)} ${y}, ` : ''}${url.replace(/^https?:\/\//, '')}. Accessed ${now.getDate()} ${short(now.getMonth() + 1)} ${now.getFullYear()}.`,
    Chicago: `${full[0] ? dot(list(full, ', and ')) + ' ' : ''}${quote} ${dot(site)} ${date ? `${MONTHS[m - 1]} ${d}, ${y}` : `Accessed ${MONTHS[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`}. ${url}.`,
    BibTeX: `@misc{${(authors[0]?.[0] ?? site).toLowerCase().replace(/[^a-z\d]/g, '')}${y ?? ''},\n${Object.entries({ author: tex(authors.map((a) => (a[1] ? a.join(', ') : `{${a[0]}}`)).join(' and ')), title: `{${tex(title)}}`, year: y, howpublished: tex(site), url, note: `Accessed ${now.toLocaleDateString('sv')}` }).filter(([, v]) => v).map(([k, v]) => `  ${k} = {${v}}`).join(',\n')}\n}`,
  }
  return Object.entries(styles).map(([hint, text]) => ({ id: hint, title: text.slice(0, 250), hint, icon: 'quote', copy: text }))
}

export default {
  id: 'page-citation',
  title: 'Cite This Page',
  about: 'Copy a citation of the page in APA, MLA, Chicago or BibTeX style.',
  icon: 'quote',
  tags: ['Page'],
  items: [
    {
      title: 'Cite This Page',
      keywords: ['citation', 'reference', 'apa', 'mla', 'chicago', 'bibtex', 'bibliography', 'source'],
      run: () => ({ title: 'Citation. Check it before you use it', list: rows() }),
    },
  ],
}

export const demo = 'cite this page'

const html = `<html><head><title>How bees sleep | Nature Log</title><meta property="og:title" content="How bees sleep"><meta property="og:site_name" content="Nature Log">
<meta name="author" content="Jane Q. Doe and Sam Lee"><meta property="article:published_time" content="2024-09-05T23:30:00-08:00"><link rel="canonical" href="https://nature.example/bees"></head><body></body></html>`
export const tests = [
  {
    html,
    item: 0,
    rows: 4,
    first: 'Doe, J. Q., & Lee, S. (2024, September 5). How bees sleep. Nature Log. https://nature.example/bees',
    shows: [
      'Doe, Jane Q., and Sam Lee. “How bees sleep.” Nature Log, 5 Sept. 2024, nature.example/bees. Accessed 15 Jan. 2026.',
      'Doe, Jane Q., and Sam Lee. “How bees sleep.” Nature Log. September 5, 2024. https://nature.example/bees.',
      '@misc{doe2024,\n  author = {Doe, Jane Q. and Lee, Sam},\n  title = {{How bees sleep}},\n  year = {2024}',
    ],
    then: { pick: 'Doe, J.', copies: /^Doe, J\. Q\., & Lee/ },
  },
  {
    before: ({ document }) => void (document.title = 'What now?'),
    item: 0,
    first: 'What now? (n.d.). site.example. https://site.example/page',
    shows: ['“What now?” site.example, site.example/page. Accessed 15 Jan. 2026.', '“What now?” site.example. Accessed January 15, 2026. https://site.example/page.', '@misc{siteexample,'],
  },
  {
    html: '<script type="application/ld+json">{"@graph":[{"@type":"Article","headline":"Moss & more","author":[{"name":"Ana Ruiz"},{"name":"Bo Li"},{"@type":"Organization","name":"Space Agency"}],"datePublished":"2023-05-01"}]}</script>',
    item: 0,
    first: 'Ruiz, A., Li, B., & Space Agency. (2023, May 1). Moss & more. site.example. https://site.example/page',
    shows: ['Ruiz, Ana, et al. “Moss & more.” site.example, 1 May 2023,', 'Ruiz, Ana, Bo Li, and Space Agency. “Moss & more.”', 'author = {Ruiz, Ana and Li, Bo and {Space Agency}},\n  title = {{Moss \\& more}}'],
  },
]
