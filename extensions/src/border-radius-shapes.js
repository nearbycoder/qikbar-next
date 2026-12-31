const SHAPES = {
  Pill: ['999px', 1.8],
  Circle: ['50%', 1],
  Soft: ['12px', 1.5],
  Egg: ['50% / 60% 60% 40% 40%', 0.75],
  Leaf: ['0 100% 0 100%', 1],
  Drop: ['50% 0 50% 50%', 1],
  Arch: ['999px 999px 0 0', 0.75],
  Tab: ['12px 12px 0 0', 1.5],
  Quarter: ['100% 0 0 0', 1],
  'Half circle': ['999px 999px 0 0', 2],
  'Chat bubble': ['16px 16px 16px 2px', 1.5],
  Cushion: ['50% / 12%', 1.3],
}
const some = () => 25 + Math.floor(Math.random() * 51)

/** Opposite corners add up to 100%, so the outline has no flat parts. */
function blob() {
  const [a, b, c, d] = [some(), some(), some(), some()]
  return [`${a}% ${100 - a}% ${b}% ${100 - b}% / ${c}% ${d}% ${100 - d}% ${100 - c}%`, 1]
}

function view() {
  const again = { title: 'New Blobs', icon: 'refresh', shortcut: 'mod+r', run: (ctx) => (ctx.render(view()), false) }
  return {
    title: 'Border Radius Shapes',
    placeholder: 'leaf, arch, blob…',
    empty: 'No shape by that name',
    columns: 5,
    grid: [...Object.entries(SHAPES), ...Array.from({ length: 8 }, (_, i) => [`Blob ${i + 1}`, blob()])].map(([title, [radius, ratio]]) => {
      const css = `border-radius: ${radius};${ratio === 1 || title === 'Half circle' ? ` aspect-ratio: ${ratio};` : ''}`
      const [w, h] = ratio > 1 ? [100, 100 / ratio] : [100 * ratio, 100]
      return {
        title,
        image: `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="110" height="110"><foreignObject width="110" height="110"><div xmlns="http://www.w3.org/1999/xhtml" style="margin:${55 - h / 2}px ${55 - w / 2}px;height:${h}px;background:linear-gradient(135deg,#22d3ee,#a855f7);border-radius:${radius}"></div></foreignObject></svg>`)}`,
        copy: css,
        actions: [again],
      }
    }),
  }
}

export default {
  id: 'border-radius-shapes',
  title: 'Border Radius Shapes',
  about: 'Copy the CSS of a leaf, an arch, a drop or a random blob.',
  icon: 'drop',
  tags: ['Design'],
  items: [{ title: 'Find Border Radius Shape', keywords: ['blob', 'rounded', 'corners', 'pill', 'circle', 'organic', 'css'], run: view }],
}

export const demo = 'border radius shape'
export const tests = [
  { item: 0, rows: 20, first: 'Pill', then: { pick: 'Leaf', copies: 'border-radius: 0 100% 0 100%; aspect-ratio: 1;' } },
  { item: 0, pick: 'Half circle', copies: 'border-radius: 999px 999px 0 0; aspect-ratio: 2;' },
  { item: 0, pick: 'Pill', copies: 'border-radius: 999px;' },
  {
    item: 0,
    type: 'blob',
    rows: 8,
    then: {
      pick: 0,
      copies(css) {
        const n = css.match(/\d+(?=%)/g).map(Number)
        return n.length === 8 && [n[0] + n[1], n[2] + n[3], n[4] + n[7], n[5] + n[6]].every((v) => v === 100)
      },
    },
  },
  { item: 0, check: ({ rows, window }) => void (window.name = rows[19].copy), then: { action: 'New Blobs', rows: 20, check: ({ rows, window }) => rows[19].copy !== window.name } },
  { item: 0, type: 'star', rows: 0, shows: 'No shape' },
]
