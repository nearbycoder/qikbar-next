/** "a.shop.example.co.uk" and "example.co.uk" belong to one site. */
const site = (host) => host.match(/[^.]+\.((com?|org|net|gov|ac|edu|or|ne|go)\.(?=..$))?(?!\d+$)[^.]+$/)?.[0] ?? host

function rows() {
  const entries = window.performance.getEntriesByType('resource')
  const own = site(location.hostname)
  const hosts = new Map()
  for (const e of entries) {
    const { hostname, protocol } = new URL(e.name)
    if (/^http/.test(protocol) && site(hostname) !== own) hosts.set(hostname, [...(hosts.get(hostname) ?? []), e])
  }
  const all = [...hosts].sort((a, b) => b[1].length - a[1].length)
  return all.map(([host, list]) => ({
    title: host,
    subtitle: [...new Set(list.map((e) => e.initiatorType))].join(', '),
    hint: `${list.length} request${list.length > 1 ? 's' : ''}`,
    section: `${all.length} other host${all.length > 1 ? 's' : ''} contacted${entries.length === 250 ? ' by the first 250 files' : ''}`,
    icon: 'globe',
    copy: host,
    detail: `**First after ${Math.round(Math.min(...list.map((e) => e.startTime)))} ms**\n\n${list.slice(0, 20).map((e) => `- \`${e.name.slice(0, 160)}\``).join('\n')}`,
  }))
}

export default {
  id: 'page-third-parties',
  title: 'Third Parties on Page',
  about: 'List the other hosts this page contacted, and what it loaded from them.',
  icon: 'globe',
  tags: ['Page'],
  items: [
    {
      title: 'Third Parties on Page',
      keywords: ['trackers', 'privacy', 'hosts', 'domains', 'cdn', 'ads', 'external'],
      run: () => ({
        title: 'Third Parties',
        placeholder: 'Find a host',
        empty: 'This page has contacted no other site',
        split: true,
        list: rows(),
        actions: [{ title: 'Copy All Hosts', icon: 'copy', run: () => ({ copy: rows().map((r) => r.title).join('\n') }) }],
      }),
    },
  ],
}

export const demo = 'third parties'

const before = ({ window }) => {
  const getEntriesByType = () =>
    ['https://static.site.example/a.js', 'https://ads.track.co.uk/p', 'https://fonts.cdn.example/x.woff2', 'https://fonts.cdn.example/y.woff2', 'data:text/css,a'].map((name, i) => ({ name, initiatorType: i > 1 ? 'css' : 'script', startTime: i * 100 }))
  Object.defineProperty(window, 'performance', { value: { getEntriesByType } })
}
export const tests = [
  { before, item: 0, rows: 2, first: 'fonts.cdn.example', shows: ['2 requests', '1 request', '2 other hosts contacted', 'First after 200 ms', 'https://fonts.cdn.example/x.woff2'], then: { pick: 1, copies: 'ads.track.co.uk' } },
  { before, item: 0, action: 'Copy All', copies: 'fonts.cdn.example\nads.track.co.uk' },
  { before, url: 'https://com.cdn.example/', item: 0, rows: 2, hides: 'fonts.cdn' },
  { before, url: 'https://www.track.co.uk/', item: 0, rows: 2, hides: 'ads.track' },
  { before: ({ window }) => void Object.defineProperty(window, 'performance', { value: { getEntriesByType: () => [] } }), item: 0, rows: 0, shows: 'no other site' },
  {
    before: ({ window }) => void Object.defineProperty(window, 'performance', { value: { getEntriesByType: () =>
      ['fonts.gstatic.com/inter-400.woff2', 'fonts.gstatic.com/inter-600.woff2', 'fonts.gstatic.com/inter-700.woff2', 'cdn.jsdelivr.net/npm/chart.js', 'cdn.jsdelivr.net/npm/chart.css', 'www.googletagmanager.com/gtag/js', 'js.stripe.com/v3/'].map((name, i) => ({ name: 'https://' + name, initiatorType: i < 3 ? 'css' : i === 4 ? 'link' : 'script', startTime: 180 + i * 40 })),
    } }),
    item: 0, rows: 4, first: 'fonts.gstatic.com', preview: true,
  },
]
