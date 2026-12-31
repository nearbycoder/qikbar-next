/** Chances of every total of n dice, starting at the total n. */
function chances(n, sides) {
  let all = [1]
  while (n--) {
    const next = Array(all.length + sides - 1).fill(0)
    all.forEach((p, i) => {
      for (let k = 0; k < sides; k++) next[i + k] += p / sides
    })
    all = next
  }
  return all
}

const percent = (p) => +(p * 100).toPrecision(p > 0.999 ? 9 : 4) + '%'

function rows(query) {
  const [, count, sides, total] = query.match(/(\d*)\s?d(\d+)(?:\D+(\d+))?\D*$/i) ?? []
  const n = +(count || 1)
  if (!(n >= 1 && n <= 20 && sides >= 2 && sides <= 100)) return []
  const all = chances(n, +sides)
  const sum = (from, to = all.length) => all.slice(Math.max(0, from), Math.max(0, to)).reduce((a, b) => a + b, 0)
  const row = (title, p) => ({ title, hint: percent(p), subtitle: p > 0 && p < 0.9999 ? `1 in ${(+(1 / p).toPrecision(3)).toLocaleString()}` : undefined, copy: percent(p) })
  if (!total) return all.map((p, i) => row(`${i + n}`, p))
  const at = total - n
  return [
    row(`Exactly ${+total}`, all[at] ?? 0),
    row(`${+total} or more`, Math.min(1, sum(at))),
    row(`${+total} or less`, Math.min(1, sum(0, at + 1))),
    n > 1 && total >= 1 && +total <= sides && row(`At least one die shows ${+total}`, 1 - (1 - 1 / sides) ** n),
  ].filter(Boolean)
}

export default {
  id: 'probability-dice',
  title: 'Dice Probability',
  about: 'See the chance of rolling a total with any dice, such as 7 with 2d6.',
  icon: 'dice',
  tags: ['Math'],
  items: [
    {
      title: 'Dice Probability',
      keywords: ['chance', 'odds', 'roll', 'd20', '2d6'],
      run: () => ({ title: 'Dice Probability', placeholder: '2d6 7', empty: 'Type the dice and a total, such as 2d6 7. Up to 20 dice with 2 to 100 sides.', wait: 0, list: rows }),
    },
  ],
  sources: [{ match: /^(chance|odds|probability) .*(\b|\d)d\d/i, top: true, search: rows }],
}

export const demo = 'odds 2d6 7'
export const tests = [
  { query: 'odds 2d6 7', rows: 3, first: 'Exactly 7', shows: ['16.67%', '1 in 6', '58.33%'], hides: 'shows 7', then: { pick: 0, copies: '16.67%' } },
  { item: 0, rows: 0, shows: 'Type the dice' },
  { item: 0, type: '2d6', rows: 11, first: '2', shows: ['2.778%', '1 in 36'] },
  { item: 0, type: '3d6 3', shows: ['100%', '1 in 216'], hides: /1 in 1$/m },
  { item: 0, type: '3d6 >= 15', shows: ['9.259%', '4.63%'] },
  { item: 0, type: '4d6 6', shows: ['At least one die shows 6', '51.77%'] },
  { item: 0, type: 'd20 20', shows: ['5%', '100%'], rows: 3 },
  { item: 0, type: '2d6 13', shows: ['0%', '100%'] },
  { item: 0, type: '50d6 100', rows: 0 },
  { item: 0, type: 'six', rows: 0 },
  { query: 'odds and ends', rows: 0 },
]
