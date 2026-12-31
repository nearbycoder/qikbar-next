const ANIMALS = 'Monkey🐒 Rooster🐓 Dog🐕 Pig🐖 Rat🐀 Ox🐂 Tiger🐅 Rabbit🐇 Dragon🐉 Snake🐍 Horse🐎 Goat🐐'.split(' ').map((s) => s.match(/(\w+)(.+)/))
const ELEMENTS = ['Metal', 'Water', 'Wood', 'Fire', 'Earth']

/** Days from January 20 to the new year, 1901 to 2100, in base 36. Browsers have a Chinese calendar too, but it is a day off in some years. */
const STARTS = 'uj9rf5od2lath6pe3mcvj8rg4od3lash6pf4mbuj7qg5od2l9sh7pe4nbtj8qg5od1kash7qe3mbti8rg5odvk9sh7qf3lbui8rg4nc2k9ti6pe3lbuj8rg5nc2l9sh6oe3mbuj8qf4nc2lash6pd3mcuj8qf4nd1k9sg6pe3mbui7qg4nd2k9sh6pe4lati7qg5nc1k'
const start = (y) => new Date(Date.UTC(y, 0, 20 + parseInt(STARTS[y - 1901], 36)))

const long = (d) => d.toLocaleDateString(undefined, { dateStyle: 'long', timeZone: 'UTC' })
const row = (y) => {
  const title = `${ELEMENTS[(y % 10) >> 1]} ${ANIMALS[y % 12][1]}`
  return { id: String(y), title, subtitle: `${long(start(y))} to ${long(new Date(start(y + 1) - 864e5))}`, icon: ANIMALS[y % 12][2], hint: String(y), copy: title }
}

function rows(query) {
  const q = query.trim().toLowerCase()
  const now = new Date().getFullYear()
  const [, year, rest] = q.match(/^(\d{4})(-\d\d-\d\d)?$/) ?? []
  if (year) {
    if (isNaN(new Date(q))) return []
    // A date before the new year belongs to the year before.
    const y = rest && new Date(q) < start(+year) ? year - 1 : +year
    return y > 1900 && y < 2100 ? [row(y)] : []
  }
  const years = Array.from({ length: 112 }, (_, i) => now + 11 - i)
  if (!q) return years.slice(0, 12).reverse().map(row)
  return /^[a-z ]{2,}$/.test(q) ? years.filter((y) => `${ELEMENTS[(y % 10) >> 1]} ${ANIMALS[y % 12][1]}`.toLowerCase().includes(q)).map(row) : []
}

export default {
  id: 'chinese-zodiac',
  title: 'Chinese Zodiac',
  about: 'Find the animal and element of a birth year, with the exact dates of the year.',
  icon: '🐉',
  tags: ['Fun'],
  items: [
    {
      title: 'Chinese Zodiac',
      keywords: ['animal', 'birth year', 'lunar new year', 'horoscope', 'dragon'],
      run: () => ({ title: 'Chinese Zodiac', placeholder: 'Birth year, 1990-01-20, or an animal', empty: 'Type a year from 1901 to 2099, a full date, or an animal', wait: 0, list: rows }),
    },
  ],
}

export const demo = 'chinese zodiac'
export const tests = [
  // Lunar New Year dates from the Hong Kong Observatory.
  { item: 0, rows: 12, first: 'Fire Horse', shows: 'February 17, 2026 to February 5, 2027', preview: true },
  { item: 0, type: '2024', rows: 1, first: 'Wood Dragon', shows: 'February 10, 2024 to January 28, 2025', then: { enter: true, copies: 'Wood Dragon' } },
  { item: 0, type: '1990-01-26', first: 'Earth Snake' },
  { item: 0, type: '1990-01-27', first: 'Metal Horse' },
  { item: 0, type: 'goat', rows: 9, first: 'Fire Goat', shows: ['2027', '2015'] },
  { item: 0, type: 'water tiger', rows: 2, first: 'Water Tiger', shows: ['2022', '1962'] },
  { item: 0, type: '2030', shows: 'February 3, 2030 to January 22, 2031' },
  { item: 0, type: '1990-13-40', rows: 0 },
  { item: 0, type: '1700', rows: 0, shows: 'from 1901 to 2099' },
]
