const PARTS = [
  [50, 'Needs', 'Rent, food, bills, transport and minimum debt payments', 'home'],
  [30, 'Wants', 'Eating out, hobbies, subscriptions and travel', 'gift'],
  [20, 'Savings', 'Emergency fund, investments and extra debt payments', 'save'],
]
/** Reads 1,234.50 and 10,99. */
const number = (text) => +text.replace(/[$€£\s]|,(?=\d{3}(\D|$))/g, '').replace(',', '.')
const money = (n) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default {
  id: 'budget-50-30-20',
  title: '50/30/20 Budget',
  about: 'Split your income after tax into needs, wants and savings.',
  icon: 'wallet',
  tags: ['Money'],
  items: [
    {
      title: 'Split a 50/30/20 Budget',
      keywords: ['income', 'needs', 'wants', 'savings', 'spending', 'salary'],
      run: () => ({
        title: '50/30/20 Budget',
        placeholder: 'Income after tax, such as 3200',
        empty: 'Type what you earn after tax. Any period works, such as a month.',
        wait: 0,
        list(query) {
          const income = number(query)
          return income > 0 && income < 1e15
            ? PARTS.map(([share, title, subtitle, icon]) => {
                const part = (income * share) / 100
                return { title: `${title}: ${money(part)}`, subtitle, icon, hint: `${share}%`, copy: part.toFixed(2) }
              })
            : []
        },
        actions: [{ title: 'Copy All', icon: 'copy', run(ctx) {
          const income = number(ctx.query)
          if (!(income > 0)) throw new Error('Type your income first')
          return { copy: PARTS.map(([share, title]) => `${title}\t${((income * share) / 100).toFixed(2)}`).join('\n') }
        } }],
      }),
    },
  ],
}

export const demo = 'budget 50/30/20'
export const tests = [
  { item: 0, rows: 0, shows: 'Type what you earn after tax', then: [{ type: '$3,210', preview: true, rows: 3, first: 'Needs: 1,605.00', shows: ['Wants: 963.00', 'Savings: 642.00', '20%'] }, { pick: 'Wants', copies: '963.00' }] },
  { item: 0, type: '1000', action: 'Copy All', copies: 'Needs\t500.00\nWants\t300.00\nSavings\t200.00' },
  { item: 0, type: '3210,50', first: 'Needs: 1,605.25' },
  { item: 0, type: 'a lot', rows: 0, then: { action: 'Copy All', fails: 'Type your income first' } },
  { item: 0, type: '-5', rows: 0 },
]
