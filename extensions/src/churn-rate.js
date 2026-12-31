const percent = (n) => `${(n * 100).toLocaleString(undefined, { maximumFractionDigits: 2 })}%`
const row = (hint, title, subtitle, icon = 'percent') => ({ id: hint, title, hint, subtitle, icon, copy: title })

export default {
  id: 'churn-rate',
  title: 'Churn Rate',
  about: 'Customer churn and retention, per month and per year.',
  icon: 'users',
  tags: ['Money'],
  items: [
    {
      title: 'Churn Rate',
      keywords: ['retention', 'saas', 'customers', 'lost', 'cancel', 'lifetime'],
      args: [
        { name: 'start', placeholder: 'Customers at the start', type: 'number' },
        { name: 'lost', placeholder: 'Lost since', type: 'number' },
        { name: 'months', options: [{ title: 'In a month', value: '1' }, { title: 'In a quarter', value: '3' }, { title: 'In a year', value: '12' }] },
      ],
      run({ args }) {
        const [start, lost, months] = [args.start, args.lost, args.months].map(Number)
        if (!(start > 0 && lost >= 0 && lost <= start)) throw new Error('Enter the customers at the start and how many of them left')
        const kept = 1 - lost / start
        const monthly = 1 - kept ** (1 / months)
        const period = { 1: 'month', 3: 'quarter', 12: 'year' }[months]
        return {
          title: 'Churn Rate',
          list: [
            row(`Churn a ${period}`, percent(1 - kept), `${lost} of ${start} customers left. Leave out those who joined since.`),
            row(`Retention a ${period}`, percent(kept)),
            ...(months > 1 ? [row('Churn a month', percent(monthly))] : []),
            ...(months < 12 ? [row('Churn a year at this rate', percent(1 - kept ** (12 / months)))] : []),
            ...(monthly > 0 ? [row('Average customer lifetime', (1 / monthly).toLocaleString(undefined, { style: 'unit', unit: 'month', unitDisplay: 'long', maximumFractionDigits: 1 }), '1 divided by the monthly churn', 'clock')] : []),
          ],
        }
      },
    },
  ],
}

export const demo = 'churn rate'
export const tests = [
  { item: 0, args: { start: 400, lost: 20 }, preview: true, rows: 4, first: '5%', shows: ['95%', '45.96%', '20 months', '20 of 400'], then: { pick: 0, copies: '5%' } },
  { item: 0, args: { start: 1000, lost: 271, months: '3' }, rows: 5, first: '27.1%', shows: ['10%', '71.76%', '10 months', 'Churn a quarter'] },
  { item: 0, args: { start: 100, lost: 0, months: '12' }, rows: 3, first: '0%', hides: 'lifetime' },
  { item: 0, args: { start: 10, lost: 20 }, fails: 'how many of them left' },
]
