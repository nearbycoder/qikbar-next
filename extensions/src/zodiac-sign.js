// Name, symbol, first day as month and day. The elements repeat every four signs.
const SIGNS = [...'Aries♈321Taurus♉420Gemini♊521Cancer♋621Leo♌723Virgo♍823Libra♎923Scorpio♏1023Sagittarius♐1122Capricorn♑1222Aquarius♒120Pisces♓219'.matchAll(/([a-z]+)(\D)(\d+)/gi)]
const MONTHS = 'janfebmaraprmayjunjulaugsepoctnovdec'

const date = (n) => new Date(Date.UTC(2000, n / 100 - 1, n % 100))
const day = (n) => date(n).toLocaleDateString(undefined, { month: 'long', day: 'numeric', timeZone: 'UTC' })

/** "mar 21", "21 march", "3/21" or "1990-03-21" as 321. */
function parse(q) {
  let [, m, d] = q.match(/^(?:\d{4}-)?(\d\d?)[-/](\d\d?)(?:\/\d+)?$/) ?? [, MONTHS.indexOf(q.match(/[a-z]{3}/)?.[0]) / 3 + 1, q.match(/\b\d\d?(?!\d)/)?.[0]]
  // The month comes first, unless it can only be the day: 21/3.
  if (m > 12) [m, d] = [d, m]
  const n = m * 100 + +d
  // February 31 would become a day in March.
  return m % 1 === 0 && m > 0 && m < 13 && d > 0 && date(n).getUTCDate() === +d ? n : 0
}

function list(query) {
  const q = query.trim().toLowerCase()
  const n = parse(q)
  return SIGNS.map(([, title, icon, from], i) => ({ title, icon, from: +from, to: SIGNS[(i + 1) % 12][3] - 1, hint: ['Fire', 'Earth', 'Air', 'Water'][i % 4] }))
    // Capricorn goes around the new year.
    .filter((s) => (n ? (s.from < s.to ? n >= s.from && n <= s.to : n >= s.from || n <= s.to) : `${s.title} ${s.hint}`.toLowerCase().includes(q)))
    .map(({ title, icon, from, to, hint }) => ({ title, icon, hint, subtitle: (n ? `${day(n)} is between ${day(from)} and ${day(to)}` : `${day(from)} to ${day(to)}`) + (n === from || n === to ? ', a border day: it depends on the year' : ''), copy: title }))
}

export default {
  id: 'zodiac-sign',
  title: 'Zodiac Sign',
  about: 'Find the star sign for a birthday, with its dates and element.',
  icon: '♈',
  tags: ['Fun'],
  items: [
    {
      title: 'Zodiac Sign',
      keywords: ['star sign', 'horoscope', 'astrology', 'birthday', 'leo', 'virgo'],
      run: () => ({ title: 'Zodiac Sign', placeholder: 'Birthday, such as Mar 21, or a sign', empty: 'Type a birthday such as Mar 21 or 3/21, or a sign', wait: 0, list }),
    },
  ],
}

export const demo = 'zodiac sign'
export const tests = [
  { item: 0, rows: 12, first: 'Aries' },
  { item: 0, type: 'Aug 5', rows: 1, first: 'Leo', shows: ['August 5 is between July 23 and August 22', 'Fire'], hides: 'border', then: { enter: true, copies: 'Leo' } },
  { item: 0, type: '1 January', first: 'Capricorn', shows: 'December 22 and January 19' },
  { item: 0, type: '21/3', first: 'Aries', shows: 'March 21' },
  { item: 0, type: '12/25', first: 'Capricorn' },
  { item: 0, type: '1990-02-18', first: 'Aquarius', shows: 'border day' },
  { item: 0, type: '2/19', first: 'Pisces', shows: 'Water' },
  { item: 0, type: 'water', rows: 3, shows: ['Cancer', 'Scorpio', 'Pisces'] },
  { item: 0, type: 'feb 31', rows: 0, shows: 'Type a birthday' },
]
