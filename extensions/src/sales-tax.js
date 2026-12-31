// Statewide rates in percent from the Tax Foundation, July 2026. None was due to change in January 2027. Cities and counties often add their own.
const STATES =
  'AL Alabama 4|AK Alaska 0|AZ Arizona 5.6|AR Arkansas 6.5|CA California 7.25|CO Colorado 2.9|CT Connecticut 6.35|DE Delaware 0|DC District of Columbia 6|FL Florida 6|GA Georgia 4|HI Hawaii 4|ID Idaho 6|IL Illinois 6.25|IN Indiana 7|IA Iowa 6|KS Kansas 6.5|KY Kentucky 6|LA Louisiana 5|ME Maine 5.5|MD Maryland 6|MA Massachusetts 6.25|MI Michigan 6|MN Minnesota 6.875|MS Mississippi 7|MO Missouri 4.225|MT Montana 0|NE Nebraska 5.5|NV Nevada 6.85|NH New Hampshire 0|NJ New Jersey 6.625|NM New Mexico 4.875|NY New York 4|NC North Carolina 4.75|ND North Dakota 5|OH Ohio 5.75|OK Oklahoma 4.5|OR Oregon 0|PA Pennsylvania 6|RI Rhode Island 7|SC South Carolina 6|SD South Dakota 4.2|TN Tennessee 7|TX Texas 6.25|UT Utah 6.1|VT Vermont 6|VA Virginia 5.3|WA Washington 6.5|WV West Virginia 6|WI Wisconsin 5|WY Wyoming 4'
    .split('|')
    .map((s) => s.match(/^(..) (.+) (.+)$/).slice(1))
/** Reads 1,234.50 and 10,99. */
const number = (text) => +text.replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.')
const money = (v) => v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function rows(query, { prefs }) {
  const q = query.trim().toLowerCase()
  const [, price, rest] = q.match(/^[^\d-]?(\d[\d,]*\.?\d*)(?!\s*%|\d)\s*(?:in )?(.*)$/) ?? [, , q]
  const rate = rest.match(/^(\d*\.?\d+)\s*%?$/)?.[1] ?? (rest ? 0 : +prefs.rate)
  // “kansas” is not Arkansas.
  const same = STATES.filter(([, name]) => name.toLowerCase() === rest)
  const found = same[0] ? same : STATES.filter(([code, name]) => code.toLowerCase() === rest || (rest.length !== 2 && name.toLowerCase().includes(rest)))
  if (!price) return found.map(([code, name, r]) => ({ title: name, hint: `${r}%`, subtitle: +r ? 'State rate, before local tax' : 'No state sales tax', icon: 'map', keywords: [code], copy: `${r}%` }))
  // A state without sales tax has a rate of "0", which counts.
  const [, name, r] = rate ? [, 'your rate', rate] : found.length === 1 ? found[0] : []
  const p = number(price)
  const row = (hint, title, subtitle) => ({ id: hint, title, subtitle, hint, icon: 'percent', copy: title })
  if (!r) return found.map(([, state, r]) => row(`${state}, ${r}%`, money(p * (1 + r / 100)), 'With state tax, before local tax'))
  const tax = (p * r) / 100
  return [
    row('With tax', money(p + tax), `At ${r}%, ${rate ? name : `the ${name} state rate. Local tax may come on top`}`),
    row('Tax', money(tax)),
    row('Before tax, if it is included', money(p / (1 + r / 100))),
  ]
}

export default {
  id: 'sales-tax',
  title: 'US Sales Tax',
  about: 'Add or take out sales tax, with the rate of each US state or your own.',
  icon: 'percent',
  tags: ['Money'],
  prefs: [{ name: 'rate', label: 'Your rate in percent', type: 'number', optional: true, help: 'State and local together. Used when you type only a price.' }],
  items: [
    {
      title: 'US Sales Tax',
      keywords: ['state tax', 'price with tax', 'before tax', 'rate', 'checkout'],
      run: () => ({ title: 'US Sales Tax', placeholder: '49.99 TX, or 49.99 8.25%', empty: 'Type a price with a state or a rate: 49.99 TX, or 49.99 8.25%', wait: 0, list: rows }),
    },
  ],
  sources: [{ title: 'US Sales Tax', match: /^sales tax (on )?\D?\d[\d,]*\.?\d* (in )?([a-z]{2,}( [a-z]+){0,2}|\d+\.?\d*%)$/i, top: true, search: (query, ctx) => rows(query.replace(/^sales tax (on )?/i, ''), ctx) }],
}

export const demo = 'sales tax 49.99 TX'
export const tests = [
  { query: 'sales tax 49.99 TX', rows: 3, first: '53.11', shows: ['3.12', '47.05', 'At 6.25%, the Texas state rate'], then: { pick: 0, copies: '53.11' } },
  { query: 'sales tax on $1,000 in New York', first: '1,040.00' },
  { item: 0, rows: 51, first: 'Alabama', then: { type: 'dakota', rows: 2, shows: ['5%', '4.2%'] } },
  { item: 0, type: '100 8.25%', first: '108.25', shows: 'your rate' },
  { item: 0, type: '100 or', first: '100.00' },
  { item: 0, type: '100 virg', rows: 2, first: '105.30', shows: ['Virginia, 5.3%', 'West Virginia, 6%'] },
  { query: 'sales tax 100 in kansas', rows: 3, first: '106.50', shows: 'the Kansas state rate', hides: 'Arkansas' },
  { item: 0, type: '49,99 TX', first: '53.11' },
  { item: 0, type: '100 narnia', rows: 0, shows: 'with a state or a rate' },
  { prefs: { rate: 9 }, item: 0, type: '200', first: '218.00', shows: '183.49' },
  { item: 0, type: '200', rows: 51, first: '208.00', shows: 'Alabama, 4%' },
  { query: 'sales tax', rows: 0 },
]
