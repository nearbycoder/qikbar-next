const { PI, hypot } = Math
/** One unit of length in centimeters. */
const UNITS = { cm: 1, m: 100, mm: 0.1, in: 2.54, ft: 30.48 }
const SOLIDS = [
  ['Box', 'Width|Depth|Height', (a, b, c) => a * b * c, (a, b, c) => 2 * (a * b + b * c + a * c)],
  ['Cylinder', 'Radius|Height', (r, h) => PI * r * r * h, (r, h) => 2 * PI * r * (r + h)],
  ['Sphere', 'Radius', (r) => (4 / 3) * PI * r ** 3, (r) => 4 * PI * r * r],
  ['Cone', 'Radius|Height', (r, h) => (PI * r * r * h) / 3, (r, h) => PI * r * (r + hypot(r, h))],
  ['Pyramid with a square base', 'Side of the base|Height', (a, h) => (a * a * h) / 3, (a, h) => a * a + 2 * a * hypot(h, a / 2)],
  ['Hemisphere', 'Radius', (r) => (2 / 3) * PI * r ** 3, (r) => 3 * PI * r * r],
  ['Pipe, material only', 'Outer radius|Inner radius|Length', (r, s, h) => PI * (r * r - s * s) * h, (r, s, h) => 2 * PI * (r + s) * (h + r - s)],
  ['Ring (torus)', 'Center to middle of the tube|Radius of the tube', (r, s) => (s > r ? 0 : 2 * PI * PI * r * s * s), (r, s) => 4 * PI * PI * r * s],
]

const solid = ([title, names, volume, surface]) => ({
  title,
  subtitle: names.replaceAll('|', ', '),
  args: [...names.split('|').map((n, i) => ({ name: String(i), placeholder: n, type: 'number' })), { name: 'unit', options: Object.keys(UNITS), optional: true }],
  run({ args: { unit, ...lengths } }) {
    const n = Object.values(lengths).map(Number)
    if (n.some((v) => !(v > 0))) throw new Error('Enter lengths above 0')
    const v = volume(...n)
    if (!(v > 0)) throw new Error('The second radius must be smaller than the first')
    const liters = (v * UNITS[unit] ** 3) / 1000
    const row = (value, hint) => ({ id: hint, title: `${(+value.toPrecision(6)).toLocaleString(undefined, { maximumSignificantDigits: 6 })} ${hint}`, copy: String(+value.toPrecision(10)) })
    return {
      title: `${title}, ${n.join(' × ')} ${unit}`,
      list: [row(v, unit + '³'), row(liters, 'liters'), row(liters / 3.785411784, 'US gallons'), { ...row(surface(...n), unit + '²'), hint: 'Surface' }],
    }
  },
})

export default {
  id: 'volume-calculator',
  title: 'Volume Calculator',
  about: 'Volume in liters and gallons, and surface, of boxes, cylinders, spheres and more.',
  icon: '🧊',
  tags: ['Math'],
  items: [
    {
      title: 'Volume Calculator',
      keywords: ['capacity', 'liters', 'gallons', 'box', 'cylinder', 'sphere', 'cone', 'tank', 'surface', 'cubic'],
      run: () => ({ title: 'Volume', placeholder: 'Find a shape', list: SOLIDS.map(solid) }),
    },
  ],
}

export const demo = 'volume calculator'
export const tests = [
  { item: 0, rows: 8, then: { pick: 'Box', args: { 0: 30, 1: 20, 2: 40 }, rows: 4, first: '24,000 cm³', shows: ['24 liters', '6.34013 US gallons', '5,200 cm²'], preview: true } },
  { item: 0, then: [{ pick: 'Box', args: { 0: 30, 1: 20, 2: 40 } }, { pick: 0, copies: '24000' }] },
  { item: 0, then: { pick: 'Cylinder', args: { 0: 0.5, 1: 2, unit: 'm' }, first: '1.5708 m³', shows: ['1,570.8 liters', '7.85398 m²'] } },
  { item: 0, then: { pick: 'Sphere', args: { 0: 1 }, first: '4.18879 cm³', shows: '12.5664 cm²' } },
  { item: 0, then: { pick: 'Cone', args: { 0: 3, 1: 4 }, first: '37.6991 cm³', shows: '75.3982 cm²' } },
  { item: 0, then: { pick: 'Pyramid', args: { 0: 6, 1: 4 }, first: '48 cm³', shows: '96 cm²' } },
  { item: 0, then: { pick: 'Hemisphere', args: { 0: 1 }, first: '2.0944 cm³', shows: '9.42478 cm²' } },
  { item: 0, then: { pick: 'Pipe', args: { 0: 2, 1: 1, 2: 10 }, first: '94.2478 cm³', shows: '207.345 cm²' } },
  { item: 0, then: { pick: 'Ring', args: { 0: 3, 1: 1, unit: 'in' }, first: '59.2176 in³', shows: '118.435 in²' } },
  { item: 0, then: { pick: 'Pipe', args: { 0: 1, 1: 2, 2: 10 }, fails: 'second radius must be smaller' } },
  { item: 0, then: { pick: 'Ring', args: { 0: 1, 1: 3 }, fails: 'second radius must be smaller' } },
  { item: 0, then: { pick: 'Sphere', args: { 0: 0 }, fails: 'above 0' } },
]
