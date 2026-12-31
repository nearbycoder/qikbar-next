export default {
  id: 'cdnjs-search',
  title: 'cdnjs Libraries',
  about: 'Find a library on cdnjs and copy its script or style tag with a checksum.',
  icon: 'code',
  tags: ['Live'],
  items: [
    {
      title: 'Search cdnjs',
      keywords: ['cdn', 'library', 'script tag', 'stylesheet', 'javascript', 'css'],
      run: () => ({
        title: 'cdnjs',
        placeholder: 'Library name',
        empty: 'Type a library name, such as alpine',
        wait: 250,
        async list(query, { signal }) {
          if (!query.trim()) return []
          const res = await fetch(`https://api.cdnjs.com/libraries?fields=version,description,sri&limit=30&search=${encodeURIComponent(query)}`, { signal })
          if (!res.ok) throw new Error('cdnjs is not answering. Try again in a minute.')
          const bare = (name) => name.toLowerCase().trim().replace(/[.-]?js$/, '')
          const fits = (l) => bare(l.name).includes(bare(query)) + (bare(l.name) === bare(query))
          return (await res.json()).results
            .filter((l) => l.latest)
            // The search forgives typos, and then the right library can be far down. Alpine is alpinejs before alpinejs-resize.
            .sort((a, b) => fits(b) - fits(a))
            .map(({ name, latest, version, description, sri }) => {
              const safe = `${sri ? ` integrity="${sri}"` : ''} crossorigin="anonymous" referrerpolicy="no-referrer"`
              return {
                title: name,
                // React and others publish files that only Node or a bundler can read.
                subtitle: /\/cjs\//.test(latest) ? 'For bundlers: does not run from a script tag' : description,
                icon: 'code',
                hint: version,
                copy: latest.endsWith('.css') ? `<link rel="stylesheet" href="${latest}"${safe}>` : `<script${latest.endsWith('.mjs') ? ' type="module"' : ''} src="${latest}"${safe}></script>`,
                actions: [
                  { title: 'Copy URL', icon: 'link', run: () => ({ copy: latest }) },
                  { title: 'See All Files', icon: 'external', run: (ctx) => ctx.go(`https://cdnjs.com/libraries/${name}`) },
                ],
              }
            })
        },
      }),
    },
  ],
}

export const demo = 'search cdnjs'
export const live = 'https://api.cdnjs.com/libraries?fields=version,description,sri&limit=1&search=alpine'

const CDN = 'https://cdnjs.cloudflare.com/ajax/libs/'
const mock = {
  'https://api.cdnjs.com/libraries?fields=version,description,sri&limit=30&search=alp': {
    results: [
      { name: 'alp-extra', latest: CDN + 'alp-extra/1/a.js', version: '1' },
      { name: 'd3', latest: CDN + 'd3/7/d3.js', version: '7' },
      { name: 'alpinejs', latest: CDN + 'alpinejs/3.17.6/cdn.js', version: '3.17.6', description: 'A rugged framework', sri: 'sha512-abc==' },
      { name: 'alpaca', latest: CDN + 'alpaca/1.0/a.css', version: '1.0', description: null, sri: null },
    ],
  },
  'https://api.cdnjs.com/libraries?fields=version,description,sri&limit=30&search=react': { results: [{ name: 'react', latest: CDN + 'react/19/cjs/react.production.min.js', version: '19' }, { name: 'reactive', latest: CDN + 'reactive/1/r.mjs', version: '1' }] },
  'https://api.cdnjs.com/': { results: [] },
}
const charts = {
  'https://api.cdnjs.com/': {
    results: [
      ['echarts', '6.1.0', 'A powerful, interactive charting and data visualization library for browser'],
      ['Chart.js', '4.6.4', 'Simple HTML5 charts using the canvas element.'],
      ['recharts', '3.11.3', 'React charts'],
      ['lightweight-charts', '5.4.0', 'Performant financial charts built with HTML5 canvas'],
      ['apexcharts', '8.11.0', 'A JavaScript Chart Library'],
      ['chartist', '0.11.4', 'Simple, responsive charts'],
    ].map(([name, version, description]) => ({ name, version, description, latest: `${CDN}${name}/${version}/${name.toLowerCase().replace('.js', '')}.min.js` })),
  },
}
export const tests = [
  {
    mock, item: 0, rows: 0, shows: 'such as alpine',
    then: [{ type: 'alpine', rows: 4, first: 'alpinejs', shows: '3.17.6' }, { pick: 0, copies: `<script src="${CDN}alpinejs/3.17.6/cdn.js" integrity="sha512-abc==" crossorigin="anonymous" referrerpolicy="no-referrer"></script>` }],
  },
  { mock, item: 0, type: 'alp', pick: 2, copies: `<link rel="stylesheet" href="${CDN}alpaca/1.0/a.css" crossorigin="anonymous" referrerpolicy="no-referrer">` },
  { mock, item: 0, type: 'alp', select: 'alpinejs', action: 'Copy URL', copies: CDN + 'alpinejs/3.17.6/cdn.js' },
  { mock, item: 0, type: 'react', rows: 2, shows: 'does not run from a script tag', then: { pick: 1, copies: /^<script type="module" src="[^"]+r\.mjs" cross/ } },
  { mock, item: 0, type: 'zzz', rows: 0 },
  { mock: { 'https:': 500 }, item: 0, type: 'x', fails: 'cdnjs is not answering' },
  { mock: charts, item: 0, type: 'chart', rows: 6, first: 'Chart.js', shows: 'canvas element', preview: true },
]
