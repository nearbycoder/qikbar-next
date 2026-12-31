// Code 128: the widths of three bars and three spaces for each of 106 symbols, then the stop symbol.
const WIDTHS =
  '212222222122222221121223121322131222122213122312132212221213221312231212112232122132122231113222123122123221223211221132221231213212223112312131311222321122321221312212322112322211212123212321232121111323131123131321112313132113132311211313231113231311112133112331132131113123113321133121313121211331231131213113213311213131311123311321331121312113312311332111314111221411431111111224111422121124121421141122141221112214112412122114122411142112142211241211221114413111241112134111111242121142121241114212124112124211411212421112421211212141214121412121111143111341131141114113114311411113411311113141114131311141411131211412211214211232'

/** Symbols for a text. Four or more digits go in pairs, which halves their width. */
function symbols(text) {
  const out = []
  let set
  for (const part of text.match(/(?:\d\d){2,}|[^]/g)) {
    const next = part[3] ? 'C' : 'B'
    if (set !== next) out.push(set ? { B: 100, C: 99 }[next] : { B: 104, C: 105 }[next])
    set = next
    if (part[3]) out.push(...part.match(/../g).map(Number))
    else out.push(part.charCodeAt() - 32)
  }
  // The first symbol counts once, the others by their place.
  out.push(out.reduce((sum, v, i) => sum + v * i) % 103)
  return out
}

function svg(text) {
  const bars = symbols(text).map((v) => WIDTHS.slice(v * 6, v * 6 + 6)).join('') + '2331112'
  let x = 10
  let d = ''
  for (const [i, w] of [...bars].entries()) {
    if (i % 2 < 1) d += `M${x} 5h${w}v50h-${w}z`
    x += +w
  }
  const label = text.replace(/[&<>]/g, (c) => `&#${c.charCodeAt()};`)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${x + 10} 72" width="${2 * x + 20}" height="144"><path fill="#fff" d="M0 0h${x + 10}v72H0z"/><path shape-rendering="crispEdges" d="${d}"/><text x="${x / 2 + 5}" y="67" text-anchor="middle" font-family="monospace" font-size="11" xml:space="preserve">${label}</text></svg>`
}

export default {
  id: 'barcode',
  title: 'Barcode Generator',
  about: 'Turn letters and digits into a Code 128 barcode as SVG.',
  icon: 'menu',
  tags: ['Design'],
  items: [
    {
      title: 'Create Barcode',
      keywords: ['code 128', 'code128', 'label', 'sku', 'serial number', 'inventory', 'generate', 'svg'],
      run: () => ({
        title: 'Barcode',
        placeholder: 'Text or number',
        empty: 'Type a text or number of up to 60 characters',
        columns: 1,
        wait: 0,
        grid(query) {
          const text = query.trim()
          if (!text) return []
          if (/[^ -~]/.test(text)) throw new Error('Code 128 has only English letters, digits and the signs on a US keyboard')
          if (text.length > 60) throw new Error('Too long to scan well. Use up to 60 characters, or a QR code.')
          const code = svg(text)
          const href = 'data:image/svg+xml,' + encodeURIComponent(code)
          return [
            {
              title: 'Download SVG',
              image: href,
              run: () => void Object.assign(document.createElement('a'), { href, download: `barcode-${text.replace(/[^\w-]+/g, '_')}.svg` }).click(),
              actions: [{ title: 'Copy SVG Code', icon: 'code', run: () => ({ copy: code }) }],
            },
          ]
        },
      }),
    },
  ],
}

export const demo = 'create barcode'

/** The bars as widths, from the SVG. */
const read = (code) => {
  const bars = [...code.matchAll(/M(\d+) 5h(\d)/g)].map((m) => [+m[1], +m[2]])
  return bars.map(([x, w], i) => w + String(bars[i + 1] ? bars[i + 1][0] - x - w : '')).join('')
}
export const tests = [
  { item: 0, type: 'SHELF-2048', pick: 0, preview: true, downloads: 'barcode-SHELF-2048.svg' },
  { item: 0, rows: 0, shows: 'Type a text' },
  // Start B, P, J, J, 1, C, check 62 is worked out by hand: 104 + 48 + 42·2 + 42·3 + 17·4 + 35·5 = 605 = 5·103 + 90.
  { item: 0, type: 'PJJ1C', action: 'Copy SVG Code', copies: (t) => read(t) === '211214' + '313121' + '112133' + '112133' + '123221' + '131321' + '214121' + '2331112' && t.includes('>PJJ1C</text>') },
  // Start C, 12, 34, check (105 + 12 + 34·2) % 103 = 82, stop.
  { item: 0, type: '1234', action: 'Copy SVG Code', copies: (t) => read(t) === '211232' + '112232' + '131123' + '121241' + '2331112' },
  { item: 0, type: 'A&B 7', pick: 0, downloads: 'barcode-A_B_7.svg' },
  { item: 0, type: 'Ünit', fails: 'only English letters' },
  { item: 0, type: '1234567890123456789012345678901234567890123456789012345678901', fails: 'up to 60 characters' },
]
