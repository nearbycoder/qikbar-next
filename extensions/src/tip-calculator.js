const money = (v) => v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Reads `84.50`, `84,50`, `20% on 84.50` and `84.50 for 3`. */
function rows(query) {
  const text = query.replace(/,(?=\d{3}(\D|$))/g, '').replace(/(\d),(\d)/g, '$1.$2')
  const percent = text.match(/(\d*\.?\d+)\s*%/)
  // People come after the bill: in “20% for 84.50” there are none.
  const [bill = 0, people = 1] = (text.replace(percent?.[0], '').match(/(\d*\.?\d+)(?:\s*(?:for|\/|by)\s*(\d+))?/i)?.slice(1) ?? []).map((n) => n && +n)
  if (!(bill > 0 && people > 0)) return []
  return [...new Set([...(percent ? [+percent[1]] : []), 10, 15, 18, 20, 25])].map((p) => {
    const tip = (bill * p) / 100
    const total = bill + tip
    return {
      title: people > 1 ? `${money(total / people)} each` : `${money(tip)} tip`,
      subtitle: people > 1 ? `${money(tip)} tip, ${money(total)} in all` : `${money(total)} in all`,
      hint: `${p}%`,
      id: `${p}`,
      icon: 'percent',
      copy: money(people > 1 ? total / people : tip),
      actions: [{ title: 'Copy Total', icon: 'copy', run: () => ({ copy: money(total) }) }],
    }
  })
}

export default {
  id: 'tip-calculator',
  title: 'Tip Calculator',
  about: 'Work out the tip and the total, also per person.',
  icon: 'percent',
  tags: ['Money'],
  items: [
    {
      title: 'Tip Calculator',
      keywords: ['gratuity', 'restaurant', 'service', 'bill', 'waiter'],
      run: () => ({ title: 'Tip Calculator', placeholder: '84.50, or 84.50 for 3', empty: 'Type the bill, such as 84.50. Add “for 3” to share it, or 22% for another tip.', wait: 0, list: rows }),
    },
  ],
  sources: [{ title: 'Tip', match: /^(tip (\d+\.?\d*% )?(on |for )?|\d+\.?\d*% tip( on| for)? )[^\w\s]?\d[\d.,]*( for \d+)?$/i, top: true, search: rows }],
}

export const demo = 'tip 84.50'
export const tests = [
  { query: 'tip 84.50', rows: 5, first: '8.45 tip', shows: ['16.90 tip', '101.40 in all', '20%'], then: [{ select: 3 }, { action: 'Copy Total', copies: '101.40' }] },
  { query: '20% tip on $1,200', rows: 5, first: '240.00 tip', shows: '1,440.00 in all' },
  { query: '20% tip for 84.50', first: '16.90 tip' },
  { query: 'tip 84,50', first: '8.45 tip' },
  { query: 'tip 20% on 90 for 3', first: '36.00 each' },
  { query: 'tip 84.50', then: { pick: 2, copies: '15.21' } },
  { item: 0, type: '90 for 3', shows: ['36.00 each', '18.00 tip, 108.00 in all'] },
  { item: 0, type: '22% 50', first: '11.00 tip', rows: 6 },
  { item: 0, type: 'dinner', rows: 0, shows: 'Type the bill' },
  { query: 'tip of the day', rows: 0 },
]
