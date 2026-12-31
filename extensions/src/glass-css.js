// Blur in px, opacity of the glass, opacity of its edge.
const GLASS = { Clear: [4, 0.1, 0.3], Light: [8, 0.2, 0.3], Frosted: [16, 0.35, 0.4], Milky: [24, 0.6, 0.5], Solid: [32, 0.8, 0.5] }
const TINTS = { White: '255 255 255', Dark: '17 24 39' }

const grid = () =>
  Object.entries(TINTS).flatMap(([tint, rgb]) =>
    Object.entries(GLASS).map(([name, [blur, fill, edge]]) => {
      const filter = `backdrop-filter: blur(${blur}px) saturate(160%);`
      const css = `background: rgb(${rgb} / ${fill});\n-webkit-${filter}\n${filter}\nborder: 1px solid rgb(255 255 255 / ${rgb > '2' ? edge : 0.15});\nborder-radius: 16px;`
      return {
        title: `${name}, ${tint.toLowerCase()}`,
        copy: css,
        image: `data:image/svg+xml,${encodeURIComponent(
          `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="130"><foreignObject width="180" height="130"><div xmlns="http://www.w3.org/1999/xhtml" style="height:130px;overflow:hidden;background:linear-gradient(120deg,#22d3ee,#6366f1 50%,#ec4899);position:relative"><div style="position:absolute;left:20px;top:55px;width:60px;height:60px;border-radius:50%;background:#facc15"></div><b style="position:absolute;inset:25px 35px;display:grid;place-items:center;font:600 20px sans-serif;color:${rgb > '2' ? '#111' : '#fff'};${css}">Glass</b></div></foreignObject></svg>`,
        )}`,
      }
    }),
  )

export default {
  id: 'glass-css',
  title: 'CSS Glass Effect',
  about: 'Copy a frosted glass style, from nearly clear to nearly solid.',
  icon: 'layers',
  tags: ['Design'],
  items: [
    {
      title: 'Find CSS Glass Effect',
      keywords: ['glassmorphism', 'backdrop-filter', 'blur', 'frosted', 'translucent', 'transparent'],
      run: () => ({ title: 'CSS Glass Effect', placeholder: 'frosted, dark…', empty: 'No glass style by that name', columns: 5, grid: grid() }),
    },
  ],
}

export const demo = 'css glass effect'
export const tests = [
  {
    item: 0,
    rows: 10,
    preview: true,
    then: {
      pick: 'Light, white',
      copies: 'background: rgb(255 255 255 / 0.2);\n-webkit-backdrop-filter: blur(8px) saturate(160%);\nbackdrop-filter: blur(8px) saturate(160%);\nborder: 1px solid rgb(255 255 255 / 0.3);\nborder-radius: 16px;',
    },
  },
  { item: 0, type: 'dark', pick: 0, copies: /^background: rgb\(17 24 39 \/ 0\.1\);[^]*border: 1px solid rgb\(255 255 255 \/ 0\.15\)/ },
  { item: 0, type: 'dark', rows: 5 },
  { item: 0, type: 'wood', rows: 0, shows: 'No glass style' },
]
