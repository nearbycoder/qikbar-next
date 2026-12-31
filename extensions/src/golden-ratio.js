const PHI = (1 + 5 ** 0.5) / 2

const row = (hint, title, copy = title) => ({ id: hint, title, hint, icon: 'ruler', copy })

function rows(query) {
  if (!query.trim()) return [row('Golden ratio', PHI.toFixed(10)), row('As percentages', '61.8% / 38.2%'), row('Two CSS grid columns', '1.618fr 1fr')]
  const [, number, unit] = query.trim().match(/^(\d+\.?\d*|\.\d+)\s*(px|r?em|%|mm|cm|m|in|pt|ft)?$/i) ?? []
  if (!+number) throw new Error('Enter a length above zero, such as 960 or 24px')
  const to = (v) => +v.toFixed(2) + (unit ?? '')
  const a = number / PHI
  return [
    row('Longer side', to(number * PHI)),
    row('Shorter side', to(a)),
    row('Split in two parts', `${to(a)} + ${to(number - a)}`),
    row('Two steps up', to(number * PHI ** 2)),
    row('Two steps down', to(number / PHI ** 2)),
  ]
}

export default {
  id: 'golden-ratio',
  title: 'Golden Ratio',
  about: 'Find the longer and shorter side of a golden rectangle, or split a length.',
  icon: 'ruler',
  tags: ['Design'],
  items: [
    {
      title: 'Golden Ratio',
      keywords: ['phi', '1.618', 'rectangle', 'proportion', 'fibonacci', 'layout', 'section'],
      run: () => ({ title: 'Golden Ratio', placeholder: 'A length, such as 960 or 24px', empty: 'Type a length', wait: 0, list: rows }),
    },
  ],
}

export const demo = 'golden ratio'
export const tests = [
  { item: 0, rows: 3, first: '1.6180339887' },
  { item: 0, type: '1000', preview: true, rows: 5, shows: ['1618.03', '618.03', '618.03 + 381.97', '2618.03'], then: { pick: 1, copies: '618.03' } },
  { item: 0, type: '16 px', first: '25.89px', shows: '9.89px + 6.11px' },
  { item: 0, type: '0', fails: 'above zero' },
  { item: 0, type: 'wide', fails: 'Enter a length' },
]
