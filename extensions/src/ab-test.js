const percent = (p) => +(p * 100).toFixed(2) + '%'
const signed = (p) => (p > 0 ? '+' : '') + percent(p)

/** The chance that a normal value is further from 0 than z, by adding up the curve between −z and z. */
function tails(z) {
  const step = z / 1000
  let sum = 0
  for (let i = 0; i < 1000; i++) sum += Math.exp(-(((i + 0.5) * step) ** 2) / 2)
  return Math.max(0, 1 - (2 * sum * step) / Math.sqrt(2 * Math.PI))
}

const count = (name, label, placeholder, of) => ({
  name,
  label,
  placeholder,
  type: 'number',
  check: (v, all) => (!(v >= (of ? 0 : 1)) || v % 1 ? 'Enter a whole number' : v > all[of] ? 'There can’t be more conversions than visitors' : ''),
})

function submit({ visitorsA, visitorsB, a, b }) {
  const rateA = a / visitorsA
  const rateB = b / visitorsB
  const both = (a + b) / (visitorsA + visitorsB)
  const error = Math.sqrt(both * (1 - both) * (1 / visitorsA + 1 / visitorsB))
  if (!error) throw new Error('Everyone or no one converted, so there is nothing to compare')
  // Beyond 9 the chance is 0 for all purposes, and the steps would get too coarse.
  const p = tails(Math.min(9, Math.abs(rateB - rateA) / error))
  const wide = 1.96 * Math.sqrt((rateA * (1 - rateA)) / visitorsA + (rateB * (1 - rateB)) / visitorsB)
  const few = Math.min(a, b, visitorsA - a, visitorsB - b) < 10
  const sure = p < 0.05
  const better = rateB > rateA ? 'B' : 'A'
  const verdict = sure ? (few ? `${better} looks better, but on too few people` : `${better} is better: the difference is significant`) : 'No clear winner: the difference may be chance'
  const row = (hint, title) => ({ id: hint, title, hint, copy: title })
  return {
    title: 'A/B Test',
    list: [
      {
        title: verdict,
        subtitle: few ? 'Too few to rely on: under 10 on one side' : 'Tested at the 95% level, two-sided',
        icon: few ? 'alert' : sure ? 'check' : 'minus',
        copy: `A ${percent(rateA)}, B ${percent(rateB)}, p = ${p.toFixed(4)}. ${verdict}.`,
      },
      row('p-value', p < 0.0001 ? 'below 0.0001' : p.toFixed(4)),
      row(`A: ${a} of ${visitorsA}`, percent(rateA)),
      row(`B: ${b} of ${visitorsB}`, percent(rateB)),
      a > 0 && row('Change from A to B', signed(rateB / rateA - 1)),
      row('True difference, 95% sure', `${signed(rateB - rateA - wide)} to ${signed(rateB - rateA + wide)} points`.replaceAll('%', '')),
    ].filter(Boolean),
  }
}

export default {
  id: 'ab-test',
  title: 'A/B Test Calculator',
  about: 'Check whether the difference between two conversion rates is significant.',
  icon: 'flask',
  tags: ['Math'],
  items: [
    {
      title: 'A/B Test Significance',
      keywords: ['split test', 'conversion rate', 'p-value', 'experiment', 'statistical', 'ab'],
      run: () => ({
        title: 'A/B Test',
        button: 'Compare',
        form: [
          count('visitorsA', 'Visitors who saw A', '1000'),
          count('a', 'Conversions of A', '50', 'visitorsA'),
          count('visitorsB', 'Visitors who saw B', '1000'),
          { ...count('b', 'Conversions of B', '70', 'visitorsB'), help: 'Decide how many visitors you need before the test. Stopping as soon as one side leads gives false winners.' },
        ],
        submit,
      }),
    },
  ],
}

export const demo = 'a/b test'
export const tests = [
  {
    item: 0,
    submit: { visitorsA: 1000, a: 50, visitorsB: 1000, b: 75 },
    rows: 6,
    first: 'B is better: the difference is significant',
    shows: ['0.0209', '5%', '7.5%', '+50%', '+0.38 to +4.62 points'],
    then: { pick: 0, copies: 'A 5%, B 7.5%, p = 0.0209. B is better: the difference is significant.' },
  },
  { item: 0, submit: { visitorsA: 1000, a: 50, visitorsB: 1000, b: 55 }, first: 'No clear winner: the difference may be chance' },
  { item: 0, submit: { visitorsA: 20000, a: 2000, visitorsB: 20000, b: 1000 }, first: /^A is better/, shows: ['below 0.0001', '-50%'] },
  { item: 0, submit: { visitorsA: 100, a: 0, visitorsB: 100, b: 9 }, first: 'B looks better, but on too few people', rows: 5 },
  { item: 0, submit: { visitorsA: 2e8, a: 2e7, visitorsB: 2e8, b: 4e7 }, first: /^B is better/ },
  { item: 0, submit: { visitorsA: 100, a: 0, visitorsB: 100, b: 0 }, fails: 'nothing to compare' },
  { item: 0, submit: { visitorsA: 100, a: 120, visitorsB: 100, b: 9 }, shows: 'more conversions than visitors' },
  { item: 0, submit: { visitorsA: 0, a: 0, visitorsB: 100, b: 9.5 }, shows: 'Enter a whole number' },
]
