const PROPERTIES = { P36: 'Capital', P30: 'Continent', P37: 'Official language', P38: 'Currency', P474: 'Calling code', P78: 'Web domain', P1622: 'Traffic drives on the' }

async function get(url, signal) {
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error('Wikidata is not answering. Try again in a minute.')
  return res.json()
}

const name = (code) => new Intl.DisplayNames(undefined, { type: 'region' }).of(code)

/** Every two letters that are a place now. Old codes such as DD turn into the new one, and some are no countries. */
function codes() {
  const all = []
  for (let i = 0; i < 676; i++) {
    const code = String.fromCharCode(65 + i / 26, 65 + (i % 26))
    if (name(code) !== code && Intl.getCanonicalLocales('und-' + code)[0].endsWith(code) && !/^(A[CN]|C[PQ]|DG|E[AUZ]|IC|QO|TA|UN|X[AB]|ZZ)$/.test(code)) all.push(code)
  }
  return all
}

const flag = (code) => String.fromCodePoint(...[...code].map((c) => c.charCodeAt() + 127397))

const size = (n) => n.toLocaleString(undefined, { maximumFractionDigits: n < 100 ? 2 : 0 })

async function facts(code, signal) {
  // Statements that ended, such as a former currency, are left out. Some names are the same in every language, “mul”.
  const query = `SELECT ?p (GROUP_CONCAT(DISTINCT ?n;separator=", ") AS ?v) {?c wdt:P297 "${code}" VALUES (?p ?ps) {${[...Object.keys(PROPERTIES), 'P2046', 'P1082'].map((p) => `(p:${p} ps:${p})`).join('')}} ?c ?p ?s. ?s ?ps ?o; a wikibase:BestRank FILTER NOT EXISTS{?s pq:P582 ?e} OPTIONAL{?o rdfs:label ?l FILTER(LANG(?l)="en")} OPTIONAL{?o rdfs:label ?m FILTER(LANG(?m)="mul")} BIND(COALESCE(?l,?m,STR(?o)) AS ?n)} GROUP BY ?p`
  const [wiki, bank] = await Promise.all([
    get(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(query)}`, signal),
    get(`https://api.worldbank.org/v2/country/${code}/indicator/SP.POP.TOTL?mrnev=1&format=json`, AbortSignal.timeout(6000)).catch(() => []),
  ])
  const found = Object.fromEntries(wiki.results.bindings.map((b) => [b.p.value.split('/').at(-1), b.v.value]))
  // Wikidata names only the languages of its states. English is the official one of the country since March 2025.
  if (code === 'US') found.P37 = 'English'
  // A thing without any name is given as its address.
  const rows = Object.entries(PROPERTIES).filter(([p]) => found[p] && !/^http/.test(found[p])).map(([p, label]) => [label, found[p]])
  // The World Bank answers null for Taiwan and some territories. Several values are old ones.
  const people = bank[1]?.[0]
  if (people) rows.push(['Population', `${people.value.toLocaleString()} (${people.date})`])
  else if (bank[1] === null && found.P1082 > 0) rows.push(['Population', Number(found.P1082).toLocaleString()])
  const area = +found.P2046
  if (area) rows.push(['Area', `${size(area)} km² (${size(area / 2.589988)} sq mi)`])
  return {
    title: name(code),
    detail: `# ${flag(code)} ${name(code)}\n\n| | |\n| --- | --- |\n${rows.map((r) => `| ${r[0]} | ${r[1]} |`).join('\n')}\n\nFrom Wikidata and the World Bank.`,
    copy: [name(code), ...rows.map((r) => r.join(': '))].join('\n'),
    actions: [{ title: 'Read on Wikipedia', icon: 'book', run: (ctx) => ctx.go(`https://en.wikipedia.org/wiki/ISO_3166-1:${code}`) }],
  }
}

export default {
  id: 'country-facts',
  title: 'Country Facts',
  about: 'Capital, population, currency, calling code and more for every country.',
  icon: 'globe',
  tags: ['Live'],
  items: [
    {
      title: 'Show Country Facts',
      keywords: ['capital', 'population', 'currency', 'language', 'area', 'nation'],
      run: () => ({
        title: 'Country Facts',
        placeholder: 'Country',
        list: codes().map((code) => ({ id: code, title: name(code), icon: flag(code), keywords: [code], hint: code, run: ({ signal }) => facts(code, signal) })).sort((a, b) => a.title.localeCompare(b.title)),
      }),
    },
  ],
}

export const demo = 'country facts'
export const live = ['https://query.wikidata.org/sparql?format=json&query=ASK%7B%7D', 'https://api.worldbank.org/v2/country/JP/indicator/SP.POP.TOTL?source=2&mrnev=1&format=json']

const P = 'https://www.wikidata.org/prop/'
const mock = {
  '/^https://query.wikidata.org/.+%22JP%22/': { results: { bindings: [{ p: { value: P + 'P38' }, v: { value: 'yen' } }, { p: { value: P + 'P36' }, v: { value: 'Tokyo' } }, { p: { value: P + 'P2046' }, v: { value: '377972.28' } }] } },
  '/^https://query.wikidata.org/.+%22TW%22/': { results: { bindings: [{ p: { value: P + 'P36' }, v: { value: 'Taipei' } }, { p: { value: P + 'P1082' }, v: { value: '23262544' } }] } },
  'https://api.worldbank.org/v2/country/JP/': [{}, [{ indicator: { id: 'SP.POP.TOTL' }, value: 123366734, date: '2025' }]],
  '/^https://query.wikidata.org/.+%22US%22/': { results: { bindings: [{ p: { value: P + 'P37' }, v: { value: 'Hawaiian, Spanish' } }] } },
  'https://api.worldbank.org/v2/country/US/': [{}, null],
  'https://api.worldbank.org/v2/country/TW/': [{}, null],
  '/^https://query.wikidata.org/.+%22FR%22/': { results: { bindings: /* @__PURE__ */ [['P36', 'Paris'], ['P30', 'Europe'], ['P37', 'French'], ['P38', 'euro'], ['P474', '+33'], ['P78', '.fr'], ['P1622', 'right'], ['P2046', '643801']].map(([p, v]) => ({ p: { value: P + p }, v: { value: v } })) } },
  'https://api.worldbank.org/v2/country/FR/': [{}, [{ value: 68516699, date: '2024' }]],
  'https://api.worldbank.org/v2/country/NO/': 503,
  '/^https://query.wikidata.org/.+%22NO%22/': { results: { bindings: [{ p: { value: P + 'P36' }, v: { value: 'Oslo' } }, { p: { value: P + 'P38' }, v: { value: 'https://www.wikidata.org/entity/Q1' } }] } },
}
export const tests = [
  { mock, item: 0, min: 240, first: 'Afghanistan', then: [{ type: 'japan', rows: 1 }, { pick: 0, shows: ['# 🇯🇵 Japan', '| Capital | Tokyo |\n| Currency | yen |\n| Population | 123,366,734 (2025) |\n| Area | 377,972 km² (145,936 sq mi) |'] }, { enter: true, copies: /^Japan\nCapital: Tokyo\nCurrency: yen\n/ }] },
  { mock, item: 0, pick: 'Taiwan', shows: ['| Capital | Taipei |\n| Population | 23,262,544 |'], hides: 'Area' },
  { mock, item: 0, pick: 'Norway', shows: 'Oslo', hides: ['Population |', 'Currency'] },
  { mock, item: 0, pick: 'United States', shows: '| Official language | English |' },
  { item: 0, type: 'pseudo', rows: 0 },
  { mock: { 'https:': 500 }, item: 0, type: 'norway', pick: 0, fails: 'Wikidata is not answering' },
  { mock, item: 0, pick: 'France', shows: ['| Capital | Paris |', '| Traffic drives on the | right |'], preview: true },
]
