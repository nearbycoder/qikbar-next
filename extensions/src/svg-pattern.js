// Width, height, then lines, or shapes to fill if the path ends with z. Every path meets itself at the edges.
const PATTERNS = {
  Dots: [20, 20, 'M8 10a2 2 0 1 0 4 0a2 2 0 1 0-4 0z'],
  Grid: [24, 24, 'M24 .5H.5V24'],
  'Diagonal lines': [10, 10, 'M-2 2 2-2M-2 12 12-2M8 12l4-4'],
  Checkerboard: [20, 20, 'M0 0h10v10H0zM10 10h10v10H10z'],
  Zigzag: [20, 10, 'M-5 11 10 2l15 9'],
  Waves: [40, 12, 'M-20 6q10 8 20 0t20 0t20 0t20 0'],
  Crosses: [24, 24, 'M12 8v8M8 12h8'],
  Triangles: [20, 18, 'M0 18 10 0l10 18z'],
  Honeycomb: [26, 45, 'M13 0l13 7.5v15L13 30 0 22.5V7.5L13 0M13 30v15'],
  Bricks: [40, 20, 'M0 .5h40M0 10.5h40M.5 0v10M20.5 10v10'],
  Diamonds: [20, 20, 'M10 2l8 8-8 8-8-8z'],
  Rings: [24, 24, 'M6 12a6 6 0 1 0 12 0a6 6 0 1 0-12 0'],
}

function grid(query) {
  let color = query.trim() || '#8b5cf6'
  if (/^([\da-f]{3}){1,2}$/i.test(color)) color = '#' + color
  if (!CSS.supports('color', color)) return []
  return Object.entries(PATTERNS).map(([title, [w, h, d]]) => {
    const path = `<path d="${d}" ${d.endsWith('z') ? 'fill' : 'fill="none" stroke'}="${color}"/>`
    const tile = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${path}</svg>`
    const url = (svg) => 'data:image/svg+xml,' + encodeURIComponent(svg)
    return {
      title,
      image: url(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="130"><pattern id="p" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${path}</pattern><path fill="#fff" d="M0 0h200v130H0z"/><path fill="url(#p)" d="M0 0h200v130H0z"/></svg>`),
      copy: `background-image: url("${url(tile)}");`,
      actions: [{ title: 'Copy SVG Tile', icon: 'code', run: () => ({ copy: tile }) }],
    }
  })
}

export default {
  id: 'svg-pattern',
  title: 'SVG Patterns',
  about: 'Copy a seamless background pattern as CSS, in the color you type.',
  icon: 'grid',
  tags: ['Design'],
  items: [
    {
      title: 'Find SVG Pattern',
      keywords: ['background', 'texture', 'dots', 'stripes', 'grid', 'honeycomb', 'tile', 'css', 'seamless'],
      run: () => ({
        title: 'SVG Patterns',
        placeholder: 'Pattern color, such as #8b5cf6 or teal',
        empty: 'Type a CSS color, such as #8b5cf6 or teal',
        columns: 4,
        wait: 0,
        grid,
      }),
    },
  ],
}

export const demo = 'svg pattern'

const before = ({ window }) => void Object.defineProperty(window, 'CSS', { value: { supports: (_, c) => /^(#(...){1,2}|teal)$/.test(c) } })
export const tests = [
  { before, item: 0, preview: true, rows: 12, first: 'Dots', then: { pick: 'Zigzag', copies: 'background-image: url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2220%22%20height%3D%2210%22%3E%3Cpath%20d%3D%22M-5%2011%2010%202l15%209%22%20fill%3D%22none%22%20stroke%3D%22%238b5cf6%22%2F%3E%3C%2Fsvg%3E");' } },
  { before, item: 0, type: 'f00', select: 'Diamonds', action: 'SVG Tile', copies: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><path d="M10 2l8 8-8 8-8-8z" fill="#f00"/></svg>' },
  { before, item: 0, type: 'teal"/>', rows: 0, shows: 'Type a CSS color' },
]
