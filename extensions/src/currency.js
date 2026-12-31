const CODES = 'USD EUR GBP JPY AUD BRL CAD CHF CNY CZK DKK HKD HUF IDR ILS INR ISK KRW MXN MYR NOK NZD PHP PLN RON SEK SGD THB TRY ZAR'.split(' ')
const SYMBOLS = { $: 'USD', '€': 'EUR', '£': 'GBP', '¥': 'JPY' }
const QUERY = new RegExp(`^([$€£¥])?([\\d.,]+) ?(${CODES.join('|')})? (?:to|in) (${CODES.join('|')})$`, 'i')

/** Reads 1,234.50 and 10,99. */
const number = (text) => +text.replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.')

const cache = {}
/** Every rate for a base currency. Rates change once a day, so one request per base is enough. */
function rates(base) {
  return (cache[base] ??= fetch(`https://api.frankfurter.dev/v1/latest?base=${base}`)
    .then((res) => {
      if (!res.ok) throw new Error('Exchange rates are not available right now')
      return res.json()
    })
    .catch((error) => {
      delete cache[base]
      throw error
    }))
}

const name = (code) => new Intl.DisplayNames(undefined, { type: 'currency' }).of(code)
const money = (n, currency) => n.toLocaleString(undefined, { style: 'currency', currency, maximumSignificantDigits: n < 1 ? 4 : undefined })

/** Yen have no decimals, most others two. */
const decimals = (currency) => new Intl.NumberFormat(undefined, { style: 'currency', currency }).resolvedOptions().maximumFractionDigits

async function convert(amount, from, to) {
  const data = await rates(from)
  const rate = from === to ? 1 : data.rates[to]
  const value = amount * rate
  return {
    id: 'result',
    title: money(value, to),
    subtitle: `${money(amount, from)} at ${rate} (${data.date})`,
    icon: 'dollar',
    hint: name(to),
    copy: String(+value.toFixed(value < 1 ? 6 : decimals(to))),
    actions: [{ title: 'Copy as Text', icon: 'copy', run: () => ({ copy: `${money(amount, from)} = ${money(value, to)}` }) }],
  }
}

export default {
  id: 'currency',
  title: 'Currency Converter',
  about: 'Convert between 30 currencies with daily rates from central banks.',
  icon: 'dollar',
  tags: ['Money'],
  items: [
    {
      title: 'Exchange Rates',
      keywords: ['currency', 'forex', 'fx', 'convert', 'money'],
      args: [{ name: 'base', placeholder: 'Currency', options: CODES }],
      run: ({ args }) => ({
        title: `1 ${args.base}`,
        placeholder: 'Find a currency',
        empty: 'No such currency',
        filter: true,
        list: async () =>
          Object.entries((await rates(args.base)).rates).map(([code, rate]) => ({
            title: code,
            subtitle: name(code),
            icon: 'dollar',
            hint: String(rate),
            copy: String(rate),
          })),
      }),
    },
  ],
  sources: [
    {
      title: 'Currency',
      match: QUERY,
      top: true,
      async search(query) {
        const [, symbol, digits, from = SYMBOLS[symbol], to] = query.match(QUERY)
        const amount = number(digits)
        return from && amount >= 0 ? [await convert(amount, from.toUpperCase(), to.toUpperCase())] : []
      },
    },
  ],
}

export const demo = '100 usd to eur'
export const live = 'https://api.frankfurter.dev/v1/latest?base=USD'

const mock = { 'https://api.frankfurter.dev/v1/latest?base=USD': { base: 'USD', date: '2026-01-15', rates: { EUR: 0.9213, JPY: 156.4, CNY: 0.0042 } } }
export const tests = [
  { mock, query: '1,250 usd to eur', shows: ['€1,151.63', '$1,250.00 at 0.9213 (2026-01-15)', 'Euro'], then: { pick: 0, copies: '1151.63' } },
  { mock, query: '$2 in jpy', first: '¥313', then: { pick: 0, action: 'Text', copies: '$2.00 = ¥313' } },
  { mock, query: '$2 in jpy', then: { pick: 0, copies: '313' } },
  { mock, query: '12,50 usd to eur', first: '€11.52', shows: '$12.50 at' },
  { query: '1.250,50 usd to eur', rows: 0 },
  { mock, query: '1 usd to cny', first: 'CN¥0.0042' },
  { query: '5 to usd', rows: 0 },
  { query: '5 mph to kph', rows: 0 },
  { mock: { 'https:': 500 }, query: '5 usd to eur', fails: 'not available' },
  { mock, item: 0, args: { base: 'USD' }, rows: 3, shows: 'Japanese Yen', then: [{ type: 'euro', rows: 1 }, { enter: true, copies: '0.9213' }] },
]
