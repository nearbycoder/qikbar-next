/** How each country's codes are written in the data, where people often type them differently. */
const FORMS = {
  // The four digits after the dash of a ZIP code are the street.
  US: (c) => c.slice(0, 5),
  CA: (c) => c.slice(0, 3),
  // The last three characters of a British code are the street.
  GB: (c) => c.replace(/(?<=..)\d[A-Z]{2}$/, ''),
  NL: (c) => c.slice(0, 4),
  JP: (c) => c.replace(/^(\d{3})(?=\d)/, '$1-'),
  PL: (c) => c.replace(/^(\d\d)(?=\d)/, '$1-'),
  PT: (c) => c.replace(/^(\d{4})(?=\d)/, '$1-'),
  CZ: (c) => c.replace(/^(\d{3})(?=\d)/, '$1 '),
  SK: (c) => c.replace(/^(\d{3})(?=\d)/, '$1 '),
  LT: (c) => c.replace(/^LT-?/, ''),
  MD: (c) => 'MD-' + c.replace(/^MD-?/, ''),
  LU: (c) => 'L-' + c.replace(/^L-?/, ''),
}

export default {
  id: 'postal-codes',
  title: 'Postal Codes',
  about: 'Find the town of a postal or ZIP code in 60 countries, from Zippopotam.us.',
  icon: 'mail',
  tags: ['Live'],
  items: [
    {
      title: 'Look Up Postal Code',
      keywords: ['zip', 'postcode', 'city', 'town', 'address'],
      args: [
        { name: 'code', placeholder: 'Code, such as 90210' },
        { name: 'country', placeholder: 'Country code (US)', optional: true },
      ],
      run({ args }) {
        const country = (args.country.trim() || 'US').toUpperCase().replace('UK', 'GB')
        if (!/^[A-Z]{2}$/.test(country)) throw new Error('Enter the country as two letters, such as US, DE or JP')
        const typed = args.code.toUpperCase().replace(/\s/g, '')
        const code = FORMS[country]?.(typed.replace(/(?<=\d)-/, '')) ?? typed
        return {
          title: `${country} ${code}`,
          placeholder: 'Filter',
          empty: 'No place matches',
          filter: true,
          async list(_, { signal }) {
            const res = await fetch(`https://api.zippopotam.us/${country}/${encodeURIComponent(code)}`, { signal })
            if (res.status === 404) throw new Error(`No place found for ${code} in ${country}. Check the code and the country.`)
            if (!res.ok) throw new Error('Zippopotam is not answering. Try again in a minute.')
            const { places, 'country abbreviation': land } = await res.json()
            return places.map((p, i) => {
              const place = p['place name'] || p.state || land
              return {
                id: String(i),
                title: place,
                subtitle: p.state,
                icon: 'place',
                hint: code,
                copy: land === 'US' ? `${place}, ${p['state abbreviation']} ${code}` : `${code} ${place}`,
                actions: [{ title: 'Open Map', icon: 'map', run: (ctx) => ctx.go(`https://www.openstreetmap.org/search?query=${encodeURIComponent(`${code} ${place} ${land}`)}`) }],
              }
            })
          },
        }
      },
    },
  ],
}

export const demo = 'postal code'
export const live = 'https://api.zippopotam.us/US/90210'

const answer = (land, ...places) => ({ 'country abbreviation': land, places: places.map(([name, state, short]) => ({ 'place name': name, state, 'state abbreviation': short })) })
const Z = 'https://api.zippopotam.us/'
const mock = {
  [Z + 'US/90210']: answer('US', ['Beverly Hills', 'California', 'CA']),
  [Z + 'GB/SW1A']: answer('GB', ['Westminster Abbey', 'England', 'ENG']),
  [Z + 'JP/100-0001']: answer('JP', ['Chiyoda', 'Toukyouto', '']),
  [Z + 'CZ/110%2000']: answer('CZ', ['Josefov', 'Praha', '1'], ['Praha 1', 'Praha', '1']),
  [Z + 'CA/K1A']: answer('CA', ['Ottawa', 'Ontario', 'ON']),
  [Z + 'LU/L-1009']: answer('LU', ['Luxembourg', '', '']),
  [Z + 'DE/10115']: answer('DE', ['Berlin', 'Berlin', 'BE']),
  [Z + 'MD/MD-2000']: answer('MD', ['Chisinau', '', '']),
  [Z + 'TR/34000']: answer('TR', ['', 'Istanbul', '34']),
  [Z + 'US/0']: 404,
}
export const tests = [
  { mock, item: 0, args: { code: '90210' }, rows: 1, shows: 'California', then: { pick: 0, copies: 'Beverly Hills, CA 90210' } },
  { mock, item: 0, args: { code: '90210-1234' }, first: 'Beverly Hills' },
  { mock, item: 0, args: { code: '2000', country: 'MD' }, first: 'Chisinau' },
  { mock, item: 0, args: { code: '34000', country: 'TR' }, first: 'Istanbul' },
  { mock, item: 0, args: { code: 'sw1a 1aa', country: 'uk' }, first: 'Westminster Abbey', then: { pick: 0, copies: 'SW1A Westminster Abbey' } },
  { mock, item: 0, args: { code: '1000001', country: 'JP' }, first: 'Chiyoda' },
  { mock, item: 0, args: { code: '100-0001', country: 'JP' }, first: 'Chiyoda' },
  { mock, item: 0, args: { code: '11000', country: 'cz' }, rows: 2 },
  { mock, item: 0, args: { code: 'k1a 0b1', country: 'ca' }, first: 'Ottawa' },
  { mock, item: 0, args: { code: '1009', country: 'lu' }, first: 'Luxembourg' },
  { mock, item: 0, args: { code: '10115', country: 'de' }, action: 'Map', opens: 'https://www.openstreetmap.org/search?query=10115%20Berlin%20DE' },
  { mock, item: 0, args: { code: '0' }, fails: 'No place found for 0 in US' },
  { item: 0, args: { code: '1', country: 'Germany' }, fails: 'two letters' },
  { mock: { 'https:': 500 }, item: 0, args: { code: '1' }, fails: 'Zippopotam is not answering' },
]
