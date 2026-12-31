const name = (code) => new Intl.DisplayNames('en', { type: 'region' }).of(code)

/** The code of a country typed as "Japan", "jp" or "uk". Old codes such as DD turn into the new one. */
function find(text) {
  const t = text.trim().toLowerCase()
  const short = { uk: 'GB', usa: 'US', uae: 'AE', holland: 'NL', 'czech republic': 'CZ', turkey: 'TR' }[t]
  if (short) return short
  for (let i = 0; i < 676; i++) {
    const code = String.fromCharCode(65 + i / 26, 65 + (i % 26))
    if (Intl.getCanonicalLocales('und-' + code)[0].endsWith(code) && (code.toLowerCase() === t || name(code).toLowerCase() === t)) return code
  }
  throw new Error(`No country called “${text}”. Type its English name or two-letter code.`)
}

export default {
  id: 'public-holidays',
  title: 'Public Holidays',
  about: 'Public holidays of about 200 countries, with the next one first.',
  icon: 'calendar',
  tags: ['Live'],
  items: [
    {
      title: 'Show Public Holidays',
      keywords: ['bank holiday', 'day off', 'national', 'country', 'vacation'],
      args: [
        { name: 'country', placeholder: 'Country, such as Japan or JP' },
        { name: 'year', placeholder: 'Year (coming ones)', type: 'number', optional: true },
      ],
      run({ args }) {
        const code = find(args.country)
        const today = new Date().toLocaleDateString('sv')
        const first = Number(args.year || today.slice(0, 4))
        if (!(first >= 1980 && first <= 2075)) throw new Error('Enter a year from 1980 to 2075')
        return {
          title: `Holidays in ${name(code)}`,
          placeholder: 'Name or month',
          empty: 'No holiday matches',
          filter: true,
          async list(_, { signal }) {
            const load = async (year) => {
              const res = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/${code}`, { signal })
              if (res.status === 404 || res.status === 204) throw new Error(`Nager.Date has no holidays for ${name(code)}`)
              if (!res.ok) throw new Error('Nager.Date is not answering. Try again in a minute.')
              return res.json()
            }
            // Without a year: what is left of this one, and the next.
            const days = (await Promise.all(args.year ? [load(first)] : [load(first), load(first + 1)])).flat()
            return days.filter((h) => args.year || h.date >= today).map((h, i) => {
              const day = new Date(h.date + 'T12:00')
              return {
                id: String(i),
                section: h.date.slice(0, 4),
                title: h.name,
                subtitle: [h.localName !== h.name && h.localName, h.counties && `only ${h.counties.map((c) => c.split('-')[1]).join(', ')}`, !h.types.includes('Public') && 'not a public day off'].filter(Boolean).join(', '),
                icon: 'calendar',
                hint: day.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }),
                keywords: [day.toLocaleDateString(undefined, { month: 'long' }), h.date],
                copy: `${h.name}: ${day.toLocaleDateString(undefined, { dateStyle: 'full' })}`,
                actions: [{ title: 'Copy Date', icon: 'copy', run: () => ({ copy: h.date }) }],
              }
            })
          },
        }
      },
    },
  ],
}

export const demo = 'public holidays'
export const live = 'https://date.nager.at/api/v3/PublicHolidays/2026/US'

const day = (date, title, more) => ({ date, name: title, localName: title, counties: null, types: ['Public'], ...more })
const N = 'https://date.nager.at/api/v3/PublicHolidays/'
const mock = {
  [N + '2026/DE']: [day('2026-01-01', 'New Year’s Day', { localName: 'Neujahr' }), day('2026-01-15', 'Today'), day('2026-06-04', 'Corpus Christi', { counties: ['DE-BW', 'DE-BY'], types: ['Bank'] })],
  [N + '2027/DE']: [day('2027-01-01', 'New Year’s Day', { localName: 'Neujahr' })],
  [N + '2027/GB']: [day('2027-12-25', 'Christmas Day')],
  [N + '2026/FR']: [
    day('2026-04-06', 'Easter Monday', { localName: 'Lundi de Pâques' }),
    day('2026-05-01', 'Labour Day', { localName: 'Fête du Travail' }),
    day('2026-05-08', 'Victory in Europe Day', { localName: 'Victoire 1945' }),
    day('2026-05-14', 'Ascension Day', { localName: 'Ascension' }),
    day('2026-05-25', 'Whit Monday', { localName: 'Lundi de Pentecôte' }),
    day('2026-07-14', 'Bastille Day', { localName: 'Fête nationale' }),
  ],
  [N + '2027/FR']: [],
  '/\\/IN$/': () => new Response(null, { status: 204 }),
  [N]: 500,
}
export const tests = [
  {
    mock, item: 0, args: { country: 'germany' }, rows: 3, first: 'Today', shows: ['Holidays in Germany', '2026', '2027', 'Neujahr', 'only BW, BY, not a public day off', 'Thu, Jun 4'],
    then: [{ type: 'june', rows: 1 }, { pick: 0, copies: 'Corpus Christi: Thursday, June 4, 2026' }],
  },
  { mock, item: 0, args: { country: 'UK', year: '2027' }, action: 'Copy Date', copies: '2027-12-25' },
  { mock, item: 0, args: { country: 'de', year: '2026' }, rows: 3, first: 'New Year’s Day', hides: '2027' },
  { mock, item: 0, args: { country: 'India' }, fails: 'no holidays for India' },
  { item: 0, args: { country: 'Narnia' }, fails: 'No country called “Narnia”' },
  { item: 0, args: { country: 'US', year: '12' }, fails: 'Enter a year' },
  { mock, item: 0, args: { country: 'US' }, fails: 'Nager.Date is not answering' },
  { mock, item: 0, args: { country: 'France' }, rows: 6, first: 'Easter Monday', shows: ['Fête nationale', 'Tue, Jul 14'], preview: true },
]
