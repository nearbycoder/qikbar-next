const QUERY = /^(?:double at|doubling time|rule of 72(?: at)?) (\d+(?:\.\d+)?) ?%$/i
const years = (n) => n.toLocaleString(undefined, { style: 'unit', unit: 'year', unitDisplay: 'long', maximumFractionDigits: 1 })
const row = (hint, title, subtitle) => ({ id: hint, title, hint, subtitle, icon: 'chart', copy: title })

function rows(rate) {
  if (!(rate > 0 && rate <= 1000)) throw new Error('Enter a rate above 0, up to 1000')
  const until = (x) => years(Math.log(x) / Math.log1p(rate / 100))
  return [
    row('Rule of 72', years(72 / rate), `72 ÷ ${rate}`),
    row('To double, exact', until(2)),
    row('To grow threefold', until(3)),
    row('To grow tenfold', until(10)),
    row('For prices to double', until(2), `At ${rate}% inflation`),
  ]
}

/** The rate that doubles money in `n` years. */
function rates(n) {
  if (!(n > 0 && n <= 1000)) throw new Error('Enter a number of years above 0, up to 1000')
  const exact = (x) => `${((x ** (1 / n) - 1) * 100).toFixed(2)}%`
  return [row('Rule of 72', `${+(72 / n).toFixed(2)}%`, `72 ÷ ${n}`), row('To double, exact', exact(2)), row('To grow threefold', exact(3))]
}

export default {
  id: 'rule-of-72',
  title: 'Rule of 72',
  about: 'How many years money takes to double at a rate, or the rate for a number of years.',
  icon: 'chart',
  tags: ['Money'],
  items: [
    {
      title: 'Rule of 72',
      keywords: ['double', 'doubling time', 'growth', 'interest', 'inflation'],
      run: () => ({
        title: 'Rule of 72',
        placeholder: '7% or 10 years',
        empty: 'Type a yearly rate such as 7%, or a time such as 10 years',
        wait: 0,
        list(query) {
          const [, n, unit] = query.trim().match(/^(\d+(?:\.\d+)?) ?(%|y|yrs?|years?)?$/i) ?? []
          return !n ? [] : /y/i.test(unit) ? rates(+n) : rows(+n)
        },
      }),
    },
  ],
  sources: [{ title: 'Rule of 72', match: QUERY, top: true, search: (query) => rows(+query.match(QUERY)[1]) }],
}

export const demo = 'rule of 72'
export const tests = [
  { query: 'double at 7%', preview: true, rows: 5, first: '10.3 years', shows: ['72 ÷ 7', '10.2 years', '16.2 years', '34 years'], then: { pick: 1, copies: '10.2 years' } },
  { query: 'double at 72%', first: '1 year' },
  { query: 'double espresso', rows: 0 },
  { item: 0, rows: 0, shows: 'Type a yearly rate', then: [{ type: '8', first: '9 years' }, { type: '10 years', rows: 3, first: '7.2%', shows: ['7.18%', '11.61%'] }, { type: 'fast', rows: 0 }] },
  { item: 0, type: '0', fails: 'above 0' },
]
