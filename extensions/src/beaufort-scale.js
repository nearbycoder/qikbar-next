// Name, lowest speed in knots, km/h, mph and m/s, and what it does.
const FORCES = `Calm|0|0|0|0|Smoke rises straight up
Light air|1|1|1|0.3|Smoke drifts, flags hang still
Light breeze|4|6|4|1.6|Leaves rustle, you feel it on your face
Gentle breeze|7|12|8|3.4|Leaves and twigs keep moving, light flags fly
Moderate breeze|11|20|13|5.5|Dust and paper blow about, small branches move
Fresh breeze|17|29|19|8|Small trees sway, whitecaps on lakes
Strong breeze|22|39|25|10.8|Large branches move, umbrellas are hard to hold
Near gale|28|50|32|13.9|Whole trees move, walking is hard work
Gale|34|62|39|17.2|Twigs break off, walking against it is very hard
Strong gale|41|75|47|20.8|Roof tiles and chimney pots come loose
Storm|48|89|55|24.5|Trees are uprooted, buildings are damaged
Violent storm|56|103|64|28.5|Damage over a wide area
Hurricane force|64|118|73|32.7|Devastation`
  .split('\n')
  .map((line) => line.split('|'))

const UNITS = { kn: 1, kt: 1, knots: 1, knot: 1, 'km/h': 2, kmh: 2, kph: 2, mph: 3, 'm/s': 4, ms: 4 }

const rows = FORCES.map(([name, knots, kmh, mph, , effect], force) => {
  const span = (i) => (force > 11 ? `${FORCES[12][i]}+` : force ? `${FORCES[force][i]}–${FORCES[force + 1][i] - 1}` : '0')
  const speeds = `${span(1)} knots, ${span(2)} km/h, ${span(3)} mph`
  return { title: `${force} ${name}`, hint: `${span(2)} km/h`, detail: `# ${name}\n\n${effect}.\n\n- ${speeds.replaceAll(', ', '\n- ')}`, icon: '💨', copy: `Beaufort ${force}, ${name.toLowerCase()}: ${speeds}` }
})

function find(query) {
  const [, number, unit = ''] = query.trim().toLowerCase().match(/^(\d*\.?\d+)\s*([a-z/]*)$/) ?? []
  const column = UNITS[unit]
  if (column) return [rows[FORCES.findLastIndex((f) => +f[column] <= number)]]
  if (number && !unit) return rows.filter((_, i) => i === +number)
  const words = query.toLowerCase().split(/\s+/)
  return rows.filter((r) => words.every((w) => (r.title + r.detail).toLowerCase().includes(w)))
}

export default {
  id: 'beaufort-scale',
  title: 'Beaufort Scale',
  about: 'Wind force from 0 to 12, with speeds and what you can see. Type a wind speed.',
  icon: '💨',
  tags: ['Science'],
  items: [
    {
      title: 'Beaufort Wind Scale',
      keywords: ['force', 'breeze', 'gale', 'storm', 'knots', 'wind speed', 'sailing', 'weather'],
      run: () => ({ title: 'Beaufort Wind Scale', placeholder: 'Force, or a speed such as 25 knots', empty: 'Type a force from 0 to 12, or a speed in knots, km/h, mph or m/s', wait: 0, split: true, list: find }),
    },
  ],
}

export const demo = 'beaufort wind scale'
export const tests = [
  { item: 0, rows: 13, first: '0 Calm', shows: ['12 Hurricane force', '118+ km/h', 'Smoke rises straight up', '- 0 knots'] },
  { item: 0, type: '25 knots', rows: 1, first: '6 Strong breeze', then: { pick: 0, copies: 'Beaufort 6, strong breeze: 22–27 knots, 39–49 km/h, 25–31 mph' } },
  { item: 0, type: '100 km/h', first: '10 Storm', shows: ['Trees are uprooted', '- 48–55 knots', '- 55–63 mph'] },
  { item: 0, type: '80 mph', first: '12 Hurricane force' },
  { item: 0, type: '0.2 m/s', first: '0 Calm' },
  { item: 0, type: '8', rows: 1, first: '8 Gale' },
  { item: 0, type: 'gale', rows: 3 },
  { item: 0, type: '13', rows: 0, shows: 'Type a force' },
  { item: 0, select: '5 Fresh breeze', shows: '17–21 knots', preview: true },
]
