const TYPES = /^(Multi)?(Point|LineString|Polygon)$/

function inspect(data) {
  const types = {}
  const names = {}
  const box = [Infinity, Infinity, -Infinity, -Infinity]
  let points = 0
  let features = 0
  let empty = 0
  let open = 0
  let bad = 0
  const walk = (c) => {
    if (typeof c?.[0] === 'number') {
      if (typeof c[1] !== 'number') return void bad++
      points++
      box[0] = Math.min(box[0], c[0])
      box[1] = Math.min(box[1], c[1])
      box[2] = Math.max(box[2], c[0])
      box[3] = Math.max(box[3], c[1])
    } else c?.forEach?.(walk)
  }
  const geometry = (g) => {
    if (!g) return void empty++
    types[g.type] = (types[g.type] ?? 0) + 1
    if (g.type === 'GeometryCollection') return g.geometries.forEach(geometry)
    if (!TYPES.test(g.type)) throw new Error(g.type ? `“${g.type}” is not a GeoJSON type` : 'A geometry has no type')
    walk(g.coordinates)
    const rings = { Polygon: g.coordinates, MultiPolygon: g.coordinates?.flat() }[g.type] ?? []
    open += rings.filter((r) => r.length < 4 || `${r[0]}` !== `${r.at(-1)}`).length
  }
  const visit = (x) => {
    if (x?.type === 'FeatureCollection') return x.features.forEach(visit)
    if (x?.type !== 'Feature') return geometry(x)
    features++
    for (const k in x.properties) names[k] = (names[k] ?? 0) + 1
    geometry(x.geometry)
  }
  visit(data)
  const notes = [
    empty && `${empty} without a geometry`,
    open && `${open} polygon ring${open > 1 ? 's do' : ' does'} not end where it starts, or has fewer than 4 points`,
    bad && `${bad} point${bad > 1 ? 's' : ''} without a latitude`,
    points && (box[0] < -180 || box[2] > 180 || box[1] < -90 || box[3] > 90) && 'Coordinates outside of the world: they may be projected, or latitude may come first',
  ]
  return { types, names, box, points, features, notes: notes.filter(Boolean) }
}

function view(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch (e) {
    throw new Error('This is not JSON: ' + e.message)
  }
  if (!data?.type) throw new Error('GeoJSON needs a “type”, such as FeatureCollection')
  let found
  try {
    found = inspect(data)
  } catch (e) {
    throw e instanceof TypeError ? new Error('A list of features, geometries or coordinates is missing or broken') : e
  }
  const { types, names, box, points, features, notes } = found
  const list = (o, end = '') => Object.entries(o).map(([k, n]) => `- ${k.replace(/[*_`[\\]/g, '\\$&')}: ${n.toLocaleString()}${end}`).join('\n')
  const [w, s, e, n] = box
  const map = { minlon: w, minlat: s, maxlon: e, maxlat: n, box: 'yes' }
  return {
    title: 'GeoJSON',
    detail: [
      ...notes.map((t) => `**Check:** ${t}.`),
      '## Geometries\n' + (list(types) || 'None'),
      features && '## Properties\n' + (list(names, ` of ${features.toLocaleString()}`) || 'None'),
    ].filter(Boolean).join('\n\n'),
    meta: [
      { label: 'Features', value: features.toLocaleString() },
      { label: 'Vertices', value: points.toLocaleString() },
      ...(points ? [{ label: 'West, south, east, north', value: box.join(', ') }, { label: 'Bounds', value: 'See on OpenStreetMap', href: 'https://www.openstreetmap.org/?' + new URLSearchParams(map) }] : []),
    ],
    copy: JSON.stringify(points ? box : []),
  }
}

export default {
  id: 'geojson-inspect',
  title: 'GeoJSON Inspector',
  about: 'Count the features of a GeoJSON file, see its bounds and spot mistakes.',
  icon: 'map',
  tags: ['Data'],
  items: [
    {
      title: 'Inspect GeoJSON',
      keywords: ['bbox', 'bounding box', 'coordinates', 'features', 'gis', 'geometry', 'validate'],
      run: ({ selection }) => ({
        title: 'Inspect GeoJSON',
        button: 'Inspect',
        form: [{ name: 'json', label: 'GeoJSON', type: 'textarea', value: selection, help: '↵ in the result copies the bounding box.' }],
        submit: ({ json }) => view(json),
      }),
    },
  ],
}

export const demo = 'inspect geojson'

const submit = (json) => ({ item: 0, submit: { json: typeof json === 'string' ? json : JSON.stringify(json) } })
const feature = (type, coordinates, properties) => ({ type: 'Feature', properties, geometry: { type, coordinates } })
export const tests = [
  {
    ...submit({ type: 'FeatureCollection', features: [feature('Point', [10, 50], { name: 'a', pop: 1 }), feature('Polygon', [[[0, 0], [4, 0], [4, 3.5], [0, 0]]], { name: 'b' }), { type: 'Feature', properties: null, geometry: null }] }),
    shows: ['Point: 1', 'Polygon: 1', 'name: 2 of 3', 'pop: 1 of 3', '1 without a geometry', '0, 0, 10, 50', 'Vertices\n5'],
    then: { enter: true, copies: '[0,0,10,50]' },
  },
  { ...submit({ type: 'LineString', coordinates: [[500000, 4649776], [500100, 4649876]] }), shows: ['LineString: 1', 'may be projected'] },
  { ...submit({ type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1]]] }), shows: '1 polygon ring does not end where it starts' },
  { ...submit({ type: 'Polygon', coordinates: [[[0, 0], [1, 0], [0, 0]]] }), shows: 'fewer than 4 points' },
  { ...submit({ type: 'MultiPoint', coordinates: [[1], [2, 3]] }), shows: ['1 point without a latitude', '2, 3, 2, 3'] },
  { ...submit({ type: 'FeatureCollection' }), fails: 'is missing or broken' },
  { ...submit({ type: 'Feature', geometry: {} }), fails: 'A geometry has no type' },
  { ...submit({ type: 'Circle' }), fails: '“Circle” is not a GeoJSON type' },
  { ...submit('{"a":1}'), fails: 'needs a “type”' },
  { ...submit('hi'), fails: 'This is not JSON' },
  {
    ...submit({
      type: 'FeatureCollection',
      features: [
        feature('Point', [2.3522, 48.8566], { name: 'Paris', population: 2102650 }),
        feature('Point', [4.8357, 45.764], { name: 'Lyon', population: 522250 }),
        feature('Point', [5.3698, 43.2965], { name: 'Marseille', population: 873076 }),
        feature('LineString', [[2.3522, 48.8566], [4.8357, 45.764], [5.3698, 43.2965]], { name: 'Railway' }),
      ],
    }),
    shows: ['Point: 3', 'LineString: 1', 'population: 3 of 4'],
    then: { enter: true, copies: '[2.3522,43.2965,5.3698,48.8566]', preview: true },
  },
]
