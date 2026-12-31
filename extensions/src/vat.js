// Standard rates in percent: europa.eu for the EU, PwC for the others. Checked in December 2026; none was due to change in January 2027.
const RATES = Object.fromEntries('AT20BE21BG20HR25CY19CZ21DK25EE24FI25.5FR20DE19GR24HU27IS24IE23IT22LV21LT21LU17MT18NL21NO25PL23PT23RO21SK23SI22ES21SE25CH8.1GB20'.match(/..[\d.]+/g).map((x) => [x.slice(0, 2), x.slice(2)]))
const country = (code) => new Intl.DisplayNames(['en'], { type: 'region' }).of(code)
const ALIAS = { uk: 'GB', el: 'GR' }
/** Reads 1,234.50 and 10,99. */
const number = (text) => +text.replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.')
const money = (v) => v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function rows(query, { prefs }) {
  const q = query.trim().toLowerCase()
  const [, price, rest] = q.match(/^[^\d-]?(\d[\d,]*\.?\d*)(?!\s*%|\d)\s*(?:in )?(.*)$/) ?? [, , q]
  const own = rest.match(/^(\d*\.?\d+)\s*%?$/)?.[1]
  const found = Object.keys(RATES).filter((c) => (ALIAS[rest] ?? rest.toUpperCase()) === c || (rest.length !== 2 && country(c).toLowerCase().startsWith(rest)))
  if (!price) return found.map((c) => ({ title: country(c), hint: `${RATES[c]}%`, icon: 'flag', copy: `${RATES[c]}%` }))
  const code = rest ? found.length === 1 && found[0] : prefs.country
  const rate = own ?? RATES[code]
  const p = number(price)
  const factor = 1 + rate / 100
  const row = (hint, title, subtitle) => ({ id: hint, title, subtitle, hint, icon: 'percent', copy: title })
  if (!rate) return found.map((c) => row(`${country(c)}, ${RATES[c]}%`, money(p * (1 + RATES[c] / 100)), 'With VAT'))
  const at = `${rate}%${own ? '' : `, ${country(code)}`}`
  return [
    row('Add VAT', money(p * factor), `${money(p)} + ${money(p * factor - p)} VAT at ${at}`),
    row('Take VAT out', money(p / factor), `${money(p)} contains ${money(p - p / factor)} VAT at ${at}`),
  ]
}

export default {
  id: 'vat',
  title: 'VAT Calculator',
  about: 'Add VAT to a price or take it out, with the standard rates of 31 European countries.',
  icon: 'percent',
  tags: ['Money'],
  prefs: [{ name: 'country', label: 'Your country', type: 'select', optional: true, options: Object.keys(RATES).map((value) => ({ title: country(value), value })), help: 'Used when you type only a price.' }],
  items: [
    {
      title: 'VAT Calculator',
      keywords: ['value added tax', 'mwst', 'tva', 'iva', 'btw', 'moms', 'gross', 'net', 'europe'],
      run: () => ({ title: 'VAT Calculator', placeholder: '100, 100 France or 100 7%', empty: 'Type a price, with a European country or a rate if it is not yours: 100 France, 100 7%', wait: 0, list: rows }),
    },
  ],
  sources: [{ title: 'VAT', match: /^(vat|mwst|tva|iva|btw) (on )?\D?\d[\d,]*\.?\d*( (in )?([a-z]{2,}( [a-z]+)?|\d+\.?\d*%))?$/i, top: true, search: (query, ctx) => rows(query.replace(/^\w+ (on )?/i, ''), ctx) }],
}

export const demo = 'vat 100 germany'
export const tests = [
  { query: 'vat 100 germany', preview: true, rows: 2, first: '119.00', shows: ['100.00 + 19.00 VAT at 19%, Germany', '84.03', '100.00 contains 15.97 VAT'], then: { pick: 1, copies: '84.03' } },
  { query: 'vat 49,99 germany', first: '59.49', shows: '49.99 + 9.50' },
  { query: 'VAT ON 100 uk', first: '120.00' },
  { query: 'VAT on €1,000 in uk', first: '1,200.00', shows: '833.33' },
  { prefs: { country: 'CH' }, item: 0, type: '50', first: '54.05', shows: '8.1%, Switzerland' },
  { item: 0, type: '100 finland', first: '125.50' },
  { item: 0, type: '100 7%', first: '107.00', shows: 'VAT at 7%' },
  { item: 0, rows: 31, then: { type: 'lith', rows: 1, first: 'Lithuania', shows: '21%' } },
  { item: 0, type: '100', rows: 31, first: '120.00', shows: ['Austria, 20%', 'With VAT'] },
  { item: 0, type: '100 slov', rows: 2, shows: ['Slovakia, 23%', '122.00'] },
  { item: 0, type: '100 japan', rows: 0, shows: 'with a European country' },
  { query: 'vat number', rows: 0 },
]
