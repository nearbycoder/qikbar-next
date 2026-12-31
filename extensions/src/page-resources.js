const bytes = (n) => (n < 1000 ? `${n} B` : n < 1e6 ? `${(n / 1000).toFixed(1)} kB` : `${(n / 1e6).toFixed(2)} MB`)

/** The browser only tells the size of files of other sites if they allow it. */
const size = (e) => (e.transferSize ? bytes(e.transferSize) : e.decodedBodySize ? 'from cache' : 'size hidden')

const KINDS = { js: 'script', mjs: 'script', css: 'style', woff: 'font', woff2: 'font', ttf: 'font', otf: 'font', png: 'image', jpg: 'image', jpeg: 'image', gif: 'image', svg: 'image', webp: 'image', avif: 'image', ico: 'image', mp4: 'video', webm: 'video', json: 'data' }
const START = { script: 'script', img: 'image', fetch: 'data', xmlhttprequest: 'data', beacon: 'beacon', iframe: 'frame' }

function rows() {
  const all = window.performance.getEntriesByType('resource').sort((a, b) => b.duration - a.duration)
  const total = all.reduce((sum, e) => sum + e.transferSize, 0)
  return all.map((e, i) => {
    const url = new URL(e.name)
    const kind = KINDS[url.pathname.split('.').at(-1).toLowerCase()] ?? START[e.initiatorType] ?? 'other'
    return {
      id: String(i),
      title: (url.pathname.split('/').findLast(Boolean) ?? url.host).slice(0, 100),
      subtitle: `${kind}, ${size(e)}, ${url.host}`,
      hint: `${Math.round(e.duration)} ms`,
      section: `${all.length === 250 ? 'First 250' : all.length} files, ${bytes(total)} loaded, slowest first`,
      icon: kind === 'image' ? 'image' : kind === 'script' || kind === 'style' ? 'code' : 'file',
      copy: e.name,
      actions: [
        { title: 'Open', icon: 'external', run: ({ go }) => go(e.name) },
        {
          title: 'Copy All as a Table',
          icon: 'table',
          run: () => ({ copy: ['URL\tType\tms\tBytes', ...all.map((x) => [x.name, x.initiatorType, Math.round(x.duration), x.transferSize].join('\t'))].join('\n') }),
        },
      ],
    }
  })
}

export default {
  id: 'page-resources',
  title: 'Page Resources',
  about: 'List the files the page loaded, with their time, size and type.',
  icon: 'download',
  tags: ['Page'],
  items: [
    {
      title: 'Page Resources',
      keywords: ['requests', 'network', 'files', 'scripts', 'images', 'fonts', 'slow', 'weight', 'waterfall'],
      run: () => ({ title: 'Resources', placeholder: 'Find by name, type or host', empty: 'The page has loaded no other files', list: rows() }),
    },
  ],
}

export const demo = 'page resources'

const before = ({ window }) => {
  const getEntriesByType = () => [
    { name: 'https://site.example/app.js?v=2', initiatorType: 'script', duration: 80.4, transferSize: 45200, decodedBodySize: 1 },
    { name: 'https://cdn.example/hero%20big.webp', initiatorType: 'img', duration: 310, transferSize: 0, decodedBodySize: 0 },
    { name: 'https://site.example/api/', initiatorType: 'fetch', duration: 12, transferSize: 0, decodedBodySize: 30 },
    { name: 'https://tag.example/gtag/js?id=1', initiatorType: 'script', duration: 9, transferSize: 800, decodedBodySize: 1 },
  ]
  Object.defineProperty(window, 'performance', { value: { getEntriesByType } })
}
export const tests = [
  { before, item: 0, rows: 4, first: 'hero%20big.webp', shows: ['310 ms', 'image, size hidden, cdn.example', 'script, 45.2 kB, site.example', 'data, from cache', '4 files, 46.0 kB loaded', 'script, 800 B, tag.example'], then: { pick: 'app.js', copies: 'https://site.example/app.js?v=2' } },
  { before, item: 0, type: 'script', rows: 2 },
  { before, item: 0, action: 'Open', opens: 'https://cdn.example/hero%20big.webp' },
  { before, item: 0, action: 'Copy All', copies: /^URL\tType\tms\tBytes\nhttps:\/\/cdn\.example\/hero%20big\.webp\timg\t310\t0\n/ },
  { before: ({ window }) => void Object.defineProperty(window, 'performance', { value: { getEntriesByType: () => [] } }), item: 0, rows: 0, shows: 'no other files' },
  {
    before: ({ window }) => {
      const files = [['https://site.example/img/harbor.jpg', 'img', 412, 284000], ['https://cdn.example/app.js', 'script', 236, 148200], ['https://site.example/fonts/inter.woff2', 'css', 121, 48300], ['https://site.example/api/stories', 'fetch', 94, 6100], ['https://site.example/styles.css', 'link', 58, 18700]]
      Object.defineProperty(window, 'performance', { value: { getEntriesByType: () => files.map(([name, initiatorType, duration, transferSize]) => ({ name, initiatorType, duration, transferSize, decodedBodySize: 1 })) } })
    },
    item: 0, preview: true, rows: 5, first: 'harbor.jpg', shows: ['image, 284.0 kB, site.example', '5 files, 505.3 kB loaded', 'font, 48.3 kB'],
  },
]
