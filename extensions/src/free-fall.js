const G = 9.80665
const n = (v) => v.toLocaleString(undefined, { maximumSignificantDigits: 4 })

function rows(query) {
  const [, number, unit = 'm'] = query.trim().match(/^(\d*\.?\d+)\s*(m|ft|km|s|sec|m\/s|km\/h|mph)?$/i) ?? []
  if (!(number > 0)) return []
  const u = unit.toLowerCase()
  const speed = { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.44704 }[u]
  const t = speed ? (number * speed) / G : u[0] === 's' ? +number : Math.sqrt((2 * number * ({ ft: 0.3048, km: 1e3 }[u] ?? 1)) / G)
  const v = G * t
  const h = (v * t) / 2
  const row = (hint, title, subtitle) => ({ id: hint, title, subtitle, hint, icon: 'arrow-down', copy: title })
  const all = [
    row('Time to fall', `${n(t)} s`),
    row('Speed at the end', `${n(v)} m/s`, `${n(v * 3.6)} km/h or ${n(v / 0.44704)} mph${v > 30 ? '. Air makes a real fall slower' : ''}`),
    row('Height', `${n(h)} m`, `${n(h / 0.3048)} ft`),
  ]
  // What was typed is known already, so it goes last.
  const [typed] = all.splice(speed ? 1 : u[0] === 's' ? 0 : 2, 1)
  return [...all, typed]
}

export default {
  id: 'free-fall',
  title: 'Free Fall',
  about: 'Time, speed and height of a falling object on Earth, ignoring air.',
  icon: 'arrow-down',
  tags: ['Science'],
  items: [
    {
      title: 'Free Fall',
      keywords: ['gravity', 'drop', 'impact speed', 'height', 'physics', 'acceleration'],
      run: () => ({ title: 'Free Fall', placeholder: '20 m, 3 s or 50 km/h', empty: 'Type a height (20 m, 60 ft), a time (3 s) or a speed (50 km/h)', wait: 0, list: rows }),
    },
  ],
}

export const demo = 'free fall'
export const tests = [
  { item: 0, type: '20 m', rows: 3, first: '2.02 s', shows: ['19.81 m/s', '71.3 km/h or 44.3 mph', '65.62 ft'], hides: 'Air makes', preview: true, then: { pick: 1, copies: '19.81 m/s' } },
  { item: 0, type: '3 s', first: '29.42 m/s', shows: ['29.42 m/s', '44.13 m'] },
  { item: 0, type: '100ft', first: '2.493 s', shows: '30.48 m' },
  { item: 0, type: '50 km/h', first: '1.416 s', shows: '9.835 m' },
  { item: 0, type: '100', shows: ['44.29 m/s', 'Air makes a real fall slower'] },
  { item: 0, type: 'tall', rows: 0, shows: 'Type a height' },
]
