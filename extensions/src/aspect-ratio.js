const COMMON = [[16, 9, 'video, most screens'], [4, 3, 'photos, old TVs'], [3, 2, 'cameras'], [1, 1, 'square'], [4, 5, 'Instagram posts'], [9, 16, 'stories, Shorts, TikTok'], [16, 10, 'laptops'], [21, 9, 'ultrawide'], [2.39, 1, 'cinema, most ultrawide screens'], [1.91, 1, 'link previews'], [1.414, 1, 'paper, A4 on its side']]
const FORMAT = /^(\d+(?:\.\d+)?)\s*[x×:/*]\s*(\d+(?:\.\d+)?)(?:\s+(\d+(?:\.\d+)?)(?:\s*px)?)?$/i
const gcd = (a, b) => (b ? gcd(b, a % b) : a)
const round = (n) => +n.toFixed(2)

/** The two numbers in lowest terms, whole where that is possible: 2.39:1 stays as it is. */
function reduce(w, h) {
  const d = w % 1 || h % 1 ? 1 : gcd(w, h)
  return [w / d, h / d]
}

function rows(w, h, size) {
  const [a, b] = reduce(w, h)
  const near = COMMON.find(([x, y]) => x / y !== w / h && Math.abs(x / y / (w / h) - 1) < 0.015)
  const known = COMMON.find(([x, y]) => x / y === w / h)
  const row = (hint, title, subtitle) => ({ id: hint, title, hint, subtitle, copy: title, icon: 'ruler' })
  // Without a size, a typed resolution is shown at half and at double, a plain ratio at 1920.
  const width = size ?? (a === w ? 1920 : 0)
  return [
    row('Ratio', `${a}:${b}`, known ? known[2] : near && `Close to ${near[0]}:${near[1]}, ${near[2]}`),
    ...(width
      ? [row(`${width} wide`, `${width} × ${round((width * h) / w)}`), row(`${width} high`, `${round((width * w) / h)} × ${width}`)]
      : [row('Half', `${round(w / 2)} × ${round(h / 2)}`), row('Double', `${w * 2} × ${h * 2}`)]),
    row('CSS', `aspect-ratio: ${a} / ${b};`),
    row('Decimal', (w / h).toFixed(3)),
  ]
}

export default {
  id: 'aspect-ratio',
  title: 'Aspect Ratio',
  about: 'Find the ratio of a size, or the missing side for a ratio.',
  icon: 'ruler',
  tags: ['Design'],
  items: [
    {
      title: 'Aspect Ratio Calculator',
      keywords: ['16:9', '4:3', 'resize', 'proportion', 'width', 'height', 'crop'],
      run: () => ({
        title: 'Aspect Ratio',
        placeholder: '1920x1080, or 16:9 and a side: 16:9 1280',
        empty: 'No such ratio',
        wait: 0,
        list(query) {
          const q = query.trim().toLowerCase()
          const [, w, h, size] = (q.match(FORMAT) ?? []).map(Number)
          if (w && h) return rows(w, h, size || undefined)
          if (/^\d/.test(q)) throw new Error('Type a size such as 1920x1080, or a ratio and a side such as 16:9 1280')
          return COMMON.filter((c) => c[2].toLowerCase().includes(q)).map(([a, b, subtitle]) => ({ title: `${a}:${b}`, subtitle, hint: `1920 × ${Math.round((1920 * b) / a)}`, copy: `${a}:${b}` }))
        },
      }),
    },
  ],
  sources: [
    {
      title: 'Aspect Ratio',
      match: /^(\d{3,5}[x×]\d{3,5}( \d{2,5})?|\d{1,2}:\d{1,2} \d{3,5})$/i,
      top: true,
      search(query) {
        const [, w, h, size] = query.match(FORMAT).map(Number)
        return w && h ? rows(w, h, size || undefined) : []
      },
    },
  ],
}

export const demo = '1920x1080'
export const tests = [
  { query: '1920x1080', preview: true, rows: 5, first: '16:9', shows: ['960 × 540', '3840 × 2160', 'aspect-ratio: 16 / 9;', '1.778'], then: { pick: 'aspect', copies: 'aspect-ratio: 16 / 9;' } },
  { query: '16:9 1280', shows: ['1280 × 720', '2275.56 × 1280'], then: { pick: '1280 × 720', copies: '1280 × 720' } },
  { query: '1366x768', first: '683:384', shows: 'Close to 16:9' },
  { query: '3440x1440', first: '43:18', shows: 'Close to 2.39:1, cinema, most ultrawide' },
  { query: '4000x3000 800', shows: '800 × 600' },
  { query: '0000x1080', rows: 0 },
  { query: '16:30', rows: 0 },
  { query: '5 x 3', rows: 0 },
  { item: 0, rows: 11, shows: '1920 × 1080' },
  { item: 0, type: '2.39:1', first: '2.39:1', shows: ['cinema', '1920 × 803.35'] },
  { item: 0, type: 'tiktok', rows: 1, first: '9:16' },
  { item: 0, type: '16:', fails: 'Type a size such as' },
]
