const { PI, hypot, tan } = Math
/** Names, the lengths to type, the area and the distance around it. */
const SHAPES = [
  ['Circle', 'radius', (r) => PI * r * r, (r) => 2 * PI * r],
  ['Square', 'side', (a) => a * a, (a) => 4 * a],
  ['Rectangle', 'width height', (w, h) => w * h, (w, h) => 2 * (w + h)],
  ['Triangle', 'base height', (b, h) => (b * h) / 2],
  // Heron’s formula. Three lengths that can’t meet give NaN.
  ['Triangle', 'side side side', (a, b, c) => Math.sqrt((a + b + c) * (b + c - a) * (a + c - b) * (a + b - c)) / 4, (a, b, c) => a + b + c],
  ['Trapezoid', 'top bottom height', (a, b, h) => ((a + b) / 2) * h],
  ['Parallelogram', 'base height', (b, h) => b * h],
  ['Rhombus', 'diagonal diagonal', (d, e) => (d * e) / 2, (d, e) => 2 * hypot(d, e)],
  // The distance around an ellipse has no exact formula. Ramanujan’s is right to many digits.
  ['Ellipse', 'half-width half-height', (a, b) => PI * a * b, (a, b, h = 3 * ((a - b) / (a + b)) ** 2) => PI * (a + b) * (1 + h / (10 + Math.sqrt(4 - h)))],
  ['Sector', 'radius degrees', (r, d) => (d <= 360 ? PI * r * r * d : 0) / 360, (r, d) => 2 * r + (PI * r * d) / 180],
  ['Ring', 'outer-radius inner-radius', (r, s) => PI * (r * r - s * s), (r, s) => 2 * PI * (r + s)],
  ['Polygon', 'sides side-length', (n, s) => (n > 2 && n % 1 === 0 ? (n * s * s) / (4 * tan(PI / n)) : 0), (n, s) => n * s],
]

function rows(query, ctx) {
  const word = query.match(/[a-z]{3,}/i)?.[0].toLowerCase() ?? ''
  const numbers = (query.match(/\d+\.?\d*|\.\d+/g) ?? []).map(Number)
  return SHAPES.filter(([name, fields]) => name.toLowerCase().startsWith(word) && (!numbers[0] || fields.split(' ').length === numbers.length)).flatMap(([name, fields, area, around]) => {
    const values = [area, around].map((f) => numbers[0] && f?.(...numbers))
    if (!numbers[0]) return { id: name + fields, title: name, subtitle: `Type ${name.toLowerCase()} ${fields}`, run: () => (ctx.setQuery(name.toLowerCase() + ' '), false) }
    return values.flatMap((v, i) => (values[0] > 0 && v ? { id: name + i, title: String(+v.toPrecision(10)), subtitle: `${name}, ${fields.replaceAll(' ', ' × ')}`, hint: i ? 'Perimeter' : 'Area', copy: String(+v.toPrecision(10)) } : []))
  })
}

// What was asked for comes first.
const search = (query, ctx) => {
  const all = rows(query.replace(/^\w+( of)?( an?)? (?=[a-z])/i, ''), ctx)
  return /^a/i.test(query) ? all : all.reverse()
}

export default {
  id: 'area-calculator',
  title: 'Area Calculator',
  about: 'Area and perimeter of circles, triangles, rectangles and other shapes.',
  icon: 'ruler',
  tags: ['Math'],
  items: [
    {
      title: 'Area Calculator',
      keywords: ['perimeter', 'circumference', 'circle', 'triangle', 'rectangle', 'geometry', 'square'],
      run: () => ({ title: 'Area', placeholder: 'circle 5 or rectangle 3 4', empty: 'Type a shape and its lengths, such as circle 5 or triangle 3 4 5', wait: 0, list: rows }),
    },
  ],
  sources: [{ match: /^(area|perimeter|circumference)( of)?( an?)? [a-z]{4,13} \d[\d. x×,]*$/i, top: true, search }],
}

export const demo = 'area circle 5'
export const tests = [
  { query: 'area circle 5', rows: 2, first: '78.53981634', shows: ['31.41592654', 'Perimeter'], then: { pick: 0, copies: '78.53981634' } },
  { query: 'area of a rectangle 3 x 4', first: '12', shows: '14', preview: true },
  { query: 'circumference of a circle 5', first: '31.41592654', shows: '78.53981634' },
  { item: 0, type: 'polygon 2 5', rows: 0 },
  { item: 0, type: 'sector 5 400', rows: 0 },
  { item: 0, rows: 12, shows: ['Type rectangle width height'], then: { pick: 'Ring', shows: 'Type ring', rows: 1 } },
  { item: 0, type: 'triangle 3 4 5', rows: 2, first: '6', shows: '12' },
  { item: 0, type: 'triangle 6 4', rows: 1, first: '12' },
  { item: 0, type: 'trapezoid 3 5 2', first: '8' },
  { item: 0, type: 'rhombus 6 8', shows: ['24', '20'] },
  { item: 0, type: 'ellipse 2 1', shows: ['6.283185307', '9.688448'] },
  { item: 0, type: 'ellipse 3 3', shows: ['28.27433388', '18.84955592'] },
  { item: 0, type: 'sector 6 60', shows: ['18.84955592', '18.28318531'] },
  { item: 0, type: 'ring 5 3', shows: ['50.26548246'] },
  { item: 0, type: 'polygon 6 2', shows: ['10.39230485', '12'] },
  { item: 0, type: 'triangle 1 2 9', rows: 0 },
  { item: 0, type: 'blob 3', rows: 0, shows: 'Type a shape' },
  { query: 'area code 212', rows: 0 },
]
