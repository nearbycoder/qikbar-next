// Lowest magnitude, name, what it does, and how often: rounded from the counts of the US Geological Survey.
const MAGNITUDES = `8|Great|Can destroy places near the center, damage hundreds of km away|about 1 a year
7|Major|Serious damage over a large area|about 15 a year
6|Strong|Damages buildings where people live, badly if they are weak|about 130 a year
5|Moderate|Slight damage to buildings, felt widely|about 1,500 a year
4|Light|Rattles windows and dishes, rarely does damage|about 13,000 a year
3|Minor|Often felt, almost never does damage|over 100,000 a year
0|Micro|Rarely felt, recorded by instruments|very many every day`
  .split('\n')
  .map((line) => line.split('|'))

const MERCALLI = `I|Not felt|Only instruments notice
II|Weak|Felt by a few people at rest, upstairs
III|Weak|Feels like a passing truck, indoors
IV|Light|Dishes and windows rattle, many feel it indoors
V|Moderate|Nearly everyone feels it, some dishes break
VI|Strong|Everyone feels it, furniture moves, slight damage
VII|Very strong|Hard to stand, poor buildings are damaged
VIII|Severe|Ordinary buildings are partly destroyed, chimneys fall
IX|Violent|Even well built structures are damaged and shift
X|Extreme|Most masonry is destroyed, rails bend`

const n = (v) => v.toLocaleString(undefined, { maximumSignificantDigits: 3 })
/** Radiated energy in tons of TNT, by Gutenberg and Richter: log E = 1.5 M + 4.8, in joules. */
const tnt = (m) => {
  const t = 10 ** (1.5 * m + 4.8) / 4.184e9
  return t < 1 ? `${n(t * 1000)} kg` : t < 1e3 ? `${n(t)} tons` : t < 1e6 ? `${n(t / 1e3)} kilotons` : `${n(t / 1e6)} megatons`
}

const all = [
  ...MAGNITUDES.map(([from, name, effect, often], i) => ({ title: `${name}, ${i ? (i === 6 ? 'below 3' : `${from} to ${from}.9`) : '8 or more'}`, subtitle: effect, hint: often, section: 'Magnitude, at the source' })),
  ...MERCALLI.split('\n').map((line) => {
    const [level, name, effect] = line.split('|')
    return { title: `${level}. ${name}`, subtitle: effect, section: 'Mercalli intensity, where you are' }
  }),
].map((r) => ({ ...r, icon: '🌋', copy: `${r.title}: ${r.subtitle}` }))

function list(query) {
  const q = query.trim().toLowerCase()
  const [a, b] = (q.match(/^m?w?\s*(\d+\.?\d*)(?:\s*(?:vs?\.?|and|to|-|\s)\s*(\d+\.?\d*))?$/) ?? []).slice(1).filter(Boolean).map(Number)
  if (a === undefined) return all.filter((r) => `${r.title} ${r.subtitle}`.toLowerCase().includes(q))
  if (a > 10 || b > 10) throw new Error('Enter a magnitude from 0 to 10. The strongest on record was 9.5.')
  const row = (hint, title, subtitle) => ({ id: hint, title, subtitle, hint, icon: '🌋', copy: title })
  if (b === undefined) {
    const [, name, effect, often] = MAGNITUDES.find(([from]) => a >= from)
    return [row('Class', name, `${effect}. ${often[0].toUpperCase() + often.slice(1)}`), row('Energy, as TNT', tnt(a)), row('Next step up', '32 times the energy', 'Each whole number also means 10 times the shaking on a seismograph')]
  }
  const d = Math.abs(a - b)
  return [row('Energy', `${n(10 ** (1.5 * d))} times as much`, `${Math.max(a, b)} compared with ${Math.min(a, b)}`), row('Shaking on a seismograph', `${n(10 ** d)} times as strong`)]
}

export default {
  id: 'earthquake-scale',
  title: 'Earthquake Scale',
  about: 'What magnitudes and Mercalli intensities mean, their energy, and how two compare.',
  icon: '🌋',
  tags: ['Science'],
  items: [
    {
      title: 'Earthquake Scale',
      keywords: ['magnitude', 'richter', 'mercalli', 'seismic', 'intensity', 'energy', 'tnt', 'quake'],
      run: () => ({ title: 'Earthquake Scale', placeholder: '6.5, or 7 vs 5', empty: 'Type a magnitude such as 6.5, two to compare such as 7 vs 5, or a word such as severe', wait: 0, list }),
    },
  ],
}

export const demo = 'earthquake scale'
export const tests = [
  { item: 0, rows: 17, first: 'Great, 8 or more', shows: ['Strong, 6 to 6.9', 'Micro, below 3', 'VII. Very strong'], then: { pick: 'Severe', copies: /^VIII\. Severe: / } },
  { item: 0, type: '6.5', first: 'Strong', shows: ['84.8 kilotons', 'About 130 a year', '32 times the energy'] },
  { item: 0, type: '9', first: 'Great', shows: '477 megatons' },
  { item: 0, type: '2', first: 'Micro', shows: '15.1 kg' },
  { item: 0, type: '7 vs 5', rows: 2, first: '1,000 times as much', shows: ['100 times as strong', '7 compared with 5'] },
  { item: 0, type: '7-5', first: '1,000 times as much' },
  { item: 0, type: '65', fails: 'from 0 to 10' },
  { item: 0, type: '12', fails: 'from 0 to 10' },
  { item: 0, type: 'windows', rows: 2 },
  { item: 0, type: 'tsunami', rows: 0, shows: 'Type a magnitude' },
  { item: 0, type: '7.2', first: 'Major', preview: true },
]
