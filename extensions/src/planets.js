// Equatorial diameter in km, distance from the Sun in million km, sunrise to sunrise in hours, orbit in days,
// surface gravity in m/s², mean temperature in °C, mass in 10²⁴ kg, known moons. From NASA's planetary fact sheet.
const DATA = `Mercury 4879 57.9 4222.6 88 3.7 167 0.33 0
Venus 12104 108.2 2802 224.7 8.9 464 4.87 0
Earth 12756 149.6 24 365.2 9.8 15 5.97 1
Mars 6792 228 24.7 687 3.7 -65 0.642 2
Jupiter 142984 778.5 9.9 4331 23.1 -110 1898 100+
Saturn 120536 1432 10.7 10747 9 -140 568 280+
Uranus 51118 2867 17.2 30589 8.7 -195 86.8 28+
Neptune 49528 4515 16.1 59800 11 -200 102 16
Pluto 2376 5906.4 153.3 90560 0.6 -225 0.013 5`

const fmt = (v, digits = 1) => v.toLocaleString(undefined, { maximumFractionDigits: digits })

function row(line) {
  const [name, ...cells] = line.split(' ')
  const [size, far, day, year, gravity, heat, mass] = cells.map(Number)
  const moons = cells[7]
  const facts = {
    Diameter: `${fmt(size)} km (${fmt(size / 12756, 2)} × Earth)`,
    'Distance from the Sun': `${fmt(far)} million km (${fmt(far / 149.6, 2)} AU)`,
    'Day, sunrise to sunrise': day < 100 ? `${fmt(day)} hours` : `${fmt(day / 24)} Earth days`,
    Year: year < 1000 ? `${fmt(year)} Earth days` : `${fmt(year / 365.25)} Earth years`,
    Gravity: `${fmt(gravity)} m/s² (${fmt(gravity / 9.8, 2)} × Earth)`,
    'Mean temperature': `${heat} °C`.replace('-', '−'),
    Mass: `${mass} × 10²⁴ kg`,
    'Known moons': moons,
  }
  const list = Object.entries(facts)
  return {
    title: name,
    icon: 'globe',
    keywords: [size > 40000 ? 'giant' : size > 4000 ? 'rocky' : 'dwarf planet'],
    detail: `# ${name}\n\n${list.map(([k, v]) => `- **${k}:** ${v}`).join('\n')}`,
    copy: `${name}\n${list.map(([k, v]) => `${k}: ${v}`).join('\n')}`,
    actions: [{ title: 'Read at NASA', icon: 'external', run: (ctx) => ctx.go(`https://science.nasa.gov/${name === 'Pluto' ? 'dwarf-planets/' : ''}${name.toLowerCase()}/`) }],
  }
}

export default {
  id: 'planets',
  title: 'Planets',
  about: 'Size, distance, day, year, gravity and moons of the planets and Pluto.',
  icon: 'globe',
  tags: ['Science'],
  items: [
    {
      title: 'Planets',
      keywords: ['solar system', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'astronomy'],
      run: () => ({ title: 'Planets', placeholder: 'Planet, rocky, giant or dwarf', split: true, empty: 'No such planet', list: DATA.split('\n').map(row) }),
    },
  ],
}

export const demo = 'planets'
export const tests = [
  { item: 0, rows: 9, first: 'Mercury', shows: ['4,879 km (0.38 × Earth)', '57.9 million km (0.39 AU)', '175.9 Earth days', '88 Earth days'] },
  { item: 0, type: 'jup', rows: 1, shows: ['11.9 Earth years', '9.9 hours', '(11.21 × Earth)', '(2.36 × Earth)', '−110 °C', '**Known moons:** 100+'], then: { pick: 0, copies: /^Jupiter\nDiameter: 142,984 km/ } },
  { item: 0, type: 'giant', rows: 4 },
  { item: 0, type: 'earth', select: 'Earth', shows: ['**Known moons:** 1', '(1 AU)', '365.2 Earth days'], then: { action: 'NASA', opens: 'https://science.nasa.gov/earth/' } },
  { item: 0, type: 'vulcan', rows: 0, shows: 'No such planet' },
]
