const lines = (text) => [...new Set(text.split('\n').map((l) => l.trim()).filter(Boolean))]
const cell = (text) => text.replace(/\|/g, '\\|')

function result(options, criteria, values) {
  const best = criteria.reduce((sum, c) => sum + c.weight * 5, 0)
  const rows = options
    .map((name, i) => {
      const scores = criteria.map((_, k) => Number(values[`${i}-${k}`]))
      return { name, scores, total: scores.reduce((sum, s, k) => sum + s * criteria[k].weight, 0) }
    })
    .sort((a, b) => b.total - a.total)
  const top = rows.filter((r) => r.total === rows[0].total)
  return {
    title: 'Result',
    detail: [
      `## ${top.map((r) => r.name).join(' and ')} ${top.length > 1 ? 'tie' : 'wins'}`,
      '',
      `| Option | ${criteria.map((c) => `${cell(c.name)} ×${c.weight}`).join(' | ')} | Total |`,
      `|---|${criteria.map(() => '--:|').join('')}--:|`,
      ...rows.map((r) => `| ${cell(r.name)} | ${r.scores.join(' | ')} | **${+r.total.toFixed(2)}** (${Math.round((r.total / best) * 100)}%) |`),
    ].join('\n'),
  }
}

export default {
  id: 'decision-matrix',
  title: 'Decision Matrix',
  about: 'Compare options by scoring them on what matters, with weights.',
  icon: 'scale',
  tags: ['Productivity'],
  items: [
    {
      title: 'Decision Matrix',
      keywords: ['compare', 'choose', 'weighted', 'pros and cons', 'options'],
      run: () => ({
        title: 'Decision Matrix',
        button: 'Score Them',
        form: [
          { name: 'options', label: 'Options', type: 'textarea', placeholder: 'Rent\nBuy', help: 'Two to six, one per line.', check: (v) => (lines(v).length > 1 && lines(v).length < 7 ? '' : 'Write two to six options, one per line') },
          { name: 'criteria', label: 'What matters', type: 'textarea', placeholder: 'Price 3\nFreedom 2', help: 'One per line. A number at the end is its weight; without one it is 1.', check: (v) => (lines(v).length && lines(v).length < 7 ? (lines(v).some((l) => /[\s:×x]0+(\.0+)?$/.test(l)) ? 'Leave out what has no weight' : '') : 'Write one to six things, one per line') },
        ],
        submit(values) {
          const options = lines(values.options)
          const criteria = lines(values.criteria).map((line) => {
            const [, name, weight] = line.match(/^(.+?)[\s:×x]+(\d+(?:\.\d+)?)$/) ?? [, line, 1]
            return { name, weight: +weight }
          })
          return {
            title: 'Scores',
            button: 'Show Result',
            form: options.flatMap((o, i) => criteria.map((c, k) => ({
              name: `${i}-${k}`, label: `${o}: ${c.name}`, type: 'select', value: '3',
              options: ['1', '2', '3', '4', '5'].map((value, n) => ({ value, title: value + [', poor', '', ', fair', '', ', great'][n] })),
            }))),
            submit: (scores) => result(options, criteria, scores),
          }
        },
      }),
    },
  ],
}

export const demo = 'decision matrix'
export const tests = [
  {
    item: 0,
    then: [
      { submit: { options: 'Rent\n Buy | build\n', criteria: 'Price 3\nFreedom: 2\nNoise' }, shows: ['Rent: Price', 'Buy | build: Noise'] },
      // Rent: 5×3 + 2×2 + 3 = 22 of 30. Buy: 2×3 + 5×2 + 4 = 20 of 30.
      { submit: { '0-0': '5', '0-1': '2', '1-0': '2', '1-1': '5', '1-2': '4' }, shows: ['## Rent wins', '| Option | Price ×3 | Freedom ×2 | Noise ×1 | Total |', '| Rent | 5 | 2 | 3 | **22** (73%) |', '| Buy \\| build | 2 | 5 | 4 | **20** (67%) |'] },
      { enter: true, copies: /^## Rent wins\n\n\| Option/ },
    ],
  },
  { item: 0, then: [{ submit: { options: 'A\nB', criteria: 'Cost' } }, { submit: {}, shows: '## A and B tie' }] },
  { item: 0, then: { submit: { options: 'A', criteria: '\n' }, shows: ['Write two to six options', 'Write one to six things'] } },
  { item: 0, then: { submit: { options: 'A\nB', criteria: 'Price 10\nNoise 0' }, shows: 'Leave out what has no weight' } },
  {
    item: 0,
    then: [
      { submit: { options: 'Train\nCar\nPlane', criteria: 'Price 3\nTime 2\nComfort 2\nClimate 1' } },
      // Train: 4×3 + 3×2 + 5×2 + 5 = 33 of 40.
      { submit: { '0-0': '4', '0-2': '5', '0-3': '5', '1-1': '2', '1-2': '4', '1-3': '2', '2-0': '2', '2-1': '5', '2-2': '2', '2-3': '1' }, shows: ['## Train wins', '| Train | 4 | 3 | 5 | 5 | **33** (83%) |'] },
      { enter: true, copies: /^## Train wins/, preview: true },
    ],
  },
]
