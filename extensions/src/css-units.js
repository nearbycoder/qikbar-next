/** How many pixels one of each unit is. */
const units = (root) => ({ px: 1, rem: root, em: root, '%': root / 100, pt: 96 / 72, pc: 16, vw: innerWidth / 100, vh: innerHeight / 100, in: 96, cm: 96 / 2.54, mm: 96 / 25.4, Q: 96 / 101.6 })
const NOTES = { em: 'if the parent has the root size', '%': 'as font size, if the parent has the root size', pt: 'points, for print', pc: 'picas', vw: 'of this window’s width', vh: 'of this window’s height', Q: 'quarter millimeters' }

export default {
  id: 'css-units',
  title: 'CSS Units',
  about: 'Convert px, rem, em, pt, vw and other CSS lengths all at once.',
  icon: 'ruler',
  tags: ['Design'],
  prefs: [{ name: 'root', label: 'Root font size in px', type: 'number', value: 16 }],
  items: [
    {
      title: 'Convert CSS Units',
      keywords: ['px', 'rem', 'em', 'pt', 'vw', 'vh', 'pixels', 'length', 'size'],
      run: ({ prefs }) => ({
        title: 'CSS Units',
        placeholder: '24px, 1.5rem, 12pt, 50vw…',
        empty: 'Type a length, such as 24px or 1.5rem. A plain number is px.',
        wait: 0,
        list(query) {
          const all = units(+prefs.root || 16)
          const [, n, unit] = query.trim().match(/^(-?\d*\.?\d+)\s*(%|[a-z]*)$/i) ?? []
          const from = Object.keys(all).find((u) => u.toLowerCase() === (unit?.toLowerCase() || 'px'))
          if (!n || !from) return []
          return Object.entries(all)
            .filter(([to]) => to !== from)
            .map(([to, px]) => {
              const title = +((n * all[from]) / px).toFixed(4) + to
              return { id: to, title, subtitle: to === 'rem' ? `at a root of ${all.rem}px` : NOTES[to], copy: title }
            })
        },
      }),
    },
  ],
}

export const demo = 'convert css units'
const size = ({ window }) => void Object.defineProperties(window, { innerWidth: { value: 1200 }, innerHeight: { value: 800 } })
export const tests = [
  { item: 0, rows: 0, shows: 'Type a length' },
  { before: size, item: 0, type: '24px', rows: 11, first: '1.5rem', shows: ['1.5em', '150%', '18pt', '1.5pc', '2vw', '3vh', '0.25in', '0.635cm', '6.35mm', '25.4Q'], then: { pick: 0, copies: '1.5rem' } },
  { item: 0, type: '12PT', first: '16px' },
  { item: 0, type: '1in', shows: ['96px', '72pt', '2.54cm', '6pc'] },
  { item: 0, type: '24', first: '1.5rem' },
  { item: 0, type: '-.5rem', first: '-8px' },
  { prefs: { root: 10 }, item: 0, type: '24px', first: '2.4rem', shows: 'at a root of 10px' },
  { item: 0, type: '5 apples', rows: 0 },
]
