const round = (n, digits = 4) => String(+n.toFixed(digits))

function list(query) {
  const [a, b, from = 320, to = 1280] = [...query.matchAll(/([\d.]+)\s*(r?em)?/gi)].map(([, n, rem]) => n * (rem ? 16 : 1))
  if (!(a > 0 && b > 0)) return []
  if (!(to > from)) throw new Error('The second screen width must be larger than the first')
  const slope = (b - a) / (to - from)
  const [low, high] = [a, b].sort((x, y) => x - y)
  const base = a - slope * from
  const css = `clamp(${round(low / 16)}rem, ${round(base / 16)}rem ${slope < 0 ? '-' : '+'} ${round(Math.abs(slope) * 100)}vw, ${round(high / 16)}rem)`
  return [
    {
      id: 'css',
      title: css,
      // Beyond 2.5 times, zooming in may no longer double the size (WCAG 1.4.4).
      subtitle: high > 2.5 * low ? 'Text this fluid may not double in size when zoomed in' : `${round(a)}px at ${from}px wide, ${round(b)}px at ${to}px`,
      icon: 'copy',
      copy: css,
      actions: [{ title: 'Copy as font-size', icon: 'code', run: () => ({ copy: `font-size: ${css};` }) }],
    },
    ...[375, 768, 1024, 1440].map((width) => {
      const size = round(Math.min(high, Math.max(low, base + slope * width)), 2) + 'px'
      return { id: String(width), title: size, hint: `at ${width}px wide`, icon: 'monitor', copy: size }
    }),
  ]
}

export default {
  id: 'css-clamp',
  title: 'Fluid Size with clamp()',
  about: 'Make a font size or space that grows with the screen, as one CSS clamp().',
  icon: 'ruler',
  tags: ['Design'],
  items: [
    {
      title: 'Create Fluid CSS clamp()',
      keywords: ['clamp', 'font-size', 'responsive', 'typography', 'vw', 'utopia', 'spacing', 'min', 'max'],
      run: () => ({
        title: 'Fluid Size',
        placeholder: 'Smallest and largest size in px: 16 24',
        empty: 'Type two sizes, such as 16 24. Add two screen widths to change 320 and 1280.',
        wait: 0,
        list,
      }),
    },
  ],
}

export const demo = 'fluid clamp'
export const tests = [
  { item: 0, rows: 0, shows: 'Type two sizes' },
  // 8px over 960px is 0.8333vw; at 0px that line starts at 13.333px.
  {
    item: 0,
    type: '16 24',
    rows: 5,
    first: 'clamp(1rem, 0.8333rem + 0.8333vw, 1.5rem)',
    shows: ['16px at 320px wide, 24px at 1280px', '16.46px', '19.73px', '21.87px'],
    then: { pick: 0, copies: 'clamp(1rem, 0.8333rem + 0.8333vw, 1.5rem)' },
  },
  { item: 0, type: '1rem - 2rem, 400 to 1200', action: 'font-size', copies: 'font-size: clamp(1rem, 0.5rem + 2vw, 2rem);' },
  { item: 0, type: '1em 2em 400 1200', first: 'clamp(1rem, 0.5rem + 2vw, 2rem)' },
  { item: 0, type: '40px 20px 400 1200', first: 'clamp(1.25rem, 3.125rem - 2.5vw, 2.5rem)' },
  { item: 0, type: '16 48', shows: 'may not double' },
  { item: 0, type: '16 24 1000 500', fails: 'must be larger' },
  { item: 0, type: '16', rows: 0 },
]
