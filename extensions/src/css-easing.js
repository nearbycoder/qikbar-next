// The control points of each “in” curve. “Out” is the same curve turned around.
const CURVES = {
  Sine: [0.12, 0, 0.39, 0], Quad: [0.11, 0, 0.5, 0], Cubic: [0.32, 0, 0.67, 0], Quart: [0.5, 0, 0.75, 0], Quint: [0.64, 0, 0.78, 0], Expo: [0.7, 0, 0.84, 0], Circ: [0.55, 0, 1, 0.45], Back: [0.36, 0, 0.66, -0.56],
}
const BOTH = {
  Sine: [0.37, 0, 0.63, 1], Quad: [0.45, 0, 0.55, 1], Cubic: [0.65, 0, 0.35, 1], Quart: [0.76, 0, 0.24, 1], Quint: [0.83, 0, 0.17, 1], Expo: [0.87, 0, 0.13, 1], Circ: [0.85, 0, 0.15, 1], Back: [0.68, -0.6, 0.32, 1.6],
}
const KEYWORDS = { ease: [0.25, 0.1, 0.25, 1], 'ease-in': [0.42, 0, 1, 1], 'ease-out': [0, 0, 0.58, 1], 'ease-in-out': [0.42, 0, 0.58, 1] }

/** Curves a single Bézier can't draw, as points for linear(). */
const SPRINGS = {
  Spring: (t) => 1 - Math.exp(-6 * t) * Math.cos(14 * t),
  Bounce(t) {
    const [from, up] = t < 4 / 11 ? [0, 0] : t < 8 / 11 ? [6 / 11, 0.75] : t < 10 / 11 ? [9 / 11, 0.9375] : [21 / 22, 0.984375]
    return 7.5625 * (t - from) ** 2 + up
  },
}

const picture = (d) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -40 140 180" width="140" height="180" fill="none"><path stroke="#8888" d="M0 0h100v100H0z"/><path stroke="#d61f69" stroke-width="5" stroke-linecap="round" d="M0 100${d}"/></svg>`)}`
const y = (v) => 100 - 100 * v

const bezier = (title, [a, b, c, d], css = `cubic-bezier(${[a, b, c, d].join(', ')})`) => ({ title, copy: css, keywords: [css], image: picture(`C${100 * a} ${y(b)} ${100 * c} ${y(d)} 100 0`) })

const grid = () => [
  ...Object.entries(KEYWORDS).map(([name, points]) => bezier(name, points, name)),
  ...Object.entries(CURVES).flatMap(([name, points]) => [bezier(name + ' in', points), bezier(name + ' out', [2, 3, 0, 1].map((i) => +(1 - points[i]).toFixed(2))), bezier(name + ' in out', BOTH[name])]),
  ...Object.entries(SPRINGS).map(([title, at]) => {
    const points = Array.from({ length: 41 }, (_, i) => (i < 40 ? +at(i / 40).toFixed(3) : 1))
    return { title, copy: `linear(${points.join(', ')})`, keywords: ['elastic'], image: picture(points.map((v, i) => `L${i * 2.5} ${y(v)}`).join('')) }
  }),
]

export default {
  id: 'css-easing',
  title: 'CSS Easing Curves',
  about: 'See 30 easing curves and copy one for a transition or animation.',
  icon: 'chart',
  tags: ['Design'],
  items: [
    {
      title: 'Find CSS Easing',
      keywords: ['cubic-bezier', 'transition', 'animation', 'timing function', 'ease', 'spring', 'bounce', 'motion'],
      run: () => ({ title: 'CSS Easing Curves', placeholder: 'back, expo, spring…', empty: 'No curve by that name', columns: 5, grid: grid() }),
    },
  ],
}

export const demo = 'find css easing'
export const tests = [
  { item: 0, rows: 30, first: 'ease', then: { pick: 'ease-in-out', copies: 'ease-in-out' } },
  { item: 0, pick: 'Expo out', copies: 'cubic-bezier(0.16, 1, 0.3, 1)' },
  { item: 0, pick: 'Back out', copies: 'cubic-bezier(0.34, 1.56, 0.64, 1)', preview: true },
  { item: 0, pick: 'Circ out', copies: 'cubic-bezier(0, 0.55, 0.45, 1)' },
  { item: 0, type: 'cubic in', select: 'Cubic in', enter: true, copies: 'cubic-bezier(0.32, 0, 0.67, 0)' },
  // Bounce touches 1 at 4/11, 8/11 and 10/11, and half way between them it is 0.75 and 0.9375 high.
  { item: 0, pick: 'Bounce', copies: (t) => /^linear\(0, 0\.005, .*, 1\)$/.test(t) && t.split(', ').length === 41 && t.split(', ')[22] === '0.75' },
  { item: 0, pick: 'Spring', copies: (t) => t.startsWith('linear(0,') && t.endsWith(', 1)') && Math.max(...t.match(/[\d.]+/g)) < 1.3 },
  { item: 0, type: 'wobble', rows: 0, shows: 'No curve' },
]
