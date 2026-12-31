const escape = (text) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt()};`)

function list(query) {
  const [, w, h, rest] = query.match(/^\s*(\d{1,4})(?:px)?(?:\s*[x×*,]\s*|\s+)(\d{1,4})(?:px)?\b(.*)/i) ?? []
  if (!+w || !+h) return []
  const [back = '#e4e4e7', color = '#52525b'] = rest.match(/#([\da-f]{3}){1,2}\b/gi) ?? []
  const label = rest.replace(/#([\da-f]{3}){1,2}\b/gi, '').trim() || `${w} × ${h}`
  // Letters are about 0.6 of their size wide.
  const size = Math.max(1, Math.round(Math.min(h / 3, w / 5, w / (label.length * 0.7))))
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path fill="${back}" d="M0 0h${w}v${h}H0z"/><text x="50%" y="50%" fill="${color}" font-family="sans-serif" font-size="${size}" text-anchor="middle" dominant-baseline="central">${escape(label)}</text></svg>`
  const url = 'data:image/svg+xml,' + encodeURIComponent(svg)
  return [
    { title: 'Copy Data URL', subtitle: 'For src, or url("…") in CSS', icon: url, copy: url },
    { title: 'Copy HTML Tag', subtitle: `<img width="${w}" height="${h}">`, icon: 'code', copy: `<img src="${url}" width="${w}" height="${h}" alt="${escape(label)}">` },
    { title: 'Copy SVG Code', subtitle: `${svg.length} bytes`, icon: 'copy', copy: svg },
    {
      title: 'Download SVG File',
      icon: 'download',
      run() {
        Object.assign(document.createElement('a'), { href: url, download: `placeholder-${w}x${h}.svg` }).click()
      },
    },
  ]
}

export default {
  id: 'placeholder-image',
  title: 'Placeholder Image',
  about: 'Make a stand-in image of any size that needs no server.',
  icon: 'image',
  tags: ['Design'],
  items: [
    {
      title: 'Create Placeholder Image',
      keywords: ['dummy', 'mockup', 'filler', 'svg', 'data url', 'img', 'blank'],
      run: () => ({
        title: 'Placeholder Image',
        placeholder: '600x400, then text and colors if you like',
        empty: 'Type a size, such as 600x400, or 600x400 Hero #1e293b #fff',
        wait: 0,
        list,
      }),
    },
  ],
}

export const demo = 'placeholder image'
export const tests = [
  { item: 0, rows: 0, shows: 'Type a size' },
  { item: 0, type: '600x400', pick: 'SVG Code', copies: '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><path fill="#e4e4e7" d="M0 0h600v400H0z"/><text x="50%" y="50%" fill="#52525b" font-family="sans-serif" font-size="95" text-anchor="middle" dominant-baseline="central">600 × 400</text></svg>' },
  { item: 0, type: '300 × 200 A & B #000 #fff', pick: 'SVG Code', copies: /fill="#000" .*fill="#fff".*>A &#38; B</ },
  { item: 0, type: '100 50', pick: 'HTML', copies: /^<img src="data:image\/svg\+xml,%3Csvg[^" ]+" width="100" height="50" alt="100 × 50">$/ },
  { item: 0, type: '100x50', pick: 'Data URL', copies: /^data:image\/svg\+xml,%3Csvg/ },
  { item: 0, type: '100x50', pick: 'Download', downloads: 'placeholder-100x50.svg' },
  { item: 0, type: '1200*630', rows: 4 },
  { item: 0, type: '600px x 400px Hero', pick: 'SVG Code', copies: /width="600" height="400".*>Hero</ },
  { item: 0, type: '0x50', rows: 0 },
  { item: 0, type: '1200x630 Summer Sale #1d4ed8 #ffffff', preview: true, rows: 4, shows: 'width="1200" height="630"' },
]
