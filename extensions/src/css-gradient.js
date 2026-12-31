/** Colors in a text: anything between spaces or commas that are not inside brackets. */
const split = (text) => text.match(/[\w-]+\([^)]*\)?|[#\w-]+/g) ?? []

const image = (css) =>
  'data:image/svg+xml,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="120"><foreignObject width="200" height="120"><div xmlns="http://www.w3.org/1999/xhtml" style="height:120px;background:${css}"></div></foreignObject></svg>`)

function grid(query) {
  // Not the hue in hsl(200deg …).
  const angle = query.match(/(-?[\d.]+)\s*(?:deg|°)(?![^(]*\))/i)
  const typed = split(angle ? query.replace(angle[0], '') : query)
  // Half-typed colors would make the whole gradient invalid.
  const colors = typed.map((c) => (/^([\da-f]{3}){1,2}$/i.test(c) && !CSS.supports('color', c) ? '#' + c : c)).filter((c) => CSS.supports('color', c))
  if (!colors[1]) return []
  const list = colors.join(', ')
  const deg = angle ? angle[1] + 'deg' : '135deg'
  return Object.entries({
    [angle ? deg : 'Diagonal']: `linear-gradient(${deg}, ${list})`,
    'To the right': `linear-gradient(to right, ${list})`,
    'To the bottom': `linear-gradient(${list})`,
    'Smooth, in OKLab': `linear-gradient(${deg} in oklab, ${list})`,
    Vivid: `linear-gradient(${deg} in oklch, ${list})`,
    Radial: `radial-gradient(circle, ${list})`,
    'From the corner': `radial-gradient(circle at top left, ${list})`,
    Conic: `conic-gradient(${angle ? `from ${deg}, ` : ''}${list}, ${colors[0]})`,
    'Hard stripes': `linear-gradient(${deg}, ${colors.map((c, i) => `${c} ${+((100 * i) / colors.length).toFixed(2)}% ${+((100 * (i + 1)) / colors.length).toFixed(2)}%`).join(', ')})`,
  }).map(([title, css]) => ({
    title,
    image: image(css),
    copy: `background: ${css};`,
    actions: [{ title: 'Copy Value Only', icon: 'copy', run: () => ({ copy: css }) }],
  }))
}

export default {
  id: 'css-gradient',
  title: 'CSS Gradient',
  about: 'Turn two or more colors into linear, radial and conic gradients with a preview.',
  icon: 'image',
  tags: ['Design'],
  items: [
    {
      title: 'Create CSS Gradient',
      keywords: ['linear', 'radial', 'conic', 'background', 'colors', 'colour', 'fade'],
      run: () => ({
        title: 'CSS Gradient',
        placeholder: 'Colors, and an angle if you like: #22d3ee #a855f7 90deg',
        empty: 'Type two or more colors, such as teal #a855f7 90deg',
        query: '#22d3ee #a855f7',
        columns: 3,
        wait: 0,
        grid,
      }),
    },
  ],
}

export const demo = 'create css gradient'

const before = ({ window }) => void Object.defineProperty(window, 'CSS', { value: { supports: (_, c) => /^(#(...){1,2}|teal|gold|(rgb|hsl)\(\S+ .*\))$/.test(c) } })
export const tests = [
  { before, item: 0, rows: 9, first: 'Diagonal', then: { pick: 0, copies: 'background: linear-gradient(135deg, #22d3ee, #a855f7);' } },
  { before, item: 0, type: 'teal, rgb(1 2 3) gold 90deg', first: '90deg', then: [{ select: 'Conic', action: 'Value Only', copies: 'conic-gradient(from 90deg, teal, rgb(1 2 3), gold, teal)' }] },
  { before, item: 0, type: 'hsl(200deg 80% 50%) teal', pick: 'Diagonal', copies: 'background: linear-gradient(135deg, hsl(200deg 80% 50%), teal);' },
  { before, item: 0, type: 'teal gold ff', select: 'Hard', action: 'Value', copies: 'linear-gradient(135deg, teal 0% 50%, gold 50% 100%)' },
  { before, item: 0, type: 'f00 00f', pick: 'To the bottom', copies: 'background: linear-gradient(#f00, #00f);' },
  { before, item: 0, type: 'teal', rows: 0, shows: 'two or more colors' },
]
